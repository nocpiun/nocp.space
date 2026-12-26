import type { Metadata } from "next";
import Link from "next/link";
import { TramFront } from "lucide-react";
import {
  siteName,
  siteDescription,
  siteEmail,
  siteUrl,
  siteIcon,
  siteThemeColor,
  travellingUrl,
} from "@nocp/shared";
import { Page } from "@/components/page";
import { LinkCard } from "./link-card";
import { Button } from "@/components/ui/button";

import links from "@/data/info/links.json";

export const metadata: Metadata = {
  title: `友情链接 - ${siteName}`,
  description: "一些友链。"
};

export default function Links() {
  return (
    <Page title="友情链接">
      <p>
        如果你也想与我交换友链，敬请发送邮件到<a href={`mailto:${siteEmail}`}>{siteEmail}</a>，附上你的网站名称、网址、简介和头像链接 😉
      </p>

      <div className="mb-10 grid grid-cols-2 max-xl:grid-cols-1 gap-5">
        {links.map((item, i) => <LinkCard {...item} key={i}/>)}
      </div>

      <h3 className="text-2xl font-semibold">本站信息</h3>
      <div className="space-y-2">
        <p><b>名称</b>：<code>{siteName}</code></p>
        <p><b>简介</b>：{siteDescription}</p>
        <p><b>URL</b>：<Link href="/">{siteUrl}</Link></p>
        <p><b>图标</b>：<Link href={siteIcon}>{siteIcon}</Link></p>
        <p><b>颜色</b>：<span className="bg-theme text-white">{siteThemeColor}</span></p>
      </div>

      <h3 className="text-2xl font-semibold">开往</h3>
      <p>本站已加入<Link href="https://travellings.cn" target="_blank">开往项目</Link>。</p>
      <Button asChild>
        <Link
          className="hover:no-underline"
          href={travellingUrl}
          target="_blank">
          <TramFront />
          Travelling 开往...
        </Link>
      </Button>
    </Page>
  );
}
