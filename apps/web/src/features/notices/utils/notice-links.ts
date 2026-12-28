export interface NoticePart {
  value: string;
  link: boolean;
  offset: number;
}

// 문장 끝의 닫는 괄호 중 주소 안에서 짝이 맞는 것은 남긴다.
function address(candidate: string) {
  const brackets: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  const counts: Record<string, number> = {};
  for (const c of candidate) counts[c] = (counts[c] ?? 0) + 1;
  let end = candidate.length;
  while (end) {
    const c = candidate[end - 1];
    const open = brackets[c];
    if (!/[.,!?:;…。，！？]/u.test(c) && !(open && counts[c] > (counts[open] ?? 0))) break;
    counts[c]--;
    end--;
  }
  return candidate.slice(0, end);
}

export function noticeParts(text: string): NoticePart[] {
  const parts: NoticePart[] = [];
  let start = 0;
  for (const match of text.matchAll(/(?<![\w+.-])https?:\/\/[^\s<>"'“”‘’\\]+/giu)) {
    const value = address(match[0]);
    if (!URL.canParse(value)) continue;
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) continue;
    if (start < match.index)
      parts.push({ value: text.slice(start, match.index), offset: start, link: false });
    parts.push({ value, offset: match.index, link: true });
    start = match.index + value.length;
  }
  if (start < text.length) parts.push({ value: text.slice(start), offset: start, link: false });
  return parts;
}
