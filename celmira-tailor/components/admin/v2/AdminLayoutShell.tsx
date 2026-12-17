"use client";

import { useState } from "react";
import { AdminSidebar } from "@/components/admin/v2/AdminSidebar";
import { AdminTopBar } from "@/components/admin/v2/AdminTopBar";

type AdminLayoutShellProps = {
  title: string;
  breadcrumb: string;
  children: React.ReactNode;
};

export function AdminLayoutShell({ title, breadcrumb, children }: AdminLayoutShellProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-cream/35 text-espresso">
      <AdminSidebar
        adminEmail="admin@celmira.local"
        adminName="Admin Celmira"
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onLogout={() => {}}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminTopBar
          adminName="Admin Celmira"
          breadcrumb={breadcrumb}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          title={title}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
