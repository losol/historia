import { type NavSection, navSections } from '@/components/Nav/links';
import type { FooterTextBlock, Website } from '@/payload-types';

type ColumnBlock = NonNullable<
  NonNullable<NonNullable<Website['siteSettings']>['footer']>['navigation']
>[number];

export type FooterColumn =
  | { kind: 'links'; key: string; section: NavSection }
  | { kind: 'text'; key: string; title: string | null; text: FooterTextBlock['text'] }
  | { kind: 'publisher'; key: string };

/** Whether a rich text holds anything but empty paragraphs. */
function hasText(text: FooterTextBlock['text'] | null | undefined): boolean {
  const visit = (nodes: unknown[]): boolean =>
    nodes.some((node) => {
      if (!node || typeof node !== 'object') return false;
      const { text: value, children } = node as { text?: unknown; children?: unknown };
      if (typeof value === 'string' && value.trim()) return true;
      return Array.isArray(children) && visit(children);
    });
  return Boolean(text?.root?.children && visit(text.root.children));
}

/**
 * The footer's columns in the editor's order, with links resolved for the
 * locale. A column with nothing to show is left out: links that all lead
 * nowhere, or a text without words in this language.
 */
export function footerColumns(
  blocks: ColumnBlock[] | null | undefined,
  locale: string,
): FooterColumn[] {
  return (blocks ?? []).flatMap((block, index): FooterColumn[] => {
    const key = block.id || String(index);
    if (block.blockType === 'nav') {
      const [section] = navSections([{ ...block, id: key }], locale);
      return section && section.items.length > 0 ? [{ kind: 'links', key, section }] : [];
    }
    if (block.blockType === 'footerText') {
      if (!hasText(block.text)) return [];
      return [{ kind: 'text', key, title: block.title?.trim() || null, text: block.text }];
    }
    return [{ kind: 'publisher', key }];
  });
}
