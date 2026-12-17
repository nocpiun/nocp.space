import type { Comment, CommentLike, CommentList, User } from "../dto";
import {
  commentNotFound, duplicateComment, forbidden, invalidContent, invalidParams, invalidReply, threadNotFound
} from "../errors";
import * as commentDb from "./db";
import type { CommentQueryWithViewer, RawCreateCommentPayload, ReplyQuery } from "./types";
import { groupComments, prependMention, threadExists, toComment } from "./utils";

export type { Comment, CommentList, CreateCommentPayload, GetCommentsPayload } from "../dto";

const maxThreadLength = 160;
const maxContentLength = 3000;

// Reading comments and replies
export async function getCommentById(id: number, userId?: number): Promise<Comment | null> {
  const row = await commentDb.findComment(id, userId);

  return row ? toComment(row) : null;
}

export async function getComments(query: CommentQueryWithViewer): Promise<CommentList> {
  const { thread, parentId } = query;

  if(
    typeof thread !== "string"
    || !thread
    || thread.length > maxThreadLength
  ) {
    throw invalidParams("Invalid thread.");
  }

  if(!threadExists(thread)) throw threadNotFound();

  if(
    parentId !== undefined
    && (!Number.isSafeInteger(parentId) || parentId < 1)
  ) {
    throw invalidParams("Invalid ID.");
  }

  const rows = await commentDb.listComments(query);

  if(parentId !== undefined && !rows.length) {
    // Distinguish a missing root from an existing root with no replies.
    const parent = await commentDb.findReplyTarget(thread, parentId);
    if(parent?.reply_to !== null) throw commentNotFound();
  }

  const items = parentId === undefined ? groupComments(rows) : rows.map(toComment);

  const sort = query.sort ?? (parentId === undefined ? "latest" : "oldest");
  if(sort === "latest") items.reverse();

  return { items, total: rows.length };
}

export function getReplies(query: ReplyQuery): Promise<CommentList> {
  return getComments(query);
}

export async function getCommentCount(thread: string): Promise<number> {
  const counts = await getCommentCounts([thread]);

  return counts[thread];
}

export async function getCommentCounts(threads: string[]): Promise<Record<string, number>> {
  if(threads.length > 50) {
    throw invalidParams("At most 50 threads per request.");
  }

  if(!threads.length) return {};

  const keys = [...new Set(threads)];

  for(const thread of keys) {
    if(
      typeof thread !== "string"
      || !thread
      || thread.length > maxThreadLength
    ) {
      throw invalidParams("Invalid thread.");
    }

    if(!threadExists(thread)) throw threadNotFound();
  }

  const results = await commentDb.countCommentsByThread(keys);
  const counts = Object.fromEntries(keys.map((key) => [key, 0]));

  for(const row of results) counts[row.thread] = row.total;

  return counts;
}

// Comment mutations
export async function createComment(user: User, payload: RawCreateCommentPayload): Promise<Comment> {
  const { thread, replyTo } = payload;

  if(
    typeof thread !== "string"
    || !thread
    || thread.length > maxThreadLength
  ) {
    throw invalidParams("Invalid thread.");
  }

  if(!threadExists(thread)) throw threadNotFound();

  let content = typeof payload.content === "string" ? payload.content.trim() : "";

  if(
    !content
    || content.includes("\0")
    || [...content].length > maxContentLength
  ) {
    throw invalidContent(maxContentLength);
  }

  let targetId: number | null = null;

  if(replyTo !== undefined) {
    const id = typeof replyTo === "string" && /^[1-9]\d*$/.test(replyTo) ? Number(replyTo) : replyTo;

    if(
      typeof id !== "number"
      || !Number.isSafeInteger(id)
      || id < 1
    ) {
      throw invalidParams("Invalid ID.");
    }

    targetId = id;

    const target = await commentDb.findReplyTarget(thread, targetId);
    if(!target) throw invalidReply();

    if(target.reply_to !== null) {
      content = prependMention(content, target.username);
      if(content.includes("\0") || [...content].length > maxContentLength) {
        throw invalidContent(maxContentLength);
      }
    }
  }

  const id = await commentDb.insertComment(thread, user.id, content, targetId);

  if(id === null) {
    // The target may have been deleted between the lookup and the insert.
    if(
      targetId !== null
      && !await commentDb.findReplyTarget(thread, targetId)
    ) {
      throw invalidReply();
    }

    throw duplicateComment();
  }

  return readAfterWrite(id, user);
}

export async function updateComment(user: User, id: number, value: unknown): Promise<Comment> {
  const content = typeof value === "string" ? value.trim() : "";

  if(
    !content
    || content.includes("\0")
    || [...content].length > maxContentLength
  ) {
    throw invalidContent(maxContentLength);
  }

  const authorId = await commentDb.findAuthorId(id);
  if(authorId === null) throw commentNotFound();
  if(authorId !== user.id) throw forbidden();

  const updated = await commentDb.updateContent(id, user.id, content);
  if(updated === null) throw commentNotFound();

  return readAfterWrite(id, user);
}

export async function deleteComment(user: User, id: number): Promise<void> {
  const authorId = await commentDb.findAuthorId(id);
  if(authorId === null) throw commentNotFound();
  if(authorId !== user.id && !user.isAdmin) throw forbidden();

  const deletedId = await commentDb.deleteComment(id);
  if(deletedId === null) throw commentNotFound();
}

export async function setLiked(user: User, id: number, liked: boolean): Promise<CommentLike> {
  const likeCount = await commentDb.updateLike(user.id, id, liked);
  if(likeCount === null) throw commentNotFound();

  return { liked, likeCount };
}

async function readAfterWrite(id: number, user: User): Promise<Comment> {
  const comment = await getCommentById(id, user.id);
  if(!comment) throw commentNotFound();

  return comment;
}
