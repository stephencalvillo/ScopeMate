import {
  PageSection,
  dividedSectionClassName,
} from "@/components/layout/page-section";

export function ScopeSummary({
  summary,
  headerAction,
  embedded = false,
  plain = false,
}: {
  summary: string | null;
  headerAction?: React.ReactNode;
  embedded?: boolean;
  /** Without the full-width line above. */
  plain?: boolean;
}) {
  if (!summary && !headerAction) return null;

  const body = summary ? (
    <p className="text-sm leading-6 text-neutral-900">{summary}</p>
  ) : null;

  if (embedded) {
    return body;
  }

  if (plain) {
    return (
      <PageSection title="Project summary" action={headerAction}>
        {body}
      </PageSection>
    );
  }

  return (
    <PageSection
      title="Project summary"
      action={headerAction}
      className={dividedSectionClassName}
    >
      {body}
    </PageSection>
  );
}
