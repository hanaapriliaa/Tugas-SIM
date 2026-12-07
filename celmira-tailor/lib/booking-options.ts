import type {
  CelmiraDesignReference,
  GarmentCategoryId,
  GarmentCategoryOption,
  GarmentSpecifications,
  OrderDraft,
} from "@/lib/types/tailor";

export const garmentCategories: GarmentCategoryOption[] = [
  {
    id: "kebaya",
    index: "01",
    name: "Kebaya",
    description: "Brokat, lace, dan detail bordir untuk acara yang istimewa.",
    detail: "Kartini, modern, maupun potongan klasik",
    defaultLengthLabel: "Midi / selutut",
  },
  {
    id: "gamis",
    index: "02",
    name: "Gamis",
    description: "Potongan longgar yang nyaman, dari bahan harian hingga pesta.",
    detail: "Harian, syar'i, dan model pesta",
    defaultLengthLabel: "Maxi / semata kaki",
  },
  {
    id: "kemeja-pria",
    index: "03",
    name: "Kemeja",
    description: "Kerah, manset, dan ukuran yang presisi untuk pemakaian formal.",
    detail: "Formal, kerja, dan kasual",
    defaultLengthLabel: "Reguler pinggul",
  },
  {
    id: "blazer",
    index: "04",
    name: "Blazer",
    description: "Struktur rapi untuk kerja, wisuda, dan acara resmi.",
    detail: "Wanita dan pria",
    defaultLengthLabel: "Pinggul / semi-panjang",
  },
  {
    id: "mukena",
    index: "05",
    name: "Mukena",
    description: "Bahan yang adem dengan finishing nyaman untuk beribadah.",
    detail: "Harian, travel, dan hadiah",
    defaultLengthLabel: "Dewasa standar / custom",
  },
  {
    id: "busana-wisuda",
    index: "06",
    name: "Pakaian Wisuda",
    description: "Busana wisudawan dan pendamping dalam satu koordinasi.",
    detail: "Kebaya wisuda dan toga",
    defaultLengthLabel: "Midi / maxi",
  },
  {
    id: "busana-pernikahan",
    index: "07",
    name: "Pakaian Pernikahan",
    description: "Kebaya akad, gaun, dan busana keluarga untuk hari sakral.",
    detail: "Akad, resepsi, dan busana keluarga",
    defaultLengthLabel: "Maxi / ekor",
  },
  {
    id: "custom-lainnya",
    index: "08",
    name: "Pakaian Lainnya (Custom)",
    description: "Seragam keluarga, busana anak, hingga kebutuhan kelompok.",
    detail: "Sesuai kebutuhan Anda",
    defaultLengthLabel: "Sesuai model",
  },
];

export const celmiraDesignReferences: CelmiraDesignReference[] = [
  {
    id: "celmira-kebaya-brokat-panjang",
    title: "Kebaya Brokat Panjang",
    categoryId: "kebaya",
    subtitle: "Desain Koleksi Celmira",
    description:
      "Kebaya panjang bawah lutut dengan potongan fitted, kerah Shanghai, lengan panjang scallop, dan detail brokat floral.",
    sourceNote: "Koleksi Celmira Tailor",
    defaults: {
      fabric: "Brokat & Lace + Furing",
      colorName: "Maroon",
      colorHex: "#6a2733",
      sleeveStyle: "Lengan Panjang Scallop",
      collarStyle: "Kerah Shanghai",
      lengthOption: "Midi / Bawah Lutut",
    },
  },
  {
    id: "celmira-kebaya-puff-lace",
    title: "Kebaya Lengan Puff",
    categoryId: "kebaya",
    subtitle: "Desain Koleksi Celmira",
    description:
      "Kebaya panjang pinggul dengan lengan puff lembut, kerah Kartini V-Neck, dan detail brokat lace.",
    sourceNote: "Koleksi Celmira Tailor",
    defaults: {
      fabric: "Brokat & Lace + Furing",
      colorName: "Dusty Rose",
      colorHex: "#d9bdb2",
      sleeveStyle: "Lengan Puff",
      collarStyle: "Kerah Kartini / V-Neck",
      lengthOption: "Pinggul / Tunik Pendek",
    },
  },
  {
    id: "celmira-gamis-layer-flowy",
    title: "Gamis Flowy Detail Layer",
    categoryId: "gamis",
    subtitle: "Desain Koleksi Celmira",
    description:
      "Gamis panjang hingga mata kaki dengan aksen layer lembut, lengan balon manset, dan kerah bulat yang anggun.",
    sourceNote: "Koleksi Celmira Tailor",
    defaults: {
      fabric: "Ceruti / Chiffon + Furing",
      colorName: "Dusty Rose",
      colorHex: "#d9bdb2",
      sleeveStyle: "Lengan Balon + Manset",
      collarStyle: "Kerah Bulat",
      lengthOption: "Maxi / Semata Kaki",
    },
  },
  {
    id: "celmira-gamis-aline-klasik",
    title: "Gamis A-Line Polos",
    categoryId: "gamis",
    subtitle: "Desain Koleksi Celmira",
    description:
      "Gamis panjang hingga mata kaki dengan desain polos yang sederhana, kerah Shanghai, dan lengan lurus rapi.",
    sourceNote: "Koleksi Celmira Tailor",
    defaults: {
      fabric: "Wollycrepe / Crape",
      colorName: "Sage",
      colorHex: "#a8b3a1",
      sleeveStyle: "Lengan Panjang",
      collarStyle: "Kerah Shanghai",
      lengthOption: "Maxi / Semata Kaki",
    },
  },
  {
    id: "celmira-kemeja-klasik",
    title: "Kemeja Formal Lengan Panjang",
    categoryId: "kemeja-pria",
    subtitle: "Desain Koleksi Celmira",
    description:
      "Potongan kemeja formal pria dengan kerah klasik, plaket kancing rapi, dan manset presisi.",
    sourceNote: "Koleksi Celmira Tailor",
    defaults: {
      fabric: "Katun / Dobby",
      colorName: "Ivory",
      colorHex: "#f3e9de",
      sleeveStyle: "Lengan Panjang + Manset",
      collarStyle: "Kerah Kemeja Klasik",
      lengthOption: "Reguler Pinggul",
    },
  },
  {
    id: "celmira-kemeja-pendek",
    title: "Kemeja Formal Lengan Pendek",
    categoryId: "kemeja-pria",
    subtitle: "Desain Koleksi Celmira",
    description:
      "Kemeja pria potongan reguler dengan lengan pendek rapi dan kerah tegak modern.",
    sourceNote: "Koleksi Celmira Tailor",
    defaults: {
      fabric: "Katun Poplin",
      colorName: "Cocoa",
      colorHex: "#704f46",
      sleeveStyle: "Lengan Pendek",
      collarStyle: "Kerah Shanghai",
      lengthOption: "Reguler Pinggul",
    },
  },
  {
    id: "celmira-blazer-atelier",
    title: "Blazer Formal Lapel",
    categoryId: "blazer",
    subtitle: "Desain Koleksi Celmira",
    description:
      "Blazer berfuring dengan garis bahu tegas, kerah lapel klasik, dan kancing jas rapi.",
    sourceNote: "Koleksi Celmira Tailor",
    defaults: {
      fabric: "Semi-wool / Twill + Furing",
      colorName: "Espresso",
      colorHex: "#3b2b25",
      sleeveStyle: "Lengan Panjang Jas",
      collarStyle: "Kerah Lapel",
      lengthOption: "Reguler Pinggul",
    },
  },
  {
    id: "celmira-blazer-modern",
    title: "Blazer Semi-Panjang",
    categoryId: "blazer",
    subtitle: "Desain Koleksi Celmira",
    description:
      "Potongan blazer semi-panjang berstruktur dengan lapel rapi untuk acara resmi.",
    sourceNote: "Koleksi Celmira Tailor",
    defaults: {
      fabric: "Katun / Linen",
      colorName: "Cocoa",
      colorHex: "#704f46",
      sleeveStyle: "Lengan Panjang Jas",
      collarStyle: "Kerah Lapel",
      lengthOption: "Pinggul / Tunik Pendek",
    },
  },
  {
    id: "celmira-mukena-adem",
    title: "Mukena Renda Lembut",
    categoryId: "mukena",
    subtitle: "Desain Koleksi Celmira",
    description:
      "Set mukena dua bagian dengan lingkar wajah nyaman dan finishing renda halus.",
    sourceNote: "Koleksi Celmira Tailor",
    defaults: {
      fabric: "Katun Premium Adem",
      colorName: "Ivory",
      colorHex: "#f3e9de",
      sleeveStyle: "Potongan Mukena",
      collarStyle: "Tanpa Kerah (Lingkar Wajah)",
      lengthOption: "Dewasa Standar",
    },
  },
  {
    id: "celmira-mukena-terusan",
    title: "Mukena Terusan Adem",
    categoryId: "mukena",
    subtitle: "Desain Koleksi Celmira",
    description:
      "Mukena terusan praktis dengan bahan ringan dan tepi renda keliling yang rapi.",
    sourceNote: "Koleksi Celmira Tailor",
    defaults: {
      fabric: "Silk Lembut",
      colorName: "Sage",
      colorHex: "#a8b3a1",
      sleeveStyle: "Mukena Terusan (Lajuran)",
      collarStyle: "Tanpa Kerah (Lingkar Wajah)",
      lengthOption: "Maxi / Semata Kaki",
    },
  },
  {
    id: "celmira-wisuda-serasi",
    title: "Toga & Kebaya Wisuda",
    categoryId: "busana-wisuda",
    subtitle: "Desain Koleksi Celmira",
    description:
      "Busana wisuda dengan detail jubah toga, kerah samir rapi, dan potongan formal.",
    sourceNote: "Koleksi Celmira Tailor",
    defaults: {
      fabric: "Brokat & Lace + Furing",
      colorName: "Espresso",
      colorHex: "#3b2b25",
      sleeveStyle: "Lengan Panjang",
      collarStyle: "Kerah Kartini / V-Neck",
      lengthOption: "Maxi / Semata Kaki",
    },
  },
  {
    id: "celmira-wisuda-pendamping",
    title: "Busana Pendamping Wisuda",
    categoryId: "busana-wisuda",
    subtitle: "Desain Koleksi Celmira",
    description:
      "Koordinasi busana wisuda panjang dengan detail bordir halus dan palet warna senada.",
    sourceNote: "Koleksi Celmira Tailor",
    defaults: {
      fabric: "Satin / Silk",
      colorName: "Cocoa",
      colorHex: "#704f46",
      sleeveStyle: "Lengan Panjang Scallop",
      collarStyle: "Kerah Shanghai",
      lengthOption: "Midi / Bawah Lutut",
    },
  },
  {
    id: "celmira-pernikahan-sakral",
    title: "Kebaya Akad & Ekor",
    categoryId: "busana-pernikahan",
    subtitle: "Desain Koleksi Celmira",
    description:
      "Busana akad sakral dengan siluet anggun, detail bordir brokat, dan potongan panjang.",
    sourceNote: "Koleksi Celmira Tailor",
    defaults: {
      fabric: "Brokat & Lace + Furing",
      colorName: "Ivory",
      colorHex: "#f3e9de",
      sleeveStyle: "Lengan Panjang Scallop",
      collarStyle: "Kerah Shanghai",
      lengthOption: "Maxi / Semata Kaki",
    },
  },
  {
    id: "celmira-pernikahan-resepsi",
    title: "Gaun Resepsi Brokat",
    categoryId: "busana-pernikahan",
    subtitle: "Desain Koleksi Celmira",
    description:
      "Gaun pernikahan dengan siluet mengembang elegan dan aplikasi renda halus.",
    sourceNote: "Koleksi Celmira Tailor",
    defaults: {
      fabric: "Tulle / Organza + Furing",
      colorName: "Dusty Rose",
      colorHex: "#d9bdb2",
      sleeveStyle: "Lengan Puff",
      collarStyle: "Kerah Bulat",
      lengthOption: "Maxi / Semata Kaki",
    },
  },
  {
    id: "celmira-custom-keluarga",
    title: "Busana Custom & Seragam",
    categoryId: "custom-lainnya",
    subtitle: "Desain Koleksi Celmira",
    description:
      "Kebutuhan jahit custom seperti tunik keluarga, seragam acara, atau setelan khusus.",
    sourceNote: "Koleksi Celmira Tailor",
    defaults: {
      fabric: "Katun / Linen",
      colorName: "Sage",
      colorHex: "#a8b3a1",
      sleeveStyle: "Lengan Panjang",
      collarStyle: "Kerah Bulat",
      lengthOption: "Midi / Bawah Lutut",
    },
  },
  {
    id: "celmira-custom-tunik",
    title: "Tunik Custom Modern",
    categoryId: "custom-lainnya",
    subtitle: "Desain Koleksi Celmira",
    description:
      "Potongan tunik modern serbaguna dengan lengan manset dan kerah rapi.",
    sourceNote: "Koleksi Celmira Tailor",
    defaults: {
      fabric: "Wollycrepe / Crape",
      colorName: "Maroon",
      colorHex: "#6a2733",
      sleeveStyle: "Lengan Balon + Manset",
      collarStyle: "Kerah Shanghai",
      lengthOption: "Pinggul / Tunik Pendek",
    },
  },
];

export const fabricOptions = [
  "Brokat & Lace + Furing",
  "Ceruti / Chiffon + Furing",
  "Satin / Silk",
  "Katun / Linen",
  "Katun / Dobby",
  "Semi-wool / Twill + Furing",
  "Bahan dari pelanggan sendiri",
  "Konsultasi dengan tim Celmira",
] as const;

export const colorPaletteOptions = [
  { name: "Dusty Rose", hex: "#d9bdb2" },
  { name: "Merah", hex: "#b91c1c" },
  { name: "Maroon", hex: "#6a2733" },
  { name: "Cocoa", hex: "#704f46" },
  { name: "Espresso", hex: "#3b2b25" },
  { name: "Ivory", hex: "#f3e9de" },
  { name: "Sage", hex: "#a8b3a1" },
  { name: "Hitam", hex: "#231f20" },
  { name: "Navy", hex: "#243046" },
] as const;

export const sleeveOptions = [
  "Lengan Panjang",
  "Lengan Panjang Scallop",
  "Lengan Puff",
  "Lengan Balon + Manset",
  "Lengan 3/4",
  "Lengan Pendek",
  "Lengan Panjang Jas",
  "Potongan Mukena",
  "Sesuai Referensi Foto",
] as const;

export const collarOptions = [
  "Kerah Shanghai",
  "Kerah Kartini / V-Neck",
  "Kerah Bulat",
  "Kerah Kemeja Klasik",
  "Kerah Lapel",
  "Tanpa Kerah (Lingkar Wajah)",
  "Sesuai Referensi Foto",
] as const;

export const lengthOptions = [
  "Pinggul / Tunik Pendek",
  "Reguler Pinggul",
  "Midi / Bawah Lutut",
  "Maxi / Semata Kaki",
  "Dewasa Standar",
  "Sesuai Model",
] as const;

export const laceOptions = [
  "Tanpa renda tambahan",
  "Tepi lace scallop di ujung lengan & bawah",
  "Aplikasi renda tipis di dada / manset",
  "Renda mukena keliling",
  "Diskusikan saat konsultasi",
] as const;

export const embroideryOptions = [
  "Tanpa bordir tambahan",
  "Bordir motif floral halus",
  "Aplikasi payet / mutiara ringan",
  "Bordir menyesuaikan kain brokat",
  "Diskusikan saat konsultasi",
] as const;

export const buttonOptions = [
  "Tanpa kancing (polos)",
  "Kancing bungkus kain senada",
  "Kancing depan standar rapi",
  "Kancing mutiara / hias",
  "Kancing jas / blazer",
] as const;

export const zipperOptions = [
  "Resleting jepang belakang",
  "Resleting depan (busui friendly)",
  "Resleting samping tersembunyi",
  "Tanpa resleting (kancing penuh)",
  "Resleting lengan / manset",
] as const;

export function createInitialSpecifications(): GarmentSpecifications {
  return {
    fabric: "Brokat & Lace + Furing",
    customFabricNote: "",
    colorName: "Dusty Rose",
    colorHex: "#d9bdb2",
    motif: "Polos elegan",
    sleeveStyle: "Lengan Panjang",
    collarStyle: "Kerah Shanghai",
    lengthOption: "Midi / Bawah Lutut",
    laceDetail: "Tanpa renda tambahan",
    embroideryDetail: "Tanpa bordir tambahan",
    buttonStyle: "Kancing bungkus kain senada",
    zipperStyle: "Resleting jepang belakang",
    notes: "",
  };
}

export function createInitialOrderDraft(): OrderDraft {
  return {
    categoryId: "",
    designSource: "celmira",
    selectedCelmiraDesignId: "",
    selectedStudioDesignId: "",
    customDesignTitle: "",
    attachments: [],
    specifications: createInitialSpecifications(),
    measurements: {
      mode: "manual",
      values: {
        bust: "",
        waist: "",
        hip: "",
        shoulderWidth: "",
        sleeveLength: "",
        garmentLength: "",
        neckCircumference: "",
      },
      sampleGarmentNote: "",
      fitPreferenceNote: "",
    },
    customer: {
      fullName: "",
      whatsapp: "",
      email: "",
      alternativeContact: "",
    },
    delivery: {
      method: "pickup",
      addressLine: "",
      city: "",
      postalCode: "",
      courierNote: "",
    },
    targetDate: "",
    agreedToTerms: false,
    updatedAt: "",
  };
}

export function getCategoryById(id: GarmentCategoryId | ""): GarmentCategoryOption | undefined {
  return garmentCategories.find((item) => item.id === id);
}

export function getCategoryDefaultSpecifications(
  categoryId: GarmentCategoryId | ""
): GarmentSpecifications {
  const base = createInitialSpecifications();
  if (!categoryId) return base;
  const matched = celmiraDesignReferences.find((item) => item.categoryId === categoryId);
  const next = matched ? { ...base, ...matched.defaults } : { ...base };
  return {
    ...next,
    motif:
      categoryId === "kebaya" || categoryId === "busana-pernikahan" || categoryId === "busana-wisuda"
        ? "Motif brokat floral"
        : categoryId === "kemeja-pria"
          ? "Polos rapi"
          : categoryId === "mukena"
            ? "Polos elegan"
            : "Polos elegan",
    sleeveStyle:
      categoryId === "mukena" ? "Mukena Dua Bagian (Atasan & Bawahan)" : next.sleeveStyle,
    laceDetail:
      categoryId === "mukena"
        ? "Renda mukena keliling"
        : categoryId === "kebaya" || categoryId === "busana-pernikahan"
          ? "Tepi lace scallop di ujung lengan & bawah"
          : categoryId === "kemeja-pria" || categoryId === "blazer"
            ? "Tanpa renda tambahan"
            : base.laceDetail,
    buttonStyle:
      categoryId === "kemeja-pria"
        ? "Kancing depan standar rapi"
        : categoryId === "blazer"
          ? "Kancing jas / blazer"
          : categoryId === "mukena"
            ? "Tanpa kancing (polos)"
            : base.buttonStyle,
    zipperStyle:
      categoryId === "kemeja-pria" || categoryId === "blazer" || categoryId === "mukena"
        ? "Tanpa resleting (kancing penuh)"
        : base.zipperStyle,
  };
}

export type PreliminaryCostEstimate = {
  tailoringFeeLabel: string;
  tailoringFeeDetail: string;
  addOnFeeLabel: string;
  addOnFeeDetail: string;
  shippingFeeLabel: string;
  shippingFeeDetail: string;
  shippingNotCharged: boolean;
  totalEstimateLabel: string;
  totalEstimateNote: string;
};

export function buildPreliminaryCostEstimate(draft: OrderDraft): PreliminaryCostEstimate {
  const category = getCategoryById(draft.categoryId);
  const specs = draft.specifications;

  const requestedAddOns: string[] = [];
  if (specs.laceDetail && !specs.laceDetail.startsWith("Tanpa")) {
    requestedAddOns.push(specs.laceDetail);
  }
  if (specs.embroideryDetail && !specs.embroideryDetail.startsWith("Tanpa")) {
    requestedAddOns.push(specs.embroideryDetail);
  }
  if (
    specs.buttonStyle === "Kancing mutiara / hias" ||
    specs.buttonStyle === "Kancing jas / blazer"
  ) {
    requestedAddOns.push(specs.buttonStyle);
  }
  if (specs.customFabricNote.trim()) {
    requestedAddOns.push("Catatan bahan khusus");
  }

  const isPickup = draft.delivery.method === "pickup";

  return {
    tailoringFeeLabel: "Belum dihitung / menunggu konfirmasi admin",
    tailoringFeeDetail: category
      ? `Ditetapkan setelah peninjauan pola ${category.name} dan bahan (${specs.fabric}).`
      : "Ditetapkan admin setelah meninjau kategori, model, dan bahan pilihan Anda.",
    addOnFeeLabel:
      requestedAddOns.length > 0
        ? "Belum dihitung / menunggu konfirmasi admin"
        : "Tidak ada tambahan khusus (menunggu konfirmasi)",
    addOnFeeDetail:
      requestedAddOns.length > 0
        ? `Tambahan dipilih: ${requestedAddOns.join(" · ")}.`
        : "Belum ada aplikasi brokat/bordir/payet ekstra yang dipilih.",
    shippingFeeLabel: isPickup
      ? "Tidak dikenakan (Ambil langsung di butik)"
      : "Belum dihitung / menunggu konfirmasi admin",
    shippingFeeDetail: isPickup
      ? "Pelanggan mengambil pesanan langsung di Official Store Celmira Boutique Yogyakarta."
      : "Ongkos kirim dihitung terpisah setelah busana selesai dan ditimbang, tidak dianggap gratis.",
    shippingNotCharged: isPickup,
    totalEstimateLabel: "Menunggu penawaran resmi Celmira",
    totalEstimateNote:
      "Belum ada tagihan final saat pengajuan. Admin mengirimkan rincian biaya resmi sebelum pembayaran DP 50%.",
  };
}
