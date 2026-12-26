import { generateOgImage } from "@/components/og-card";
import { getNote } from "@/lib/notes";
import { formatDate } from "@/lib/utils";

export { size, contentType } from "@/components/og-card";
export const dynamic = "force-static";
export const alt = "NBlog 学习笔记封面";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const note = getNote(slug);
  if(!note) return new Response(null, { status: 404 });

  const { title, author, date } = note.data;
  const [course, ...topic] = title.split(" - ");
  return generateOgImage({
    label: topic.length ? course : "学习笔记",
    title: topic.join(" - ") || title,
    subtitle: [author, formatDate(date)]
  });
}
