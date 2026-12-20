import type { Post } from "@/lib/blog";
import Link from "next/link";
import { MarkdownRenderer } from "@/components/markdown-renderer";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export function ArticleCard({
  slug,
  title,
  date,
  excerpt
}: Post) {
  return (
    <div className="border-b border-muted last:border-none pt-3 pb-5 flex flex-col gap-3">
      <div className="flex justify-between items-start gap-4 max-sm:block">
        <Button
          className="text-xl font-semibold p-0 h-auto shrink min-w-0 whitespace-normal break-words text-left max-sm:inline-block"
          variant="link"
          asChild>
          <Link href={"/blog/"+ slug}>
            {title}
          </Link>
        </Button>
        <span className="mt-1 text-yellow-600 text-sm text-nowrap max-sm:float-right">
          {formatDate(date)}
        </span>
      </div>
      <div className="*:text-secondary-foreground *:text-[11pt] *:max-sm:whitespace-normal *:max-sm:break-words">
        <MarkdownRenderer>{excerpt ?? ""}</MarkdownRenderer>
      </div>
    </div>
  );
}
