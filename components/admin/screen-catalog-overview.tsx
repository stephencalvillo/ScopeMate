import Link from "next/link";
import { adminLinkCardClassName } from "@/components/admin/admin-panel-chrome";
import {
  getScreensByAudience,
  type ScreenAudience,
} from "@/lib/admin/screen-catalog";
import { getScreenStates } from "@/lib/admin/screen-states";
import { getFlowsByAudience } from "@/lib/admin/user-flows";

const audienceMeta: Record<
  ScreenAudience,
  { title: string; description: string; href: string }
> = {
  homeowner: {
    title: "Homeowner screens",
    description:
      "From first setup through the project list, a new project, and a reviewed proposal.",
    href: "/adminpanel/screens/homeowner",
  },
  contractor: {
    title: "Contractor screens",
    description:
      "From onboarding or a share link into projects, bids, and business settings.",
    href: "/adminpanel/screens/contractor",
  },
};

export function ScreenCatalogOverview() {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {(Object.keys(audienceMeta) as ScreenAudience[]).map((audience) => {
        const meta = audienceMeta[audience];
        const screens = getScreensByAudience(audience);
        const stateCount = screens.reduce(
          (sum, screen) => sum + getScreenStates(screen.id).length,
          0
        );
        const flowCount = getFlowsByAudience(audience).length;

        return (
          <Link key={audience} href={meta.href} className={adminLinkCardClassName}>
            <div className="space-y-2 p-[var(--surface-padding)]">
              <p className="text-sm text-neutral-900">
                {flowCount} flows · {screens.length} screens · {stateCount} states
              </p>
              <h2 className="font-display text-xl font-bold tracking-tight text-neutral-900">
                {meta.title}
              </h2>
              <p className="text-sm text-neutral-900">{meta.description}</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
