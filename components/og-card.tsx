import { Buffer } from "node:buffer";
import { env } from "cloudflare:workers";
import { ImageResponse } from "next/og";
import { siteThemeColor, siteUrl } from "@nocp/shared";
import avatar from "@/assets/images/avatar.jpg?inline";
import banner from "@/assets/images/blog-banner.jpg";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

interface OgCardProps {
  label?: string
  title: string
  subtitle: string | string[]
}

// Read the same static asset as the blog, without adding the JPEG to the Worker bundle.
let bannerSrc: string;
async function getBanner() {
  if(!bannerSrc) {
    const origin = import.meta.env.DEV ? "http://localhost" : siteUrl;
    const response = await env.ASSETS.fetch(new URL(banner.src, origin));
    if(!response.ok) throw new Error(`OG banner unavailable: ${response.status}`);
    bannerSrc = "data:image/jpeg;base64,"+ Buffer.from(await response.arrayBuffer()).toString("base64");
  }
  return bannerSrc;
}

// Trace the edges of the foreground leaves in the original 1920 × 408 banner.
const leaves = `path("M405 255 Q421 244 444 250 L472 252 Q484 241 507 243
  L560 246 Q581 240 605 242 L646 232 Q658 230 673 248 L693 258
  Q664 226 672 207 Q677 193 702 179 Q735 161 744 133 Q747 172 769 187
  Q786 197 790 205 Q815 186 846 186 Q884 181 908 182 Q953 184 982 148
  Q1028 116 1068 122 Q1090 121 1112 123 Q1132 107 1167 97 Q1169 79 1188 71
  C1224 40 1290 25 1420 12 H1920 V408 H523 Q505 366 458 319 Q425 289 405 255 Z")`.replace(/\s+/g, " ");

// Google Sans Code takes 0.6 em per character, Chinese glyphs take 1 em.
function textWidth(text: string) {
  return Array.from(text).reduce((n, c) => n + (c.charCodeAt(0) < 128 ? 0.6 : 1), 0);
}

function layoutTitle(title: string) {
  const text = title.replace(/(?<=\p{Script=Han})(?=[a-z0-9])|(?<=[a-z0-9])(?=\p{Script=Han})/giu, " ");
  let width = textWidth(text);
  let heading = text;

  // Balance the two lines at a word boundary, keeping punctuation with its word.
  if(width > 13) {
    const words = new Intl.Segmenter("zh-CN", { granularity: "word" });
    for(const { index } of words.segment(text)) {
      const left = text.slice(0, index).trim();
      const right = text.slice(index).trim();
      if(/[（(“《]$/.test(left) || /^[、，。？！：”》）!?,)]/.test(right)) continue;

      const longest = Math.max(textWidth(left), textWidth(right));
      if(longest < width) {
        width = longest;
        heading = left + "\n" + right;
      }
    }
  }
  const maxSize = heading.includes("\n") ? 60 : 68;
  return { heading, fontSize: Math.min(maxSize, Math.max(42, Math.floor(650 / width))) };
}

function OgCard({ label, title, subtitle, background }: OgCardProps & { background: string }) {
  const { heading, fontSize } = layoutTitle(title);

  return (
    <div
      style={{
        ...size,
        display: "flex",
        backgroundColor: "white",
        backgroundImage: "radial-gradient(ellipse farthest-side at left top, #cbf3d8 0%, #ecfaf0 21%, white 44%)",
        color: "#14261f",
        fontFamily: "GoogleSansCode, NotoSansSC",
        fontWeight: 500,
        overflow: "hidden"
      }}>
      <img
        alt=""
        src={background}
        width={1920}
        height={408}
        style={{ position: "absolute", left: -205, top: 302, clipPath: leaves }}/>
      <div style={{
        position: "absolute",
        right: 0,
        bottom: 0,
        width: 390,
        height: 190,
        backgroundImage: "radial-gradient(ellipse farthest-side at right bottom, rgba(0, 20, 8, 0.72) 40%, transparent 100%)"
      }}/>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          height: 480,
          paddingLeft: 148,
          gap: 90
        }}>
        <img
          src={avatar}
          alt=""
          width={236}
          height={236}
          style={{
            borderRadius: "50%",
            border: "6px solid white",
            boxShadow: "0 8px 32px rgba(19, 60, 40, 0.15)"
          }}/>
        <div style={{ display: "flex", flexDirection: "column", width: 650, gap: 24 }}>
          {label && (
            <div style={{ fontSize: 28, color: siteThemeColor, fontWeight: 700 }}>
              {label}
            </div>
          )}
          <div style={{
            display: "block",
            fontWeight: 700,
            fontSize,
            lineHeight: 1.24,
            letterSpacing: -1,
            whiteSpace: "pre-wrap",
            lineClamp: 3
          }}>
            {heading}
          </div>
          <div style={{ display: "flex", gap: 32, fontSize: 30, color: "#496258" }}>
            {Array.isArray(subtitle) ? subtitle.map((item) => <span key={item}>{item}</span>) : subtitle}
          </div>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          right: 52,
          bottom: 40,
          color: "white",
          fontSize: 34,
          fontWeight: 700,
          textShadow: "0 2px 12px rgba(0, 0, 0, 0.8)"
        }}>
        {new URL(siteUrl).hostname}
      </div>
    </div>
  );
}

export async function generateOgImage(props: OgCardProps) {
  const [background, { default: fonts }] = await Promise.all([getBanner(), import("virtual:og-fonts")]);
  return new ImageResponse(<OgCard {...props} background={background}/>, { ...size, fonts });
}
