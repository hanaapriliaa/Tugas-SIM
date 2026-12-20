import { AdminWebsiteContentWorkspace } from "@/components/admin/content/AdminWebsiteContentWorkspace";
import { AdminLayoutShell } from "@/components/admin/v2/AdminLayoutShell";

export default function AdminWebsiteContentPage() {
  return (
    <AdminLayoutShell breadcrumb="Admin / Konten Website" title="Konten Website">
      <AdminWebsiteContentWorkspace />
    </AdminLayoutShell>
  );
}
