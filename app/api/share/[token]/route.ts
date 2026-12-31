import { NextResponse } from "next/server";
import { formatProjectLocation } from "@/lib/location/parse";
import { jsonError } from "@/lib/api/response";
import { getProjectByShareToken } from "@/lib/db/projects";
import { loadProjectReadinessSummary } from "@/lib/project/readiness-summary";
import { listProjectPhotosWithUrls } from "@/lib/storage/photos";
import type { ProjectPhoto } from "@/types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const project = await getProjectByShareToken(token);

    if (!project) {
      return NextResponse.json(
        { error: "This share link is not available." },
        { status: 404 }
      );
    }

    const photos = (await listProjectPhotosWithUrls(project.id)).map(
      (photo) => ({
        id: photo.id,
        file_name: photo.file_name,
        url: photo.url,
        thumb_url: photo.thumb_url,
        photo_type:
          "photo_type" in photo
            ? ((photo as ProjectPhoto & { photo_type?: string }).photo_type ??
              "current")
            : "current",
      })
    );
    const readiness = await loadProjectReadinessSummary(
      project.id,
      project,
      photos
    );
    return NextResponse.json({
      title: project.title,
      project_type: project.project_type,
      location: formatProjectLocation(project),
      city: project.city,
      zip: project.zip,
      ai_summary: project.ai_summary,
      scope_items: project.scope_items,
      photos,
      readiness,
    });
  } catch (error) {
    return jsonError(error);
  }
}
