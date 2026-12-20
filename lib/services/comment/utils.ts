import type { Comment } from "../dto";
import type { CommentRow } from "./types";
import { getArticle } from "@/lib/blog";
import { getNote } from "@/lib/notes";
import { getSheet } from "@/lib/sheets";
import { toPublicUser } from "../user";

const customThreads = new Set([
  "homepage",
]);

export function threadExists(thread: string): boolean {
  if(customThreads.has(thread)) return true;

  const [kind, slug, extra] = thread.split(":");
  if(!slug || extra !== undefined) return false;

  switch(kind) {
    case "post": return getArticle(slug) !== null;
    case "note": return getNote(slug) !== null;
    case "sheet": return getSheet(slug) !== null;
    default: return false;
  }
}

export function prependMention(content: string, username: string): string {
  const mention = `@${username}`;
  if(content === mention || content.startsWith(mention + " ")) return content;

  return `${mention} ${content}`;
}

function getReplyTarget(row: CommentRow): Comment["replyTo"] {
  if(row.target_id === null) return null;

  return {
    id: row.target_id,
    author: toPublicUser({
      id: row.target_user,
      username: row.target_username,
      nickname: row.target_nickname,
      avatarUrl: row.target_avatar
    })
  };
}

export function toComment(row: CommentRow): Comment {
  const author = toPublicUser({
    id: row.user_id,
    username: row.username,
    nickname: row.nickname,
    avatarUrl: row.avatar_url
  });

  return {
    id: row.id,
    thread: row.thread,
    author,
    content: row.content,
    parentId: row.reply_to,
    replyTo: getReplyTarget(row),
    likeCount: row.likes,
    liked: Boolean(row.liked),
    replyCount: row.replies,
    createdAt: new Date(row.created_at * 1000).toISOString(),
    updatedAt: (
      row.updated_at
      ? new Date(row.updated_at * 1000).toISOString()
      : null
    )
  };
}

export function groupComments(rows: CommentRow[]): Comment[] {
  const roots = new Map<number, Comment>();

  for(const row of rows) {
    const comment = toComment(row);

    if(comment.parentId === null) {
      roots.set(comment.id, comment);
      continue;
    }

    const root = roots.get(comment.parentId);
    if(!root) throw new Error("Missing root comment.");

    root.replies ??= { items: [], total: root.replyCount };
    root.replies.items.push(comment);
  }

  return [...roots.values()];
}
