// 담당 E · MY24 이용약관, MY25 개인정보 처리방침 (05 §6.6)
// 정적 Server Component. 상위 (app)/layout.tsx가 AppLayout을 적용해요.
import * as styles from './LegalPage.css';

export type LegalInline = string | { type: 'strong' | 'code'; text: string };
export type LegalText = readonly LegalInline[];

export interface LegalParagraphBlock {
  type: 'paragraph';
  content: LegalText;
}

export interface LegalListBlock {
  type: 'list';
  ordered: boolean;
  start?: number;
  items: readonly { blocks: readonly LegalBlock[] }[];
}

export interface LegalTableBlock {
  type: 'table';
  headers: readonly LegalText[];
  rows: readonly (readonly LegalText[])[];
}

export type LegalBlock = LegalParagraphBlock | LegalListBlock | LegalTableBlock;

export interface LegalSection {
  id: string;
  heading: string;
  blocks: readonly LegalBlock[];
  subsections?: readonly LegalSection[];
}

export type LegalEffectiveDate = `${number}-${number}-${number}`;

export interface LegalDocument {
  title: string;
  effectiveDate: LegalEffectiveDate;
  effectiveDateText: string;
  introduction?: readonly LegalBlock[];
  sections: readonly LegalSection[];
}

export interface LegalPageProps {
  document: LegalDocument;
}

function textKey(content: LegalText): string {
  return content.map((part) => (typeof part === 'string' ? part : part.text)).join('');
}

function blockKey(block: LegalBlock): string {
  if (block.type === 'paragraph') return textKey(block.content);
  if (block.type === 'table') return block.headers.map(textKey).join('|');
  return blockKey(block.items[0].blocks[0]);
}

function InlineText({ content }: { content: LegalText }) {
  return content.map((part) => {
    if (typeof part === 'string') return part;
    return part.type === 'strong' ? (
      <strong key={part.text} className={styles.emphasis}>
        {part.text}
      </strong>
    ) : (
      <code key={part.text}>{part.text}</code>
    );
  });
}

function LegalTable({ table, headingId }: { table: LegalTableBlock; headingId: string }) {
  return (
    <div className={styles.tableScroll} role="region" aria-labelledby={headingId} tabIndex={0}>
      <table className={styles.table} aria-labelledby={headingId}>
        <thead>
          <tr>
            {table.headers.map((header) => (
              <th key={textKey(header)} scope="col" className={styles.columnHeading}>
                <InlineText content={header} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={textKey(row[0])}>
              {row.map((cell, column) => (
                <td key={textKey(table.headers[column])} className={styles.cell}>
                  <InlineText content={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LegalBlocks({ blocks, headingId }: { blocks: readonly LegalBlock[]; headingId: string }) {
  return blocks.map((block) => {
    if (block.type === 'paragraph') {
      return (
        <p className={styles.paragraph} key={blockKey(block)}>
          <InlineText content={block.content} />
        </p>
      );
    }
    if (block.type === 'table') {
      return <LegalTable key={blockKey(block)} table={block} headingId={headingId} />;
    }

    const ListTag = block.ordered ? 'ol' : 'ul';
    return (
      <ListTag
        key={blockKey(block)}
        start={block.start}
        className={block.ordered ? styles.orderedList : styles.unorderedList}
      >
        {block.items.map((item) => (
          <li key={blockKey(item.blocks[0])} className={styles.listItem}>
            <LegalBlocks blocks={item.blocks} headingId={headingId} />
          </li>
        ))}
      </ListTag>
    );
  });
}

function DocumentSection({ section, nested = false }: { section: LegalSection; nested?: boolean }) {
  const Heading = nested ? 'h3' : 'h2';
  return (
    <section className={styles.section} aria-labelledby={section.id}>
      <Heading id={section.id} className={nested ? styles.subheading : styles.sectionHeading}>
        {section.heading}
      </Heading>
      <LegalBlocks blocks={section.blocks} headingId={section.id} />
      {section.subsections?.map((child) => (
        <DocumentSection key={child.id} section={child} nested />
      ))}
    </section>
  );
}

export function LegalPage({ document }: LegalPageProps) {
  const { title, effectiveDate, effectiveDateText, introduction, sections } = document;
  return (
    <article className={styles.root}>
      <header className={styles.header}>
        <h1 id="legal-title" className={styles.title}>
          {title}
        </h1>
        <p className={styles.effectiveDate}>
          시행일: <time dateTime={effectiveDate}>{effectiveDateText}</time>
        </p>
      </header>
      {introduction && <LegalBlocks blocks={introduction} headingId="legal-title" />}
      {sections.map((section) => (
        <DocumentSection key={section.id} section={section} />
      ))}
    </article>
  );
}

// 운영 빌드에서 본문 공개 전(publish.ts)에 보여 주는 안내. 본문 데이터는 그리지 않는다.
export function LegalPreparingPage({ title }: { title: string }) {
  return (
    <article className={styles.root}>
      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
      </header>
      <p className={styles.paragraph}>
        내용을 준비하고 있어요. 서비스 시작 전에 이 페이지에 게시할게요.
      </p>
    </article>
  );
}
