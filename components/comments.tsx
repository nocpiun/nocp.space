import { Suspense } from "react";
import { getCurrentUser } from "@/lib/services/auth";
import { getComments } from "@/lib/services/comment";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CommentsClient } from "./comments-client";
import { Spinner } from "./ui/spinner";

export function Comments({ thread }: {
  thread: string
  title?: string
}) {
  return (
    <section id="comments">
      <h2 className="mb-6 text-2xl font-semibold max-sm:mb-4 max-sm:text-xl">评论</h2>
      <Suspense
        key={thread}
        fallback={<Spinner className="mt-4 mx-auto"/>}>
        <CommentsContent thread={thread} />
      </Suspense>
    </section>
  );
}

async function CommentsContent({ thread }: {
  thread: string
}) {
  try {
    const user = await getCurrentUser();
    const comments = await getComments({ thread, userId: user?.id });

    return (
      <CommentsClient
        key={`${thread}:${user?.id ?? "guest"}`}
        thread={thread}
        user={user}
        comments={comments.items}/>
    );
  } catch {
    console.error("Failed to load comments", { thread });

    return (
      <Alert variant="destructive">
        <AlertDescription>评论加载失败，请稍后刷新页面。</AlertDescription>
      </Alert>
    );
  }
}
