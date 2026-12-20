"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AdminAnalyticsDashboard } from "@/components/admin/AdminAnalyticsDashboard";
import { AdminAuthGate } from "@/components/admin/AdminAuthGate";
import { AdminChatInbox } from "@/components/admin/AdminChatInbox";
import { AdminCustomerManagement } from "@/components/admin/AdminCustomerManagement";
import {
  AdminDesktopSidebar,
  AdminMobileHeaderAndDrawer,
  parseAdminTabParam,
  type AdminTab,
} from "@/components/admin/AdminNavigation";
import { AdminOrderManagement } from "@/components/admin/AdminOrderManagement";
import { AdminProductionSchedule } from "@/components/admin/AdminProductionSchedule";
import { AdminTemplateManager } from "@/components/admin/AdminTemplateManager";
import { BackButton } from "@/components/ui/BackButton";
import { sanitizeOrderCodeParam } from "@/lib/chat";
import { fetchAdminThreads, type AdminIdentity } from "@/lib/chat-client";
import { site } from "@/lib/site";

const SIDEBAR_STORAGE_KEY = "celmira_admin_sidebar_collapsed";

function AdminDashboardContent({
  admin,
  onLogout,
}: {
  admin: AdminIdentity;
  onLogout: () => Promise<void>;
}) {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<AdminTab>("orders");
  // Stack riwayat tab admin di memori (tanpa menyimpan data bisnis) untuk tombol Kembali
  const [tabHistory, setTabHistory] = useState<AdminTab[]>([]);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [focusedChatOrderCode, setFocusedChatOrderCode] = useState<string | null>(null);
  const [focusedChatThreadId, setFocusedChatThreadId] = useState<string | null>(null);
  const [focusedManageOrderCode, setFocusedManageOrderCode] = useState<string | null>(null);

  // Preferensi UI sidebar desktop: default false di SSR, baru dibaca dari localStorage setelah mount
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === "1") {
        setIsSidebarCollapsed(true);
      }
    } catch {
      // Abaikan bila localStorage tidak tersedia
    }
  }, []);

  const handleToggleSidebar = useCallback(() => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Abaikan bila localStorage diblokir
      }
      return next;
    });
  }, []);

  const syncUnread = useCallback(async () => {
    try {
      const data = await fetchAdminThreads();
      setUnreadChatCount(data.totalUnreadForAdmin);
    } catch {
      // Abaikan kegagalan sementara
    }
  }, []);

  useEffect(() => {
    void syncUnread();

    const parsedTab = parseAdminTabParam(searchParams.get("tab"));
    const orderCodeParam = sanitizeOrderCodeParam(searchParams.get("orderCode"));

    if (parsedTab) {
      setActiveTab(parsedTab);
      if (parsedTab === "chat" && orderCodeParam) {
        setFocusedChatOrderCode(orderCodeParam);
      } else if (parsedTab === "orders" && orderCodeParam) {
        setFocusedManageOrderCode(orderCodeParam);
      }
    } else if (orderCodeParam) {
      setFocusedManageOrderCode(orderCodeParam);
    }
  }, [searchParams, syncUnread]);

  const navigateToTab = useCallback((nextTab: AdminTab) => {
    setActiveTab((currentTab) => {
      if (currentTab === nextTab) return currentTab;
      setTabHistory((prev) => [...prev.slice(-19), currentTab]);
      return nextTab;
    });
  }, []);

  const handleAdminBack = useCallback(() => {
    setTabHistory((prev) => {
      if (prev.length === 0) return prev;
      const previousTab = prev[prev.length - 1];
      setActiveTab(previousTab);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return prev.slice(0, -1);
    });
  }, []);

  function handleOpenOrderChat(orderCode: string, threadId?: string) {
    setFocusedChatOrderCode(orderCode || null);
    setFocusedChatThreadId(threadId ?? null);
    navigateToTab("chat");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleOpenOrderDetail(orderCode: string) {
    setFocusedManageOrderCode(orderCode);
    navigateToTab("orders");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleNavigateFromAnalytics(
    tab: "orders" | "schedule" | "templates",
    orderCode?: string
  ) {
    if (tab === "orders" && orderCode) {
      setFocusedManageOrderCode(orderCode);
    }
    navigateToTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const handleCloseMobileDrawer = useCallback(() => {
    setIsMobileDrawerOpen(false);
  }, []);

  return (
    <div className="min-h-screen bg-ivory lg:flex">
      {/* Sidebar vertikal kiri desktop (>= lg), collapsible */}
      <AdminDesktopSidebar
        activeTab={activeTab}
        admin={admin}
        isCollapsed={isSidebarCollapsed}
        onLogout={onLogout}
        onSelectTab={navigateToTab}
        onToggleCollapse={handleToggleSidebar}
        unreadChatCount={unreadChatCount}
      />

      {/* Kolom konten utama kanan */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header ringkas + drawer slide kanan khusus HP/tablet (< lg) */}
        <AdminMobileHeaderAndDrawer
          activeTab={activeTab}
          admin={admin}
          canGoBack={tabHistory.length > 0}
          isOpen={isMobileDrawerOpen}
          onBack={handleAdminBack}
          onClose={handleCloseMobileDrawer}
          onLogout={onLogout}
          onOpen={() => setIsMobileDrawerOpen(true)}
          onSelectTab={navigateToTab}
          returnFocusRef={mobileMenuButtonRef}
          unreadChatCount={unreadChatCount}
        />

        {/* Bar tombol Kembali desktop (>= lg), tampil hanya jika ada riwayat tab sebelumnya */}
        {tabHistory.length > 0 ? (
          <div className="no-print hidden border-b border-cocoa/8 bg-ivory/75 lg:block">
            <div className="shell py-3">
              <BackButton fallbackHref="/admin" onBack={handleAdminBack} />
            </div>
          </div>
        ) : null}

        <div className="flex-1">
          {/* Mempertahankan panel pesanan & chat tetap mounted agar state form penawaran/verifikasi tidak reset saat pindah tab */}
          <div className={activeTab === "orders" ? "block" : "hidden"}>
            <AdminOrderManagement
              focusedOrderCode={focusedManageOrderCode}
              onOpenOrderChat={handleOpenOrderChat}
            />
          </div>

          <div className={`shell py-10 sm:py-14 ${activeTab === "chat" ? "block" : "hidden"}`}>
            <AdminChatInbox
              focusedOrderCode={focusedChatOrderCode}
              focusedThreadId={focusedChatThreadId}
              onOpenOrderDetail={handleOpenOrderDetail}
              onUnreadCountChange={setUnreadChatCount}
            />
          </div>

          {activeTab === "schedule" ? (
            <AdminProductionSchedule onOpenOrderDetail={handleOpenOrderDetail} />
          ) : null}

          {activeTab === "customers" ? (
            <AdminCustomerManagement
              onOpenOrderChat={handleOpenOrderChat}
              onOpenOrderDetail={handleOpenOrderDetail}
            />
          ) : null}

          {activeTab === "templates" ? <AdminTemplateManager /> : null}

          {activeTab === "analytics" ? (
            <AdminAnalyticsDashboard
              onNavigateTab={handleNavigateFromAnalytics}
              onOpenOrderDetail={handleOpenOrderDetail}
            />
          ) : null}
        </div>

        <footer className="no-print border-t border-cocoa/10 py-6">
          <div className="shell flex flex-col gap-2 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
            <p>{site.name} — area internal</p>
            <p>Hanya untuk tim Celmira Boutique.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}

export function AdminDashboardShell() {
  return (
    <AdminAuthGate>
      {({ admin, onLogout }) => <AdminDashboardContent admin={admin} onLogout={onLogout} />}
    </AdminAuthGate>
  );
}
