import { siteDescription, siteName } from "@nocp/shared";
import { generateOgImage } from "@/components/og-card";

export { size, contentType } from "@/components/og-card";
export const alt = siteName;

export default function Image() {
  return generateOgImage({ title: siteName, subtitle: siteDescription });
}
