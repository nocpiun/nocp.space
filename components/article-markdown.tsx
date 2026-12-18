"use client";

import { useEffect } from "react";
import hljs from "highlight.js";
import hljsAbc from "highlightjs-abc";
import "katex";
import "katex/contrib/mhchem";
import katex from "katex";
import bash from "@/lib/hljs/bash";
import { transformOutsideCode } from "@/lib/markdown";
import { MarkdownRenderer } from "./markdown-renderer";

function renderFormulas(content: string) {
  // Keep escaped dollars and prices as text; only display math may span lines.
  const formulaPattern = /\\[\s\S]|\$\$((?:\\[\s\S]|[^\\$])+?)\$\$|(?<!\$)\$(?![$\s])((?:\\[^\r\n]|[^\\$\r\n])+?)(?<!\s)\$(?![$\d])/g;

  return content.replace(formulaPattern, (match, blockFormula: string | undefined, inlineFormula: string | undefined) => {
    const formula = blockFormula ?? inlineFormula;
    if(formula === undefined) return match;

    try {
      return katex.renderToString(formula, {
        displayMode: blockFormula !== undefined,
        output: "html",
        strict: "ignore"
      });
    } catch {
      return match;
    }
  });
}

export function ArticleMarkdown({ wrapper, children, enableKatex = true }: {
  wrapper?: boolean
  children: string
  enableKatex?: boolean
}) {
  useEffect(() => {
    hljs.unregisterLanguage("bash");
    hljs.unregisterLanguage("cmd");
    hljs.registerLanguage("bash", () => bash);
    hljs.registerLanguage("cmd", () => bash);
    hljs.registerLanguage("abc", hljsAbc);
    hljs.highlightAll();
  }, []);

  return (
    <MarkdownRenderer wrapper={wrapper} untrustedSource={false}>
      {enableKatex ? transformOutsideCode(children, renderFormulas) : children}
    </MarkdownRenderer>
  );
}
