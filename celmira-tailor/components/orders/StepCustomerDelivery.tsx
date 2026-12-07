"use client";

import { ArrowUpRight, PinIcon } from "@/components/ui/icons";
import {
  buildPreliminaryCostEstimate,
  celmiraDesignReferences,
  getCategoryById,
} from "@/lib/booking-options";
import { getMinimumTargetDate } from "@/lib/booking-validation";
import { formatDateOnlyId } from "@/lib/order-tracking";
import { site } from "@/lib/site";
import type {
  BlockedProductionDate,
  CustomerIdentity,
  DeliveryDetails,
  DeliveryMethod,
  DesignStudioSavedConfig,
  OrderDraft,
} from "@/lib/types/tailor";

export type PublicProductionScheduleInfo = {
  standardLeadDays: number;
  categoryLeadDays: Partial<Record<OrderDraft["categoryId"] & string, number>>;
  blockedDates: BlockedProductionDate[];
  operationalNote: string;
};

type StepCustomerDeliveryProps = {
  draft: OrderDraft;
  savedDesigns: DesignStudioSavedConfig[];
  productionSchedule?: PublicProductionScheduleInfo | null;
  errors: Record<string, string>;
  onChangeCustomer: (patch: Partial<CustomerIdentity>) => void;
  onChangeDelivery: (patch: Partial<DeliveryDetails>) => void;
  onChangeTargetDate: (date: string) => void;
};

export function StepCustomerDelivery({
  draft,
  savedDesigns,
  productionSchedule,
  errors,
  onChangeCustomer,
  onChangeDelivery,
  onChangeTargetDate,
}: StepCustomerDeliveryProps) {
  const { categoryId, customer, delivery, targetDate } = draft;
  const minDate = getMinimumTargetDate();
  const recommendedLeadDays =
    (categoryId && productionSchedule?.categoryLeadDays?.[categoryId]) ||
    productionSchedule?.standardLeadDays ||
    null;
  const blockedDates = productionSchedule?.blockedDates ?? [];
  const blockedMatch = targetDate
    ? blockedDates.find((item) => item.date === targetDate)
    : undefined;

  const costEstimate = buildPreliminaryCostEstimate(draft);
  const category = getCategoryById(categoryId);
  const celmiraRef = celmiraDesignReferences.find(
    (item) => item.id === draft.selectedCelmiraDesignId
  );
  const studioRef = savedDesigns.find((item) => item.id === draft.selectedStudioDesignId);

  const designLabel =
    draft.designSource === "celmira"
      ? celmiraRef?.title ?? "Koleksi Celmira"
      : draft.designSource === "design-studio"
        ? studioRef?.title ?? "Rancangan Terpilih"
        : draft.customDesignTitle.trim() || "Upload desain custom";

  const filledMeasurements = [
    draft.measurements.values.bust ? `LD ${draft.measurements.values.bust} cm` : null,
    draft.measurements.values.waist ? `LP ${draft.measurements.values.waist} cm` : null,
    draft.measurements.values.hip ? `Panggul ${draft.measurements.values.hip} cm` : null,
    draft.measurements.values.garmentLength
      ? `Panjang ${draft.measurements.values.garmentLength} cm`
      : null,
  ].filter((v): v is string => Boolean(v));

  const measurementSummary =
    draft.measurements.mode === "sample_garment"
      ? `Replikasi baju contoh (${draft.measurements.sampleGarmentNote.trim() || "sesuai catatan"})`
      : filledMeasurements.length > 0
        ? filledMeasurements.join(" · ")
        : "Belum diisi lengkap";

  const deliveryOptions: Array<{ id: DeliveryMethod; title: string; subtitle: string }> = [
    {
      id: "pickup",
      title: "Ambil Langsung di Butik",
      subtitle: "Fitting atau ambil sendiri di Official Store Yogyakarta (tanpa ongkos kirim)",
    },
    {
      id: "shipping",
      title: "Dikirim ke Alamat Pelanggan",
      subtitle: "Pengiriman via ekspedisi; ongkos kirim dihitung & ditagihkan setelah jahitan selesai",
    },
  ];

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-1.5">
        <p className="eyebrow">Tahap 04 · Identitas</p>
        <h2 className="text-2xl text-espresso sm:text-[1.75rem]">
          Lengkapi Identitas Anda
        </h2>
        <p className="text-sm leading-relaxed text-muted">
          Tim Celmira menghubungi Anda melalui WhatsApp untuk konfirmasi detail pesanan dan
          penawaran biaya resmi.
        </p>
      </div>

      {/* A. Identitas Pelanggan (Prioritas WhatsApp & Kontak Alternatif) */}
      <section className="flex flex-col gap-4 rounded-2xl border border-cocoa/15 bg-cream/35 p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cocoa">
          A. Identitas Pelanggan
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-espresso" htmlFor="cust-name">
              Nama Lengkap *
            </label>
            <input
              aria-invalid={Boolean(errors.fullName)}
              autoComplete="name"
              className="mt-1.5 w-full rounded-xl border border-cocoa/25 bg-ivory px-4 py-2.5 text-sm text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
              id="cust-name"
              onChange={(e) => onChangeCustomer({ fullName: e.target.value })}
              placeholder="Nama lengkap pemesan"
              type="text"
              value={customer.fullName}
            />
            {errors.fullName ? (
              <p className="mt-1 text-xs text-espresso" role="alert">
                {errors.fullName}
              </p>
            ) : null}
          </div>

          <div>
            <label className="block text-xs font-medium text-espresso" htmlFor="cust-wa">
              Nomor WhatsApp Aktif *
            </label>
            <input
              aria-invalid={Boolean(errors.whatsapp)}
              autoComplete="tel"
              className="mt-1.5 w-full rounded-xl border border-cocoa/25 bg-ivory px-4 py-2.5 text-sm text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
              id="cust-wa"
              inputMode="tel"
              onChange={(e) => onChangeCustomer({ whatsapp: e.target.value })}
              placeholder="081234567890"
              type="tel"
              value={customer.whatsapp}
            />
            {errors.whatsapp ? (
              <p className="mt-1 text-xs text-espresso" role="alert">
                {errors.whatsapp}
              </p>
            ) : null}
          </div>

          <div>
            <label className="block text-xs font-medium text-espresso" htmlFor="cust-alt-contact">
              Kontak Alternatif (Opsional)
            </label>
            <input
              aria-invalid={Boolean(errors.alternativeContact)}
              className="mt-1.5 w-full rounded-xl border border-cocoa/25 bg-ivory px-4 py-2.5 text-sm text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
              id="cust-alt-contact"
              onChange={(e) => onChangeCustomer({ alternativeContact: e.target.value })}
              placeholder="Nomor telepon lain / WhatsApp keluarga"
              type="text"
              value={customer.alternativeContact ?? ""}
            />
            {errors.alternativeContact ? (
              <p className="mt-1 text-xs text-espresso" role="alert">
                {errors.alternativeContact}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {/* B. Kebutuhan Waktu */}
      <section className="flex flex-col gap-3 rounded-2xl border border-cocoa/15 bg-cream/35 p-5 sm:p-6">
        <label
          className="text-xs font-semibold uppercase tracking-[0.16em] text-cocoa"
          htmlFor="target-date"
        >
          B. Target Tanggal Selesai / Digunakan *
        </label>
        <input
          aria-invalid={Boolean(errors.targetDate)}
          className="w-full max-w-xs rounded-xl border border-cocoa/25 bg-ivory px-4 py-2.5 text-sm text-espresso focus:border-espresso focus:outline-none"
          id="target-date"
          min={minDate}
          onChange={(e) => onChangeTargetDate(e.target.value)}
          type="date"
          value={targetDate}
        />
        <p className="text-xs leading-relaxed text-muted">
          Tentukan tanggal acara atau perkiraan busana ingin selesai digunakan. Kepastian jadwal
          mengikuti kapasitas produksi saat penawaran dikonfirmasi tim Celmira.
          {recommendedLeadDays ? (
            <>
              {" "}
              Estimasi standar kategori ini sekitar{" "}
              <strong className="text-espresso">{recommendedLeadDays} hari kerja</strong>.
            </>
          ) : null}
        </p>

        {errors.targetDate ? (
          <p className="text-xs font-medium text-espresso" role="alert">
            {errors.targetDate}
          </p>
        ) : null}

        {productionSchedule?.operationalNote ? (
          <p className="rounded-xl border border-cocoa/15 bg-ivory px-3.5 py-2.5 text-xs leading-relaxed text-espresso">
            <strong className="font-semibold">Info Jadwal Celmira:</strong>{" "}
            {productionSchedule.operationalNote}
          </p>
        ) : null}

        {blockedDates.length > 0 ? (
          <div className="rounded-xl border border-cocoa/15 bg-ivory px-3.5 py-2.5 text-xs text-muted">
            <p className="font-medium text-espresso">Tanggal libur / slot penuh (tidak tersedia):</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {blockedDates.slice(0, 8).map((item) => (
                <span
                  className="rounded-full border border-cocoa/20 bg-cream/60 px-2.5 py-0.5 text-[0.6875rem] text-espresso"
                  key={item.date}
                >
                  {formatDateOnlyId(item.date)} · {item.reason}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {blockedMatch ? (
          <p
            className="rounded-xl border border-rose/45 bg-rose/10 px-3.5 py-2 text-xs font-medium text-espresso"
            role="alert"
          >
            Tanggal {formatDateOnlyId(blockedMatch.date)} tidak tersedia ({blockedMatch.reason}).
            Silakan pilih tanggal target lainnya.
          </p>
        ) : null}
      </section>

      {/* C. Metode Penyerahan Busana */}
      <section className="flex flex-col gap-4 rounded-2xl border border-cocoa/15 bg-ivory p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cocoa">
          C. Metode Penyerahan Busana *
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {deliveryOptions.map((opt) => {
            const active = delivery.method === opt.id;
            return (
              <button
                aria-pressed={active}
                className={`cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                  active
                    ? "border-espresso bg-espresso text-ivory"
                    : "border-cocoa/20 bg-cream/35 text-espresso hover:border-cocoa/45"
                }`}
                key={opt.id}
                onClick={() => onChangeDelivery({ method: opt.id })}
                type="button"
              >
                <span className="block text-sm font-medium">{opt.title}</span>
                <span
                  className={`mt-1 block text-xs leading-relaxed ${
                    active ? "text-ivory/80" : "text-muted"
                  }`}
                >
                  {opt.subtitle}
                </span>
              </button>
            );
          })}
        </div>

        {delivery.method === "pickup" ? (
          <div className="flex items-start gap-3 rounded-xl border border-cocoa/12 bg-cream/55 p-4 text-sm">
            <PinIcon className="mt-0.5 h-4 w-4 shrink-0 text-cocoa" />
            <div>
              <p className="font-medium text-espresso">{site.location.label} Celmira Boutique</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {site.location.address[0]}, {site.location.address[1]}
              </p>
              <a
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-cocoa underline underline-offset-4 hover:text-espresso"
                href={site.location.mapsUrl}
                rel="noreferrer"
                target="_blank"
              >
                Buka lokasi di Maps
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 rounded-xl border border-cocoa/12 bg-cream/40 p-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-espresso" htmlFor="deliv-address">
                Alamat Lengkap Pengiriman *
              </label>
              <textarea
                aria-invalid={Boolean(errors.addressLine)}
                className="mt-1.5 min-h-[4.5rem] w-full rounded-xl border border-cocoa/25 bg-ivory px-3.5 py-2.5 text-sm text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                id="deliv-address"
                onChange={(e) => onChangeDelivery({ addressLine: e.target.value })}
                placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan, dan kecamatan"
                value={delivery.addressLine}
              />
              {errors.addressLine ? (
                <p className="mt-1 text-xs text-espresso" role="alert">
                  {errors.addressLine}
                </p>
              ) : null}
            </div>

            <div>
              <label className="block text-xs font-medium text-espresso" htmlFor="deliv-city">
                Kota / Kabupaten *
              </label>
              <input
                aria-invalid={Boolean(errors.city)}
                className="mt-1.5 w-full rounded-xl border border-cocoa/25 bg-ivory px-3.5 py-2.5 text-sm text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                id="deliv-city"
                onChange={(e) => onChangeDelivery({ city: e.target.value })}
                placeholder="Contoh: Sleman, D.I. Yogyakarta"
                type="text"
                value={delivery.city}
              />
              {errors.city ? (
                <p className="mt-1 text-xs text-espresso" role="alert">
                  {errors.city}
                </p>
              ) : null}
            </div>

            <div>
              <label className="block text-xs font-medium text-espresso" htmlFor="deliv-postal">
                Kode Pos (Opsional)
              </label>
              <input
                aria-invalid={Boolean(errors.postalCode)}
                className="mt-1.5 w-full rounded-xl border border-cocoa/25 bg-ivory px-3.5 py-2.5 text-sm text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                id="deliv-postal"
                inputMode="numeric"
                maxLength={5}
                onChange={(e) => onChangeDelivery({ postalCode: e.target.value })}
                placeholder="55571"
                type="text"
                value={delivery.postalCode}
              />
              {errors.postalCode ? (
                <p className="mt-1 text-xs text-espresso" role="alert">
                  {errors.postalCode}
                </p>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-espresso" htmlFor="deliv-courier">
                Catatan Kurir / Pengemasan (Opsional)
              </label>
              <input
                className="mt-1.5 w-full rounded-xl border border-cocoa/25 bg-ivory px-3.5 py-2.5 text-sm text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                id="deliv-courier"
                onChange={(e) => onChangeDelivery({ courierNote: e.target.value })}
                placeholder="Contoh: Preferensi ekspedisi reguler/instan"
                type="text"
                value={delivery.courierNote}
              />
            </div>
          </div>
        )}
      </section>

      {/* D. Estimasi Biaya Sementara (Terpisah dan Transparan) */}
      <section className="rounded-2xl border border-cocoa/15 bg-cream/55 p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cocoa">
          D. Rincian Estimasi Biaya Sementara
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Biaya akhir bersifat transparan dan baru ditetapkan setelah admin memeriksa desain, bahan,
          serta alamat tujuan.
        </p>

        <dl className="mt-4 divide-y divide-cocoa/12 text-sm">
          <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-baseline">
            <div>
              <dt className="font-medium text-espresso">Estimasi biaya pembuatan busana</dt>
              <dd className="text-[0.6875rem] text-muted">{costEstimate.tailoringFeeDetail}</dd>
            </div>
            <dd className="shrink-0 font-semibold text-cocoa">{costEstimate.tailoringFeeLabel}</dd>
          </div>

          <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-baseline">
            <div>
              <dt className="font-medium text-espresso">Estimasi biaya tambahan / pelengkap</dt>
              <dd className="text-[0.6875rem] text-muted">{costEstimate.addOnFeeDetail}</dd>
            </div>
            <dd className="shrink-0 font-semibold text-cocoa">{costEstimate.addOnFeeLabel}</dd>
          </div>

          <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-baseline">
            <div>
              <dt className="font-medium text-espresso">Estimasi ongkos kirim</dt>
              <dd className="text-[0.6875rem] text-muted">{costEstimate.shippingFeeDetail}</dd>
            </div>
            <dd className="shrink-0 font-semibold text-cocoa">{costEstimate.shippingFeeLabel}</dd>
          </div>

          <div className="flex flex-col justify-between gap-1 pt-3 sm:flex-row sm:items-baseline">
            <div>
              <dt className="font-semibold text-espresso">Total estimasi biaya</dt>
              <dd className="text-[0.6875rem] text-muted">{costEstimate.totalEstimateNote}</dd>
            </div>
            <dd className="shrink-0 font-semibold text-espresso">
              {costEstimate.totalEstimateLabel}
            </dd>
          </div>
        </dl>
      </section>

      {/* E. Ringkasan Pesanan Custom Otomatis */}
      <section className="rounded-2xl border border-cocoa/15 bg-ivory p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cocoa">
          E. Ringkasan Pesanan Custom Terkini
        </p>
        <dl className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
          <div>
            <dt className="uppercase tracking-[0.12em] text-muted">Kategori &amp; Desain</dt>
            <dd className="mt-0.5 font-medium text-espresso">
              {category?.name ?? "-"} · {designLabel}
            </dd>
          </div>
          <div>
            <dt className="uppercase tracking-[0.12em] text-muted">Kain, Warna &amp; Motif</dt>
            <dd className="mt-0.5 font-medium text-espresso">
              {draft.specifications.fabric} · {draft.specifications.colorName}
              {draft.specifications.motif ? ` · ${draft.specifications.motif}` : ""}
            </dd>
          </div>
          <div>
            <dt className="uppercase tracking-[0.12em] text-muted">Potongan &amp; Detail</dt>
            <dd className="mt-0.5 text-espresso">
              {draft.specifications.sleeveStyle}
              {categoryId !== "mukena" ? ` · ${draft.specifications.collarStyle}` : ""} ·{" "}
              {draft.specifications.lengthOption}
            </dd>
          </div>
          <div>
            <dt className="uppercase tracking-[0.12em] text-muted">Ukuran Pelanggan</dt>
            <dd className="mt-0.5 text-espresso">{measurementSummary}</dd>
          </div>
          <div>
            <dt className="uppercase tracking-[0.12em] text-muted">Identitas Kontak</dt>
            <dd className="mt-0.5 text-espresso">
              {customer.fullName.trim() || "Belum diisi"}
              {customer.whatsapp.trim() ? ` · WA ${customer.whatsapp.trim()}` : ""}
              {customer.alternativeContact?.trim()
                ? ` · Alt: ${customer.alternativeContact.trim()}`
                : ""}
            </dd>
          </div>
          <div>
            <dt className="uppercase tracking-[0.12em] text-muted">Target &amp; Penyerahan</dt>
            <dd className="mt-0.5 text-espresso">
              {targetDate ? formatDateOnlyId(targetDate) : "Belum dipilih"} ·{" "}
              {delivery.method === "pickup"
                ? "Ambil langsung di butik"
                : delivery.city.trim()
                  ? `Kirim ke ${delivery.city.trim()}`
                  : "Kirim ke alamat"}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
