import { DesktopSidebar } from "@/components/layout/DesktopSidebar";
import { FloatingChatButton } from "@/components/layout/FloatingChatButton";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { CustomerDesktopBackBar } from "@/components/ui/BackButton";

export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen lg:flex">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-espresso focus:px-5 focus:py-3 focus:text-sm focus:text-ivory"
        href="#main-content"
      >
        Lompat ke konten utama
      </a>

      {/* Sidebar vertikal kiri khusus desktop (>= lg) */}
      <DesktopSidebar />

      {/* Kolom konten kanan (header mobile < lg + back bar desktop + halaman utama + footer) */}
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <CustomerDesktopBackBar />
        <main className="flex-1" id="main-content">
          {children}
        </main>
        <Footer />
      </div>

      <FloatingChatButton />
    </div>
  );
}
