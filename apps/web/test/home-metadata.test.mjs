import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { URL } from 'node:url';
import ts from 'typescript';

// Next의 폰트·지도 모듈을 실행하지 않고 TSX에서 정적 메타데이터 선언만 검사한다.
function declarations(path) {
  const source = readFileSync(new URL('../src/app/' + path, import.meta.url), 'utf8');
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  return Object.fromEntries(
    file.statements
      .filter(ts.isVariableStatement)
      .flatMap((statement) => statement.declarationList.declarations)
      .map((item) => [item.name.getText(), item.initializer]),
  );
}

function fields(object) {
  return Object.fromEntries(
    object.properties.map((field) => [field.name.getText(), field.initializer ?? field.name]),
  );
}

const description =
  '길에서 만난 고양이를 사진으로 기록해 나만의 도감 카드를 만들고, 동네 밥자리와 급식 SOS로 이웃과 함께 돌보는 서비스예요.';

test('루트에는 공통 설명과 앱 이름만 두고 홈 공유 설정을 상속시키지 않는다', () => {
  const root = fields(declarations('layout.tsx').metadata);
  assert.equal(root.description.text, description);
  assert.equal(root.applicationName.text, '길냥');
  assert.equal(root.title.text, '길냥');
  assert.equal(root.openGraph, undefined);
  assert.equal(root.twitter, undefined);
});

test('홈과 Open Graph·Twitter는 같은 설명을 사용한다', () => {
  const page = declarations('(app)/(tabs)/page.tsx');
  const home = fields(page.metadata);
  const og = fields(home.openGraph);
  const twitter = fields(home.twitter);
  assert.equal(page.description.text, description);
  for (const section of [home, og, twitter]) {
    assert.equal(section.description.getText(), 'description');
  }
  assert.equal(og.type.text, 'website');
  assert.equal(og.siteName.text, '길냥');
  assert.equal(og.locale.text, 'ko_KR');
  assert.equal(og.url.text, '/');
  assert.equal(og.title.text, '길냥');
  assert.equal(twitter.card.text, 'summary_large_image');
  assert.equal(twitter.title.text, '길냥');
});
