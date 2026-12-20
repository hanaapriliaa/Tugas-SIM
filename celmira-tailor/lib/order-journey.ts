import type {
  CustomerJourneyStage,
  OrderQuoteSection,
  OrderStatus,
  ProductionStage,
  QuoteSectionContent,
  QuoteSectionKey,
  QuoteSectionStatus,
  SubmittedOrder,
} from "@/lib/types/tailor";

/**
 * Satu sumber label untuk enam tahap pelanggan.
 *
 * Enam tahap ini adalah tampilan di atas 13 `OrderStatus` dan 10
 * `ProductionStage` yang tetap dipakai admin. Tidak ada status baru yang
 * diciptakan di sini; pemetaan hanya membaca status asli.
 */
export type CustomerJourneyKey =
  | "pengajuan"
  | "konfirmasi"
  | "pembayaran"
  | "proses"
  | "pengiriman"
  | "selesai"
  | "dibatalkan";

export type JourneyTone = "neutral" | "info" | "warning" | "success" | "danger";

export type CustomerJourneyStageDefinition = {
  stage: CustomerJourneyStage;
  key: Exclude<CustomerJourneyKey, "dibatalkan">;
  label: string;
  description: string;
};

export const CUSTOMER_JOURNEY_STAGES: readonly CustomerJourneyStageDefinition[] = [
  {
    stage: 1,
    key: "pengajuan",
    label: "Pengajuan",
    description: "Pengajuan diterima dan menunggu peninjauan admin.",
  },
  {
    stage: 2,
    key: "konfirmasi",
    label: "Konfirmasi",
    description: "Admin mengirim penawaran desain, jadwal, dan harga untuk disetujui.",
  },
  {
    stage: 3,
    key: "pembayaran",
    label: "Pembayaran",
    description: "Invoice DP 50% terbit dan menunggu pembayaran serta verifikasi admin.",
  },
  {
    stage: 4,
    key: "proses",
    label: "Proses",
    description: "DP terverifikasi dan busana sedang dikerjakan.",
  },
  {
    stage: 5,
    key: "pengiriman",
    label: "Pengiriman",
    description: "Pelunasan dan serah terima pesanan sedang diproses.",
  },
  {
    stage: 6,
    key: "selesai",
    label: "Selesai",
    description: "Pesanan telah diterima atau diambil pelanggan.",
  },
];

export const CANCELLED_JOURNEY_LABEL = "Dibatalkan";

export const QUOTE_SECTION_LABELS: Record<QuoteSectionKey, string> = {
  design: "Desain",
  schedule: "Jadwal",
  price: "Harga",
};

export type JourneyDisplay = {
  stage: CustomerJourneyStage | null;
  key: CustomerJourneyKey;
  stageLabel: string;
  subStatus: string;
  helperText: string;
  badge: "Berlangsung" | "Perlu Tindakan" | "Selesai" | "Dibatalkan";
  tone: JourneyTone;
  quoteStatuses: Record<QuoteSectionKey, QuoteSectionStatus | "belum_dikirim">;
  paymentChip: string | null;
  isCancelled: boolean;
};

const PRODUCTION_STAGE_SEQUENCE: readonly ProductionStage[] = [
  "menunggu_produksi",
  "persiapan_bahan",
  "pemotongan_kain",
  "proses_penjahitan",
  "finishing_qc",
  "selesai_dikerjakan",
  "menunggu_pelunasan",
  "siap_dikirim_atau_diambil",
  "dalam_pengiriman_atau_siap_diambil",
  "pesanan_selesai",
];

const PRODUCTION_STAGE_LABELS: Record<ProductionStage, string> = {
  menunggu_produksi: "Menunggu Produksi",
  persiapan_bahan: "Persiapan Bahan",
  pemotongan_kain: "Pemotongan Kain",
  proses_penjahitan: "Proses Penjahitan",
  finishing_qc: "Finishing & QC",
  selesai_dikerjakan: "Selesai Dikerjakan",
  menunggu_pelunasan: "Menunggu Pelunasan",
  siap_dikirim_atau_diambil: "Siap Dikirim atau Diambil",
  dalam_pengiriman_atau_siap_diambil: "Dalam Pengiriman atau Siap Diambil",
  pesanan_selesai: "Pesanan Selesai",
};

function sectionStatusForInvoice(order: SubmittedOrder): QuoteSectionStatus {
  if (order.invoice.quoteStatus === "disetujui") return "disetujui";
  if (order.invoice.quoteStatus === "ditolak") return "perlu_revisi";
  return "menunggu_persetujuan";
}

function legacySection(
  order: SubmittedOrder,
  section: QuoteSectionKey,
  content: QuoteSectionContent,
  status: QuoteSectionStatus,
  timestamp: string
): OrderQuoteSection {
  return {
    id: `legacy-${section}-${order.id}`,
    section,
    version: 1,
    status,
    content,
    customerNote:
      section === "price" ? order.invoice.quoteRejectionReason : undefined,
    respondedAt: section === "price" ? order.invoice.quoteRespondedAt : undefined,
    createdBy: "system",
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

/**
 * Pesanan lama hanya punya satu penawaran harga. Agar tetap valid setelah
 * migrasi, penawaran lama dipetakan ke bagian `price`; bagian desain dan
 * jadwal dianggap sudah disetujui karena dulu disetujui sebagai satu paket.
 */
export function getOrderQuoteSections(order: SubmittedOrder): OrderQuoteSection[] {
  if (Array.isArray(order.quoteSections) && order.quoteSections.length > 0) {
    return order.quoteSections;
  }

  const hasLegacyQuote =
    Boolean(order.invoice.quoteSentAt) ||
    order.invoice.tailoringFee !== null ||
    order.invoice.quoteStatus !== "belum_dikirim";
  if (!hasLegacyQuote) return [];

  const timestamp =
    order.invoice.quoteSentAt ?? order.updatedAt ?? order.createdAt;
  const priceStatus = sectionStatusForInvoice(order);
  return [
    legacySection(
      order,
      "design",
      {
        title: order.designTitle,
        summary: `Desain ${order.categoryName} — ${order.designTitle}.`,
        designSnapshot: {
          designSource: order.designSource,
          designTitle: order.designTitle,
          designModelName: order.designModelName,
          selectedCelmiraDesignId: order.selectedCelmiraDesignId,
          selectedStudioDesignId: order.selectedStudioDesignId,
          attachments: order.attachments ?? [],
        },
        referenceFileIds: (order.attachments ?? []).map((file) => file.id),
      },
      priceStatus,
      timestamp
    ),
    legacySection(
      order,
      "schedule",
      {
        targetDate: order.targetDate,
        estimatedCompletionDate: order.estimatedCompletionDate ?? order.targetDate,
      },
      priceStatus,
      timestamp
    ),
    legacySection(
      order,
      "price",
      {
        tailoringFee: order.invoice.tailoringFee ?? 0,
        shippingFee: order.invoice.shippingFee,
        totalAmount:
          order.invoice.tailoringFee !== null
            ? order.invoice.tailoringFee + (order.invoice.shippingFee ?? 0)
            : 0,
        paymentMethod: "qris",
      },
      priceStatus,
      timestamp
    ),
  ];
}

export function getActiveQuoteSections(
  order: SubmittedOrder
): Map<QuoteSectionKey, OrderQuoteSection> {
  const active = new Map<QuoteSectionKey, OrderQuoteSection>();
  for (const section of getOrderQuoteSections(order)) {
    if (section.status === "digantikan") continue;
    const current = active.get(section.section);
    if (!current || section.version > current.version) {
      active.set(section.section, section);
    }
  }
  return active;
}

export function getQuoteStatuses(
  order: SubmittedOrder
): Record<QuoteSectionKey, QuoteSectionStatus | "belum_dikirim"> {
  const active = getActiveQuoteSections(order);
  return {
    design: active.get("design")?.status ?? "belum_dikirim",
    schedule: active.get("schedule")?.status ?? "belum_dikirim",
    price: active.get("price")?.status ?? "belum_dikirim",
  };
}

export function allQuoteSectionsApproved(order: SubmittedOrder): boolean {
  const active = getActiveQuoteSections(order);
  return (["design", "schedule", "price"] as const).every(
    (section) => active.get(section)?.status === "disetujui"
  );
}

export function hasQuoteSectionRevision(order: SubmittedOrder): boolean {
  const statuses = getQuoteStatuses(order);
  return Object.values(statuses).some((status) => status === "perlu_revisi");
}

export function isDpPaymentVerified(order: SubmittedOrder): boolean {
  return order.payments.some(
    (payment) =>
      payment.stage === "dp" && payment.verificationStatus === "terverifikasi"
  );
}

export function getProductionStageLabel(stage: ProductionStage): string {
  return PRODUCTION_STAGE_LABELS[stage] ?? stage;
}

export function getCustomerJourneyStageDefinition(
  stage: CustomerJourneyStage
): CustomerJourneyStageDefinition {
  return CUSTOMER_JOURNEY_STAGES.find((item) => item.stage === stage) ?? CUSTOMER_JOURNEY_STAGES[0];
}

function baseJourney(
  stage: CustomerJourneyStage,
  subStatus: string,
  helperText: string,
  badge: JourneyDisplay["badge"],
  tone: JourneyTone,
  quoteStatuses: JourneyDisplay["quoteStatuses"],
  paymentChip: string | null = null
): JourneyDisplay {
  const definition = getCustomerJourneyStageDefinition(stage);
  return {
    stage,
    key: definition.key,
    stageLabel: definition.label,
    subStatus,
    helperText,
    badge,
    tone,
    quoteStatuses,
    paymentChip,
    isCancelled: false,
  };
}

/**
 * Pemetaan terpusat dari status asli ke enam tahap pelanggan.
 * Jangan mengubah label di komponen lain; semua label diambil dari sini.
 */
export function getOrderJourney(order: SubmittedOrder): JourneyDisplay {
  const quoteStatuses = getQuoteStatuses(order);

  if (order.status === "dibatalkan") {
    return {
      stage: null,
      key: "dibatalkan",
      stageLabel: CANCELLED_JOURNEY_LABEL,
      subStatus: "Pesanan Dibatalkan",
      helperText:
        order.cancellationReason?.trim() ||
        "Pesanan dibatalkan dan tidak dapat dilanjutkan.",
      badge: "Dibatalkan",
      tone: "danger",
      quoteStatuses,
      paymentChip: null,
      isCancelled: true,
    };
  }

  const dpVerified = isDpPaymentVerified(order);

  if (order.status === "selesai" || order.productionStage === "pesanan_selesai") {
    return baseJourney(
      6,
      "Selesai",
      "Pesanan telah diterima atau diambil pelanggan.",
      "Selesai",
      "success",
      quoteStatuses,
      dpVerified ? "DP Berhasil Dibayar" : null
    );
  }

  const stage5Statuses: OrderStatus[] = [
    "selesai_jahit_menunggu_pelunasan",
    "menunggu_verifikasi_pelunasan",
    "siap_diambil_atau_dikirim",
    "dalam_pengiriman",
  ];
  if (stage5Statuses.includes(order.status)) {
    if (order.status === "selesai_jahit_menunggu_pelunasan") {
      return baseJourney(
        5,
        "Menunggu Pelunasan",
        "Jahitan selesai. Lunasi sisa 50% biaya jahit dan ongkir bila ada.",
        "Perlu Tindakan",
        "warning",
        quoteStatuses,
        dpVerified ? "DP Berhasil Dibayar" : null
      );
    }
    if (order.status === "menunggu_verifikasi_pelunasan") {
      return baseJourney(
        5,
        "Menunggu Verifikasi Pelunasan",
        "Bukti pelunasan sudah diunggah dan sedang diverifikasi admin.",
        "Berlangsung",
        "info",
        quoteStatuses,
        dpVerified ? "DP Berhasil Dibayar" : null
      );
    }
    if (order.status === "dalam_pengiriman") {
      return baseJourney(
        5,
        "Dalam Pengiriman",
        "Pesanan sedang dikirim menuju alamat tujuan.",
        "Berlangsung",
        "info",
        quoteStatuses,
        dpVerified ? "DP Berhasil Dibayar" : null
      );
    }
    return baseJourney(
      5,
      order.delivery.method === "pickup" ? "Siap Diambil" : "Siap Dikirim",
      order.delivery.method === "pickup"
        ? "Pesanan siap diambil di butik."
        : "Pesanan siap dikirim setelah pelunasan terverifikasi.",
      "Berlangsung",
      "info",
      quoteStatuses,
      dpVerified ? "DP Berhasil Dibayar" : null
    );
  }

  if (order.status === "dalam_produksi") {
    const productionLabel = getProductionStageLabel(order.productionStage);
    const finished = order.productionStage === "selesai_dikerjakan";
    return baseJourney(
      4,
      finished ? "Selesai Dikerjakan" : "Sedang Dikerjakan",
      finished
        ? `Tahap ${productionLabel} selesai. Invoice pelunasan akan diterbitkan admin.`
        : `Tahap produksi: ${productionLabel}.`,
      "Berlangsung",
      "info",
      quoteStatuses,
      dpVerified ? "DP Berhasil Dibayar" : null
    );
  }

  if (
    order.status === "menunggu_dp" ||
    order.status === "menunggu_verifikasi_dp" ||
    order.status === "perlu_tinjauan_admin" ||
    (Boolean(order.invoice.dpInvoiceNumber) && !dpVerified)
  ) {
    if (order.status === "perlu_tinjauan_admin") {
      return baseJourney(
        3,
        "Perlu Tinjauan Admin",
        "Batas waktu pembayaran DP 24 jam terlewati tanpa bukti. Menunggu keputusan admin.",
        "Perlu Tindakan",
        "warning",
        quoteStatuses
      );
    }
    if (order.status === "menunggu_verifikasi_dp") {
      return baseJourney(
        3,
        "Menunggu Verifikasi DP",
        "Bukti DP sudah diunggah dan sedang diverifikasi manual admin.",
        "Berlangsung",
        "info",
        quoteStatuses
      );
    }
    return baseJourney(
      3,
      "Menunggu Pembayaran DP",
      "Invoice DP 50% sudah terbit. Bayar dan unggah bukti sebelum batas 24 jam.",
      "Perlu Tindakan",
      "warning",
      quoteStatuses
    );
  }

  if (
    order.status === "penawaran_dikirim" ||
    order.status === "penawaran_ditolak" ||
    order.invoice.quoteStatus !== "belum_dikirim"
  ) {
    if (hasQuoteSectionRevision(order) || order.invoice.quoteStatus === "ditolak") {
      return baseJourney(
        2,
        "Perlu Revisi Penawaran",
        "Ada bagian penawaran yang tidak disetujui. Periksa catatan lalu tunggu revisi admin.",
        "Perlu Tindakan",
        "warning",
        quoteStatuses
      );
    }
    if (allQuoteSectionsApproved(order)) {
      return baseJourney(
        2,
        "Penawaran Disetujui",
        "Desain, jadwal, dan harga sudah disetujui. Invoice DP akan diterbitkan.",
        "Berlangsung",
        "info",
        quoteStatuses
      );
    }
    return baseJourney(
      2,
      "Menunggu Persetujuan Pelanggan",
      "Periksa penawaran desain, jadwal, dan harga lalu setujui atau minta revisi.",
      "Perlu Tindakan",
      "warning",
      quoteStatuses
    );
  }

  return baseJourney(
    1,
    "Menunggu Admin",
    "Pengajuan diterima. Admin sedang meninjau desain, bahan, dan ukuran.",
    "Berlangsung",
    "info",
    quoteStatuses
  );
}

/**
 * Waktu capaian tiap tahap pelanggan, diambil dari riwayat pesanan.
 * Dipakai stepper enam langkah agar tanggal selesai tiap langkah konsisten.
 */
export function getJourneyStepTimestamps(
  order: SubmittedOrder
): Partial<Record<CustomerJourneyStage, string>> {
  const timestamps: Partial<Record<CustomerJourneyStage, string>> = {};

  for (const event of order.history ?? []) {
    if (!event.orderStatus) continue;
    const mapped = getOrderJourneyForStatus(
      event.orderStatus,
      event.productionStage ?? order.productionStage
    );
    if (mapped.stage) {
      timestamps[mapped.stage] = event.timestamp;
    }
  }

  if (!timestamps[1]) timestamps[1] = order.createdAt;
  if (order.status === "selesai" && !timestamps[6]) {
    timestamps[6] = order.updatedAt;
  }
  return timestamps;
}

/**
 * Pemetaan ringkas untuk komponen yang hanya memiliki status + tahap produksi.
 */
export function getOrderJourneyForStatus(
  status: OrderStatus,
  productionStage: ProductionStage
): JourneyDisplay {
  const order = {
    status,
    productionStage,
    invoice: {
      quoteStatus:
        status === "penawaran_ditolak"
          ? "ditolak"
          : status === "penawaran_dikirim"
            ? "menunggu_persetujuan"
            : "belum_dikirim",
      tailoringFee: null,
      shippingFee: null,
      dpAmount: null,
      dpDueAt: null,
      settlementTailoringAmount: null,
      settlementTotalAmount: null,
    },
    payments: [],
    quoteSections: [],
    attachments: [],
    delivery: { method: "shipping" },
  } as unknown as SubmittedOrder;
  return getOrderJourney(order);
}

// ---------------------------------------------------------------------------
// Penawaran per bagian
// ---------------------------------------------------------------------------

function nextSectionId(
  order: SubmittedOrder,
  section: QuoteSectionKey,
  version: number,
  now: Date
): string {
  return `qs-${section}-${order.id}-${version}-${now.getTime()}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export function replaceQuoteSection(
  order: SubmittedOrder,
  section: QuoteSectionKey,
  content: QuoteSectionContent,
  now: Date,
  createdBy: "admin" | "system" = "admin"
): OrderQuoteSection[] {
  const existing = getOrderQuoteSections(order);
  const versions = existing.filter((item) => item.section === section);
  const nextVersion =
    versions.reduce((max, item) => Math.max(max, item.version), 0) + 1;
  const timestamp = now.toISOString();

  const retired = existing.map((item) =>
    item.section === section && item.status !== "digantikan"
      ? { ...item, status: "digantikan" as const, updatedAt: timestamp }
      : item
  );

  return [
    ...retired,
    {
      id: nextSectionId(order, section, nextVersion, now),
      section,
      version: nextVersion,
      status: "menunggu_persetujuan",
      content,
      createdBy,
      createdAt: timestamp,
      updatedAt: timestamp,
    },
  ];
}

export function buildDesignSectionContent(order: SubmittedOrder): QuoteSectionContent {
  return {
    title: order.designTitle,
    summary: `Desain ${order.categoryName} — ${order.designTitle}.`,
    designSnapshot: {
      designSource: order.designSource,
      designTitle: order.designTitle,
      designModelName: order.designModelName,
      selectedCelmiraDesignId: order.selectedCelmiraDesignId,
      selectedStudioDesignId: order.selectedStudioDesignId,
      specifications: order.specifications,
      attachments: order.attachments,
    },
    referenceFileIds: order.attachments.map((file) => file.id),
  };
}

export function buildScheduleSectionContent(
  order: SubmittedOrder,
  estimatedCompletionDate?: string
): QuoteSectionContent {
  return {
    targetDate: order.targetDate,
    estimatedCompletionDate:
      estimatedCompletionDate?.trim() || order.estimatedCompletionDate || order.targetDate,
  };
}

export function buildPriceSectionContent(
  tailoringFee: number,
  shippingFee: number | null,
  paymentMethod: "qris" | "transfer" | "cod" = "qris"
): QuoteSectionContent {
  return {
    tailoringFee,
    shippingFee,
    totalAmount: tailoringFee + (shippingFee ?? 0),
    paymentMethod,
  };
}

export function applyFullQuoteSections(
  order: SubmittedOrder,
  input: {
    tailoringFee: number;
    shippingFee: number | null;
    estimatedCompletionDate?: string;
  },
  now: Date
): OrderQuoteSection[] {
  let sections = replaceQuoteSection(
    order,
    "design",
    buildDesignSectionContent(order),
    now
  );
  sections = replaceQuoteSection(
    { ...order, quoteSections: sections },
    "schedule",
    buildScheduleSectionContent(order, input.estimatedCompletionDate),
    now
  );
  sections = replaceQuoteSection(
    { ...order, quoteSections: sections },
    "price",
    buildPriceSectionContent(input.tailoringFee, input.shippingFee),
    now
  );
  return sections;
}

export function markQuoteSectionsResponded(
  order: SubmittedOrder,
  sections: QuoteSectionKey[],
  decision: "approve" | "reject",
  note: string | undefined,
  now: Date
): OrderQuoteSection[] {
  const targets = new Set(sections);
  const timestamp = now.toISOString();
  return getOrderQuoteSections(order).map((item) => {
    if (!targets.has(item.section) || item.status !== "menunggu_persetujuan") {
      return item;
    }
    return {
      ...item,
      status: decision === "approve" ? ("disetujui" as const) : ("perlu_revisi" as const),
      customerNote: decision === "reject" ? note?.trim() || undefined : undefined,
      respondedAt: timestamp,
      updatedAt: timestamp,
    };
  });
}

// ---------------------------------------------------------------------------
// Validasi jadwal penawaran
// ---------------------------------------------------------------------------

export type QuoteScheduleValidationContext = {
  today: Date;
  categoryId: string;
  standardLeadDays: number;
  categoryLeadDays?: Partial<Record<string, number>>;
  blockedDates?: Array<{ date: string; reason?: string }>;
  dailyTargetLimit?: number;
  activeOrders?: SubmittedOrder[];
  ignoreOrderId?: string;
};

function toIsoDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function startOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
}

/**
 * Memvalidasi tanggal selesai yang ditawarkan terhadap lead time kategori,
 * tanggal libur/blokir, dan kapasitas harian pesanan aktif.
 */
export function validateOfferedCompletionDate(
  dateInput: string,
  context: QuoteScheduleValidationContext
): { ok: true; date: string } | { ok: false; error: string } {
  const date = dateInput.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, error: "Pilih tanggal penyelesaian yang valid (YYYY-MM-DD)." };
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || toIsoDateOnly(parsed) !== date) {
    return { ok: false, error: "Tanggal penyelesaian tidak valid." };
  }

  const today = startOfUtcDay(context.today);
  if (parsed.getTime() < today.getTime()) {
    return { ok: false, error: "Tanggal penyelesaian tidak boleh di masa lalu." };
  }

  const leadDays = Math.max(
    1,
    context.categoryLeadDays?.[context.categoryId] ?? context.standardLeadDays ?? 14
  );
  const earliest = new Date(today.getTime() + leadDays * 24 * 60 * 60 * 1000);
  if (parsed.getTime() < earliest.getTime()) {
    return {
      ok: false,
      error: `Tanggal terlalu cepat. Lead time minimal ${leadDays} hari untuk kategori ini.`,
    };
  }

  const blocked = context.blockedDates?.find((item) => item.date === date);
  if (blocked) {
    return {
      ok: false,
      error: `Tanggal ${date} diblokir${blocked.reason ? `: ${blocked.reason}` : "."}`,
    };
  }

  const dailyLimit = context.dailyTargetLimit ?? 0;
  if (dailyLimit > 0 && context.activeOrders) {
    const sameDay = context.activeOrders.filter(
      (order) =>
        order.id !== context.ignoreOrderId &&
        order.status !== "dibatalkan" &&
        order.status !== "selesai" &&
        order.estimatedCompletionDate === date
    ).length;
    if (sameDay >= dailyLimit) {
      return {
        ok: false,
        error: `Kapasitas harian untuk ${date} sudah penuh (${dailyLimit} pesanan).`,
      };
    }
  }

  return { ok: true, date };
}

export const PRODUCTION_STAGE_ORDER = PRODUCTION_STAGE_SEQUENCE;
