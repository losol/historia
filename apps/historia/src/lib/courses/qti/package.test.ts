import { describe, expect, it } from 'vitest';
import type { QuestionBlock } from '@/payload-types';
import { qtiItem, qtiPackage } from './package';

const options = { lang: 'en', context: { origin: 'https://example.org' } };

const richText = (text: string) =>
  ({
    root: {
      type: 'root',
      children: [{ type: 'paragraph', children: [{ type: 'text', text, format: 0 }] }],
    },
  }) as unknown as QuestionBlock['explanation'];

const block = (overrides: Partial<QuestionBlock> = {}): QuestionBlock => ({
  id: '675a1b2c3d4e5f6a7b8c9d0e',
  blockType: 'question',
  question: 'Which of these are invented examples?',
  choice: 'single',
  alternatives: [
    { id: '1a', text: 'First', correct: false, feedback: 'Not this one.' },
    { id: '2b', text: 'Second', correct: true, feedback: 'Yes, this one.' },
    { id: '3c', text: 'Third & last', correct: false },
  ],
  explanation: richText('Because it is.'),
  ...overrides,
});

describe('qtiItem', () => {
  it('makes a single-answer choice item with the right answer as the correct response', () => {
    const item = qtiItem(block(), options);
    expect(item?.identifier).toBe('Q_675a1b2c3d4e5f6a7b8c9d0e');
    expect(item?.path).toBe('items/Q_675a1b2c3d4e5f6a7b8c9d0e.xml');
    const xml = item?.xml ?? '';
    expect(xml).toContain('xmlns="http://www.imsglobal.org/xsd/imsqtiasi_v3p0"');
    expect(xml).toContain('cardinality="single"');
    expect(xml).toContain('max-choices="1"');
    expect(xml).toContain(
      '<qti-correct-response><qti-value>C_2b</qti-value></qti-correct-response>',
    );
    expect(xml).toContain('<qti-prompt>Which of these are invented examples?</qti-prompt>');
    expect(xml).toContain(
      '<qti-simple-choice identifier="C_3c">Third &amp; last</qti-simple-choice>',
    );
    expect(xml).toContain('xml:lang="en"');
  });

  it('scores 1 for an exact match and 0 otherwise', () => {
    const xml = qtiItem(block(), options)?.xml ?? '';
    expect(xml).toContain(
      '<qti-match><qti-variable identifier="RESPONSE"/><qti-correct identifier="RESPONSE"/></qti-match>',
    );
    expect(xml).toMatch(/base-type="float">1<\/qti-base-value>/);
    expect(xml).toMatch(/base-type="float">0<\/qti-base-value>/);
  });

  it('shows feedback on the right alternatives and on a wrong one only if chosen', () => {
    const xml = qtiItem(block(), options)?.xml ?? '';
    expect(xml).toContain(
      '<qti-feedback-inline outcome-identifier="FEEDBACK" identifier="F_2b" show-hide="show">Yes, this one.</qti-feedback-inline>',
    );
    // Once answered: the right one's feedback and the explanation.
    expect(xml).toContain(
      '<qti-multiple><qti-base-value base-type="identifier">F_2b</qti-base-value><qti-base-value base-type="identifier">EXPLANATION</qti-base-value></qti-multiple>',
    );
    // The wrong one's, if the reader chose it.
    expect(xml).toContain(
      '<qti-match><qti-base-value base-type="identifier">C_1a</qti-base-value><qti-variable identifier="RESPONSE"/></qti-match>',
    );
    expect(xml).toContain(
      '<qti-modal-feedback outcome-identifier="FEEDBACK" identifier="EXPLANATION" show-hide="show"><qti-content-body><p>Because it is.</p></qti-content-body></qti-modal-feedback>',
    );
  });

  it('makes "All that fit" a multiple response, and tests membership for feedback', () => {
    const xml =
      qtiItem(
        block({
          choice: 'multiple',
          alternatives: [
            { id: 'a', text: 'First', correct: true },
            { id: 'b', text: 'Second', correct: true },
            { id: 'c', text: 'Third', correct: false, feedback: 'No.' },
          ],
        }),
        options,
      )?.xml ?? '';
    expect(xml).toContain('cardinality="multiple"');
    expect(xml).toContain('max-choices="0"');
    expect(xml).toContain('<qti-value>C_a</qti-value><qti-value>C_b</qti-value>');
    expect(xml).toContain(
      '<qti-member><qti-base-value base-type="identifier">C_c</qti-base-value><qti-variable identifier="RESPONSE"/></qti-member>',
    );
  });

  it('puts the case before the interaction', () => {
    const xml = qtiItem(block({ body: richText('A case.') }), options)?.xml ?? '';
    expect(xml.indexOf('<div class="case"><p>A case.</p></div>')).toBeGreaterThan(0);
    expect(xml.indexOf('<div class="case">')).toBeLessThan(xml.indexOf('<qti-choice-interaction'));
  });

  it('leaves out what has nothing to show', () => {
    const xml =
      qtiItem(
        block({
          explanation: null,
          alternatives: [
            { id: 'a', text: 'First', correct: true },
            { id: 'b', text: 'Second', correct: false },
          ],
        }),
        options,
      )?.xml ?? '';
    expect(xml).not.toContain('qti-modal-feedback');
    expect(xml).not.toContain('qti-feedback-inline');
    expect(xml).not.toContain('<qti-multiple>');
  });

  it('skips a question that cannot be graded yet', () => {
    const none = block({
      alternatives: [
        { id: 'a', text: 'First', correct: false },
        { id: 'b', text: 'Second', correct: false },
      ],
    });
    const two = block({
      alternatives: [
        { id: 'a', text: 'First', correct: true },
        { id: 'b', text: 'Second', correct: true },
      ],
    });
    expect(qtiItem(none, options)).toBeNull();
    expect(qtiItem(two, options)).toBeNull();
    expect(
      qtiItem(block({ alternatives: [{ id: 'a', text: 'Only', correct: true }] }), options),
    ).toBeNull();
  });
});

describe('qtiPackage', () => {
  const lesson = {
    resourceId: 'abc123',
    title: 'Rhythms & strips',
    story: [
      { blockType: 'content' },
      block({ id: 'q1' }),
      block({ id: 'q2', alternatives: [{ id: 'x', text: 'Alone', correct: true }] }),
      block({ id: 'q3' }),
    ],
  };

  it('holds the manifest, a test in the lesson order, and one file per question', () => {
    const pkg = qtiPackage(lesson, options);
    expect(pkg.items).toBe(2);
    expect(pkg.skipped).toBe(1);
    expect(pkg.files.map((file) => file.path)).toEqual([
      'imsmanifest.xml',
      'test.xml',
      'items/Q_q1.xml',
      'items/Q_q3.xml',
    ]);

    const test = pkg.files[1].xml;
    expect(test).toContain('identifier="T_abc123" title="Rhythms &amp; strips"');
    expect(test.indexOf('Q_q1')).toBeLessThan(test.indexOf('Q_q3'));

    const manifest = pkg.files[0].xml;
    expect(manifest).toContain('type="imsqti_test_xmlv3p0" href="test.xml"');
    expect(manifest).toContain(
      '<dependency identifierref="Q_q1"/><dependency identifierref="Q_q3"/>',
    );
    expect(manifest).toContain(
      '<resource identifier="Q_q3" type="imsqti_item_xmlv3p0" href="items/Q_q3.xml"><file href="items/Q_q3.xml"/></resource>',
    );
  });

  it('is an empty test for a lesson without questions', () => {
    const pkg = qtiPackage({ resourceId: 'x', title: 'Reading', story: [] }, options);
    expect(pkg.items).toBe(0);
    expect(pkg.files).toHaveLength(2);
  });
});
