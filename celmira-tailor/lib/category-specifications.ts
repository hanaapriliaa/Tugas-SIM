import {
  celmiraDesignReferences,
  getCategoryDefaultSpecifications,
} from "./booking-options.ts";
import {
  DEFAULT_MEASUREMENT_TEMPLATES,
  getDefaultTemplateForCategory,
  getMeasurementTemplateById,
} from "./measurement-studio.ts";
import type {
  GarmentCategoryId,
  GarmentSpecifications,
  MeasurementTemplateConfig,
  MeasurementTemplateField,
  MeasurementTemplateId,
  OrderDraft,
} from "@/lib/types/tailor";

export type CategoryOptionChoice = {
  value: string;
  label: string;
  description?: string;
  visualKey?: string;
};

export type CategoryDetailSpecificationConfig = {
  fabrics: CategoryOptionChoice[];
  motifs: CategoryOptionChoice[];
  sleeveSectionLabel: string;
  sleeveSectionDescription: string;
  sleeves: CategoryOptionChoice[];
  supportsCollar: boolean;
  collars: CategoryOptionChoice[];
  lengths: CategoryOptionChoice[];
  supportsLace: boolean;
  laceOptions: CategoryOptionChoice[];
  supportsEmbroidery: boolean;
  embroideryOptions: CategoryOptionChoice[];
  supportsButtons: boolean;
  buttonOptions: CategoryOptionChoice[];
  supportsZipper: boolean;
  zipperOptions: CategoryOptionChoice[];
};

export type CategorySpecificationConfig = {
  categoryId: GarmentCategoryId;
  measurementTemplateId: MeasurementTemplateId;
  details: CategoryDetailSpecificationConfig;
  measurementFields: MeasurementTemplateField[];
};

const CONSULT_OPTION: CategoryOptionChoice = {
  value: "Konsultasi dengan tim Celmira",
  label: "Konsultasi dengan tim Celmira",
  description: "Diskusikan rekomendasi bahan terbaik sesuai acara Anda.",
};

const OWN_FABRIC_OPTION: CategoryOptionChoice = {
  value: "Kain dari Pelanggan",
  label: "Kain dari Pelanggan",
  description: "Material kain disediakan oleh pelanggan.",
};

const OTHER_FABRIC_OPTION: CategoryOptionChoice = {
  value: "Lainnya",
  label: "Lainnya",
  description: "Tuliskan jenis kain atau material yang diinginkan.",
};

const KEBAYA_DETAILS: CategoryDetailSpecificationConfig = {
  fabrics: [
    { value: "Brokat", label: "Brokat", description: "Kain brokat bertekstur khas kebaya." },
    { value: "Lace", label: "Lace", description: "Renda halus dengan motif elegan." },
    { value: "Tulle", label: "Tulle", description: "Jaring ringan lembut untuk aksen transparan." },
    { value: "Organza", label: "Organza", description: "Berstruktur ringan dengan kilau halus." },
    { value: "Satin / Silk", label: "Satin / Silk", description: "Kilau lembut dan jatuh halus untuk tampilan mewah." },
    { value: "Katun", label: "Katun", description: "Kain katun yang adem, lembut, dan nyaman dipakai." },
    { value: "Furing", label: "Furing", description: "Lapisan dalam agar nyaman dan tidak menerawang." },
    OWN_FABRIC_OPTION,
    OTHER_FABRIC_OPTION,
  ],
  motifs: [
    { value: "Brokat Penuh", label: "Brokat Penuh", visualKey: "brokat" },
    { value: "Bordir", label: "Bordir", visualKey: "brokat" },
    { value: "Floral", label: "Floral", visualKey: "floral" },
    { value: "Polos", label: "Polos", visualKey: "polos" },
    { value: "Sesuai Referensi", label: "Sesuai Referensi", visualKey: "polos" },
    { value: "Lainnya", label: "Lainnya", visualKey: "polos" },
  ],
  sleeveSectionLabel: "Model Lengan",
  sleeveSectionDescription: "Pilih potongan lengan yang nyaman dan serasi dengan kebaya.",
  sleeves: [
    { value: "Lengan Panjang", label: "Lengan Panjang", visualKey: "long" },
    { value: "Lengan Panjang Scallop", label: "Lengan Panjang Scallop", visualKey: "scallop" },
    { value: "Lengan Puff", label: "Lengan Puff", visualKey: "puff" },
    { value: "Lengan 3/4", label: "Lengan 3/4", visualKey: "three-quarter" },
    { value: "Lengan Pendek", label: "Lengan Pendek", visualKey: "short" },
    { value: "Sesuai Referensi", label: "Sesuai Referensi", visualKey: "long" },
    { value: "Lainnya", label: "Lainnya", visualKey: "long" },
  ],
  supportsCollar: true,
  collars: [
    { value: "Kerah Shanghai", label: "Kerah Shanghai", description: "Kerah tegak rapi membingkai leher." },
    { value: "Kerah Kartini / V-Neck", label: "Kerah Kartini / V-Neck", description: "Lipatan klasik V yang anggun." },
    { value: "Kerah Bulat", label: "Kerah Bulat", description: "Garis leher lembut dan natural." },
    { value: "Sesuai Referensi", label: "Sesuai Referensi", description: "Mengikuti contoh referensi." },
    { value: "Lainnya", label: "Lainnya", description: "Tuliskan model kerah yang diinginkan." },
  ],
  lengths: [
    { value: "Pinggul / Tunik Pendek", label: "Pinggul / Tunik Pendek", description: "Berhenti tepat di bawah pinggul." },
    { value: "Midi / Bawah Lutut", label: "Midi / Bawah Lutut", description: "Panjang kebaya modern/tunik hingga lutut." },
    { value: "Maxi / Semata Kaki", label: "Maxi / Semata Kaki", description: "Potongan panjang hingga mata kaki." },
    { value: "Sesuai Referensi", label: "Sesuai Referensi", description: "Mengikuti proporsi acuan desain." },
    { value: "Lainnya", label: "Lainnya", description: "Tuliskan panjang pakaian yang diinginkan." },
  ],
  supportsLace: true,
  laceOptions: [
    { value: "Renda tipis pada bagian tertentu", label: "Renda tipis pada bagian tertentu" },
    { value: "Manset dengan tambahan lace", label: "Manset dengan tambahan lace" },
    {
      value: "Tepi lace scallop pada lengan dan bagian bawah pakaian",
      label: "Tepi lace scallop pada lengan dan bagian bawah pakaian",
    },
    { value: "Renda penuh pada bagian depan", label: "Renda penuh pada bagian depan" },
    { value: "Tanpa renda / lace tambahan", label: "Tanpa renda / lace tambahan" },
  ],
  supportsEmbroidery: true,
  embroideryOptions: [
    { value: "Bordir pada bagian dada", label: "Bordir pada bagian dada" },
    { value: "Bordir pada bagian lengan", label: "Bordir pada bagian lengan" },
    { value: "Bordir pada bagian bawah pakaian", label: "Bordir pada bagian bawah pakaian" },
    { value: "Tambahan payet", label: "Tambahan payet" },
    { value: "Kombinasi bordir dan payet", label: "Kombinasi bordir dan payet" },
    { value: "Tanpa bordir / payet tambahan", label: "Tanpa bordir / payet tambahan" },
  ],
  supportsButtons: true,
  buttonOptions: [
    { value: "Kancing bungkus kain senada", label: "Kancing bungkus kain senada" },
    { value: "Kancing mutiara / hias", label: "Kancing mutiara / hias" },
    { value: "Tanpa kancing", label: "Tanpa kancing" },
  ],
  supportsZipper: true,
  zipperOptions: [
    { value: "Resleting jepang belakang", label: "Resleting jepang belakang" },
    { value: "Resleting depan (busui friendly)", label: "Resleting depan (busui friendly)" },
    { value: "Resleting samping tersembunyi", label: "Resleting samping tersembunyi" },
    { value: "Tanpa resleting", label: "Tanpa resleting" },
  ],
};

const GAMIS_DETAILS: CategoryDetailSpecificationConfig = {
  fabrics: [
    {
      value: "Ceruti / Chiffon + Furing",
      label: "Ceruti / Chiffon + Furing",
      description: "Ringan dan jatuh mengalir dengan furing penuh yang adem.",
    },
    {
      value: "Wollycrepe / Crape + Furing",
      label: "Wollycrepe / Crape",
      description: "Tekstur pasir halus, tidak mudah kusut, nyaman dipakai lama.",
    },
    {
      value: "Katun / Linen",
      label: "Katun / Linen",
      description: "Menyerap keringat dan sejuk untuk gamis harian maupun semi-formal.",
    },
    {
      value: "Satin / Silk",
      label: "Satin / Silk",
      description: "Permukaan berkilau lembut untuk gamis pesta dan seragam.",
    },
    OWN_FABRIC_OPTION,
    CONSULT_OPTION,
  ],
  motifs: [
    { value: "Polos elegan", label: "Polos elegan", visualKey: "polos" },
    { value: "Motif floral halus", label: "Motif floral halus", visualKey: "floral" },
    { value: "Motif geometris ringan", label: "Motif geometris ringan", visualKey: "geometric" },
    { value: "Motif brokat aksen", label: "Motif brokat aksen", visualKey: "brokat" },
  ],
  sleeveSectionLabel: "Model Lengan",
  sleeveSectionDescription: "Pilih detail lengan dan kenyamanan wudhu untuk gamis Anda.",
  sleeves: [
    { value: "Lengan Panjang", label: "Lengan Lurus Panjang", visualKey: "long" },
    { value: "Lengan Balon + Manset", label: "Lengan Balon + Manset", visualKey: "balloon" },
    { value: "Lengan 3/4", label: "Lengan 3/4", visualKey: "three-quarter" },
    { value: "Lengan Panjang Scallop", label: "Lengan Renda / Scallop", visualKey: "scallop" },
    { value: "Sesuai Referensi Foto", label: "Sesuai Referensi Foto", visualKey: "long" },
  ],
  supportsCollar: true,
  collars: [
    { value: "Kerah Bulat", label: "Kerah Bulat", description: "Nyaman dan serasi dengan hijab maupun khimar." },
    { value: "Kerah Shanghai", label: "Kerah Shanghai", description: "Memberi aksen jenjang yang rapi." },
    { value: "Kerah Kartini / V-Neck", label: "Kerah V-Neck", description: "Siluet V lembut di bagian leher." },
    { value: "Sesuai Referensi Foto", label: "Sesuai Referensi Foto", description: "Mengikuti referensi foto pilihan." },
  ],
  lengths: [
    { value: "Midi / Bawah Lutut", label: "Midi / Bawah Lutut", description: "Gamis tunik / panjang tanggung." },
    { value: "Maxi / Semata Kaki", label: "Maxi / Semata Kaki", description: "Panjang gamis penuh hingga mata kaki." },
    { value: "Sesuai Model", label: "Sesuai Model", description: "Menyesuaikan tinggi badan pelanggan." },
  ],
  supportsLace: true,
  laceOptions: [
    { value: "Tanpa renda tambahan", label: "Tanpa renda tambahan" },
    { value: "Aplikasi renda tipis di dada / manset", label: "Renda tipis di dada / manset" },
    { value: "Tepi lace scallop di ujung lengan & bawah", label: "Aksen brokat / lace tepi" },
  ],
  supportsEmbroidery: true,
  embroideryOptions: [
    { value: "Tanpa bordir tambahan", label: "Tanpa bordir tambahan" },
    { value: "Bordir motif floral halus", label: "Bordir motif floral halus" },
    { value: "Aplikasi payet / mutiara ringan", label: "Payet / mutiara ringan" },
  ],
  supportsButtons: true,
  buttonOptions: [
    { value: "Kancing bungkus kain senada", label: "Kancing manset / hias senada" },
    { value: "Kancing mutiara / hias", label: "Kancing mutiara / hias" },
    { value: "Tanpa kancing (polos)", label: "Tanpa kancing (polos)" },
  ],
  supportsZipper: true,
  zipperOptions: [
    { value: "Resleting depan (busui friendly)", label: "Resleting depan (busui friendly)" },
    { value: "Resleting jepang belakang", label: "Resleting jepang belakang" },
    { value: "Resleting lengan / manset", label: "Resleting wudhu di lengan" },
  ],
};

const SHIRT_DETAILS: CategoryDetailSpecificationConfig = {
  fabrics: [
    {
      value: "Katun / Linen",
      label: "Katun / Linen",
      description: "Adem dan bernapas baik untuk pemakaian seharian.",
    },
    {
      value: "Katun Poplin",
      label: "Katun Poplin",
      description: "Tenunan rapat dan halus untuk tampilan kemeja formal rapi.",
    },
    {
      value: "Katun Oxford",
      label: "Katun Oxford",
      description: "Sedikit lebih tebal dan berstruktur untuk kemeja kerja maupun kasual.",
    },
    {
      value: "Katun / Dobby",
      label: "Katun / Dobby",
      description: "Memiliki tekstur anyaman geometris tipis yang elegan.",
    },
    OWN_FABRIC_OPTION,
    CONSULT_OPTION,
  ],
  motifs: [
    { value: "Polos rapi", label: "Polos rapi", visualKey: "polos" },
    { value: "Garis-garis halus (stripe)", label: "Garis-garis (Stripe)", visualKey: "stripe" },
    { value: "Kotak-kotak klasik", label: "Kotak-kotak klasik", visualKey: "plaid" },
    { value: "Tekstur dobby", label: "Tekstur dobby halus", visualKey: "geometric" },
  ],
  sleeveSectionLabel: "Model Lengan",
  sleeveSectionDescription: "Pilih panjang lengan kemeja dan gaya mansetnya.",
  sleeves: [
    { value: "Lengan Panjang + Manset", label: "Lengan Panjang + Manset", visualKey: "tailored" },
    { value: "Lengan Pendek", label: "Lengan Pendek", visualKey: "short" },
    { value: "Sesuai Referensi Foto", label: "Sesuai Referensi Foto", visualKey: "long" },
  ],
  supportsCollar: true,
  collars: [
    { value: "Kerah Kemeja Klasik", label: "Kerah Kemeja Klasik", description: "Kerah berpenyangga rapi untuk formal & dasi." },
    { value: "Kerah Shanghai", label: "Kerah Shanghai / Mandarin", description: "Kerah tegak modern tanpa daun kerah." },
    { value: "Sesuai Referensi Foto", label: "Sesuai Referensi Foto", description: "Menyesuaikan contoh kemeja." },
  ],
  lengths: [
    { value: "Reguler Pinggul", label: "Reguler Pinggul", description: "Standar untuk dipakai di luar atau dimasukkan." },
    { value: "Pinggul / Tunik Pendek", label: "Potongan Semi-Tunik", description: "Sedikit lebih panjang menutup pinggul." },
  ],
  supportsLace: false,
  laceOptions: [{ value: "Tanpa renda tambahan", label: "Tanpa renda" }],
  supportsEmbroidery: false,
  embroideryOptions: [{ value: "Tanpa bordir tambahan", label: "Tanpa bordir" }],
  supportsButtons: true,
  buttonOptions: [
    { value: "Kancing depan standar rapi", label: "Plaket kancing depan rapi" },
    { value: "Kancing bungkus kain senada", label: "Kancing bungkus senada" },
  ],
  supportsZipper: false,
  zipperOptions: [{ value: "Tanpa resleting (kancing penuh)", label: "Kancing penuh (saku dada rapi)" }],
};

const BLAZER_DETAILS: CategoryDetailSpecificationConfig = {
  fabrics: [
    {
      value: "Semi-wool / Twill + Furing",
      label: "Semi-wool / Twill + Furing",
      description: "Berstruktur tegas dan tidak mudah kusut untuk acara formal.",
    },
    {
      value: "Katun / Linen",
      label: "Katun / Linen Tebal + Furing",
      description: "Tampilan rapi yang tetap sejuk untuk iklim tropis.",
    },
    OWN_FABRIC_OPTION,
    CONSULT_OPTION,
  ],
  motifs: [
    { value: "Polos rapi", label: "Polos berstruktur", visualKey: "polos" },
    { value: "Garis-garis halus (stripe)", label: "Garis pinstripe halus", visualKey: "stripe" },
    { value: "Kotak-kotak klasik", label: "Kotak-kotak blazer", visualKey: "plaid" },
  ],
  sleeveSectionLabel: "Model Lengan",
  sleeveSectionDescription: "Pilih potongan lengan blazer dan kancing ujung lengan.",
  sleeves: [
    { value: "Lengan Panjang Jas", label: "Lengan Panjang Jas", visualKey: "tailored" },
    { value: "Lengan 3/4", label: "Lengan 3/4", visualKey: "three-quarter" },
    { value: "Sesuai Referensi Foto", label: "Sesuai Referensi Foto", visualKey: "tailored" },
  ],
  supportsCollar: true,
  collars: [
    { value: "Kerah Lapel", label: "Kerah Lapel Jas", description: "Lipatan lapel klasik khas blazer formal." },
    { value: "Kerah Shanghai", label: "Kerah Shanghai Modern", description: "Garis leher tegak minimalis." },
    { value: "Sesuai Referensi Foto", label: "Sesuai Referensi Foto", description: "Mengikuti model foto." },
  ],
  lengths: [
    { value: "Reguler Pinggul", label: "Pinggul Standar", description: "Panjang klasik blazer kantor & wisuda." },
    { value: "Pinggul / Tunik Pendek", label: "Semi-Panjang", description: "Menutup pinggul secara rapi." },
  ],
  supportsLace: false,
  laceOptions: [{ value: "Tanpa renda tambahan", label: "Tanpa renda" }],
  supportsEmbroidery: false,
  embroideryOptions: [{ value: "Tanpa bordir tambahan", label: "Tanpa bordir" }],
  supportsButtons: true,
  buttonOptions: [
    { value: "Kancing jas / blazer", label: "Kancing jas / blazer" },
    { value: "Kancing bungkus kain senada", label: "Kancing bungkus kain senada" },
  ],
  supportsZipper: false,
  zipperOptions: [{ value: "Tanpa resleting (kancing penuh)", label: "Tanpa resleting (saku & furing penuh)" }],
};

const MUKENA_DETAILS: CategoryDetailSpecificationConfig = {
  fabrics: [
    {
      value: "Katun / Linen",
      label: "Katun Premium Adem",
      description: "Ringan, menyerap keringat, nyaman untuk shalat harian.",
    },
    {
      value: "Rayon Twill Adem",
      label: "Rayon Adem",
      description: "Sangat lembut, dingin di kulit, dan jatuh natural.",
    },
    {
      value: "Satin / Silk",
      label: "Silk Lembut",
      description: "Halus, ringan dilipat untuk travel maupun hadiah.",
    },
    OWN_FABRIC_OPTION,
    CONSULT_OPTION,
  ],
  motifs: [
    { value: "Polos elegan", label: "Polos bersih", visualKey: "polos" },
    { value: "Motif floral halus", label: "Floral lembut", visualKey: "floral" },
    { value: "Bordir halus klasik", label: "Bordir mukena", visualKey: "brokat" },
  ],
  sleeveSectionLabel: "Model Mukena",
  sleeveSectionDescription: "Pilih potongan mukena dua bagian atau terusan.",
  sleeves: [
    {
      value: "Mukena Dua Bagian (Atasan & Bawahan)",
      label: "Mukena Dua Bagian (Atasan & Bawahan)",
      visualKey: "mukena-twopiece",
    },
    {
      value: "Mukena Terusan",
      label: "Mukena Terusan (Lajuran)",
      visualKey: "mukena-onepiece",
    },
    {
      value: "Potongan Mukena",
      label: "Mukena Travel Ringkas",
      visualKey: "mukena-twopiece",
    },
  ],
  supportsCollar: false,
  collars: [
    { value: "Tanpa Kerah (Lingkar Wajah)", label: "Lingkar Wajah Nyaman", description: "Dilengkapi tali atau karet halus." },
  ],
  lengths: [
    { value: "Dewasa Standar", label: "Dewasa Standar", description: "Jatuhan depan dan belakang proporsional." },
    { value: "Maxi / Semata Kaki", label: "Dewasa Jumbo / Syar'i", description: "Lebih longgar dan menutup sempurna." },
    { value: "Sesuai Model", label: "Sesuai Ukuran Custom", description: "Menyesuaikan ukuran depan & belakang Anda." },
  ],
  supportsLace: true,
  laceOptions: [
    { value: "Renda mukena keliling", label: "Renda mukena keliling" },
    { value: "Tepi lace scallop di ujung lengan & bawah", label: "Lace scallop tepi lembut" },
    { value: "Tanpa renda tambahan", label: "Polos tanpa renda" },
  ],
  supportsEmbroidery: true,
  embroideryOptions: [
    { value: "Tanpa bordir tambahan", label: "Tanpa bordir tambahan" },
    { value: "Bordir motif floral halus", label: "Bordir motif floral tepi" },
  ],
  supportsButtons: false,
  buttonOptions: [{ value: "Tanpa kancing (polos)", label: "Tanpa kancing" }],
  supportsZipper: false,
  zipperOptions: [{ value: "Tanpa resleting (kancing penuh)", label: "Tali kepala / dagu nyaman" }],
};

function buildCategoryMeasurements(
  categoryId: GarmentCategoryId,
  templates: MeasurementTemplateConfig[]
): MeasurementTemplateField[] {
  const templateId = getDefaultTemplateForCategory(categoryId);
  const template = getMeasurementTemplateById(templateId, templates);
  const fieldsByKey = new Map(template.fields.map((f) => [f.key, { ...f }]));
  const cloneOr = (key: string, patch?: Partial<MeasurementTemplateField>): MeasurementTemplateField | null => {
    const base = fieldsByKey.get(key);
    if (!base) return null;
    return { ...base, ...patch };
  };

  if (categoryId === "kemeja-pria") {
    const atasanTpl = getMeasurementTemplateById("atasan", templates);
    const map = new Map(atasanTpl.fields.map((f) => [f.key, f]));
    return [
      { ...map.get("neckCircumference")!, required: true, label: "Lingkar leher", shortLabel: "Lingkar leher" },
      { ...map.get("bust")!, label: "Lingkar dada", shortLabel: "Lingkar dada" },
      { ...map.get("waist")!, label: "Lingkar pinggang", shortLabel: "Lingkar pinggang" },
      { ...map.get("shoulderWidth")!, label: "Lebar bahu", shortLabel: "Lebar bahu" },
      { ...map.get("garmentLength")!, label: "Panjang badan", shortLabel: "Panjang badan", min: 58, max: 95, defaultValue: 72 },
      { ...map.get("sleeveLength")!, label: "Panjang lengan", shortLabel: "Panjang lengan" },
      {
        key: "wristCircumference",
        storageTarget: "extra",
        label: "Lingkar pergelangan tangan (manset)",
        shortLabel: "Lingkar manset",
        required: false,
        unit: "cm",
        min: 14,
        max: 28,
        step: 0.5,
        defaultValue: 21,
        guideTitle: "Cara mengukur lingkar pergelangan tangan",
        guideSteps: [
          "Lingkarkan pita ukur tepat di tulang pergelangan tangan.",
          "Tambahkan kelonggaran 1,5–2 cm agar manset nyaman dikancingkan.",
        ],
        tip: "Penting untuk kemeja lengan panjang berkancing manset.",
        mannequinAnchor: "sleeve",
      },
    ];
  }

  if (categoryId === "kebaya" || categoryId === "busana-wisuda" || categoryId === "busana-pernikahan") {
    const formalTpl = getMeasurementTemplateById("busana-formal", templates);
    const gamisTpl = getMeasurementTemplateById("gamis", templates);
    const formalMap = new Map(formalTpl.fields.map((f) => [f.key, f]));
    const gamisMap = new Map(gamisTpl.fields.map((f) => [f.key, f]));
    const lengthLabel = categoryId === "kebaya" ? "Panjang kebaya" : "Panjang busana";
    return [
      { ...formalMap.get("bust")!, label: "Lingkar dada", shortLabel: "Lingkar dada" },
      { ...formalMap.get("waist")!, label: "Lingkar pinggang", shortLabel: "Lingkar pinggang" },
      { ...formalMap.get("hip")!, required: true, label: "Lingkar panggul", shortLabel: "Lingkar panggul" },
      { ...formalMap.get("shoulderWidth")!, label: "Lebar bahu", shortLabel: "Lebar bahu" },
      {
        key: "armCircumference",
        storageTarget: "extra",
        label: "Lingkar lengan / kerung",
        shortLabel: "Lingkar lengan",
        required: false,
        unit: "cm",
        min: 22,
        max: 56,
        step: 0.5,
        defaultValue: 32,
        guideTitle: "Cara mengukur lingkar lengan atas",
        guideSteps: [
          "Lingkarkan pita ukur pada bagian pangkal lengan atas yang paling lebar.",
          "Pastikan posisi lengan rileks di samping tubuh.",
        ],
        tip: "Membantu lengan brokat tetap nyaman dan tidak menekan ketiak.",
        mannequinAnchor: "sleeve",
      },
      { ...formalMap.get("sleeveLength")!, label: "Panjang lengan", shortLabel: "Panjang lengan" },
      { ...gamisMap.get("garmentLength")!, label: lengthLabel, shortLabel: lengthLabel, min: 52, max: 185, defaultValue: categoryId === "kebaya" ? 85 : 132 },
      { ...formalMap.get("neckCircumference")!, required: false, label: "Lingkar leher", shortLabel: "Lingkar leher" },
    ];
  }

  if (categoryId === "gamis") {
    return [
      cloneOr("bust")!,
      cloneOr("waist")!,
      cloneOr("hip", { required: true })!,
      cloneOr("shoulderWidth")!,
      cloneOr("sleeveLength")!,
      {
        key: "wristCircumference",
        storageTarget: "extra",
        label: "Lingkar pergelangan tangan",
        shortLabel: "Pergelangan",
        required: false,
        unit: "cm",
        min: 14,
        max: 28,
        step: 0.5,
        defaultValue: 20,
        guideTitle: "Cara mengukur lingkar pergelangan tangan",
        guideSteps: [
          "Lingkarkan pita ukur mengelilingi pergelangan tangan dengan kondisi rileks.",
          "Sisakan 1–2 cm bila menginginkan bukaan manset yang mudah saat berwudhu.",
        ],
        tip: "Membantu ukuran manset kancing atau karet gamis tetap nyaman.",
        mannequinAnchor: "sleeve",
      },
      cloneOr("garmentLength", { label: "Panjang gamis", shortLabel: "Panjang gamis" })!,
      cloneOr("neckCircumference", { required: false })!,
    ];
  }

  if (categoryId === "mukena") {
    return [
      cloneOr("neckCircumference", { label: "Lingkar / bukaan wajah", shortLabel: "Bukaan wajah" })!,
      cloneOr("shoulderWidth", { required: false, label: "Lebar bahu", shortLabel: "Lebar bahu" })!,
      cloneOr("garmentLength", { label: "Panjang atasan mukena", shortLabel: "Panjang atasan" })!,
      cloneOr("backLength", { label: "Panjang belakang mukena", shortLabel: "Panjang belakang" })!,
      {
        key: "skirtLength",
        storageTarget: "extra",
        label: "Panjang bawahan / rok mukena",
        shortLabel: "Panjang bawahan",
        required: false,
        unit: "cm",
        min: 85,
        max: 140,
        step: 1,
        defaultValue: 112,
        guideTitle: "Cara mengukur panjang bawahan mukena",
        guideSteps: [
          "Ukur dari garis pinggang turun lurus hingga menutup mata kaki.",
          "Tambahkan 3–5 cm bila menginginkan bawahan lebih panjang saat rukuk.",
        ],
        tip: "Berlaku untuk mukena dua bagian; biarkan kosong jika memilih mukena terusan.",
        mannequinAnchor: "length",
      },
      {
        key: "waistElastic",
        storageTarget: "extra",
        label: "Lingkar pinggang karet bawahan",
        shortLabel: "Pinggang bawahan",
        required: false,
        unit: "cm",
        min: 55,
        max: 145,
        step: 1,
        defaultValue: 78,
        guideTitle: "Cara mengukur lingkar pinggang bawahan",
        guideSteps: [
          "Lingkarkan pita ukur pada bagian pinggang tempat karet bawahan mukena berada.",
        ],
        tip: "Membantu tim mengatur tarikan karet pinggang agar tidak menekan perut.",
        mannequinAnchor: "waist",
      },
    ];
  }

  return template.fields.map((field) => ({ ...field }));
}

export function getCategorySpecificationConfig(
  categoryId: GarmentCategoryId | "",
  templates: MeasurementTemplateConfig[] = DEFAULT_MEASUREMENT_TEMPLATES
): CategorySpecificationConfig {
  const effectiveCategory: GarmentCategoryId = categoryId || "gamis";

  const detailsByCategory: Record<GarmentCategoryId, CategoryDetailSpecificationConfig> = {
    kebaya: KEBAYA_DETAILS,
    gamis: GAMIS_DETAILS,
    "kemeja-pria": SHIRT_DETAILS,
    blazer: BLAZER_DETAILS,
    mukena: MUKENA_DETAILS,
    "busana-wisuda": KEBAYA_DETAILS,
    "busana-pernikahan": KEBAYA_DETAILS,
    "custom-lainnya": GAMIS_DETAILS,
  };

  return {
    categoryId: effectiveCategory,
    measurementTemplateId: getDefaultTemplateForCategory(effectiveCategory),
    details: detailsByCategory[effectiveCategory],
    measurementFields: buildCategoryMeasurements(effectiveCategory, templates),
  };
}

function hasCustomSpecificationsApplied(
  draft: OrderDraft,
  prevCategoryId: GarmentCategoryId | ""
): boolean {
  if (!prevCategoryId) return false;
  const baseline = getCategoryDefaultSpecifications(prevCategoryId);
  const spec = draft.specifications;
  const specChanged =
    spec.fabric !== baseline.fabric ||
    spec.colorName !== baseline.colorName ||
    spec.colorHex !== baseline.colorHex ||
    (spec.motif ?? "") !== (baseline.motif ?? "") ||
    spec.sleeveStyle !== baseline.sleeveStyle ||
    spec.collarStyle !== baseline.collarStyle ||
    spec.lengthOption !== baseline.lengthOption ||
    spec.laceDetail !== baseline.laceDetail ||
    spec.embroideryDetail !== baseline.embroideryDetail ||
    spec.buttonStyle !== baseline.buttonStyle ||
    spec.zipperStyle !== baseline.zipperStyle ||
    Boolean(spec.customFabricNote.trim()) ||
    Boolean(spec.notes.trim());

  const hasEnteredMeasurements = Object.values(draft.measurements.values).some(
    (v) => v.trim().length > 0
  );

  return specChanged || hasEnteredMeasurements;
}

export function reconcileDraftForCategorySwitch(
  prevDraft: OrderDraft,
  nextCategoryId: GarmentCategoryId
): {
  nextDraft: OrderDraft;
  requiresConfirmation: boolean;
  resetSummary: string[];
} {
  const prevCategory = prevDraft.categoryId;
  const nextConfig = getCategorySpecificationConfig(nextCategoryId);
  const nextDefaults = getCategoryDefaultSpecifications(nextCategoryId);
  const matchingRef = celmiraDesignReferences.find((item) => item.categoryId === nextCategoryId);

  const prevSpecs = prevDraft.specifications;
  const resetSummary: string[] = [];

  const nextSpecs: GarmentSpecifications = { ...prevSpecs };

  const fabricAllowed = nextConfig.details.fabrics.some((f) => f.value === prevSpecs.fabric);
  if (!fabricAllowed) {
    nextSpecs.fabric = nextDefaults.fabric;
    resetSummary.push("Pilihan kain");
  }

  const motifAllowed = nextConfig.details.motifs.some(
    (m) => m.value === (prevSpecs.motif ?? "")
  );
  if (!motifAllowed) {
    nextSpecs.motif = nextDefaults.motif;
    resetSummary.push("Motif busana");
  }

  const sleeveAllowed = nextConfig.details.sleeves.some((s) => s.value === prevSpecs.sleeveStyle);
  if (!sleeveAllowed) {
    nextSpecs.sleeveStyle = nextDefaults.sleeveStyle;
    resetSummary.push(nextConfig.details.sleeveSectionLabel);
  }

  if (!nextConfig.details.supportsCollar) {
    nextSpecs.collarStyle = nextConfig.details.collars[0]?.value ?? "Tanpa Kerah (Lingkar Wajah)";
  } else if (!nextConfig.details.collars.some((c) => c.value === prevSpecs.collarStyle)) {
    nextSpecs.collarStyle = nextDefaults.collarStyle;
    resetSummary.push("Model kerah");
  }

  if (!nextConfig.details.lengths.some((l) => l.value === prevSpecs.lengthOption)) {
    nextSpecs.lengthOption = nextDefaults.lengthOption;
    resetSummary.push("Panjang busana");
  }

  if (!nextConfig.details.supportsLace) {
    nextSpecs.laceDetail = "Tanpa renda tambahan";
  } else if (!nextConfig.details.laceOptions.some((l) => l.value === prevSpecs.laceDetail)) {
    nextSpecs.laceDetail = nextDefaults.laceDetail;
  }

  if (!nextConfig.details.supportsEmbroidery) {
    nextSpecs.embroideryDetail = "Tanpa bordir tambahan";
  } else if (
    !nextConfig.details.embroideryOptions.some((e) => e.value === prevSpecs.embroideryDetail)
  ) {
    nextSpecs.embroideryDetail = nextDefaults.embroideryDetail;
  }

  if (!nextConfig.details.buttonOptions.some((b) => b.value === prevSpecs.buttonStyle)) {
    nextSpecs.buttonStyle = nextDefaults.buttonStyle;
  }
  if (!nextConfig.details.zipperOptions.some((z) => z.value === prevSpecs.zipperStyle)) {
    nextSpecs.zipperStyle = nextDefaults.zipperStyle;
  }

  // Penyesuaian desain Tahap 1 saat berpindah kategori
  let nextSelectedCelmiraId = prevDraft.selectedCelmiraDesignId;
  if (prevDraft.designSource === "celmira") {
    const currentRef = celmiraDesignReferences.find(
      (item) => item.id === prevDraft.selectedCelmiraDesignId
    );
    if (!currentRef || currentRef.categoryId !== nextCategoryId) {
      nextSelectedCelmiraId = matchingRef?.id ?? "";
      if (!prevCategory || !hasCustomSpecificationsApplied(prevDraft, prevCategory)) {
        Object.assign(nextSpecs, nextDefaults);
      }
      if (prevCategory) {
        resetSummary.push("Referensi desain kategori");
      }
    }
  }

  // Penyesuaian daftar field ukuran berdasarkan kategori baru
  const allowedExtraKeys = new Set(
    nextConfig.measurementFields
      .filter((f) => f.storageTarget === "extra")
      .map((f) => f.key)
  );
  const nextExtraValues: Record<string, string> = {};
  if (prevDraft.measurements.extraValues) {
    for (const [k, v] of Object.entries(prevDraft.measurements.extraValues)) {
      if (allowedExtraKeys.has(k) && v.trim()) {
        nextExtraValues[k] = v;
      }
    }
  }

  const prevTemplateId = getDefaultTemplateForCategory(prevCategory);
  if (
    prevCategory &&
    prevCategory !== nextCategoryId &&
    prevTemplateId !== nextConfig.measurementTemplateId &&
    Object.values(prevDraft.measurements.values).some((v) => v.trim().length > 0)
  ) {
    resetSummary.push("Format pengukuran tubuh");
  }

  const nextDraft: OrderDraft = {
    ...prevDraft,
    categoryId: nextCategoryId,
    selectedCelmiraDesignId: nextSelectedCelmiraId,
    specifications: nextSpecs,
    measurements: {
      ...prevDraft.measurements,
      templateId:
        prevDraft.measurements.mode === "profile" && prevDraft.measurements.templateId
          ? prevDraft.measurements.templateId
          : nextConfig.measurementTemplateId,
      extraValues: Object.keys(nextExtraValues).length > 0 ? nextExtraValues : undefined,
    },
  };

  const requiresConfirmation =
    Boolean(prevCategory) &&
    prevCategory !== nextCategoryId &&
    hasCustomSpecificationsApplied(prevDraft, prevCategory) &&
    resetSummary.length > 0;

  return {
    nextDraft,
    requiresConfirmation,
    resetSummary: Array.from(new Set(resetSummary)),
  };
}
