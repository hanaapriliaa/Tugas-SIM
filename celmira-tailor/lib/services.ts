export type ServiceCategory = {
  index: string;
  name: string;
  description: string;
  detail: string;
};

/**
 * Kategori layanan jahit. Deskripsi bersifat umum dan tidak menjanjikan
 * harga, waktu pengerjaan, atau ketersediaan bahan tertentu.
 */
export const serviceCategories: ServiceCategory[] = [
  {
    index: "01",
    name: "Kebaya",
    description:
      "Kebaya custom dengan pilihan bahan, termasuk brokat, serta model dan detail yang dapat disesuaikan dengan kebutuhan acara.",
    detail: "Kartini, modern, maupun potongan klasik",
  },
  {
    index: "02",
    name: "Gamis",
    description:
      "Pengerjaan gamis untuk kebutuhan sehari-hari maupun acara khusus, dengan model dan ukuran yang dapat disesuaikan.",
    detail: "Harian, syar'i, dan model pesta",
  },
  {
    index: "03",
    name: "Kemeja Pria",
    description:
      "Pembuatan kemeja pria dengan ukuran dan model yang dapat disesuaikan dengan kebutuhan.",
    detail: "Formal, kerja, dan kasual",
  },
  {
    index: "04",
    name: "Blazer",
    description:
      "Pembuatan blazer untuk kebutuhan formal maupun acara tertentu, dengan model yang dapat dikonsultasikan.",
    detail: "Wanita dan pria",
  },
  {
    index: "05",
    name: "Mukena",
    description:
      "Custom mukena dengan pilihan ukuran, bahan, dan detail yang dapat disesuaikan dengan kebutuhan.",
    detail: "Harian, travel, dan hadiah",
  },
  {
    index: "06",
    name: "Busana Wisuda",
    description:
      "Busana khusus untuk momen wisuda dengan model dan detail yang dapat disesuaikan dengan keinginan.",
    detail: "Kebaya wisuda dan toga",
  },
  {
    index: "07",
    name: "Busana Pernikahan & Pengiring",
    description:
      "Pengerjaan busana untuk acara pernikahan, termasuk busana pengiring dan busana kelompok untuk kebutuhan keluarga.",
    detail: "Akad, resepsi, dan busana keluarga",
  },
  {
    index: "08",
    name: "Custom Lainnya",
    description:
      "Menerima berbagai kebutuhan jahit dan custom busana lainnya di luar kategori yang tersedia. Konsultasikan terlebih dahulu sebelum memesan.",
    detail: "Sesuai kebutuhan Anda",
  },
];
