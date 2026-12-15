import { describe, expect, it } from 'vitest';
import { absoluteUrl, escapeXml, type LexicalNode, richTextToXhtml } from './xhtml';

const context = { origin: 'https://example.org' };
const doc = (...children: LexicalNode[]) => ({ root: { type: 'root', children } });
const p = (...children: LexicalNode[]): LexicalNode => ({ type: 'paragraph', children });
const t = (text: string, format = 0): LexicalNode => ({ type: 'text', text, format });

describe('escapeXml', () => {
  it('escapes markup and quotes', () => {
    expect(escapeXml('a < b & "c" > d')).toBe('a &lt; b &amp; &quot;c&quot; &gt; d');
  });

  it('drops characters XML cannot hold and keeps the rest of the text', () => {
    expect(escapeXml('a\u0000b\u0007c￾d\uD800e\tf')).toBe('abcde\tf');
    expect(escapeXml('hjerte 🫀')).toBe('hjerte 🫀');
  });
});

describe('absoluteUrl', () => {
  it('makes a link on the site absolute', () => {
    expect(absoluteUrl('/api/media/file/ecg.png', 'https://example.org')).toBe(
      'https://example.org/api/media/file/ecg.png',
    );
  });

  it('refuses scripts and nonsense', () => {
    expect(absoluteUrl('javascript:alert(1)', 'https://example.org')).toBeNull();
    expect(absoluteUrl('', 'https://example.org')).toBeNull();
    expect(absoluteUrl(42, 'https://example.org')).toBeNull();
  });
});

describe('richTextToXhtml', () => {
  it('writes paragraphs and the formats the editor allows', () => {
    const xhtml = richTextToXhtml(
      doc(p(t('A '), t('bold', 1), t(' and '), t('italic', 2), t(' and '), t('under', 8))),
      context,
    );
    expect(xhtml).toBe(
      '<p>A <strong>bold</strong> and <em>italic</em> and <span class="underline">under</span></p>',
    );
  });

  it('writes lists, nested lists and line breaks', () => {
    const xhtml = richTextToXhtml(
      doc({
        type: 'list',
        listType: 'number',
        tag: 'ol',
        children: [
          { type: 'listitem', children: [t('One'), { type: 'linebreak' }, t('more')] },
          {
            type: 'listitem',
            children: [
              {
                type: 'list',
                listType: 'bullet',
                tag: 'ul',
                children: [{ type: 'listitem', children: [t('Inner')] }],
              },
            ],
          },
        ],
      }),
      context,
    );
    expect(xhtml).toBe('<ol><li>One<br/>more</li><li><ul><li>Inner</li></ul></li></ol>');
  });

  it('links absolutely, and keeps only the text of a link that is not safe', () => {
    const xhtml = richTextToXhtml(
      doc(
        p({ type: 'link', fields: { url: '/no/a', newTab: true }, children: [t('here')] }, t(' '), {
          type: 'link',
          fields: { url: 'javascript:x()' },
          children: [t('there')],
        }),
      ),
      context,
    );
    expect(xhtml).toBe('<p><a href="https://example.org/no/a" target="_blank">here</a> there</p>');
  });

  it('asks for the address of an internal link', () => {
    const xhtml = richTextToXhtml(
      doc(p({ type: 'link', fields: { linkType: 'internal', doc: {} }, children: [t('page')] })),
      { ...context, internalHref: () => '/om' },
    );
    expect(xhtml).toBe('<p><a href="https://example.org/om">page</a></p>');
  });

  it("writes the question's picture with the block's description, not the media title", () => {
    const xhtml = richTextToXhtml(
      doc({
        type: 'block',
        fields: {
          blockType: 'questionPicture',
          alt: 'Rhythm strip, lead II',
          media: { url: '/api/media/file/strip.png', width: 1600, height: 400, title: 'answer' },
        },
      }),
      context,
    );
    expect(xhtml).toBe(
      '<p><img src="https://example.org/api/media/file/strip.png" alt="Rhythm strip, lead II" width="1600" height="400"/></p>',
    );
    expect(xhtml).not.toContain('answer');
  });

  it('keeps the text of nodes it does not know, and skips other blocks', () => {
    const xhtml = richTextToXhtml(
      doc(
        { type: 'mystery', children: [p(t('kept'))] },
        { type: 'block', fields: { blockType: 'video' } },
      ),
      context,
    );
    expect(xhtml).toBe('<p>kept</p>');
  });

  it('gives nothing for empty rich text', () => {
    expect(richTextToXhtml(null, context)).toBe('');
    expect(richTextToXhtml(doc(p()), context)).toBe('');
  });
});
