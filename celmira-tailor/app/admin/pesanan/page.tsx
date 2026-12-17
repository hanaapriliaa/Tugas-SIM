import { AdminOrderManagement } from "@/components/admin/AdminOrderManagement";
import { AdminLayoutShell } from "@/components/admin/v2/AdminLayoutShell";

export default function AdminOrdersPage() {
  return (
    <AdminLayoutShell breadcrumb="Admin / Pesanan" title="Pesanan">
      <AdminOrderManagement />
    </AdminLayoutShell>
  );
}
