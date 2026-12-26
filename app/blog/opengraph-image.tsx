import { blogDescription, blogName } from "@nocp/shared";
import { generateOgImage } from "@/components/og-card";

export { size, contentType } from "@/components/og-card";
export const alt = blogName;

export default function Image() {
  return generateOgImage({ title: blogName, subtitle: blogDescription });
}
