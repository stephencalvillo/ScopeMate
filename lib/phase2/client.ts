import { readJsonResponse } from "@/lib/api/read-json-response";
import { readGuestProjectToken } from "@/lib/auth/guest-project-session";
import { fitPhotoForUpload } from "@/lib/images/shrink-image";
import type { FollowUpQuestion, ScopeItem } from "@/types";

export type ProjectPhotoWithUrl = {
  id: string;
  project_id: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  file_size: number;
  sort_order: number;
  created_at: string;
  url: string;
  /** Small version for grids. Missing until one has been made. */
  thumb_url?: string | null;
};

import { authenticatedFetch } from "@/lib/auth/authenticated-fetch-client";

async function projectFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
  getToken?: () => Promise<string | null>
) {
  if (getToken) {
    return authenticatedFetch(getToken, input, init);
  }

  return fetch(input, {
    ...init,
    credentials: "include",
  });
}

export async function fetchPhotos(
  projectId: string,
  getToken?: () => Promise<string | null>
): Promise<ProjectPhotoWithUrl[]> {
  const response = await projectFetch(
    photosPath(projectId),
    undefined,
    getToken
  );
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? "Could not load photos.");
  }
  return data.photos as ProjectPhotoWithUrl[];
}

export async function uploadPhoto(
  projectId: string,
  file: File,
  getToken?: () => Promise<string | null>
): Promise<ProjectPhotoWithUrl> {
  const formData = new FormData();
  formData.append("file", await fitPhotoForUpload(file));

  const response = await projectFetch(
    photosPath(projectId),
    {
      method: "POST",
      body: formData,
    },
    getToken
  );

  const data = await readJsonResponse(response, "Could not upload photo.");
  return data.photo as ProjectPhotoWithUrl;
}

export async function deletePhoto(
  projectId: string,
  photoId: string,
  getToken?: () => Promise<string | null>
): Promise<void> {
  const response = await projectFetch(
    photosPath(projectId, `/${photoId}`),
    { method: "DELETE" },
    getToken
  );

  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error ?? "Could not delete photo.");
  }
}

function followUpPath(projectId: string, suffix = "") {
  return withGuestToken(
    projectId,
    `/api/projects/${projectId}/follow-up-questions${suffix}`
  );
}

function photosPath(projectId: string, suffix = "") {
  return withGuestToken(projectId, `/api/projects/${projectId}/photos${suffix}`);
}

function withGuestToken(projectId: string, path: string) {
  if (typeof window === "undefined") return path;

  const token =
    new URLSearchParams(window.location.search).get("guest_token") ??
    readGuestProjectToken(projectId);
  if (!token) return path;

  const url = new URL(path, window.location.origin);
  url.searchParams.set("guest_token", token);
  return `${url.pathname}${url.search}`;
}

export async function fetchFollowUpQuestions(
  projectId: string,
  getToken?: () => Promise<string | null>
): Promise<FollowUpQuestion[]> {
  const response = await projectFetch(
    followUpPath(projectId),
    undefined,
    getToken
  );
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? "Could not load questions.");
  }
  return data.questions as FollowUpQuestion[];
}

export async function generateFollowUpQuestions(
  projectId: string,
  getToken?: () => Promise<string | null>
): Promise<FollowUpQuestion[]> {
  const response = await projectFetch(
    followUpPath(projectId, "/generate"),
    { method: "POST" },
    getToken
  );
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? "Could not generate questions.");
  }
  return data.questions as FollowUpQuestion[];
}

export async function answerFollowUpQuestion(
  projectId: string,
  questionId: string,
  payload: { answer?: string; skipped?: boolean },
  getToken?: () => Promise<string | null>
): Promise<{ question: FollowUpQuestion; scope_item?: ScopeItem | null }> {
  const response = await projectFetch(
    followUpPath(projectId, `/${questionId}`),
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    getToken
  );

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? "Could not save answer.");
  }
  return data;
}

export async function syncFollowUpAnswersToScope(
  projectId: string,
  getToken?: () => Promise<string | null>
): Promise<{ scope_items: ScopeItem[] }> {
  const response = await projectFetch(
    followUpPath(projectId, "/sync-scope"),
    { method: "POST" },
    getToken
  );

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? "Could not sync answers to scope.");
  }

  return data;
}

export type SharedPhoto = {
  id: string;
  file_name: string;
  url: string;
  thumb_url?: string | null;
  photo_type?: "current" | "inspiration" | string;
};
