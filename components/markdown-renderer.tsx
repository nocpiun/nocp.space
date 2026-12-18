import { useId } from "react";
import { siteUrl } from "@nocp/shared";
import * as MarkdownJSX from "markdown-to-jsx";
import { RuleType } from "markdown-to-jsx";
import { CodeBlock } from "./code-block";
import { ArticleImage } from "./article-image";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "./ui/table";
import { ErrorCallout, InfoCallout, TipCallout, WarningCallout } from "./ui/callout";

export function transformOutsideCode(content: string, transform: (text: string) => string) {
  const codePatterns = [
    // Fences may contain shorter fences and remain open until the end of the document.
    /^(?: {0,3}> ?)* {0,3}((`|~)\2{2,})[^\r\n]*(?:\r?\n|$)[\s\S]*?(?:^(?: {0,3}> ?)* {0,3}\1\2*[ \t]*\r?$|(?![\s\S]))/gm,
    // Inline code may span soft line breaks, but not blank lines.
    /(?<![\\`])(?:\\\\)*(`+)(?!`)(?:[^\r\n]|\r?\n(?![ \t]*\r?\n))*?(?<!`)\1(?!`)/g,
    // Indented code starts at the beginning of the document or after a blank line.
    /(?:^|\r?\n[ \t]*\r?\n)(?:(?: {4}|\t)[^\r\n]*(?:\r?\n|$))+/g,
  ];

  let result = "";
  let position = 0;

  while(position < content.length) {
    let nextCode: RegExpExecArray | null = null;

    for(const pattern of codePatterns) {
      pattern.lastIndex = position;
      const match = pattern.exec(content);
      if(match && (!nextCode || match.index < nextCode.index)) {
        nextCode = match;
      }
    }

    if(!nextCode) break;

    result += transform(content.slice(position, nextCode.index)) + nextCode[0];
    position = nextCode.index + nextCode[0].length;
  }

  return result + transform(content.slice(position));
}

function escapeMarkdownInHtml(content: string) {
  // Preserve comments and Markdown punctuation inside tags. Raw HTML parsing stays disabled separately.
  const tags = /<!--[\s\S]*?-->|<\/?[a-zA-Z][\w:-]*(?:\s(?:[^"'<>]|"[^"]*"|'[^']*')*)?\/?>/g;

  return content.replace(tags, (tag) => tag.replace(/[<\\*&_~=\[\]]/g, "\\$&"));
}

function UntrustedLink({ href, children }: React.ComponentProps<"a">) {
  if(!href || href.startsWith("//") || /[\s\\]/.test(href)) {
    return <>{children}</>;
  }

  let url: URL;

  try {
    url = new URL(href, siteUrl);
  } catch {
    return <>{children}</>;
  }

  if(
    (url.protocol !== "https:" && url.protocol !== "http:")
    || url.username
    || url.password
  ) {
    return <>{children}</>;
  }

  return <a href={href} target="_blank" rel="ugc nofollow noopener noreferrer">{children}</a>;
}

export function MarkdownRenderer({ wrapper, children, untrustedSource }: {
  wrapper?: boolean
  children: string
  untrustedSource: boolean
}) {
  const id = useId();
  const content = untrustedSource && children.includes("<")
    ? transformOutsideCode(children, escapeMarkdownInHtml)
    : children;

  return (
    <MarkdownJSX.default options={{
      wrapper: wrapper ? "article" : undefined,
      disableParsingRawHTML: untrustedSource,
      disableAutoLink: untrustedSource,
      slugify: untrustedSource ? (text, slugify) => `user-content-${id}-${slugify(text)}` : undefined,
      overrides: {
        ...(
          untrustedSource
          ? {
            a: UntrustedLink,
            img: ({ alt }) => <>{alt || "[图片]"}</>
          }
          : {
            pre: CodeBlock,
            img: ArticleImage,
            boxed: ({ children }) => (
              <span className="boxed">{children}</span>
            )
          }
        ),
        table: Table,
        thead: TableHeader,
        tbody: TableBody,
        th: TableHead,
        tr: TableRow,
        td: TableCell
      },
      renderRule(next, node, renderChildren, state) {
        if(untrustedSource && node.type === RuleType.codeBlock) {
          // Ignore fence attributes and opt out of highlightAll on the same page.
          return <pre key={state.key}><code className="nohighlight">{node.text}</code></pre>;
        }

        if(node.type === RuleType.blockQuote && node.alert) {
          switch(node.alert.toLowerCase()) {
            case "info": return <InfoCallout key={state.key}>{renderChildren(node.children, state)}</InfoCallout>;
            case "tip": return <TipCallout key={state.key}>{renderChildren(node.children, state)}</TipCallout>;
            case "warning": return <WarningCallout key={state.key}>{renderChildren(node.children, state)}</WarningCallout>;
            case "error": return <ErrorCallout key={state.key}>{renderChildren(node.children, state)}</ErrorCallout>;
          }
        }
        return next();
      }
    }}>
      {content}
    </MarkdownJSX.default>
  );
}
