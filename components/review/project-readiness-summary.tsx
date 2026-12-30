import type { ProjectReadinessSummary as ProjectReadinessSummaryData } from "@/lib/project/readiness-summary";

function ReadinessCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="space-y-1 px-[var(--page-padding-x)] py-4">
      <p className="text-label">{label}</p>
      <p className="text-sm font-medium text-neutral-900">{value}</p>
    </div>
  );
}

export function ProjectReadinessSummary({
  readiness,
}: {
  readiness: ProjectReadinessSummaryData;
}) {
  return (
    // Full-width band. No gap below: the next section's line closes it.
    <div className="-mx-[var(--page-padding-x)] mb-0 grid grid-cols-1 divide-y divide-[var(--blueprint-line)] border-t border-[var(--blueprint-line)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      <ReadinessCard
        label="Hoping to start"
        value={readiness.target_start ?? "—"}
      />
      <ReadinessCard
        label="Finish level"
        value={readiness.finish_level ?? "—"}
      />
      <ReadinessCard label="Location" value={readiness.location} />
    </div>
  );
}
