import type { GarmentCategoryId } from "@/lib/types/tailor";

export type CatalogOrderTypeItem = {
  number: string;
  categoryId: GarmentCategoryId | null;
  displayName: string;
  description: string;
  orderHref: string;
};

export type PortfolioPhotoItem = {
  id: string;
  src: string;
  alt: string;
  caption?: string;
  group: "terbaru" | "lainnya";
};

export const CATALOG_HERO_COPY = {
  eyebrow: "Jasa Jahit Celmira",
  title: "Dibuat sesuai kebutuhan Anda, dengan ketelitian standar butik kami.",
  intro:
    "Celmira Boutique menerima jasa jahit dan custom untuk busana harian maupun kebutuhan acara penting. Karena kami memproduksi sendiri koleksi kami, proses pengerjaan berada langsung di tangan tim produksi Celmira.",
} as const;

export const CATALOG_ORDER_TYPES: readonly CatalogOrderTypeItem[] = [
  {
    number: "01",
    categoryId: "kebaya",
    displayName: "Kebaya",
    description:
      "Kebaya custom, termasuk bahan brokat, dengan model dan detail yang dapat dikonsultasikan sesuai kebutuhan acara.",
    orderHref: "/orders?category=kebaya",
  },
  {
    number: "02",
    categoryId: "gamis",
    displayName: "Gamis",
    description:
      "Salah satu jenis busana yang paling sering kami kerjakan untuk kebutuhan harian maupun acara.",
    orderHref: "/orders?category=gamis",
  },
  {
    number: "03",
    categoryId: "kemeja-pria",
    displayName: "Kemeja Pria",
    description: "Kami juga mengerjakan kemeja pria dengan ukuran yang disesuaikan.",
    orderHref: "/orders?category=kemeja-pria",
  },
  {
    number: "04",
    categoryId: "blazer",
    displayName: "Blazer",
    description: "Pengerjaan blazer untuk kebutuhan formal dan acara tertentu.",
    orderHref: "/orders?category=blazer",
  },
  {
    number: "05",
    categoryId: "mukena",
    displayName: "Mukena",
    description: "Custom mukena dengan ukuran dan detail yang dapat dikonsultasikan.",
    orderHref: "/orders?category=mukena",
  },
  {
    number: "06",
    categoryId: "busana-wisuda",
    displayName: "Busana Wisuda",
    description: "Untuk momen kelulusan dengan model yang dapat disesuaikan kebutuhan.",
    orderHref: "/orders?category=busana-wisuda",
  },
  {
    number: "07",
    categoryId: "busana-pernikahan",
    displayName: "Busana Pernikahan & Pengiring",
    description:
      "Termasuk busana pengiring atau kelompok untuk acara pernikahan dan momen keluarga.",
    orderHref: "/orders?category=busana-pernikahan",
  },
  {
    number: "08",
    categoryId: "custom-lainnya",
    displayName: "Model Custom Lainnya",
    description:
      "Ceritakan kebutuhan Anda kepada kami, mulai dari kebaya, gamis, busana acara, hingga model custom lainnya.",
    orderHref: "/orders?category=custom-lainnya",
  },
];

export const PORTFOLIO_SECTION_COPY = {
  title: "Sebagian hasil jahitan kami",
  intro:
    "Berikut sebagian hasil jahitan Celmira Boutique, termasuk karya terbaru kebaya berbahan brokat. Kami menampilkan beberapa model dan detail pengerjaan agar Anda bisa melihat karakter produksi kami sebelum berkonsultasi.",
  latestTitle: "Karya terbaru: Kebaya Brokat",
  latestIntro:
    "Dua karya terbaru ini memperlihatkan pengerjaan kebaya berbahan brokat sebagai bagian dari layanan custom Celmira Boutique.",
  othersTitle: "Karya lainnya",
  closingNote:
    "Setiap pesanan bisa memiliki kebutuhan yang berbeda. Model, ukuran, bahan, dan detail pengerjaan dapat dikonsultasikan terlebih dahulu agar hasilnya sesuai dengan kebutuhan pemakaian Anda.",
} as const;

export const PORTFOLIO_PHOTOS: readonly PortfolioPhotoItem[] = [
  {
    id: "jahit-10",
    src: "/images/portfolio/jahit-10.jpeg",
    alt: "Hasil jahitan Celmira Boutique, karya terbaru kebaya brokat 1",
    caption:
      "Karya terbaru Celmira Boutique dengan material brokat dan pengerjaan detail yang disesuaikan dengan kebutuhan pemakaian.",
    group: "terbaru",
  },
  {
    id: "jahit-11",
    src: "/images/portfolio/jahit-11.jpeg",
    alt: "Hasil jahitan Celmira Boutique, karya terbaru kebaya brokat 2",
    caption:
      "Contoh hasil kebaya brokat custom yang dikerjakan oleh tim produksi Celmira Boutique.",
    group: "terbaru",
  },
  {
    id: "jahit-1",
    src: "/images/portfolio/jahit-1.jpeg",
    alt: "Hasil jahitan Celmira Boutique, foto 1 dari 9",
    group: "lainnya",
  },
  {
    id: "jahit-2",
    src: "/images/portfolio/jahit-2.jpeg",
    alt: "Hasil jahitan Celmira Boutique, foto 2 dari 9",
    group: "lainnya",
  },
  {
    id: "jahit-3",
    src: "/images/portfolio/jahit-3.jpeg",
    alt: "Hasil jahitan Celmira Boutique, foto 3 dari 9",
    group: "lainnya",
  },
  {
    id: "jahit-4",
    src: "/images/portfolio/jahit-4.jpeg",
    alt: "Hasil jahitan Celmira Boutique, foto 4 dari 9",
    group: "lainnya",
  },
  {
    id: "jahit-5",
    src: "/images/portfolio/jahit-5.jpeg",
    alt: "Hasil jahitan Celmira Boutique, foto 5 dari 9",
    group: "lainnya",
  },
  {
    id: "jahit-6",
    src: "/images/portfolio/jahit-6.jpeg",
    alt: "Hasil jahitan Celmira Boutique, foto 6 dari 9",
    group: "lainnya",
  },
  {
    id: "jahit-7",
    src: "/images/portfolio/jahit-7.jpeg",
    alt: "Hasil jahitan Celmira Boutique, foto 7 dari 9",
    group: "lainnya",
  },
  {
    id: "jahit-8",
    src: "/images/portfolio/jahit-8.jpeg",
    alt: "Hasil jahitan Celmira Boutique, foto 8 dari 9",
    group: "lainnya",
  },
  {
    id: "jahit-9",
    src: "/images/portfolio/jahit-9.jpeg",
    alt: "Hasil jahitan Celmira Boutique, foto 9 dari 9",
    group: "lainnya",
  },
];

export const CATALOG_CLOSING_CTA = {
  title: "Punya model yang ingin dibuat?",
  description:
    "Ceritakan kebutuhan Anda kepada kami, mulai dari kebaya, gamis, busana acara, hingga model custom lainnya. Jika masih belum yakin dengan ukuran, bahan, atau detail model, konsultasikan lebih dulu sebelum pengerjaan dimulai.",
} as const;

export function buildWhatsAppUrl(
  officialWhatsappNumber: string | null | undefined,
  message: string
): string | null {
  const digits = (officialWhatsappNumber ?? "").replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
