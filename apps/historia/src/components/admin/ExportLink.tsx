'use client';

import { Button, useDocumentInfo, useLocale } from '@payloadcms/ui';

/**
 * Links in the edit view's sidebar to the exports of ADR 0012's "Standards":
 * a lesson's questions as QTI, a course's records as xAPI. The endpoints decide
 * who gets the file; the link only saves typing the address.
 */

type Props = { collection: 'lessons' | 'courses'; format: 'qti' | 'xapi' };

function ExportLink({
  collection,
  format,
  label,
  description,
}: Props & {
  label: string;
  description: string;
}) {
  const { id } = useDocumentInfo();
  const locale = useLocale();
  if (!id) return null;
  const url = `/api/${collection}/${encodeURIComponent(String(id))}/${format}?locale=${encodeURIComponent(locale?.code ?? '')}`;
  return (
    <div className="field-type" style={{ marginBottom: 'var(--base)' }}>
      <Button el="anchor" url={url} buttonStyle="secondary" size="small" margin={false}>
        {label}
      </Button>
      <p className="field-description" style={{ marginTop: 'calc(var(--base) / 2)' }}>
        {description}
      </p>
    </div>
  );
}

export function QtiExportLink() {
  return (
    <ExportLink
      collection="lessons"
      format="qti"
      label="Download questions (QTI)"
      description="The published lesson's questions as a QTI 3.0 package, in this language, for another learning platform. It holds the answers."
    />
  );
}

export function XapiExportLink() {
  return (
    <ExportLink
      collection="courses"
      format="xapi"
      label="Download records (xAPI)"
      description="Enrolments and completed lessons as xAPI statements, by user id. Personal data: only the website's admins can download it."
    />
  );
}
