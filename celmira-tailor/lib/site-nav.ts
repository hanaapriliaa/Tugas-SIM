export type SiteNavIconId =
  | "home"
  | "catalog"
  | "guide"
  | "order"
  | "status"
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
  id: "menu-utama" | "informasi";
  label: string;
  items: readonly SiteNavItem[];
};

/**
 * Satu sumber data navigasi untuk website publik/customer Celmira Tailor.
 * Dipakai bersama oleh DesktopSidebar (expanded & collapsed flyout) dan MobileNavigation (drawer kanan).
 */
export const SITE_NAV_GROUPS: readonly SiteNavGroup[] = [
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
        type: "accordion",
        label: "Cara Pemesanan",
        icon: "guide",
        basePaths: ["/cara-pemesanan"],
        children: [
          {
            id: "cara-pemesanan-alur",
            label: "Alur",
            href: "/cara-pemesanan#alur",
            anchorId: "alur",
          },
          {
            id: "cara-pemesanan-ketentuan",
            label: "Ketentuan",
            href: "/cara-pemesanan#ketentuan",
            anchorId: "ketentuan",
          },
        ],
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
      return {
        allowedStep: step,
        blocked: true,
        message: "Lengkapi langkah sebelumnya dulu sebelum membuka tahap ini.",
      };
    }
  }

  return { allowedStep: clamped, blocked: false, message: null };
}
