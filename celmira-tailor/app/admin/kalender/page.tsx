import { AdminOrderCalendarWorkspace } from "@/components/admin/calendar/AdminOrderCalendarWorkspace";
import { AdminLayoutShell } from "@/components/admin/v2/AdminLayoutShell";

export default function AdminCalendarPage() {
  return (
    <AdminLayoutShell breadcrumb="Admin / Kalender Pesanan" title="Kalender Pesanan">
      <AdminOrderCalendarWorkspace />
    </AdminLayoutShell>
  );
}
