import { generateOgImage } from "@/components/og-card";
import { getSheet } from "@/lib/sheets";

export { size, contentType } from "@/components/og-card";
export const dynamic = "force-static";
export const alt = "吉他谱封面";

export default async function Image({ params }: { params: Promise<{ src: string }> }) {
  const { src } = await params;
  const sheet = getSheet(src);
  if(!sheet) return new Response(null, { status: 404 });

  const { name, author, tune, capo } = sheet;
  const subtitle = [author, `${tune} 调`];
  if(capo) subtitle.push(`变调夹 ${capo} 品`);

  return generateOgImage({
    label: "吉他谱",
    title: name,
    subtitle
  });
}
