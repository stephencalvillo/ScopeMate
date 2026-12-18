import Link from "next/link";
import { ProjectCoverPlaceholder } from "@/components/project/project-cover-placeholder";
import { Badge } from "@/components/ui/badge";
import { formatProjectLocation } from "@/lib/location/parse";
import { projectStatusBadgeProps } from "@/lib/project-status";
import { formatProjectTypeLabel, type Project } from "@/types";

/**
 * Project card: up to three photos across the top (or a drawn house under
 * construction when there are none), then title and status, location and a
 * two-line summary.
 */
export function ProjectCard({
  project,
  href,
  photoUrls = [],
  showProjectType = false,
  aiSummaryOnly = false,
  proposalRange,
}: {
  project: Pick<
    Project,
    | "id"
    | "title"
    | "project_type"
    | "city"
    | "zip"
    | "location"
    | "ai_summary"
    | "original_description"
    | "accepted_estimate_id"
  >;
  href?: string;
  photoUrls?: string[];
  showProjectType?: boolean;
  aiSummaryOnly?: boolean;
  proposalRange?: string | null;
}) {
  const statusBadge = projectStatusBadgeProps(project);
  const summary = aiSummaryOnly
    ? project.ai_summary
    : (project.ai_summary ?? project.original_description);
  const location = formatProjectLocation(project);
  const photos = photoUrls.slice(0, 3);

  return (
    <Link
      href={href ?? `/projects/${project.id}`}
      className="group flex min-w-0 flex-col border border-black bg-white transition-shadow hover:shadow-[4px_4px_0_0_#000] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2"
    >
      <div className="flex h-[148px] shrink-0 divide-x divide-black overflow-hidden border-b border-black bg-neutral-100">
        {photos.length > 0 ? (
          photos.map((url, index) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={url}
              src={url}
              alt={index === 0 ? `${project.title} photo` : ""}
              className="h-full min-w-0 flex-1 object-cover"
              loading="lazy"
            />
          ))
        ) : (
          <ProjectCoverPlaceholder className="h-full w-full" />
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <h3 className="min-w-0 truncate text-xl font-semibold text-neutral-900">
              {project.title}
            </h3>
            <Badge variant={statusBadge.variant} className="shrink-0">
              {statusBadge.label}
            </Badge>
          </div>
          {location ? <p className="text-base text-neutral-900">{location}</p> : null}
          {showProjectType ? (
            <p className="text-base text-neutral-900">
              {formatProjectTypeLabel(project.project_type)}
            </p>
          ) : null}
          {proposalRange ? (
            <p className="text-base font-semibold text-neutral-900">{proposalRange}</p>
          ) : null}
        </div>
        {summary ? (
          <p className="line-clamp-2 text-base text-neutral-900">{summary}</p>
        ) : null}
      </div>
    </Link>
  );
}
