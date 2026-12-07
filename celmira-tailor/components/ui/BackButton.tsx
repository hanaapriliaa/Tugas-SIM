"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeft } from "@/components/ui/icons";

// Pelacak ringan navigasi internal di dalam aplikasi (dalam tab yang sama)
let lastVisitedPath: string | null = null;
let hasInAppNavigation = false;

export type BackButtonProps = {
  /** Fallback path apabila tidak ada riwayat internal dari dalam domain */
  fallbackHref?: string;
  /** Override aksi klik (mis. untuk pop stack tab di Admin Dashboard) */
  onBack?: () => void;
  /** Kelas tambahan untuk penempatan */
  className?: string;
};

function hasSameOriginReferrer(): boolean {
  if (typeof window === "undefined" || !document.referrer) return false;
  try {
    return new URL(document.referrer).origin === window.location.origin;
  } catch {
    return false;
  }
}

/**
 * Tombol Kembali reusable dengan area sentuh minimal 44x44px dan fokus keyboard jelas.
 * Dipakai bersama oleh website customer dan Admin Dashboard.
 */
export function BackButton({
  fallbackHref = "/",
  onBack,
  className = "",
}: BackButtonProps) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (lastVisitedPath !== null && lastVisitedPath !== pathname) {
      hasInAppNavigation = true;
    }
    lastVisitedPath = pathname;
  }, [pathname]);

  function handleClick() {
    if (onBack) {
      onBack();
      return;
    }

    const canUseBrowserBack =
      typeof window !== "undefined" &&
      window.history.length > 1 &&
      (hasInAppNavigation || hasSameOriginReferrer());

    if (canUseBrowserBack) {
      router.back();
      return;
    }

    router.push(fallbackHref);
  }

  return (
    <button
      aria-label="Kembali ke halaman sebelumnya"
      className={`inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-cocoa/20 bg-ivory text-espresso transition-colors duration-200 hover:border-espresso hover:bg-cream/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cocoa ${className}`}
      onClick={handleClick}
      title="Kembali"
      type="button"
    >
      <ArrowLeft className="h-4 w-4 shrink-0" />
    </button>
  );
}

/**
 * Wrapper tipis khusus website customer: otomatis tersembunyi di homepage ("/").
 */
export function CustomerBackButton({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  if (pathname === "/") return null;

  return <BackButton className={className} fallbackHref="/" />;
}

/**
 * Bar tombol kembali khusus desktop (>= lg) di bagian atas area konten customer.
 * Tidak merender jarak/elemen apa pun pada homepage ("/").
 */
export function CustomerDesktopBackBar() {
  const pathname = usePathname();
  if (pathname === "/") return null;

  return (
    <div className="no-print hidden border-b border-cocoa/8 bg-ivory/75 lg:block">
      <div className="shell py-3">
        <BackButton fallbackHref="/" />
      </div>
    </div>
  );
}
