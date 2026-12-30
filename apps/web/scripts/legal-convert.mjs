// 담당 E · 제출본이 바뀌면 저장소 루트에서 아래 순서로 실행해요.
// node apps/web/scripts/legal-convert.mjs
// node node_modules/prettier/bin/prettier.cjs --write apps/web/src/features/legal/content/{terms,privacy}.ts
// PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=error pnpm --filter @gilnyang/web test
// 두 원문을 모두 해석한 뒤에만 TS 파일을 덮어써요. 빌드·런타임에서는 실행하지 않아요.
import { readFileSync, writeFileSync } from 'node:fs';
import { URL } from 'node:url';

const source = new URL('../../../docs/legal/submission/', import.meta.url);
const output = new URL('../src/features/legal/content/', import.meta.url);

function fail(line, message) {
  throw new Error(`${line.path}:${line.number} ${message}`);
}

// 제출본에서 사용하는 강조와 인라인 코드만 허용해요. 일반 문자열의 공백은 유지해요.
function inline(text, line) {
  const parts = [];
  for (const part of text.split(/(\*\*[^*]+\*\*|`[^`]+`)/u)) {
    if (part === '') continue;
    if (/^\*\*[^*]+\*\*$/u.test(part)) parts.push({ type: 'strong', text: part.slice(2, -2) });
    else if (/^`[^`]+`$/u.test(part)) parts.push({ type: 'code', text: part.slice(1, -1) });
    else {
      if (/[*`<>]|\]\(|~~/u.test(part)) fail(line, '지원하지 않는 인라인 문법');
      parts.push(part);
    }
  }
  return parts;
}

function sectionId(name, heading, line) {
  if (name === 'terms') {
    if (heading === '부칙') return 'terms-addendum';
    const chapter = /^제(\d+)장 /u.exec(heading);
    if (chapter) return 'terms-chapter-' + chapter[1];
    const article = /^제(\d+)조(?:의(\d+))? /u.exec(heading);
    if (article) return 'terms-article-' + article.slice(1).filter(Boolean).join('-');
  } else {
    const section = /^(\d+)\.(\d+)? /u.exec(heading);
    if (section) return 'privacy-section-' + section.slice(1).filter(Boolean).join('-');
  }
  fail(line, '제목에서 앵커를 만들 수 없어요.');
}

function parseDate(line) {
  const match = /^시행일: ((\d{4})년 (\d{1,2})월 (\d{1,2})일)$/u.exec(line.text);
  if (!match) fail(line, '시행일 형식 확인 필요');
  const [, effectiveDateText, year, month, day] = match;
  const effectiveDate = [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-');
  return { effectiveDate, effectiveDateText };
}

const itemMarker = /^(?:(\d+)\.|-) /u;

function convert(name) {
  const path = name + '.md';
  const lines = readFileSync(new URL(path, source), 'utf8')
    .split(/\r?\n/u)
    .map((raw, index) => ({
      path,
      number: index + 1,
      indent: raw.length - raw.trimStart().length,
      text: raw.trimStart(),
    }))
    .filter((line) => line.text !== '');

  const [title, date] = lines;
  if (!title.text.startsWith('# ')) fail(title, '문서 제목 확인 필요');
  let position = 2;

  function table(indent) {
    const rows = [];
    while (lines[position]?.indent === indent && lines[position].text.startsWith('|')) {
      const line = lines[position++];
      if (!line.text.endsWith('|')) fail(line, '표의 마지막 구분 기호 누락');
      const cells = line.text
        .slice(1, -1)
        .split('|')
        .map((cell) => cell.trim());
      if (rows.length && cells.length !== rows[0].length) fail(line, '표의 열 개수 불일치');
      if (rows.length === 1 && cells.some((cell) => !/^-+$/u.test(cell))) {
        fail(line, '표 머리글 구분선 확인 필요');
      }
      rows.push(cells.map((cell) => inline(cell, line)));
    }
    if (rows.length < 3) fail(lines[position - 1], '표 머리글 또는 행 누락');
    return { type: 'table', headers: rows[0], rows: rows.slice(2) };
  }

  function list(indent, first) {
    const ordered = first[1] !== undefined;
    const start = Number(first[1] ?? 1);
    const items = [];
    while (lines[position]?.indent === indent) {
      const line = lines[position];
      const marker = itemMarker.exec(line.text);
      if (!marker || ordered !== (marker[1] !== undefined)) break;
      if (ordered && Number(marker[1]) !== start + items.length) fail(line, '목록 번호 불연속');
      position++;
      // 목록 안의 설명 문단, 하위 목록과 표는 같은 항목 아래에 순서대로 둬요.
      const paragraph = {
        type: 'paragraph',
        content: inline(line.text.slice(marker[0].length), line),
      };
      items.push({ blocks: [paragraph, ...blocks(indent + marker[0].length)] });
    }
    return { type: 'list', ordered, ...(start !== 1 && { start }), items };
  }

  function blocks(indent) {
    const result = [];
    while (position < lines.length) {
      const line = lines[position];
      if (line.indent < indent || /^#{2,3} /u.test(line.text)) break;
      if (line.indent !== indent) fail(line, '예상하지 않은 들여쓰기');
      const marker = itemMarker.exec(line.text);
      if (marker) result.push(list(indent, marker));
      else if (line.text.startsWith('|')) result.push(table(indent));
      else {
        if (/^(?:#|>|[-+*] |---|\d+\) )/u.test(line.text)) fail(line, '지원하지 않는 블록');
        result.push({ type: 'paragraph', content: inline(line.text, line) });
        position++;
      }
    }
    return result;
  }

  const introduction = blocks(0);
  const sections = [];
  const ids = new Set();
  while (position < lines.length) {
    const line = lines[position++];
    const match = /^(##|###) (.+)$/u.exec(line.text);
    if (!match || line.indent) fail(line, '제목 단계 확인 필요');
    const [, level, heading] = match;
    const id = sectionId(name, heading, line);
    if (ids.has(id)) fail(line, '앵커 중복 ' + id);
    ids.add(id);
    const section = { id, heading, blocks: blocks(0) };
    if (level === '##') sections.push(section);
    else {
      const parent = sections.at(-1);
      if (!parent) fail(line, '상위 제목 누락');
      parent.subsections ??= [];
      parent.subsections.push(section);
    }
  }
  return { title: title.text.slice(2), ...parseDate(date), introduction, sections };
}

const documents = ['terms', 'privacy'].map((name) => [name, convert(name)]);
for (const [name, document] of documents) {
  const file = `// 담당 E · docs/legal/submission/${name}.md에서 생성. 원문 변경 후 apps/web/scripts/legal-convert.mjs 실행.
import type { LegalDocument } from '../components/LegalPage';

export const ${name}Document: LegalDocument = ${JSON.stringify(document, null, 2)};
`;
  writeFileSync(new URL(name + '.ts', output), file);
}
