interface CodeRange {
  start: number
  end?: number
}

function readFence(line: string) {
  let start = 0;

  // Consume each blockquote prefix once, including its optional space.
  while(start < line.length) {
    const indent = start;
    while(start - indent < 3 && line[start] === " ") {
      start++;
    }

    if(line[start] !== ">") break;
    start++;
    if(line[start] === " ") start++;
  }

  const marker = line[start];
  if(marker !== "`" && marker !== "~") return;

  let end = start;
  while(line[end] === marker) {
    end++;
  }
  if(end - start < 3) return;

  return {
    delimiter: line.slice(start, end),
    canClose: /^[ \t]*$/.test(line.slice(end))
  };
}

function findCodeRanges(content: string) {
  const ranges: CodeRange[] = [];
  const backticks = new Map<number, CodeRange>();
  let fence = "";
  let canIndent = true;

  for(const match of content.matchAll(/([^\r\n]*)(?:\r\n?|\n|$)/g)) {
    const [raw, line] = match;
    const start = match.index;
    const marker = readFence(line);
    const indented = canIndent && /^(?: {4}|\t)/.test(line);

    if(fence || marker || indented) {
      if(!fence) {
        fence = marker?.delimiter ?? "";
      } else if(marker?.canClose && marker.delimiter.startsWith(fence)) {
        fence = "";
      }

      ranges.push({ start, end: start + raw.length });
      backticks.clear();
      // An indented block can continue or start right after a closing fence.
      canIndent = !fence;
      continue;
    }

    // Blank lines and Setext heading underlines end the previous block.
    if(/^[ \t]*$/.test(line) || /^ {0,3}(?:={3,}|-{3,})[ \t]*$/.test(line)) {
      backticks.clear();
      canIndent = true;
      continue;
    }

    // ATX headings may contain inline code, but spans cannot cross a heading.
    const heading = /^ {0,3}#/.test(line);
    canIndent = heading;
    if(heading) backticks.clear();

    // Pair equal-length runs in one pass, even when the first opener has no match.
    for(const run of line.matchAll(/`+/g)) {
      const length = run[0].length;
      const position = start + run.index;
      const previous = backticks.get(length);
      if(previous) previous.end = position + length;

      // Backslashes only escape opening delimiters outside a code span.
      let before = run.index;
      while(line[before - 1] === "\\") {
        before--;
      }

      if((run.index - before) % 2 === 1) {
        backticks.delete(length);
        continue;
      }

      const opening = { start: position };
      backticks.set(length, opening);
      ranges.push(opening);
    }

    if(heading) backticks.clear();
  }

  return ranges;
}

export function transformOutsideCode(content: string, transform: (text: string) => string) {
  const parts: string[] = [];
  let position = 0;

  for(const { start, end } of findCodeRanges(content)) {
    // Ignore unmatched runs and any delimiters inside an earlier code span.
    if(end === undefined || start < position) continue;

    if(start > position) parts.push(transform(content.slice(position, start)));
    parts.push(content.slice(start, end));
    position = end;
  }

  if(position < content.length) parts.push(transform(content.slice(position)));
  return parts.join("");
}
