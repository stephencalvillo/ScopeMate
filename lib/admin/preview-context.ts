import { toPreviewKey } from "@/lib/admin/screen-states";

export type ProjectPreviewContext = {
  detailPath: string;
  apiBasePath: string;
  listPath: string;
};

export function getProjectPreviewContext(
  screenId: string,
  stateId?: string
): ProjectPreviewContext {
  return {
    // Tab links keep the current query string, so ?state= carries over.
    detailPath: `/adminpanel/preview/${screenId}`,
    apiBasePath: `/api/admin/preview/projects/${toPreviewKey(screenId, stateId)}`,
    listPath: screenId.startsWith("contractor")
      ? "/adminpanel/preview/contractor-dashboard"
      : "/adminpanel/preview/homeowner-projects-list",
  };
}
