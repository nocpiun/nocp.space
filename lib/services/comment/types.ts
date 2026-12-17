import type { CreateCommentPayload, GetCommentsPayload } from "../dto";

// Only the server supplies the viewer ID used to compute likes.
export interface CommentQueryWithViewer extends GetCommentsPayload {
  userId?: number;
}

export type ReplyQuery = CommentQueryWithViewer & { parentId: number };

// JSON fields remain untrusted until the service checks them.
export type RawCreateCommentPayload = Partial<Record<keyof CreateCommentPayload, unknown>>;

// D1 query results
export interface CountRow {
  total: number;
}

export interface ThreadCountRow extends CountRow {
  thread: string;
}

export interface ReplyTargetRow {
  reply_to: number | null;
  username: string;
}

// Root comments have no target. Replies always reference the root.
type RootCommentFields = { target_id: null } | {
  target_id: number;
  target_user: number;
  target_username: string;
  target_nickname: string | null;
  target_avatar: string;
};

export type CommentRow = RootCommentFields & {
  id: number;
  thread: string;
  content: string;
  reply_to: number | null;
  created_at: number;
  updated_at: number | null;
  user_id: number;
  username: string;
  nickname: string | null;
  avatar_url: string;
  likes: number;
  liked: number;
  replies: number;
};
