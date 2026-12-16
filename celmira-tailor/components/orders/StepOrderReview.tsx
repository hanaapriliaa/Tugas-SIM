"use client";

import Link from "next/link";
import { GarmentMannequinSvg } from "@/components/orders/OrderMannequinPreview";
import { CheckIcon, FileTextIcon } from "@/components/ui/icons";
import {
  buildPreliminaryCostEstimate,
  celmiraDesignReferences,
  getCategoryById,
} from "@/lib/booking-options";
import { getCategorySpecificationConfig } from "@/lib/category-specifications";
import { formatDateOnlyId } from "@/lib/order-tracking";
import type { DesignStudioSavedConfig, OrderDraft } from "@/lib/types/tailor";

type StepOrderReviewProps = {
  draft: OrderDraft;
  savedDesigns: DesignStudioSavedConfig[];
  errors: Record<string, string>;
  onJumpToStep: (step: number) => void;
  onToggleAgreed: (agreed: boolean) => void;
  onChangeAdditionalNote?: (notes: string) => void;
  mannequinSlot?: React.ReactNode;
};

export function StepOrderReview({
  draft,
  savedDesigns,
  errors,
  onJumpToStep,
  onToggleAgreed,
  mannequinSlot,
}: StepOrderReviewProps) {
  const category = getCategoryById(draft.categoryId);
  const celmiraRef = celmiraDesignReferences.find(
    (item) => item.id === draft.selectedCelmiraDesignId
  );
  const studioRef = savedDesigns.find((item) => item.id === draft.selectedStudioDesignId);

  const designTitle =
    draft.designSource === "celmira"
      ? celmiraRef?.title ?? "-"
      : draft.designSource === "design-studio"
        ? studioRef?.title ?? "-"
        : draft.customDesignTitle.trim() || "-";

  const sourceLabel =
    draft.designSource === "celmira"
      ? "Desain Koleksi (Katalog)"
      : draft.designSource === "design-studio"
        ? "Rancangan Design Studio"
        : "Desain Sendiri";

  const uploadedImageAttachment = draft.attachments.find(
    (item) => item.kind === "image" && (item.url || item.previewDataUrl)
  );
  const firstAttachment = draft.attachments[0];

  const categoryConfig = getCategorySpecificationConfig(draft.categoryId);
  const { details } = categoryConfig;

  const measurementEntries = categoryConfig.measurementFields
    .map((field): [string, string] => {
      const val =
        field.storageTarget === "standard" && field.standardKey
          ? draft.measurements.values[field.standardKey] ?? ""
          : draft.measurements.extraValues?.[field.key] ?? "";
      return [field.label, val];
    })
    .filter(([, val]) => val.trim().length > 0);

  const costEstimate = buildPreliminaryCostEstimate(draft);

  const finishingItems = [
    details.supportsLace && draft.specifications.laceDetail
      ? draft.specifications.laceDetail
      : "",
    details.supportsEmbroidery && draft.specifications.embroideryDetail
      ? draft.specifications.embroideryDetail
      : "",
    details.supportsButtons && draft.specifications.buttonStyle
      ? draft.specifications.buttonStyle
      : "",
    details.supportsZipper && draft.specifications.zipperStyle
      ? draft.specifications.zipperStyle
      : "",
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-2xl text-espresso sm:text-[1.75rem]">
          Periksa Ringkasan Pesanan
        </h2>
        <p className="text-sm leading-relaxed text-muted">
          Pastikan seluruh informasi pesanan sudah sesuai sebelum mengajukan pesanan.
        </p>
      </div>

      {/* A. Lembar Pesanan (Paper Sheet) */}
      <article className="overflow-hidden rounded-[1.5rem] border border-cocoa/25 bg-[#fffdf9] shadow-sm">
        {/* Header Lembar Pesanan */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cocoa/15 bg-cream/65 px-6 py-4">
          <div>
            <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
              Catatan Pesanan
            </p>
            <h3 className="mt-0.5 font-[family-name:var(--font-display)] text-xl text-espresso">
              Ringkasan
            </h3>
          </div>
          <span className="rounded-full border border-cocoa/20 bg-ivory px-3 py-1 text-[0.6875rem] font-medium text-cocoa">
            Draft Konfirmasi
          </span>
        </div>

        {/* Daftar Informasi Terstruktur: Label Kiri & Detail Kanan */}
        <dl className="divide-y divide-cocoa/12 px-6">
          {/* 1. Kategori */}
          <div className="flex flex-col gap-1.5 py-4 sm:flex-row sm:items-baseline sm:gap-6">
            <dt className="w-40 shrink-0 text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
              Kategori
            </dt>
            <dd className="flex flex-1 items-center justify-between gap-3 text-sm font-medium text-espresso">
              <span>{category?.name ?? "-"}</span>
              <button
                className="cursor-pointer text-xs font-normal text-cocoa underline underline-offset-4 hover:text-espresso"
                onClick={() => onJumpToStep(1)}
                type="button"
              >
                Ubah
              </button>
            </dd>
          </div>

          {/* 2. Desain (Sumber + Nama + Referensi Gambar) */}
          <div className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:gap-6">
            <dt className="w-40 shrink-0 pt-1 text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
              Desain
            </dt>
            <dd className="flex flex-1 flex-col gap-3">
              <div>
                <p className="text-xs text-muted">{sourceLabel}</p>
                <p className="mt-0.5 text-sm font-medium text-espresso">
                  {draft.designSource === "custom-upload" && !draft.customDesignTitle.trim()
                    ? "Desain sesuai referensi pelanggan."
                    : designTitle}
                </p>
              </div>
              <div className="flex items-center gap-4">
                {draft.designSource === "custom-upload" ? (
                  uploadedImageAttachment ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        alt={uploadedImageAttachment.name}
                        className="h-24 w-20 shrink-0 rounded-xl border border-cocoa/15 object-cover"
                        src={uploadedImageAttachment.url ?? uploadedImageAttachment.previewDataUrl}
                      />
                      <span className="text-xs text-muted">{uploadedImageAttachment.name}</span>
                    </>
                  ) : firstAttachment ? (
                    <div className="flex items-center gap-3 text-xs text-espresso">
                      <div className="flex h-16 w-14 shrink-0 items-center justify-center rounded-xl border border-cocoa/15 bg-cream text-cocoa">
                        <FileTextIcon className="h-5 w-5" />
                      </div>
                      <span>{firstAttachment.name}</span>
                    </div>
                  ) : null
                ) : (
                  <div className="h-28 w-24 shrink-0 rounded-xl border border-cocoa/15 bg-cream/65 p-1.5">
                    <GarmentMannequinSvg
                      categoryId={draft.categoryId}
                      measurements={draft.measurements}
                      proportionMode="measurement"
                      specifications={draft.specifications}
                    />
                  </div>
                )}
              </div>
            </dd>
          </div>

          {/* 5. Detail Desain */}
          <div className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:gap-6">
            <dt className="w-40 shrink-0 pt-0.5 text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
              Detail Desain
            </dt>
            <dd className="flex-1 text-sm text-espresso">
              <div className="flex items-start justify-between gap-3">
                <ul className="space-y-1 text-xs leading-relaxed sm:text-sm">
                  <li>
                    <span className="text-muted">Kain:</span>{" "}
                    <span className="font-medium">{draft.specifications.fabric || "-"}</span>
                    {draft.specifications.customFabricNote
                      ? ` (${draft.specifications.customFabricNote})`
                      : ""}
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="text-muted">Warna:</span>
                    <span
                      className="inline-block h-3 w-3 rounded-full border border-cocoa/25"
                      style={{ backgroundColor: draft.specifications.colorHex }}
                    />
                    <span className="font-medium">{draft.specifications.colorName || "-"}</span>
                  </li>
                  <li>
                    <span className="text-muted">Motif:</span>{" "}
                    <span className="font-medium">
                      {draft.specifications.motif || details.motifs[0]?.label || "Polos"}
                    </span>
                  </li>
                  <li>
                    <span className="text-muted">Lengan:</span>{" "}
                    <span className="font-medium">{draft.specifications.sleeveStyle || "-"}</span>
                  </li>
                  {details.supportsCollar ? (
                    <li>
                      <span className="text-muted">Kerah:</span>{" "}
                      <span className="font-medium">{draft.specifications.collarStyle || "-"}</span>
                    </li>
                  ) : null}
                  <li>
                    <span className="text-muted">Panjang:</span>{" "}
                    <span className="font-medium">{draft.specifications.lengthOption || "-"}</span>
                  </li>
                  {finishingItems.length > 0 ? (
                    <li>
                      <span className="text-muted">Finishing:</span>{" "}
                      <span>{finishingItems.join(" · ")}</span>
                    </li>
                  ) : null}
                  {draft.specifications.notes ? (
                    <li>
                      <span className="text-muted">Catatan:</span>{" "}
                      <span>{draft.specifications.notes}</span>
                    </li>
                  ) : null}
                </ul>
                <button
                  className="shrink-0 cursor-pointer text-xs font-normal text-cocoa underline underline-offset-4 hover:text-espresso"
                  onClick={() => onJumpToStep(2)}
                  type="button"
                >
                  Ubah
                </button>
              </div>
            </dd>
          </div>

          {/* 6. Ukuran */}
          <div className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:gap-6">
            <dt className="w-40 shrink-0 pt-0.5 text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
              Ukuran
            </dt>
            <dd className="flex-1 text-sm text-espresso">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-espresso sm:text-sm">
                    {draft.measurements.mode === "sample_garment"
                      ? "Menggunakan baju contoh"
                      : draft.measurements.mode === "profile"
                        ? `Profil: ${draft.measurements.profileName || "-"}`
                        : "Isi Ukuran (cm)"}
                  </p>
                  {draft.measurements.mode === "sample_garment" ? (
                    <p className="text-xs text-muted">
                      {draft.measurements.sampleGarmentNote || "-"}
                    </p>
                  ) : measurementEntries.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {measurementEntries.map(([label, val]) => (
                        <span
                          className="rounded-full border border-cocoa/15 bg-cream/55 px-2.5 py-0.5 text-xs text-espresso"
                          key={label}
                        >
                          {label}: <strong className="font-semibold">{val} cm</strong>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted">Belum ada angka ukuran yang diisi</p>
                  )}
                  {draft.measurements.heightCm || draft.measurements.weightKg ? (
                    <p className="text-xs text-muted">
                      {[
                        draft.measurements.heightCm
                          ? `Tinggi: ${draft.measurements.heightCm} cm`
                          : "",
                        draft.measurements.weightKg
                          ? `Berat: ${draft.measurements.weightKg} kg`
                          : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  ) : null}
                  {draft.measurements.fitPreferenceOption ? (
                    <p className="text-xs text-muted">
                      Preferensi Ukuran: {draft.measurements.fitPreferenceOption}
                      {draft.measurements.fitPreferenceOption === "Lainnya" &&
                      draft.measurements.fitPreferenceNote
                        ? ` (${draft.measurements.fitPreferenceNote})`
                        : ""}
                    </p>
                  ) : draft.measurements.fitPreferenceNote ? (
                    <p className="text-xs text-muted">
                      Preferensi: {draft.measurements.fitPreferenceNote}
                    </p>
                  ) : null}
                </div>
                <button
                  className="shrink-0 cursor-pointer text-xs font-normal text-cocoa underline underline-offset-4 hover:text-espresso"
                  onClick={() => onJumpToStep(3)}
                  type="button"
                >
                  Ubah
                </button>
              </div>
            </dd>
          </div>

          {/* 7. Identitas */}
          <div className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:gap-6">
            <dt className="w-40 shrink-0 pt-0.5 text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
              Identitas
            </dt>
            <dd className="flex-1 text-sm text-espresso">
              <div className="flex items-start justify-between gap-3">
                <ul className="space-y-1 text-xs leading-relaxed sm:text-sm">
                  <li>
                    <span className="text-muted">Nama:</span>{" "}
                    <span className="font-medium">{draft.customer.fullName || "-"}</span>
                  </li>
                  <li>
                    <span className="text-muted">Nomor Aktif (WhatsApp):</span>{" "}
                    <span className="font-medium">{draft.customer.whatsapp || "-"}</span>
                  </li>
                  {draft.customer.email ? (
                    <li>
                      <span className="text-muted">Email:</span>{" "}
                      <span>{draft.customer.email}</span>
                    </li>
                  ) : null}
                  {draft.customer.alternativeContact ? (
                    <li>
                      <span className="text-muted">Kontak Alternatif:</span>{" "}
                      <span>
                        {draft.customer.alternativeContactType
                          ? `${draft.customer.alternativeContactType} — `
                          : ""}
                        {draft.customer.alternativeContact}
                      </span>
                    </li>
                  ) : null}
                  <li>
                    <span className="text-muted">Batas Waktu Pesanan:</span>{" "}
                    <span className="font-medium">
                      {draft.targetDate ? formatDateOnlyId(draft.targetDate) : "-"}
                    </span>
                  </li>
                  <li>
                    <span className="text-muted">Penyerahan:</span>{" "}
                    <span>
                      {draft.delivery.method === "pickup"
                        ? "Pick Up (Ambil langsung di Butik Resmi Celmira)"
                        : [
                            draft.delivery.recipientName
                              ? `Penerima: ${draft.delivery.recipientName}`
                              : "",
                            draft.delivery.recipientPhone
                              ? `(${draft.delivery.recipientPhone})`
                              : "",
                            draft.delivery.addressLine
                              ? `— ${draft.delivery.addressLine}`
                              : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                    </span>
                  </li>
                  {draft.delivery.settlementMethod ? (
                    <li>
                      <span className="text-muted">Metode Pelunasan:</span>{" "}
                      <span className="font-medium">{draft.delivery.settlementMethod}</span>
                    </li>
                  ) : null}
                </ul>
                <button
                  className="shrink-0 cursor-pointer text-xs font-normal text-cocoa underline underline-offset-4 hover:text-espresso"
                  onClick={() => onJumpToStep(4)}
                  type="button"
                >
                  Ubah
                </button>
              </div>
            </dd>
          </div>
        </dl>

        {/* Footer Lembar: Estimasi Biaya */}
        <div className="border-t border-cocoa/15 bg-cream/45 px-6 py-4">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
            Rincian Estimasi Biaya Sementara
          </p>
          <dl className="mt-2 divide-y divide-cocoa/10 text-xs">
            <div className="flex flex-wrap items-baseline justify-between gap-2 py-1.5">
              <dt className="text-muted">Biaya pembuatan busana</dt>
              <dd className="font-medium text-espresso">{costEstimate.tailoringFeeLabel}</dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 py-1.5">
              <dt className="text-muted">Biaya tambahan / pelengkap</dt>
              <dd className="font-medium text-espresso">{costEstimate.addOnFeeLabel}</dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 py-1.5">
              <dt className="text-muted">Ongkos kirim</dt>
              <dd className="font-medium text-espresso">{costEstimate.shippingFeeLabel}</dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 pt-2">
              <dt className="font-semibold text-espresso">Total estimasi biaya</dt>
              <dd className="font-semibold text-espresso">{costEstimate.totalEstimateLabel}</dd>
            </div>
          </dl>
        </div>
      </article>

      {draft.specifications.notes.trim() ? (
        <section className="rounded-2xl border border-cocoa/15 bg-ivory p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cocoa">
            Catatan Tambahan
          </p>
          <p className="mt-2 text-sm text-espresso">{draft.specifications.notes}</p>
        </section>
      ) : null}

      {mannequinSlot ? <div className="lg:hidden">{mannequinSlot}</div> : null}

      {/* B. Informasi Pesanan: Pesanan Custom -> Penawaran Harga -> Pembayaran */}
      <section className="grid gap-3 rounded-2xl border border-cocoa/15 bg-cream/55 p-5 sm:grid-cols-3">
        <div className="rounded-xl border border-cocoa/10 bg-ivory/85 p-3.5">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
            Pesanan Custom
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-espresso">
            <strong>{category?.name ?? "-"}</strong> · {designTitle}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {[
              draft.specifications.fabric,
              draft.specifications.colorName,
              draft.specifications.motif,
              draft.specifications.sleeveStyle,
              details.supportsCollar ? draft.specifications.collarStyle : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>

        <div className="rounded-xl border border-cocoa/10 bg-ivory/85 p-3.5">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
            Penawaran Harga
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Tim Celmira meninjau detail pesanan dan mengirimkan penawaran harga resmi untuk Anda
            setujui sebelum penjahitan dimulai.
          </p>
        </div>

        <div className="rounded-xl border border-cocoa/10 bg-ivory/85 p-3.5">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
            Pembayaran
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            DP 50% dibayarkan via Transfer setelah harga disepakati. Pelunasan 50% +{" "}
            {costEstimate.shippingFeeLabel} dibayarkan melalui{" "}
            <strong className="text-espresso">
              {draft.delivery.settlementMethod ?? "Transfer / COD"}
            </strong>
            . Total biaya: <strong className="text-espresso">{costEstimate.totalEstimateLabel}</strong>.
          </p>
        </div>
      </section>

      {/* C. Verifikasi Pesanan & Persetujuan Pelanggan */}
      <section className="rounded-2xl border border-espresso/25 bg-ivory p-5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-cream text-cocoa">
            <CheckIcon className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cocoa">
              Verifikasi Pesanan Sebelum Pengajuan
            </p>
            <p className="text-xs text-muted">
              Pastikan kategori, desain, detail desain, ukuran, kontak WhatsApp, dan tanggal selesai
              sudah benar.
            </p>
          </div>
        </div>

        <label
          className={`mt-4 flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm text-espresso transition-colors ${
            errors.agreedToTerms
              ? "border-rose-700/70 bg-rose-50/40"
              : "border-cocoa/15 bg-cream/40"
          }`}
        >
          <input
            aria-invalid={errors.agreedToTerms ? "true" : undefined}
            checked={draft.agreedToTerms}
            className="mt-1 h-4 w-4 accent-espresso"
            id="agreed-to-terms-checkbox"
            onChange={(e) => onToggleAgreed(e.target.checked)}
            type="checkbox"
          />
          <span className="text-xs leading-relaxed sm:text-sm">
            Saya menyatakan data pesanan di atas sudah benar dan saya menyetujui{" "}
            <Link className="underline underline-offset-4 hover:text-cocoa" href="/syarat-ketentuan">
              Syarat &amp; Ketentuan
            </Link>{" "}
            serta alur penawaran harga sebelum pembayaran DP.
          </span>
        </label>
        {errors.agreedToTerms ? (
          <p className="mt-2 text-xs font-medium text-rose-800" role="alert">
            {errors.agreedToTerms}
          </p>
        ) : null}
      </section>
    </div>
  );
}
