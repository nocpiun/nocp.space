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
    <div className="pt-3 pb-5 border-b border-muted last:border-none flex flex-col gap-2">
      <div className="max-sm:block flex justify-between items-start gap-4">
        <Button
          className="min-w-0 h-auto p-0 max-sm:inline-block shrink text-xl text-left font-semibold whitespace-normal break-words"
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
