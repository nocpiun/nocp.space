import axios from "axios";
import { useLayoutEffect } from "react";
import useSWR from "swr";
import useSWRMutation from "swr/mutation";
import type {
  ApiError,
  Comment,
  CommentList,
  CreateCommentPayload,
  LogoutPayload,
  UpdateCommentPayload
} from "./services/dto";

const client = axios.create({ baseURL: "/api" });

const messages: Record<string, string> = {
  UNAUTHORIZED: "登录已过期，请刷新页面后重新登录。",
  USER_BANNED: "该账号已被禁止评论。",
  RATE_LIMITED: "操作太频繁，请稍后再试。",
  DUPLICATE_COMMENT: "这条评论已经发过了。",
  INVALID_CONTENT: "评论内容须为 1 至 3000 个字符。",
  INVALID_REPLY: "要回复的评论已不存在。",
  COMMENT_NOT_FOUND: "这条评论已不存在。"
};

export function getErrorMessage(error: unknown): string {
  if(!axios.isAxiosError<ApiError>(error)) return "操作失败，请稍后重试。";
  if(!error.response) return "请求失败，请检查网络后重试。";

  return messages[error.response.data?.code] ?? "操作失败，请稍后重试。";
}

export function getGitHubLoginUrl(returnTo: string): string {
  return `/api/auth/github?return_to=${encodeURIComponent(returnTo)}`;
}

export function useLogout() {
  return useSWRMutation(
    "/auth/logout",
    async (path, { arg: payload }: { arg: LogoutPayload }) => {
      await client.post(path, payload);
    },
    { throwOnError: false }
  );
}

// The viewer determines which comments are marked as liked.
function commentsKey(thread: string, userId?: number) {
  return ["/comments", thread, userId] as const;
}

export function useComments(thread: string, userId: number | undefined, initialComments: Comment[]) {
  const comments = useSWR(
    commentsKey(thread, userId),
    async ([path, thread]) => {
      const { data } = await client.get<CommentList>(path, { params: { thread } });
      return data.items;
    },
    {
      fallbackData: initialComments,
      revalidateOnMount: false,
      shouldRetryOnError: false
    }
  );

  const { mutate } = comments;

  // SWR prefers cached data over fallbackData. Apply each server snapshot before paint.
  useLayoutEffect(() => {
    mutate(initialComments, { revalidate: false });
  }, [initialComments, mutate]);

  return comments;
}

export function useSaveComment(thread: string, userId: number, editingId?: number) {
  return useSWRMutation(
    commentsKey(thread, userId),
    async ([path, thread], { arg }: { arg: Omit<CreateCommentPayload, "thread"> }) => {
      if(editingId !== undefined) {
        const payload: UpdateCommentPayload = { content: arg.content };
        const { data } = await client.patch<Comment>(`${path}/${editingId}`, payload);
        return data;
      }

      const payload: CreateCommentPayload = { thread, ...arg };
      const { data } = await client.post<Comment>(path, payload);
      return data;
    },
    { throwOnError: false }
  );
}

export function useCommentAction(comment: Comment, userId?: number) {
  return useSWRMutation(
    commentsKey(comment.thread, userId),
    async ([path], { arg }: { arg: "like" | "unlike" | "delete" }) => {
      const url = `${path}/${comment.id}`;

      switch(arg) {
        case "like":
          await client.put(`${url}/like`);
          break;
        case "unlike":
          await client.delete(`${url}/like`);
          break;
        case "delete":
          await client.delete(url);
          break;
      }
    },
    { throwOnError: false }
  );
}
