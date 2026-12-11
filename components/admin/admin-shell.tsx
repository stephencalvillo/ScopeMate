import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { AdminPanelChrome } from "@/components/admin/admin-panel-chrome";
import type { AdminStats } from "@/lib/admin/stats";

export function AdminShell({
  stats,
  adminEmail,
  adminUserId,
}: {
  stats: AdminStats;
  adminEmail: string | null;
  adminUserId: string;
}) {
  return (
    <AdminPanelChrome title="Control dashboard" meta={adminEmail}>
      <AdminDashboard stats={stats} currentAdminUserId={adminUserId} />
    </AdminPanelChrome>
  );
}
