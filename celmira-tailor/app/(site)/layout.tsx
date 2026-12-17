import { DesktopSidebar } from "@/components/layout/DesktopSidebar";
import { FloatingChatButton } from "@/components/layout/FloatingChatButton";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";

export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="site-shell min-h-screen lg:flex">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-espresso focus:px-5 focus:py-3 focus:text-sm focus:text-ivory"
        href="#main-content"
      >
        Lompat ke konten utama
      </a>

      {/* Sidebar vertikal kiri khusus desktop (>= lg) */}
      <DesktopSidebar />

      {/* Kolom konten tengah (header mobile < lg + back bar desktop + halaman utama + footer) */}
      <div className="site-main-column flex min-w-0 flex-1 flex-col" id="site-main-column">
        <Header />
        <main className="flex-1" id="main-content">
          {children}
        </main>
        <Footer />
      </div>

      {/* Slot panel kanan khusus desktop (>= lg) agar terpisah dari area scroll tengah */}
      <div
        className="site-right-slot hidden lg:block lg:shrink-0 lg:empty:hidden"
        id="site-right-panel-slot"
      />

      <FloatingChatButton />
    </div>
  );
}
