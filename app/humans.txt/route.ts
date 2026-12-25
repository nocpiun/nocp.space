import { NextResponse } from "next/server";
import template from "./humans.template.txt?raw";

export const dynamic = "force-static";

export function GET() {
  const content = template.replace("{LAST_UPDATE}", __SITE_LAST_UPDATE__);

  return new NextResponse(content, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
