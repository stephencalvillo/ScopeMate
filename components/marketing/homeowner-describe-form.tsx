"use client";

import { useAuth } from "@clerk/nextjs";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { TimelineStartChoices } from "@/components/project/timeline-start-choices";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { authenticatedFetch } from "@/lib/auth/authenticated-fetch-client";
import { persistGuestProjectToken } from "@/lib/auth/guest-project-session";

export function HomeownerDescribeForm({
  mode = "marketing",
}: {
  mode?: "marketing" | "dashboard";
}) {
  const router = useRouter();
  const { getToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [targetStart, setTargetStart] = useState<string | null>(null);
  const isDashboard = mode === "dashboard";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(event.currentTarget);
    const original_description = String(
      formData.get("project_description") ?? ""
    ).trim();
    const zip = String(formData.get("zip") ?? "").trim();

    const requestInit: RequestInit = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        original_description,
        zip,
        ...(targetStart ? { target_start: targetStart } : {}),
      }),
    };

    let response: Response;
    try {
      response = isDashboard
        ? await authenticatedFetch(getToken, "/api/projects", requestInit)
        : await fetch("/api/projects/guest", requestInit);
    } catch (fetchError) {
      setLoading(false);
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : "Could not start your project."
      );
      return;
    }

    const data = await response.json();
    setLoading(false);

    if (!response.ok) {
      const message =
        typeof data.details === "object" && data.details
          ? Object.values(data.details as Record<string, string[]>)
              .flat()
              .join(" ")
          : null;
      setError(message || data.error || "Could not start your project.");
      return;
    }

    if (typeof data.guest_access_token === "string") {
      persistGuestProjectToken(data.id, data.guest_access_token);
    }

    router.push(`/projects/${data.id}?generate=1`);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Textarea
        id="project_description"
        name="project_description"
        className="min-h-48 text-base"
        placeholder="For example: We want to replace our aging roof, add a covered patio off the back of the house, and update the exterior paint. The kitchen feels cramped and we would love more counter space."
        aria-label="Project description"
        required
      />

      <TimelineStartChoices value={targetStart} onChange={setTargetStart} />

      <div className="flex flex-col gap-1">
        <Label htmlFor="zip">ZIP code</Label>
        <Input
          id="zip"
          name="zip"
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="e.g. 78701"
          pattern="\d{5}(-\d{4})?"
          maxLength={10}
          required
        />
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <Button type="submit" size="lg" className="w-full" disabled={loading}>
        {loading ? "Building your scope..." : "Show me my scope"}
      </Button>
    </form>
  );
}
