"use client";

import type { Comment, User } from "@/lib/services/dto";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Github,
  Heart,
  LogOut,
  Pen,
  Reply,
  Trash
} from "lucide-react";
import {
  getErrorMessage,
  getGitHubLoginUrl,
  useCommentAction,
  useComments,
  useLogout,
  useSaveComment
} from "@/lib/api";
import { AlertBox } from "@/components/alert-box";
import { MarkdownRenderer } from "@/components/markdown-renderer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { cn } from "@/lib/utils";
import { ErrorCallout } from "./ui/callout";

const maxCommentLength = 3000;

const dateFormat = new Intl.DateTimeFormat("zh-CN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Shanghai"
});

function CommentEditor({
  thread,
  userId,
  replyTo,
  editing,
  onClose,
  onPendingChange
}: {
  thread: string
  userId: number
  replyTo?: Comment
  editing?: Comment
  onClose?: () => void
  onPendingChange?: (pending: boolean) => void
}) {
  const { trigger: save, isMutating: pending, error } = useSaveComment(thread, userId, editing?.id);
  const [content, setContent] = useState(editing?.content ?? "");
  const label = editing ? "保存修改" : replyTo ? "发表回复" : "发表评论";

  const text = content.trim();
  let length = [...text].length;

  // Include the mention the server adds when replying to another reply.
  if(text && replyTo?.parentId != null) {
    const mention = `@${replyTo.author.username}`;
    if(text !== mention && !text.startsWith(mention + " ")) {
      length += [...mention].length + 1;
    }
  }

  const overLimit = length > maxCommentLength;
  const canSubmit = !pending && length > 0 && !overLimit;

  const handleSubmit = async () => {
    if(!canSubmit) return;

    const payload = { content: text, replyTo: replyTo?.id };

    onPendingChange?.(true);

    try {
      await save(payload, {
        onSuccess() {
          setContent("");
          onClose?.();
        }
      });
    } finally {
      onPendingChange?.(false);
    }
  };

  return (
    <form
      className="flex-1 min-w-0 flex flex-col gap-4 max-sm:gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        handleSubmit();
      }}>
      {replyTo && (
        <span className="text-sm wrap-anywhere max-sm:truncate">回复 {replyTo.author.nickname || replyTo.author.username}</span>
      )}
      <Textarea
        className="max-sm:min-h-20 max-sm:max-h-[40dvh]"
        placeholder="支持 Markdown"
        required
        disabled={pending}
        value={content}
        onChange={(event) => setContent(event.target.value)}/>
      <div className="flex flex-wrap justify-end max-sm:items-center gap-2">
        <span className={cn(
          "mr-auto pl-2 text-sm tabular-nums text-secondary-foreground",
          "max-sm:min-w-[11ch] max-sm:pl-0 max-sm:text-xs",
          overLimit && "text-destructive"
        )}>
          {length} / {maxCommentLength}
        </span>
        <div className="flex gap-2 *:cursor-pointer max-sm:*:h-10 max-sm:*:px-2">
          {onClose && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={onClose}>
              取消
            </Button>
          )}
          <Button
            type="submit"
            size="sm"
            disabled={!canSubmit}>
            {label}
          </Button>
        </div>
      </div>
      {(error && !pending) && <p>{getErrorMessage(error)}</p>}
    </form>
  );
}

function CommentItem({ comment, user }: {
  comment: Comment
  user: User | null
}) {
  const { trigger, isMutating: pending, error } = useCommentAction(comment, user?.id);
  const [action, setAction] = useState<"reply" | "edit" | null>(null);
  const [replyPending, setReplyPending] = useState(false);
  const own = user?.id === comment.author.id;
  const replies = comment.replies?.items ?? [];

  // Keep the reply mention outside Markdown so the first line can start a block.
  const mention = comment.parentId === null ? "" : comment.content.match(/^@[\w-]+ /)?.[0] ?? "";

  return (
    <div className="w-full flex gap-4 max-sm:gap-2">
      <div className="flex shrink-0 flex-col items-center">
        <a href={`https://github.com/${comment.author.username}`} target="_blank">
          <Avatar
            size="lg"
            className={comment.parentId === null ? "max-sm:size-8!" : "max-sm:size-7!"}>
            <AvatarImage src={comment.author.avatarUrl}/>
            <AvatarFallback>
              {comment.author.username[0].toUpperCase()}
            </AvatarFallback>
          </Avatar>
        </a>
        {replies.length > 0 && <div className="flex-1 w-1 max-sm:w-0.5 bg-muted"/>}
      </div>

      <div className="flex-1 min-w-0 flex flex-col gap-2">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-y-0.5">
          <a
            href={`https://github.com/${comment.author.username}`}
            className="w-fit max-w-full pr-2 text-foreground font-semibold! wrap-anywhere max-sm:truncate"
            target="_blank">
            {comment.author.nickname || comment.author.username}
          </a>
          {comment.updatedAt && (
            <span className="text-sm text-secondary-foreground max-sm:text-xs">（已编辑）</span>
          )}
          <time
            className="col-span-full text-sm text-secondary-foreground max-sm:text-xs"
            dateTime={comment.createdAt}>
            {dateFormat.format(new Date(comment.createdAt))}
          </time>
        </div>

        {
          user && action === "edit"
          ? (
            <CommentEditor
              thread={comment.thread}
              userId={user.id}
              editing={comment}
              onClose={() => setAction(null)}/>
          )
          : (
            <div className="wrap-anywhere font-light comment-markdown">
              {mention}
              <MarkdownRenderer untrustedSource>{comment.content.slice(mention.length)}</MarkdownRenderer>
            </div>
          )
        }

        <div className={cn(
          "self-end flex gap-1 max-sm:gap-0 *:cursor-pointer max-sm:*:size-10",
          action === "edit" && "hidden"
        )}>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={!user || pending}
            onClick={() => trigger(comment.liked ? "unlike" : "like")}>
            <Heart fill={comment.liked ? "var(--foreground)" : ""}/>
          </Button>
          {user && (
            <>
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={replyPending}
                onClick={() => setAction(action === "reply" ? null : "reply")}>
                <Reply />
              </Button>
              {own && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={replyPending}
                  onClick={() => setAction("edit")}>
                  <Pen />
                </Button>
              )}
              {(own || user.isAdmin) && (
                <AlertBox
                  asChild
                  title="确定删除这条评论吗？"
                  description={
                    comment.parentId === null
                    ? "这条评论及其全部回复都会被删除，且无法恢复。"
                    : "删除后无法恢复。"
                  }
                  onAction={() => trigger("delete")}>
                  <Button variant="ghost" size="icon-sm" disabled={pending || replyPending}>
                    <Trash />
                  </Button>
                </AlertBox>
              )}
            </>
          )}
        </div>

        {(user && action === "reply") && (
          <CommentEditor
            thread={comment.thread}
            userId={user.id}
            replyTo={comment}
            onPendingChange={setReplyPending}
            onClose={() => setAction(null)}/>
        )}

        {(error && !pending) && (
          <ErrorCallout title="错误">{getErrorMessage(error)}</ErrorCallout>
        )}

        {replies.length > 0 && (
          <div className="-ml-2 max-sm:-ml-3 max-sm:space-y-3">
            {replies.map((reply) => (
              <CommentItem key={reply.id} comment={reply} user={user}/>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function CommentsClient({ thread, user, comments: initialComments }: {
  thread: string
  user: User | null
  comments: Comment[]
}) {
  const router = useRouter();
  const pathname = usePathname();
  const loginUrl = getGitHubLoginUrl(`${pathname}#comments`);
  const { data: comments, error: loadError } = useComments(thread, user?.id, initialComments);
  const { trigger: logout, isMutating: pending, error: logoutError } = useLogout();
  const error = logoutError ?? loadError;

  return (
    <div className="flex flex-col items-center gap-6 max-sm:gap-4">
      <div className="w-full pb-2 border-b flex justify-between items-end max-sm:items-center gap-2">
        <span className="mb-1 max-sm:mb-0 text-sm max-sm:truncate">
          {
            user
            ? <a href={`https://github.com/${user.username}`} target="_blank">@{user.username}</a>
            : "未登录"
          }
        </span>
        {
          user
          ? (
            <Button
              variant="ghost"
              size="sm"
              className="max-sm:h-10 cursor-pointer"
              disabled={pending}
              onClick={() => logout({ allDevices: false }, { onSuccess: () => router.refresh() })}>
              <LogOut />
              退出登录
            </Button>
          )
          : (
            <Button
              size="sm"
              className="hover:no-underline max-sm:h-10"
              asChild>
              <a href={loginUrl}>
                <Github />
                使用 GitHub 登录后评论
              </a>
            </Button>
          )
        }
      </div>

      {user && (
        <div className="w-full flex gap-4 max-sm:gap-2">
          <a href={`https://github.com/${user.username}`} target="_blank">
            <Avatar
              size="lg"
              className="max-sm:size-8!">
              <AvatarImage src={user.avatarUrl}/>
              <AvatarFallback>
                {user.username[0].toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </a>
          <CommentEditor thread={thread} userId={user.id}/>
        </div>
      )}

      {error && (
        <ErrorCallout title="错误">{getErrorMessage(error)}</ErrorCallout>
      )}

      {!comments.length && <p>暂无评论</p>}
      {comments.map((comment) => (
        <CommentItem key={comment.id} comment={comment} user={user}/>
      ))}
    </div>
  );
}
