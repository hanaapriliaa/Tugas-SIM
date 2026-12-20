import {
  validateStep1,
  validateStep2,
  validateStep3,
  validateStep4,
} from "./booking-validation.ts";
import type { OrderDraft } from "@/lib/types/tailor";

export type SiteNavIconId =
  | "home"
  | "catalog"
  | "guide"
  | "order"
  | "status"
  | "account"
  | "contact"
  | "about"
  | "privacy";

export type SiteNavSubItem = {
  id: string;
  label: string;
  href: string;
  /** Nomor langkah 1–5 khusus submenu Mulai Pesanan */
  stepNumber?: number;
  /** Anchor id (tanpa '#') jika menuju section tertentu */
  anchorId?: string;
};

export type SiteNavItem =
  | {
      id: string;
      type: "link";
      label: string;
      icon: SiteNavIconId;
      href: string;
    }
  | {
      id: string;
      type: "accordion";
      label: string;
      icon: SiteNavIconId;
      /** Route dasar agar accordion otomatis terbuka saat halaman aktif */
      basePaths: readonly string[];
      children: readonly SiteNavSubItem[];
    }
  | {
      id: "status-pesanan";
      type: "dynamic-status";
      label: string;
      icon: SiteNavIconId;
      basePaths: readonly string[];
    };

export type SiteNavGroup = {
  id: "akun" | "menu-utama" | "informasi";
  label: string;
  items: readonly SiteNavItem[];
};

/**
 * Satu sumber data navigasi untuk website publik/customer Celmira Tailor.
 * Dipakai bersama oleh DesktopSidebar (expanded & collapsed flyout) dan MobileNavigation (drawer kanan).
 */
export const SITE_NAV_GROUPS: readonly SiteNavGroup[] = [
  {
    id: "akun",
    label: "AKUN",
    items: [
      {
        id: "akun-pelanggan",
        type: "link",
        label: "Akun Saya",
        icon: "account",
        href: "/akun",
      },
    ],
  },
  {
    id: "menu-utama",
    label: "MENU UTAMA",
    items: [
      {
        id: "beranda",
        type: "link",
        label: "Beranda",
        icon: "home",
        href: "/",
      },
      {
        id: "katalog",
        type: "link",
        label: "Katalog",
        icon: "catalog",
        href: "/catalog",
      },
      {
        id: "cara-pemesanan",
        type: "link",
        label: "Cara Pemesanan",
        icon: "guide",
        href: "/cara-pemesanan",
      },
      {
        id: "mulai-pesanan",
        type: "accordion",
        label: "Mulai Pesanan",
        icon: "order",
        basePaths: ["/orders"],
        children: [
          {
            id: "orders-step-1",
            label: "Kategori & Desain",
            href: "/orders?langkah=1",
            stepNumber: 1,
          },
          {
            id: "orders-step-2",
            label: "Detail Desain",
            href: "/orders?langkah=2",
            stepNumber: 2,
          },
          {
            id: "orders-step-3",
            label: "Ukuran",
            href: "/orders?langkah=3",
            stepNumber: 3,
          },
          {
            id: "orders-step-4",
            label: "Identitas",
            href: "/orders?langkah=4",
            stepNumber: 4,
          },
          {
            id: "orders-step-5",
            label: "Ringkasan",
            href: "/orders?langkah=5",
            stepNumber: 5,
          },
        ],
      },
      {
        id: "status-pesanan",
        type: "dynamic-status",
        label: "Status Pesanan",
        icon: "status",
        basePaths: ["/track"],
      },
    ],
  },
  {
    id: "informasi",
    label: "INFORMASI",
    items: [
      {
        id: "kontak",
        type: "accordion",
        label: "Kontak",
        icon: "contact",
        basePaths: ["/chat", "/kontak"],
        children: [
          {
            id: "kontak-chat",
            label: "Chat",
            href: "/chat",
          },
          {
            id: "kontak-lokasi",
            label: "Lokasi",
            href: "/kontak#lokasi",
            anchorId: "lokasi",
          },
        ],
      },
      {
        id: "tentang-kami",
        type: "link",
        label: "Tentang Kami",
        icon: "about",
        href: "/tentang-kami",
      },
      {
        id: "kebijakan-privasi",
        type: "link",
        label: "Kebijakan dan Privasi",
        icon: "privacy",
        href: "/kebijakan-privasi",
      },
    ],
  },
] as const;

export function getAllSiteNavHrefs(): Array<{ id: string; href: string; anchorId?: string }> {
  const list: Array<{ id: string; href: string; anchorId?: string }> = [];
  for (const group of SITE_NAV_GROUPS) {
    for (const item of group.items) {
      if (item.type === "link") {
        list.push({ id: item.id, href: item.href });
      } else if (item.type === "accordion") {
        for (const child of item.children) {
          list.push({ id: child.id, href: child.href, anchorId: child.anchorId });
        }
      }
    }
  }
  return list;
}

const CIRCLED_NUMBERS = ["①", "②", "③", "④", "⑤"] as const;

export function formatCircledStep(step: number): string {
  return CIRCLED_NUMBERS[Math.max(0, Math.min(4, step - 1))] ?? String(step);
}

/**
 * Satu sumber kebenaran untuk menghitung langkah tertinggi (1..5) yang boleh dibuka
 * berdasarkan validasi data draf aktual (bukan dari state langkah terakhir).
 * Langkah 1 selalu terbuka; langkah N terbuka hanya bila langkah 1..(N-1) valid.
 */
export function getMaxUnlockedStep(
  draft: OrderDraft,
  options?: { blockedDates?: ReadonlyArray<{ date: string }> }
): number {
  if (!validateStep1(draft).valid) return 1;
  if (!validateStep2(draft).valid) return 2;
  if (!validateStep3(draft).valid) return 3;

  const step4 = validateStep4(draft);
  const isBlockedDate = Boolean(
    options?.blockedDates?.some((item) => item.date === draft.targetDate)
  );
  if (!step4.valid || isBlockedDate) return 4;

  return 5;
}

export function getLockedStepHint(maxUnlockedStep: number): string {
  const clamped = Math.min(5, Math.max(1, Math.trunc(maxUnlockedStep)));
  return `Selesaikan langkah ${clamped} dulu`;
}

const BOOKING_STEP_LABELS: Record<number, string> = {
  1: "Kategori & Desain",
  2: "Detail Desain",
  3: "Ukuran",
  4: "Identitas",
  5: "Ringkasan",
};

/**
 * Menjaga validasi berurutan saat deep-link `?langkah=1..5` diakses di `/orders`.
 * Tidak mengizinkan melompati langkah yang prasyaratnya belum valid.
 */
export function resolveBookingStepGuard(
  requestedStep: number,
  isStepValid: (step: number) => boolean
): {
  allowedStep: number;
  blocked: boolean;
  message: string | null;
} {
  const clamped = Math.max(1, Math.min(5, Math.floor(requestedStep)));
  if (clamped === 1) {
    return { allowedStep: 1, blocked: false, message: null };
  }

  for (let step = 1; step < clamped; step += 1) {
    if (!isStepValid(step)) {
      const currentLabel = BOOKING_STEP_LABELS[step] ?? `Langkah ${step}`;
      const targetLabel = BOOKING_STEP_LABELS[clamped] ?? `Langkah ${clamped}`;
      return {
        allowedStep: step,
        blocked: true,
        message: `Lengkapi langkah sebelumnya dulu. Data pada langkah ${step} (${currentLabel}) belum lengkap sehingga Anda belum dapat membuka langkah ${clamped} (${targetLabel}). Lengkapi kolom wajib pada langkah ${step}, lalu klik Lanjutkan.`,
      };
    }
  }

  return { allowedStep: clamped, blocked: false, message: null };
}
