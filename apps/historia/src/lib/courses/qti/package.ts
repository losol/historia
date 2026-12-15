import type { QuestionBlock } from '@/payload-types';
import { questionView } from '../questions';
import { escapeXml, type RichTextValue, richTextToXhtml, type XhtmlContext } from './xhtml';

/**
 * The questions of a lesson as a QTI 3.0 package (ADR 0012, "Standards"): one
 * `qti-assessment-item` per question, a `qti-assessment-test` that holds them in
 * the lesson's order, and the `imsmanifest.xml` that lists them. Pure: it gets
 * the blocks with their answer key and returns the files, and the caller (an
 * admin's export) decides who may have them.
 *
 * How a question maps:
 * - "One answer" and "All that fit" are a `qti-choice-interaction` with
 *   `max-choices` 1 or 0, and a response of cardinality `single` or `multiple`.
 * - The right alternatives are the `qti-correct-response`. The score is 1 when
 *   the answer matches it exactly and 0 otherwise, as QTI's `match_correct`
 *   template scores it. Historia's "partly" verdict is feedback, not score.
 * - An alternative's feedback is a `qti-feedback-inline` in it, shown, as on the
 *   site, for the alternatives the reader chose and for the right ones.
 * - The explanation is a `qti-modal-feedback`, shown after any answer.
 * - The case is XHTML before the interaction; its pictures link to the site.
 */

export const QTI_NS = 'http://www.imsglobal.org/xsd/imsqtiasi_v3p0';
const XSI = 'http://www.w3.org/2001/XMLSchema-instance';
const ITEM_XSD = 'https://purl.imsglobal.org/spec/qti/v3p0/schema/xsd/imsqti_asiv3p0p1_v1p0.xsd';
const CP_NS = 'http://www.imsglobal.org/xsd/qti/qtiv3p0/imscp_v1p1';
const CP_XSD = 'https://purl.imsglobal.org/spec/qti/v3p0/schema/xsd/imsqtiv3p0_imscpv1p2_v1p0.xsd';

const DECLARATION = '<?xml version="1.0" encoding="UTF-8"?>\n';

/**
 * QTI identifiers start with a letter and hold no spaces; Payload's ids may
 * start with a digit. A prefix keeps them valid and says what each one names,
 * and stripping it gives the Payload id back.
 */
export const qtiId = {
  item: (blockId: string) => `Q_${blockId}`,
  choice: (alternativeId: string) => `C_${alternativeId}`,
  feedback: (alternativeId: string) => `F_${alternativeId}`,
  test: (lessonResourceId: string) => `T_${lessonResourceId}`,
};

const EXPLANATION = 'EXPLANATION';

export type QtiFile = { path: string; xml: string };
export type QtiItem = QtiFile & { identifier: string };

export type QtiOptions = {
  /** The language the texts are in, as `xml:lang`, such as `no` or `en`. */
  lang: string;
  context: XhtmlContext;
};

const value = (id: string) => `<qti-value>${escapeXml(id)}</qti-value>`;
const baseIdentifier = (id: string) =>
  `<qti-base-value base-type="identifier">${escapeXml(id)}</qti-base-value>`;
const setScore = (score: number) =>
  `<qti-set-outcome-value identifier="SCORE"><qti-base-value base-type="float">${score}</qti-base-value></qti-set-outcome-value>`;
const addFeedback = (id: string) =>
  `<qti-set-outcome-value identifier="FEEDBACK"><qti-multiple><qti-variable identifier="FEEDBACK"/>${baseIdentifier(id)}</qti-multiple></qti-set-outcome-value>`;

/** Whether the reader chose this alternative: membership, or a match for one answer. */
const chose = (choiceId: string, multiple: boolean) =>
  multiple
    ? `<qti-member>${baseIdentifier(choiceId)}<qti-variable identifier="RESPONSE"/></qti-member>`
    : `<qti-match>${baseIdentifier(choiceId)}<qti-variable identifier="RESPONSE"/></qti-match>`;

const answered =
  '<qti-not><qti-is-null><qti-variable identifier="RESPONSE"/></qti-is-null></qti-not>';

/**
 * One question as a QTI item, or null when it cannot be graded yet: a draft
 * without two alternatives, without a right one, or with two right ones for
 * "One answer".
 */
export function qtiItem(block: QuestionBlock, { lang, context }: QtiOptions): QtiItem | null {
  const view = questionView(block);
  if (!view) return null;

  const multiple = view.choice === 'multiple';
  const marked = new Set(
    (block.alternatives ?? [])
      .filter((row) => row.correct && row.id)
      .map((row) => row.id as string),
  );
  const right = new Set(view.alternatives.filter(({ id }) => marked.has(id)).map(({ id }) => id));
  // A draft may have no right alternative yet, or two for "One answer".
  if (right.size === 0 || (!multiple && right.size > 1)) return null;
  const feedbackOf = new Map(
    (block.alternatives ?? [])
      .filter((row) => row.id && row.feedback?.trim())
      .map((row) => [row.id as string, (row.feedback as string).trim()]),
  );
  const identifier = qtiId.item(view.id);
  const caseXhtml = richTextToXhtml(block.body as RichTextValue, context);
  const explanation = richTextToXhtml(block.explanation as RichTextValue, context);

  const correct = view.alternatives
    .filter((alternative) => right.has(alternative.id))
    .map((alternative) => value(qtiId.choice(alternative.id)))
    .join('');

  const choices = view.alternatives
    .map((alternative) => {
      const choiceId = qtiId.choice(alternative.id);
      const feedback = feedbackOf.get(alternative.id);
      const inline = feedback
        ? `<qti-feedback-inline outcome-identifier="FEEDBACK" identifier="${qtiId.feedback(alternative.id)}" show-hide="show">${escapeXml(feedback)}</qti-feedback-inline>`
        : '';
      return `<qti-simple-choice identifier="${choiceId}">${escapeXml(alternative.text)}${inline}</qti-simple-choice>`;
    })
    .join('\n      ');

  // Feedback shown once answered: on the right alternatives, and the explanation...
  const always = [
    ...view.alternatives
      .filter((alternative) => right.has(alternative.id) && feedbackOf.has(alternative.id))
      .map((alternative) => qtiId.feedback(alternative.id)),
    ...(explanation ? [EXPLANATION] : []),
  ];
  // ...and on a wrong alternative the reader chose.
  const ifChosen = view.alternatives
    .filter((alternative) => !right.has(alternative.id) && feedbackOf.has(alternative.id))
    .map(
      (alternative) =>
        `<qti-response-condition><qti-response-if>${chose(qtiId.choice(alternative.id), multiple)}${addFeedback(qtiId.feedback(alternative.id))}</qti-response-if></qti-response-condition>`,
    );

  const processing = [
    `<qti-response-condition><qti-response-if><qti-match><qti-variable identifier="RESPONSE"/><qti-correct identifier="RESPONSE"/></qti-match>${setScore(1)}</qti-response-if><qti-response-else>${setScore(0)}</qti-response-else></qti-response-condition>`,
    always.length
      ? `<qti-response-condition><qti-response-if>${answered}<qti-set-outcome-value identifier="FEEDBACK"><qti-multiple>${always.map(baseIdentifier).join('')}</qti-multiple></qti-set-outcome-value></qti-response-if></qti-response-condition>`
      : '',
    ...ifChosen,
  ]
    .filter(Boolean)
    .join('\n    ');

  const xml = `${DECLARATION}<qti-assessment-item xmlns="${QTI_NS}" xmlns:xsi="${XSI}" xsi:schemaLocation="${QTI_NS} ${ITEM_XSD}" identifier="${identifier}" title="${escapeXml(view.question)}" adaptive="false" time-dependent="false" xml:lang="${escapeXml(lang)}">
  <qti-response-declaration identifier="RESPONSE" cardinality="${multiple ? 'multiple' : 'single'}" base-type="identifier">
    <qti-correct-response>${correct}</qti-correct-response>
  </qti-response-declaration>
  <qti-outcome-declaration identifier="SCORE" cardinality="single" base-type="float">
    <qti-default-value><qti-value>0</qti-value></qti-default-value>
  </qti-outcome-declaration>
  <qti-outcome-declaration identifier="MAXSCORE" cardinality="single" base-type="float">
    <qti-default-value><qti-value>1</qti-value></qti-default-value>
  </qti-outcome-declaration>
  <qti-outcome-declaration identifier="FEEDBACK" cardinality="multiple" base-type="identifier"/>
  <qti-item-body>
    ${caseXhtml ? `<div class="case">${caseXhtml}</div>\n    ` : ''}<qti-choice-interaction response-identifier="RESPONSE" shuffle="false" max-choices="${multiple ? 0 : 1}" min-choices="1">
      <qti-prompt>${escapeXml(view.question)}</qti-prompt>
      ${choices}
    </qti-choice-interaction>
  </qti-item-body>
  <qti-response-processing>
    ${processing}
  </qti-response-processing>${
    explanation
      ? `\n  <qti-modal-feedback outcome-identifier="FEEDBACK" identifier="${EXPLANATION}" show-hide="show"><qti-content-body>${explanation}</qti-content-body></qti-modal-feedback>`
      : ''
  }
</qti-assessment-item>
`;
  return { identifier, path: `items/${identifier}.xml`, xml };
}

export type QtiLesson = {
  /** The lesson's resourceId, which names the test. */
  resourceId: string;
  title: string;
  /** The lesson's story, in order; only its question blocks are used. */
  story: readonly { blockType: string }[] | null | undefined;
};

export type QtiPackage = {
  /** Every file, by its path in the package. */
  files: QtiFile[];
  /** How many questions it holds, and how many drafts it left out. */
  items: number;
  skipped: number;
};

/**
 * A lesson's questions as a QTI package: the items, a test holding them in the
 * lesson's order, and the manifest. A question that cannot be graded yet is
 * left out and counted.
 */
export function qtiPackage(lesson: QtiLesson, options: QtiOptions): QtiPackage {
  const questions = (lesson.story ?? []).filter(
    (block): block is QuestionBlock => block.blockType === 'question',
  );
  const items = questions
    .map((block) => qtiItem(block, options))
    .filter((item): item is QtiItem => item !== null);

  const testId = qtiId.test(lesson.resourceId);
  const title = escapeXml(lesson.title);
  const refs = items
    .map((item) => `<qti-assessment-item-ref identifier="${item.identifier}" href="${item.path}"/>`)
    .join('\n        ');

  const test: QtiFile = {
    path: 'test.xml',
    xml: `${DECLARATION}<qti-assessment-test xmlns="${QTI_NS}" xmlns:xsi="${XSI}" xsi:schemaLocation="${QTI_NS} ${ITEM_XSD}" identifier="${testId}" title="${title}" xml:lang="${escapeXml(options.lang)}">
  <qti-outcome-declaration identifier="SCORE" cardinality="single" base-type="float">
    <qti-default-value><qti-value>0</qti-value></qti-default-value>
  </qti-outcome-declaration>
  <qti-test-part identifier="P_1" navigation-mode="linear" submission-mode="individual">
    <qti-assessment-section identifier="S_1" title="${title}" visible="true">
        ${refs}
    </qti-assessment-section>
  </qti-test-part>
  <qti-outcome-processing>
    <qti-set-outcome-value identifier="SCORE"><qti-sum><qti-test-variables variable-identifier="SCORE"/></qti-sum></qti-set-outcome-value>
  </qti-outcome-processing>
</qti-assessment-test>
`,
  };

  const resources = [
    `<resource identifier="${testId}" type="imsqti_test_xmlv3p0" href="${test.path}"><file href="${test.path}"/>${items
      .map((item) => `<dependency identifierref="${item.identifier}"/>`)
      .join('')}</resource>`,
    ...items.map(
      (item) =>
        `<resource identifier="${item.identifier}" type="imsqti_item_xmlv3p0" href="${item.path}"><file href="${item.path}"/></resource>`,
    ),
  ].join('\n    ');

  const manifest: QtiFile = {
    path: 'imsmanifest.xml',
    xml: `${DECLARATION}<manifest xmlns="${CP_NS}" xmlns:xsi="${XSI}" xsi:schemaLocation="${CP_NS} ${CP_XSD}" identifier="M_${escapeXml(lesson.resourceId)}">
  <metadata>
    <schema>QTI Package</schema>
    <schemaversion>3.0.0</schemaversion>
  </metadata>
  <organizations/>
  <resources>
    ${resources}
  </resources>
</manifest>
`,
  };

  return {
    files: [manifest, test, ...items.map(({ path, xml }) => ({ path, xml }))],
    items: items.length,
    skipped: questions.length - items.length,
  };
}
