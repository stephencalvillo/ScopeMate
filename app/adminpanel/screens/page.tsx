import { redirect } from "next/navigation";

// The flows are reached from the dashboard; old links land there.
export default function AdminScreensPage() {
  redirect("/adminpanel");
}
