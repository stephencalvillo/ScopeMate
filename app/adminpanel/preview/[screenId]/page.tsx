import { notFound } from "next/navigation";
import { AdminPreviewScreen } from "@/components/admin/preview/admin-preview-screen";
import { getScreenById } from "@/lib/admin/screen-catalog";
import { getScreenState } from "@/lib/admin/screen-states";
import { requireAdminPreviewPage } from "@/lib/admin/require-admin-page";

export default async function AdminPreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ screenId: string }>;
  searchParams: Promise<{ state?: string }>;
}) {
  const { screenId } = await params;
  const { state } = await searchParams;
  await requireAdminPreviewPage(screenId);

  const screen = getScreenById(screenId);

  if (!screen) {
    notFound();
  }

  const screenState = getScreenState(screen.id, state);

  return (
    <AdminPreviewScreen
      key={screenState.id}
      screen={screen}
      stateId={screenState.id}
    />
  );
}
