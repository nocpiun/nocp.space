import type { Metadata } from "next";
import { blogName, siteKeywords } from "@nocp/shared";
import { getPostsByTag } from "@/lib/blog";
import { ArticleCard } from "../../article-card";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tag: string }>
}): Promise<Metadata> {
  const { tag } = await params;
  const name = decodeURIComponent(tag);

  return {
    title: `${blogName} - #${name}`,
    description: `浏览 ${blogName} 中与\"${name}\"相关的文章。`,
    keywords: [...siteKeywords, name],
  };
}

export default async function Tag({
  params,
}: {
  params: Promise<{ tag: string }>
}) {
  const { tag } = await params;
  const posts = getPostsByTag(decodeURIComponent(tag));

  return (
    <div className="flex flex-col gap-10 page-padding">
      <div className="mt-6 space-y-5">
        <h2 className="text-4xl font-bold">{"#"+ decodeURIComponent(tag)}</h2>
        <span className="text-secondary-foreground">共 {posts.length} 篇文章</span>
      </div>
      <div>
        {posts.map((post, i) => <ArticleCard {...post} key={i}/>)}
      </div>
    </div>
  );
}
