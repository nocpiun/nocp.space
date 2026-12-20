import type { Note } from "@/lib/notes";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export function NoteCard({
  slug,
  title,
  date,
  tags
}: Note) {
  return (
    <div className="border-b border-muted last:border-none pt-3 pb-5 flex flex-col gap-2">
      <div className="flex justify-between items-start gap-4 max-sm:block">
        <Button
          className="text-xl font-semibold p-0 h-auto shrink min-w-0 whitespace-normal break-words text-left max-sm:inline-block"
          variant="link"
          asChild>
          <Link href={"/blog/notes/"+ slug}>
            {title}
          </Link>
        </Button>
        <span className="mt-1 text-yellow-600 text-sm text-nowrap max-sm:float-right">
          {formatDate(date)}
        </span>
      </div>
      <div className="space-x-1">
        {tags.map((tag, i) => (
          <Badge variant="secondary" key={i}>{tag}</Badge>
        ))}
      </div>
    </div>
  );
}
