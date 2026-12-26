import type { Metadata } from "next";
import { siteKeywords, siteName } from "@nocp/shared";
import { getSheet } from "@/lib/sheets";
import { AbcSheet } from "@/components/abc-sheet";
import { PrintSheetButton } from "./print-sheet-button";

import "./print-visibility.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ src: string }>
}): Promise<Metadata> {
  const { src } = await params;
  const sheet = getSheet(src);

  if(!sheet) return {};

  return {
    title: `${sheet.name} 吉他谱 - ${siteName}`,
    description: `${sheet.author}，${sheet.tune} 调，变调夹 ${sheet.capo} 品。可在线查看和打印吉他谱。`,
    keywords: [...siteKeywords, sheet.name, sheet.author, "吉他", "吉他谱", "曲谱", "扒谱"],
  };
}

export default async function Sheet({
  params,
}: {
  params: Promise<{ src: string }>
}) {
  const { src } = await params;
  const sheet = getSheet(src);
  const { default: content } = await import(`@/data/sheets/${src}.abc`);

  if(!sheet) return <></>;

  return (
    <div className="pt-24 flex flex-col gap-10 page-padding" id="sheet-container">
      <div className="mt-6 flex flex-col gap-12">
        <h1 className="text-4xl font-bold">{sheet.name}</h1>
        <div className="space-x-6">
          <span className="text-secondary-foreground">作曲 / 编曲 {sheet.author}</span>
          <span>
            <span className="text-green-600">{sheet.tune}</span>
            &nbsp;调
          </span>
          <span>
            变调夹&nbsp;
            <span className="text-yellow-600">{sheet.capo}</span>
            &nbsp;品
          </span>
          <PrintSheetButton />
        </div>
      </div>
      <AbcSheet
        sheet={content}
        capo={sheet.capo}/>
    </div>
  );
}
