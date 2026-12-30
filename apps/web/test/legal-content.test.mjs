// 담당 E · 변환기와 독립적으로 TS 데이터에서 제출본 구조를 역으로 복원해 대조해요.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { URL } from 'node:url';
import { privacyDocument } from '../src/features/legal/content/privacy.ts';
import { termsDocument } from '../src/features/legal/content/terms.ts';

// 표의 열 정렬용 여백과 구분선 길이만 무시해요. 그 외 들여쓰기와 문장 안 공백은 그대로 비교해요.
function sourceLines(markdown) {
  return markdown.split(/\r?\n/u).flatMap((line, index) => {
    if (line === '') return [];
    const table = /^( *)\|(.*)\|$/u.exec(line);
    const text = table
      ? table[1] +
        '|' +
        table[2]
          .split('|')
          .map((cell) => cell.trim().replace(/^-{3,}$/u, '---'))
          .join('|') +
        '|'
      : line;
    return [{ text, number: index + 1 }];
  });
}

function inspectDocument(document) {
  const lines = ['# ' + document.title, '시행일: ' + document.effectiveDateText];
  const anchors = [];
  const strong = [];
  const code = [];
  const tables = [];

  function text(content) {
    return content
      .map((part) => {
        if (typeof part === 'string') {
          assert.doesNotMatch(part, /\*\*|`/u, '본문에 변환되지 않은 인라인 문법이 있어요.');
          return part;
        }
        if (part.type === 'strong') {
          strong.push(part.text);
          return '**' + part.text + '**';
        }
        assert.equal(part.type, 'code');
        code.push(part.text);
        return '`' + part.text + '`';
      })
      .join('');
  }

  function blocks(entries, indent = '') {
    for (const block of entries) {
      if (block.type === 'paragraph') {
        lines.push(indent + text(block.content));
      } else if (block.type === 'table') {
        const row = (cells) => indent + '|' + cells.join('|') + '|';
        const width = block.headers.length;
        tables.push({ width, cells: (block.rows.length + 1) * width });
        lines.push(row(block.headers.map(text)), row(Array(width).fill('---')));
        for (const cells of block.rows) {
          assert.equal(cells.length, width, '표 머리글과 행의 열 개수가 달라요.');
          lines.push(row(cells.map(text)));
        }
      } else {
        assert.equal(block.type, 'list');
        assert.ok(block.items.length > 0);
        for (const [i, item] of block.items.entries()) {
          const prefix = block.ordered ? i + (block.start ?? 1) + '. ' : '- ';
          const [first, ...rest] = item.blocks;
          assert.equal(first.type, 'paragraph');
          lines.push(indent + prefix + text(first.content));
          blocks(rest, indent + ' '.repeat(prefix.length));
        }
      }
    }
  }

  function section(entry, depth) {
    assert.ok(depth <= 3);
    anchors.push(entry.id);
    lines.push('#'.repeat(depth) + ' ' + entry.heading);
    blocks(entry.blocks);
    for (const child of entry.subsections ?? []) section(child, depth + 1);
  }

  blocks(document.introduction ?? []);
  for (const entry of document.sections) section(entry, 2);
  return { lines, anchors, strong, code, tables };
}

for (const [name, document] of [
  ['terms', termsDocument],
  ['privacy', privacyDocument],
]) {
  const url = new URL(`../../../docs/legal/submission/${name}.md`, import.meta.url);
  const markdown = readFileSync(url, 'utf8');
  const source = sourceLines(markdown);
  const actual = inspectDocument(document);

  test(name + ' · 제목, 문장, 목록 계층과 표 전체가 제출본 순서와 일치한다', () => {
    for (const [i, line] of source.entries()) {
      assert.equal(
        actual.lines[i],
        line.text,
        `${name}.md:${line.number}\n원문 ${line.text}\n데이터 ${actual.lines[i] ?? '(누락)'}`,
      );
    }
    assert.equal(actual.lines.length, source.length, '원문에 없는 내용이 추가되었어요.');
  });

  test(name + ' · 본문과 표의 강조 및 인라인 코드가 그대로 유지된다', () => {
    assert.deepEqual(
      actual.strong,
      Array.from(markdown.matchAll(/\*\*(.*?)\*\*/gu), (m) => m[1]),
    );
    assert.deepEqual(
      actual.code,
      Array.from(markdown.matchAll(/`([^`]+)`/gu), (m) => m[1]),
    );
  });

  test(name + ' · 표 수와 머리글을 포함한 셀 수가 일치한다', () => {
    const rows = source.filter(({ text }) => text.trimStart().startsWith('|'));
    const dividers = rows.filter(({ text }) => text.trimStart().startsWith('|---|'));
    const cells = (rows) => rows.reduce((sum, { text }) => sum + text.split('|').length - 2, 0);
    assert.equal(actual.tables.length, dividers.length);
    assert.equal(
      actual.tables.reduce((sum, table) => sum + table.cells, 0),
      cells(rows) - cells(dividers),
    );
  });

  test(name + ' · 시행일 표기와 ISO 날짜가 일치하고 앵커가 고유하다', () => {
    const [year, month, day] = document.effectiveDate.split('-');
    assert.match(document.effectiveDate, /^\d{4}-\d{2}-\d{2}$/u);
    assert.equal(document.effectiveDateText, `${year}년 ${Number(month)}월 ${Number(day)}일`);
    assert.equal(new Set(actual.anchors).size, actual.anchors.length);
    for (const id of actual.anchors) {
      assert.ok(id.startsWith(name + '-'));
      assert.match(id, /^[a-z]+-[a-z]+(?:-\d+)*$/u);
    }
  });
}
