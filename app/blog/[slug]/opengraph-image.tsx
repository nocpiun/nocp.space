import { blogName } from "@nocp/shared";
import { generateOgImage } from "@/components/og-card";
import { getArticle } from "@/lib/blog";
import { formatDate } from "@/lib/utils";

export { size, contentType } from "@/components/og-card";
export const dynamic = "force-static";
export const alt = "NBlog 文章封面";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = getArticle(slug);
  if(!article) return new Response(null, { status: 404 });

  const { title, author, date } = article.data;
  const series = title.match(/^\[([^\]]+)\]\s*(.+)$/);
  return generateOgImage({
    label: series ? `${blogName} ${series[1]}` : blogName,
    title: series?.[2] ?? title,
    subtitle: [author, formatDate(date)]
  });
}
