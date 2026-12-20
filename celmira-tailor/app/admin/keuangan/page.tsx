import { AdminFinanceWorkspace } from "@/components/admin/finance/AdminFinanceWorkspace";
import { AdminLayoutShell } from "@/components/admin/v2/AdminLayoutShell";

export default function AdminFinancePage() {
  return (
    <AdminLayoutShell breadcrumb="Admin / Invoice & Keuangan" title="Invoice & Keuangan">
      <AdminFinanceWorkspace />
    </AdminLayoutShell>
  );
}
