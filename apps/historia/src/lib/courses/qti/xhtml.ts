/**
 * The rich text of a question (its case and its explanation) as the XHTML a
 * QTI 3.0 item holds. Only what the question's editors allow comes through:
 * paragraphs, bold, italic, underline, links, lists, line breaks and the
 * question's own picture block. Anything else keeps its text and loses its
 * markup, so nothing the author wrote is dropped and nothing that QTI does not
 * know is written.
 */

/** A Lexical node, loosely: the converter checks each field it reads. */
export type LexicalNode = {
  type?: string;
  children?: LexicalNode[];
  text?: string;
  format?: number | string;
  tag?: string;
  listType?: string;
  fields?: Record<string, unknown>;
  [key: string]: unknown;
};

export type RichTextValue = { root?: LexicalNode | null } | null | undefined;

export type XhtmlContext = {
  /** The website's origin, to make links and pictures absolute. */
  origin: string;
  /** Href of an internal link, relative to the site; null to keep only its text. */
  internalHref?: (fields: Record<string, unknown>) => string | null;
};

// Lexical's text format bits.
const BOLD = 1;
const ITALIC = 2;
const STRIKETHROUGH = 4;
const UNDERLINE = 8;
const CODE = 16;
const SUBSCRIPT = 32;
const SUPERSCRIPT = 64;

/**
 * Whether XML 1.0 allows the code point: tab, newline, carriage return and
 * everything from space up, except the surrogates on their own and U+FFFE,
 * U+FFFF. Anything else would make the file unreadable.
 */
const xmlAllows = (code: number): boolean =>
  code === 0x9 ||
  code === 0xa ||
  code === 0xd ||
  (code >= 0x20 && code <= 0xd7ff) ||
  (code >= 0xe000 && code <= 0xfffd) ||
  code >= 0x10000;

/** The text without the characters XML 1.0 does not allow. */
const xmlText = (value: string): string => {
  let out = '';
  // `for...of` walks code points, so a proper surrogate pair arrives whole.
  for (const character of value) {
    if (xmlAllows(character.codePointAt(0) ?? 0)) out += character;
  }
  return out;
};

/** Text for an element's content or an attribute's value. */
export const escapeXml = (value: string): string =>
  xmlText(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * An absolute http(s) or mailto URL for a link or a picture, or null for
 * anything else (a `javascript:` link, a malformed one).
 */
export function absoluteUrl(href: unknown, origin: string): string | null {
  if (typeof href !== 'string' || !href.trim()) return null;
  try {
    const url = new URL(href.trim(), origin);
    return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

const formatOf = (node: LexicalNode): number => (typeof node.format === 'number' ? node.format : 0);

function text(node: LexicalNode): string {
  let out = escapeXml(node.text ?? '');
  if (!out) return '';
  const format = formatOf(node);
  if (format & CODE) out = `<code>${out}</code>`;
  if (format & SUBSCRIPT) out = `<sub>${out}</sub>`;
  if (format & SUPERSCRIPT) out = `<sup>${out}</sup>`;
  if (format & STRIKETHROUGH) out = `<span class="line-through">${out}</span>`;
  if (format & UNDERLINE) out = `<span class="underline">${out}</span>`;
  if (format & ITALIC) out = `<em>${out}</em>`;
  if (format & BOLD) out = `<strong>${out}</strong>`;
  return out;
}

type Media = { url?: unknown; width?: unknown; height?: unknown };

const dimension = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : null;

/** The question's picture block: the file, with the block's own description. */
function picture(fields: Record<string, unknown>, context: XhtmlContext): string {
  const media = (fields.media && typeof fields.media === 'object' ? fields.media : {}) as Media;
  const src = absoluteUrl(media.url, context.origin);
  if (!src) return '';
  const alt = typeof fields.alt === 'string' ? fields.alt.trim() : '';
  const width = dimension(media.width);
  const height = dimension(media.height);
  const size = `${width ? ` width="${width}"` : ''}${height ? ` height="${height}"` : ''}`;
  return `<p><img src="${escapeXml(src)}" alt="${escapeXml(alt)}"${size}/></p>`;
}

function link(node: LexicalNode, inner: string, context: XhtmlContext): string {
  const fields = node.fields ?? {};
  const href =
    fields.linkType === 'internal'
      ? (context.internalHref?.(fields) ?? null)
      : (fields.url as string | undefined);
  const url = absoluteUrl(href, context.origin);
  if (!url) return inner;
  return `<a href="${escapeXml(url)}"${fields.newTab ? ' target="_blank"' : ''}>${inner}</a>`;
}

const HEADINGS = new Set(['h2', 'h3', 'h4']);

function node(current: LexicalNode, context: XhtmlContext): string {
  const inner = () => (current.children ?? []).map((child) => node(child, context)).join('');
  switch (current.type) {
    case 'text':
      return text(current);
    case 'linebreak':
      return '<br/>';
    case 'tab':
      return ' ';
    case 'paragraph': {
      const content = inner();
      return content ? `<p>${content}</p>` : '';
    }
    case 'heading': {
      const tag = HEADINGS.has(String(current.tag)) ? String(current.tag) : 'p';
      return `<${tag}>${inner()}</${tag}>`;
    }
    case 'quote':
      return `<blockquote><p>${inner()}</p></blockquote>`;
    case 'list': {
      const tag = current.listType === 'number' || current.tag === 'ol' ? 'ol' : 'ul';
      return `<${tag}>${inner()}</${tag}>`;
    }
    case 'listitem': {
      // A nested list is a list item holding the list, as Lexical stores it.
      return `<li>${inner()}</li>`;
    }
    case 'link':
    case 'autolink':
      return link(current, inner(), context);
    case 'block': {
      const fields = current.fields ?? {};
      return fields.blockType === 'questionPicture' ? picture(fields, context) : '';
    }
    case 'horizontalrule':
      return '<hr/>';
    default:
      // A node QTI has no use for (or one this code does not know): its text only.
      return inner();
  }
}

/** The rich text as XHTML block content, or an empty string when it is empty. */
export function richTextToXhtml(value: RichTextValue, context: XhtmlContext): string {
  const children = value?.root?.children ?? [];
  return children.map((child) => node(child, context)).join('');
}
