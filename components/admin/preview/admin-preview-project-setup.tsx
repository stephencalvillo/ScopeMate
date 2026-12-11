import { ProjectSetupLoadingCard } from "@/components/project/project-setup-loading-card";
import { Button } from "@/components/ui/button";

// Copy matches STEP_COPY in components/project/post-signup-project-setup.tsx.
const STEP_COPY: Record<string, { title: string; description: string }> = {
  default: {
    title: "Welcome to ScopeBuddy",
    description: "Finishing your account setup…",
  },
  claim: {
    title: "Saving your project",
    description: "Connecting this project to your new account…",
  },
  load: {
    title: "Loading your project",
    description: "Getting your scope ready…",
  },
};

export function AdminPreviewProjectSetup({ stateId }: { stateId: string }) {
  if (stateId === "error") {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <ProjectSetupLoadingCard
          title="Something went wrong"
          description="Could not finish setting up your project."
        />
        <div className="mt-4 flex justify-center gap-2">
          <Button type="button">Try again</Button>
          <Button type="button" variant="outline">
            Go to project
          </Button>
        </div>
      </div>
    );
  }

  const copy = STEP_COPY[stateId] ?? STEP_COPY.default;
  return (
    <ProjectSetupLoadingCard title={copy.title} description={copy.description} />
  );
}
