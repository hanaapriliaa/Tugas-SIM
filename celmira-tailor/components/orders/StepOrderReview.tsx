"use client";

import Link from "next/link";
import { CheckIcon } from "@/components/ui/icons";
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
};

export function StepOrderReview({
  draft,
  savedDesigns,
  errors,
  onJumpToStep,
  onToggleAgreed,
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
        : draft.customDesignTitle.trim() || "Upload desain custom";

  const sourceLabel =
    draft.designSource === "celmira"
      ? "Koleksi Desain Celmira"
      : draft.designSource === "design-studio"
        ? "Rancangan Design Studio"
        : "Upload Desain Sendiri";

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

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <p className="eyebrow">Tahap 05 · Ringkasan</p>
        <h2 className="text-2xl text-espresso sm:text-[1.75rem]">
          Periksa Ringkasan Pesanan
        </h2>
        <p className="text-sm leading-relaxed text-muted">
          Periksa kembali seluruh ringkasan pesanan di bawah ini bersama visualisasi akhir busana di
          sebelah kanan sebelum mengajukan pesanan ke Celmira.
        </p>
      </div>

      {/* A. Ringkasan Pesanan Terstruktur */}
      <section className="rounded-2xl border border-cocoa/15 bg-ivory p-5">
        <div className="flex items-center justify-between gap-4 border-b border-cocoa/10 pb-3">
          <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
            1. Kategori &amp; Desain Pilihan
          </h3>
          <button
            className="cursor-pointer text-xs font-medium text-cocoa underline underline-offset-4 hover:text-espresso"
            onClick={() => onJumpToStep(1)}
            type="button"
          >
            Ubah
          </button>
        </div>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">Kategori</dt>
            <dd className="font-medium text-espresso">{category?.name ?? "-"}</dd>
          </div>
          <div>
            <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
              Sumber Desain
            </dt>
            <dd className="font-medium text-espresso">{sourceLabel}</dd>
          </div>
          <div>
            <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
              Desain Dipilih
            </dt>
            <dd className="font-medium text-espresso">{designTitle}</dd>
          </div>
          <div>
            <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
              File Referensi
            </dt>
            <dd className="text-espresso">
              {draft.attachments.length === 0
                ? "Tidak ada file tambahan"
                : draft.attachments.map((f) => f.name).join(", ")}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl border border-cocoa/15 bg-ivory p-5">
        <div className="flex items-center justify-between gap-4 border-b border-cocoa/10 pb-3">
          <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
            2. Detail Kain, Warna, Motif &amp; Model
          </h3>
          <button
            className="cursor-pointer text-xs font-medium text-cocoa underline underline-offset-4 hover:text-espresso"
            onClick={() => onJumpToStep(2)}
            type="button"
          >
            Ubah
          </button>
        </div>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">Kain</dt>
            <dd className="font-medium text-espresso">
              {draft.specifications.fabric}
              {draft.specifications.customFabricNote
                ? ` (${draft.specifications.customFabricNote})`
                : ""}
            </dd>
          </div>
          <div>
            <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">Warna</dt>
            <dd className="flex items-center gap-2 font-medium text-espresso">
              <span
                className="inline-block h-4 w-4 rounded-full border border-cocoa/25"
                style={{ backgroundColor: draft.specifications.colorHex }}
              />
              {draft.specifications.colorName}
            </dd>
          </div>
          <div>
            <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
              Motif &amp; Aksen
            </dt>
            <dd className="text-espresso">
              {draft.specifications.motif || details.motifs[0]?.label || "Polos"}
              {details.supportsLace ? ` · ${draft.specifications.laceDetail}` : ""}
              {details.supportsEmbroidery ? ` · ${draft.specifications.embroideryDetail}` : ""}
            </dd>
          </div>
          <div>
            <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
              {details.sleeveSectionLabel}, {details.supportsCollar ? "Kerah & " : ""}Panjang
            </dt>
            <dd className="text-espresso">
              {draft.specifications.sleeveStyle}
              {details.supportsCollar ? ` · ${draft.specifications.collarStyle}` : ""} ·{" "}
              {draft.specifications.lengthOption}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
              Finishing &amp; Pelengkap
            </dt>
            <dd className="text-espresso">
              {[
                details.supportsButtons ? draft.specifications.buttonStyle : null,
                details.supportsZipper ? draft.specifications.zipperStyle : null,
              ]
                .filter(Boolean)
                .join(" · ") || "Standar rapi Celmira"}
            </dd>
          </div>
          {draft.specifications.notes ? (
            <div className="sm:col-span-2">
              <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
                Catatan Khusus Penjahit
              </dt>
              <dd className="text-espresso">{draft.specifications.notes}</dd>
            </div>
          ) : null}
        </dl>
      </section>

      <section className="rounded-2xl border border-cocoa/15 bg-ivory p-5">
        <div className="flex items-center justify-between gap-4 border-b border-cocoa/10 pb-3">
          <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
            3. Ukuran Pelanggan
          </h3>
          <button
            className="cursor-pointer text-xs font-medium text-cocoa underline underline-offset-4 hover:text-espresso"
            onClick={() => onJumpToStep(3)}
            type="button"
          >
            Ubah
          </button>
        </div>

        {draft.measurements.mode === "sample_garment" ? (
          <div className="mt-3 text-sm">
            <p className="font-medium text-espresso">Metode: Replikasi Baju Contoh</p>
            <p className="mt-1 text-muted">{draft.measurements.sampleGarmentNote}</p>
          </div>
        ) : (
          <div className="mt-3">
            {draft.measurements.mode === "profile" && draft.measurements.profileName ? (
              <p className="mb-3 text-xs text-muted">
                Profil ukuran:{" "}
                <strong className="font-semibold text-espresso">
                  {draft.measurements.profileName}
                </strong>
              </p>
            ) : null}
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              {measurementEntries.map(([label, val]) => (
                <div key={label}>
                  <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
                    {label}
                  </dt>
                  <dd className="font-medium text-espresso">{val} cm</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {draft.measurements.fitPreferenceNote ? (
          <p className="mt-3 border-t border-cocoa/10 pt-2.5 text-xs text-muted">
            Preferensi kelonggaran: {draft.measurements.fitPreferenceNote}
          </p>
        ) : null}
      </section>

      <section className="rounded-2xl border border-cocoa/15 bg-ivory p-5">
        <div className="flex items-center justify-between gap-4 border-b border-cocoa/10 pb-3">
          <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
            4. Identitas, Jadwal &amp; Penyerahan
          </h3>
          <button
            className="cursor-pointer text-xs font-medium text-cocoa underline underline-offset-4 hover:text-espresso"
            onClick={() => onJumpToStep(4)}
            type="button"
          >
            Ubah
          </button>
        </div>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
              Nama Lengkap
            </dt>
            <dd className="font-medium text-espresso">{draft.customer.fullName}</dd>
          </div>
          <div>
            <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
              WhatsApp Aktif
            </dt>
            <dd className="font-medium text-espresso">{draft.customer.whatsapp}</dd>
          </div>
          {draft.customer.alternativeContact ? (
            <div>
              <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
                Kontak Alternatif
              </dt>
              <dd className="text-espresso">{draft.customer.alternativeContact}</dd>
            </div>
          ) : null}
          <div>
            <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
              Target Tanggal Selesai
            </dt>
            <dd className="font-medium text-espresso">
              {draft.targetDate ? formatDateOnlyId(draft.targetDate) : "-"}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
              Metode Penyerahan &amp; Alamat
            </dt>
            <dd className="text-espresso">
              {draft.delivery.method === "pickup"
                ? "Ambil langsung di Butik Celmira (Bayen RT 2, Purwomartani, Kalasan, Sleman)"
                : `Kirim ke ${draft.delivery.addressLine}, ${draft.delivery.city}${
                    draft.delivery.postalCode ? ` ${draft.delivery.postalCode}` : ""
                  }`}
            </dd>
          </div>
        </dl>

        {/* Rincian Estimasi Biaya */}
        <div className="mt-4 rounded-xl border border-cocoa/12 bg-cream/45 p-4">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
            Rincian Estimasi Biaya Sementara
          </p>
          <dl className="mt-2.5 divide-y divide-cocoa/10 text-xs">
            <div className="flex flex-wrap items-baseline justify-between gap-2 py-2">
              <dt className="text-muted">Biaya pembuatan busana</dt>
              <dd className="font-medium text-espresso">{costEstimate.tailoringFeeLabel}</dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 py-2">
              <dt className="text-muted">Biaya tambahan / pelengkap</dt>
              <dd className="font-medium text-espresso">{costEstimate.addOnFeeLabel}</dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 py-2">
              <dt className="text-muted">Ongkos kirim</dt>
              <dd className="font-medium text-espresso">{costEstimate.shippingFeeLabel}</dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 pt-2">
              <dt className="font-semibold text-espresso">Total estimasi biaya</dt>
              <dd className="font-semibold text-espresso">{costEstimate.totalEstimateLabel}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* B. Ketentuan Penawaran dan Pembayaran */}
      <section className="grid gap-3 rounded-2xl border border-cocoa/15 bg-cream/55 p-5 sm:grid-cols-3">
        <div className="rounded-xl border border-cocoa/10 bg-ivory/85 p-3.5">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
            Pemesanan Custom
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Tim Celmira memeriksa kesesuaian desain, ketersediaan kain, serta jadwal produksi
            sebelum memulai penjahitan.
          </p>
        </div>

        <div className="rounded-xl border border-cocoa/10 bg-ivory/85 p-3.5">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
            Penawaran Harga
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Admin mengirimkan penawaran biaya resmi untuk Anda setujui. Belum ada tagihan saat
            mengirim pengajuan ini.
          </p>
        </div>

        <div className="rounded-xl border border-cocoa/10 bg-ivory/85 p-3.5">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
            Pembayaran
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Setelah penawaran disetujui, DP 50% dibayarkan via QRIS (verifikasi manual admin), dan
            pelunasan 50% + ongkir (bila dikirim) setelah jahitan selesai.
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

        <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-cocoa/15 bg-cream/40 p-3.5 text-sm text-espresso">
          <input
            checked={draft.agreedToTerms}
            className="mt-1 h-4 w-4 accent-espresso"
            onChange={(e) => onToggleAgreed(e.target.checked)}
            type="checkbox"
          />
          <span className="text-xs leading-relaxed sm:text-sm">
            Saya menyatakan data pesanan di atas sudah benar dan saya menyetujui{" "}
            <Link className="underline underline-offset-4 hover:text-cocoa" href="/syarat-ketentuan">
              Syarat &amp; Ketentuan
            </Link>{" "}
            serta{" "}
            <Link className="underline underline-offset-4 hover:text-cocoa" href="/kebijakan-privasi">
              Kebijakan Privasi
            </Link>{" "}
            Celmira Tailor (pemeriksaan admin, konfirmasi penawaran harga, DP 50% QRIS, dan
            pelunasan terpisah dengan ongkos kirim).
          </span>
        </label>

        {errors.agreedToTerms ? (
          <p className="mt-2 text-xs font-medium text-espresso" role="alert">
            {errors.agreedToTerms}
          </p>
        ) : null}
      </section>
    </div>
  );
}
