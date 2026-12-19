import type { CommentNotification } from "./types";

const dateFormat = new Intl.DateTimeFormat("zh-CN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Shanghai"
});

export function formatCommentNotification({ thread, username, content, createdAt }: CommentNotification) {
  return [
    `@${username} 在 ${thread} 发表了评论`,
    dateFormat.format(createdAt),
    "",
    content
  ].join("\n");
}
