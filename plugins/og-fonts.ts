import type { Plugin } from "vite";
import type { SheetItem } from "@nocp/shared";
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import matter from "gray-matter";
import subsetFont from "subset-font";
import { blogDescription, blogName, siteDescription, siteName } from "../packages/shared/src/global.ts";

// Only the glyphs used on the cards go into the Worker. Regenerate them with the content.
export function ogFonts(): Plugin {
  const moduleId = "virtual:og-fonts";

  return {
    name: "og-fonts",
    resolveId(id) {
      if(id === moduleId) return "\0"+ moduleId;
    },
    async load(id) {
      if(id !== "\0"+ moduleId) return;

      const read = (path: string) => {
        this.addWatchFile(resolve(path));
        return readFile(path);
      };

      const headings = [siteName, blogName, "吉他谱学习笔记"];
      const subtitles = [siteDescription, blogDescription, "调变调夹品"];
      const sheets: SheetItem[] = JSON.parse((await read("data/sheets/sheets.json")).toString());
      for(const sheet of sheets) {
        headings.push(sheet.name);
        subtitles.push(sheet.author, sheet.tune);
      }

      for(const directory of ["data/posts", "data/notes"]) {
        const files = (await readdir(directory)).filter((name) => name.endsWith(".md"));
        const sources = await Promise.all(files.map((name) => read(`${directory}/${name}`)));
        for(const source of sources) {
          const { data } = matter(source);
          headings.push(data.title);
          subtitles.push(data.author);
        }
      }

      const common = "…"+ Array.from({ length: 95 }, (_, i) => String.fromCharCode(i + 32)).join("");
      const fonts = [];
      for(const name of ["GoogleSansCode", "NotoSansSC"]) {
        const font = await read(`assets/fonts/${name}-VariableFont_wght.ttf`);
        for(const weight of [500, 700]) {
          const characters = common + (weight === 700 ? headings : subtitles).join("");
          const data = await subsetFont(font, characters, { variationAxes: { wght: weight } });
          fonts.push({ name, weight, data: data.toString("base64") });
        }
      }
      return `import { Buffer } from "node:buffer";
        export default ${JSON.stringify(fonts)}.map(font => ({ ...font, data: Buffer.from(font.data, "base64") }));`;
    }
  };
}
