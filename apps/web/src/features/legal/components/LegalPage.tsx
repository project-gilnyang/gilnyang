// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 화면 조합
// 📍 이 파일: apps/web/src/features/legal/components/LegalPage.tsx
// 🔨 상태: 문구와 무관한 틀만 구현. 제목·시행일·조항 배열을 받아 그리는 정적 컴포넌트.
// 🔗 협력 및 연결 — LegalPage.css.ts, content/terms.ts, content/privacy.ts, app/(app)/terms·privacy/page.tsx
// 📚 근거 — 05 §6.6(고정 웹 페이지, 로그인 없이 열람), 07 §4.10.
//
// MY24 이용약관 · MY25 개인정보 처리방침. 본문 문구는 법률 검토 후 content/*.ts에 넣는다.
// AppLayout은 app/(app)/layout.tsx가 이미 적용하므로 여기서 다시 감싸지 않는다.
// 상태·이벤트가 없어 Server Component로 그린다.
import * as styles from './LegalPage.css';

/** 조항 안의 문단 하나입니다. */
export interface LegalParagraphBlock {
  type: 'paragraph';
  text: string;
}

/** 조항 안의 목록 하나입니다. ordered가 true면 번호 목록으로 그립니다. */
export interface LegalListBlock {
  type: 'list';
  ordered?: boolean;
  items: readonly string[];
}

export type LegalBlock = LegalParagraphBlock | LegalListBlock;

/** 조항 하나입니다. id는 문서 안에서 겹치지 않아야 하며 제목의 앵커로 씁니다. */
export interface LegalSection {
  id: string;
  heading: string;
  blocks: readonly LegalBlock[];
}

/** 시행일 형식 `YYYY-MM-DD`(KST 날짜)입니다. */
export type LegalEffectiveDate = `${number}-${number}-${number}`;

/** 약관 문서 하나입니다. 시행일이 없으면 화면에 표시하지 않습니다. */
export interface LegalDocument {
  title: string;
  effectiveDate?: LegalEffectiveDate;
  sections: readonly LegalSection[];
}

export interface LegalPageProps {
  document: LegalDocument;
}

// 문구 자체를 key로 쓴다. 같은 조항 안에 똑같은 문단 · 목록 항목을 두지 않는다.
function blockKey(block: LegalBlock): string {
  return block.type === 'paragraph' ? block.text : block.items.join('\n');
}

function LegalBlockView({ block }: { block: LegalBlock }) {
  if (block.type === 'paragraph') {
    return <p className={styles.paragraph}>{block.text}</p>;
  }

  const ListTag = block.ordered ? 'ol' : 'ul';
  return (
    <ListTag className={block.ordered ? styles.orderedList : styles.unorderedList}>
      {block.items.map((item) => (
        <li key={item} className={styles.listItem}>
          {item}
        </li>
      ))}
    </ListTag>
  );
}

/**
 * 이용약관 · 개인정보 처리방침 공통 화면입니다.
 *
 * @example
 * ```tsx
 * import { LegalPage, termsDocument } from '@/features/legal';
 *
 * export default function Page() {
 *   return <LegalPage document={termsDocument} />;
 * }
 * ```
 */
export function LegalPage({ document }: LegalPageProps) {
  const { title, effectiveDate, sections } = document;

  return (
    <article className={styles.root}>
      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        {effectiveDate && (
          <p className={styles.effectiveDate}>
            시행일 <time dateTime={effectiveDate}>{effectiveDate.replaceAll('-', '.')}</time>
          </p>
        )}
      </header>
      {sections.map((section) => (
        <section key={section.id} className={styles.section} aria-labelledby={section.id}>
          <h2 id={section.id} className={styles.sectionHeading}>
            {section.heading}
          </h2>
          {section.blocks.map((block) => (
            <LegalBlockView key={blockKey(block)} block={block} />
          ))}
        </section>
      ))}
    </article>
  );
}
