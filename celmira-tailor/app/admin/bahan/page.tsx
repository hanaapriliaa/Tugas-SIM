import { AdminMaterialsWorkspace } from "@/components/admin/materials/AdminMaterialsWorkspace";
import { AdminLayoutShell } from "@/components/admin/v2/AdminLayoutShell";

export default function AdminMaterialsPage() {
  return (
    <AdminLayoutShell
      breadcrumb="Admin / Analisis Bahan"
      title="Analisis Permintaan & Penggunaan Bahan"
    >
      <AdminMaterialsWorkspace />
    </AdminLayoutShell>
  );
}
