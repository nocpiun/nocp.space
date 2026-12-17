// Types shared by the frontend, route handlers and server components.
export interface User {
  id: number;
  username: string;
  nickname: string | null;
  avatarUrl: string;
  isAdmin: boolean;
}

export interface LogoutPayload {
  allDevices?: boolean;
}

export interface Comment {
  id: number;
  thread: string;
  author: User;
  content: string;
  /** Root comment ID. Mentions of other replies appear in the comment text. */
  parentId: number | null;
  replyTo: { id: number; author: User } | null;
  likeCount: number;
  liked: boolean;
  replyCount: number;
  replies?: CommentList;
  createdAt: string;
  updatedAt: string | null;
}

export interface CommentList {
  items: Comment[];
  /** The thread total includes replies. */
  total: number;
}

export type CommentLike = Pick<Comment, "liked" | "likeCount">;
export type CommentSort = "latest" | "oldest";

export interface GetCommentsPayload {
  thread: string;
  parentId?: number;
  sort?: CommentSort;
}

export interface CreateCommentPayload {
  thread: string;
  content: string;
  /** ID of the comment the user selected, which can be a root or a reply. */
  replyTo?: number;
}

export interface UpdateCommentPayload {
  content: string;
}

export interface ApiError {
  code: string;
  message: string;
}
