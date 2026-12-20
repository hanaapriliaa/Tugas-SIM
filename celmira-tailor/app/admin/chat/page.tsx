import { AdminChatInbox } from "@/components/admin/AdminChatInbox";
import { AdminLayoutShell } from "@/components/admin/v2/AdminLayoutShell";

export default function AdminChatPage() {
  return (
    <AdminLayoutShell breadcrumb="Admin / Chat" title="Chat">
      <AdminChatInbox />
    </AdminLayoutShell>
  );
}
