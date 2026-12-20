import { AdminDashboardOverview } from "@/components/admin/v2/AdminDashboardOverview";
import { AdminLayoutShell } from "@/components/admin/v2/AdminLayoutShell";

export default function AdminPage() {
  return (
    <AdminLayoutShell breadcrumb="Admin / Dashboard" title="Dashboard">
      <AdminDashboardOverview />
    </AdminLayoutShell>
  );
}
