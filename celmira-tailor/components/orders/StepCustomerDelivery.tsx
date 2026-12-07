"use client";

import { useState } from "react";
import { CheckIcon } from "@/components/ui/icons";
import { celmiraDesignReferences, getCategoryById } from "@/lib/booking-options";
import { getCategorySpecificationConfig } from "@/lib/category-specifications";
import { formatDateOnlyId } from "@/lib/order-tracking";
import type {
  CustomerIdentity,
  DeliveryDetails,
  DeliveryMethod,
  OrderDraft,
} from "@/lib/types/tailor";

export type PublicProductionScheduleInfo = {
  capacityEnabled: boolean;
  maxOrdersPerWeek: number;
  maxOrdersPerDay: number;
  defaultProductionLeadDays: number;
  blockedDates: Array<{ date: string; reason: string }>;
};

type StepCustomerDeliveryProps = {
  draft: OrderDraft;
  errors: Record<string, string>;
  productionSchedule?: PublicProductionScheduleInfo | null;
  savedDesigns?: unknown[];
  isSubmitting?: boolean;
  onChangeCustomer: (patch: Partial<CustomerIdentity>) => void;
  onChangeDelivery: (patch: Partial<DeliveryDetails>) => void;
  onChangeTargetDate: (targetDate: string) => void;
  onChangeAdditionalNote?: (notes: string) => void;
  onSubmitOrder?: () => void;
};

function addWorkingDays(start: Date, workingDays: number): string {
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  let added = 0;
  while (added < workingDays) {
    cursor.setDate(cursor.getDate() + 1);
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) {
      added += 1;
    }
  }
  const yyyy = cursor.getFullYear();
  const mm = String(cursor.getMonth() + 1).padStart(2, "0");
  const dd = String(cursor.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

const CHECKPOINTS = [
  { id: 1, title: "Identitas Pelanggan" },
  { id: 2, title: "Tanggal Busana Dibutuhkan" },
  { id: 3, title: "Metode Penerimaan Pesanan" },
  { id: 4, title: "Catatan Tambahan (Opsional)" },
  { id: 5, title: "Informasi Biaya dan Pembayaran" },
] as const;

const ALT_CONTACT_TYPES = [
  "Instagram",
  "Nomor WhatsApp Lain",
  "Nomor Telepon",
  "Lainnya",
];

export function StepCustomerDelivery({
  draft,
  errors,
  isSubmitting = false,
  onChangeCustomer,
  onChangeDelivery,
  onChangeTargetDate,
  onChangeAdditionalNote,
  onSubmitOrder,
}: StepCustomerDeliveryProps) {
  const [activeCheckpoint, setActiveCheckpoint] = useState<number>(1);
  const [highestUnlocked, setHighestUnlocked] = useState<number>(1);
  const [localError, setLocalError] = useState<string | null>(null);

  const minWorkingDate = addWorkingDays(new Date(), 14);
  const { customer, delivery, targetDate } = draft;
  const altType = customer.alternativeContactType || "";

  function validateCheckpoint(stepId: number): string | null {
    if (stepId === 1) {
      if (!customer.fullName.trim()) {
        return "Nama lengkap wajib diisi.";
      }
      if (!customer.whatsapp.trim() || customer.whatsapp.replace(/\D/g, "").length < 9) {
        return "Nomor WhatsApp aktif wajib diisi dengan benar.";
      }
      if (!altType) {
        return "Pilih jenis kontak alternatif terlebih dahulu.";
      }
      if (altType === "Lainnya" && !customer.alternativeContactCustomType?.trim()) {
        return "Tuliskan jenis kontak alternatif yang digunakan.";
      }
      if (!customer.alternativeContact?.trim()) {
        return "Informasi kontak alternatif wajib diisi.";
      }
      return null;
    }

    if (stepId === 2) {
      if (!targetDate || targetDate < minWorkingDate) {
        return "Tanggal yang dipilih belum memenuhi waktu pengerjaan minimum 14 hari kerja. Silakan pilih tanggal lainnya.";
      }
      return null;
    }

    if (stepId === 3) {
      if (delivery.method === "shipping") {
        if (
          !delivery.recipientName?.trim() ||
          !delivery.recipientPhone?.trim() ||
          !delivery.addressLine.trim() ||
          !delivery.subdistrict?.trim() ||
          !delivery.district?.trim() ||
          !delivery.city.trim() ||
          !delivery.province?.trim() ||
          !delivery.postalCode.trim()
        ) {
          return "Lengkapi seluruh data alamat pengiriman yang wajib diisi.";
        }
      }
      return null;
    }

    return null;
  }

  function handleNextCheckpoint(currentId: number) {
    const err = validateCheckpoint(currentId);
    if (err) {
      setLocalError(err);
      return;
    }
    setLocalError(null);
    const nextId = Math.min(5, currentId + 1);
    setHighestUnlocked((prev) => Math.max(prev, nextId));
    setActiveCheckpoint(nextId);
  }

  const category = getCategoryById(draft.categoryId);
  const celmiraRef = celmiraDesignReferences.find(
    (item) => item.id === draft.selectedCelmiraDesignId
  );
  const categoryConfig = getCategorySpecificationConfig(draft.categoryId);
  const { details } = categoryConfig;
  const designTitle =
    draft.designSource === "celmira"
      ? celmiraRef?.title ?? "-"
      : draft.customDesignTitle.trim() || "Desain sesuai referensi pelanggan.";

  const measurementEntries = categoryConfig.measurementFields
    .map((f) => {
      const val =
        f.storageTarget === "standard" && f.standardKey
          ? draft.measurements.values[f.standardKey]?.trim()
          : draft.measurements.extraValues?.[f.key]?.trim();
      return val ? `${f.shortLabel}: ${val} cm` : "";
    })
    .filter(Boolean);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-2xl text-espresso sm:text-[1.75rem]">
          Lengkapi Identitas Anda
        </h2>
      </div>

      {/* Vertical Stepper / Checkpoint */}
      <div className="relative flex flex-col gap-4">
        {CHECKPOINTS.map((cp, index) => {
          const isCompleted = cp.id < highestUnlocked && cp.id !== activeCheckpoint;
          const isActive = cp.id === activeCheckpoint;
          const isUnlocked = cp.id <= highestUnlocked;
          const isLast = index === CHECKPOINTS.length - 1;

          return (
            <div className="relative flex gap-4" key={cp.id}>
              {/* Garis vertikal penghubung */}
              {!isLast ? (
                <div
                  aria-hidden="true"
                  className="absolute bottom-[-1rem] left-[0.9375rem] top-8 w-px bg-cocoa/25"
                />
              ) : null}

              {/* Titik Checkpoint */}
              <button
                aria-current={isActive ? "step" : undefined}
                className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-all ${
                  isCompleted
                    ? "cursor-pointer border-espresso bg-espresso text-ivory"
                    : isActive
                      ? "border-espresso bg-ivory text-espresso ring-4 ring-blush/50"
                      : isUnlocked
                        ? "cursor-pointer border-cocoa/40 bg-ivory text-espresso"
                        : "cursor-not-allowed border-cocoa/20 bg-cream/60 text-muted"
                }`}
                disabled={!isUnlocked}
                onClick={() => {
                  if (isUnlocked) {
                    setLocalError(null);
                    setActiveCheckpoint(cp.id);
                  }
                }}
                type="button"
              >
                {isCompleted ? <CheckIcon className="h-4 w-4" /> : cp.id}
              </button>

              {/* Konten Checkpoint */}
              <div className="min-w-0 flex-1 pb-2">
                <button
                  className={`flex w-full items-center justify-between gap-2 pt-1 text-left ${
                    isUnlocked ? "cursor-pointer" : "cursor-not-allowed"
                  }`}
                  disabled={!isUnlocked}
                  onClick={() => {
                    if (isUnlocked) {
                      setLocalError(null);
                      setActiveCheckpoint(cp.id);
                    }
                  }}
                  type="button"
                >
                  <h3
                    className={`font-[family-name:var(--font-display)] text-lg ${
                      isActive
                        ? "text-espresso"
                        : isUnlocked
                          ? "text-espresso/85"
                          : "text-muted"
                    }`}
                  >
                    {cp.title}
                  </h3>
                  {isCompleted ? (
                    <span className="text-xs font-medium text-cocoa underline underline-offset-4">
                      Ubah
                    </span>
                  ) : null}
                </button>

                {isActive ? (
                  <div className="mt-3 rounded-2xl border border-cocoa/18 bg-ivory p-5 shadow-2xs">
                    {/* Checkpoint 1: Identitas Pelanggan */}
                    {cp.id === 1 ? (
                      <div className="flex flex-col gap-4">
                        <div>
                          <label
                            className="block text-xs font-semibold uppercase tracking-[0.14em] text-cocoa"
                            htmlFor="cp1-fullname"
                          >
                            Nama Lengkap *
                          </label>
                          <input
                            className="mt-1.5 w-full rounded-xl border border-cocoa/25 bg-cream/30 px-3.5 py-2.5 text-sm text-espresso focus:border-espresso focus:outline-none"
                            id="cp1-fullname"
                            onChange={(e) => onChangeCustomer({ fullName: e.target.value })}
                            placeholder="Masukkan nama lengkap Anda"
                            type="text"
                            value={customer.fullName}
                          />
                        </div>

                        <div>
                          <label
                            className="block text-xs font-semibold uppercase tracking-[0.14em] text-cocoa"
                            htmlFor="cp1-whatsapp"
                          >
                            Nomor WhatsApp Aktif *
                          </label>
                          <input
                            className="mt-1.5 w-full rounded-xl border border-cocoa/25 bg-cream/30 px-3.5 py-2.5 text-sm text-espresso focus:border-espresso focus:outline-none"
                            id="cp1-whatsapp"
                            onChange={(e) => onChangeCustomer({ whatsapp: e.target.value })}
                            placeholder="Contoh: 081234567890"
                            type="tel"
                            value={customer.whatsapp}
                          />
                        </div>

                        <div>
                          <label
                            className="block text-xs font-semibold uppercase tracking-[0.14em] text-cocoa"
                            htmlFor="cp1-alt-type"
                          >
                            Kontak Alternatif *
                          </label>
                          <select
                            className="mt-1.5 w-full rounded-xl border border-cocoa/25 bg-cream/30 px-3.5 py-2.5 text-sm text-espresso focus:border-espresso focus:outline-none"
                            id="cp1-alt-type"
                            onChange={(e) =>
                              onChangeCustomer({ alternativeContactType: e.target.value })
                            }
                            value={altType}
                          >
                            <option value="">Pilih jenis kontak alternatif</option>
                            {ALT_CONTACT_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>

                          {altType === "Lainnya" ? (
                            <input
                              aria-label="Jenis kontak alternatif lainnya"
                              className="mt-2 w-full rounded-xl border border-cocoa/25 bg-cream/30 px-3.5 py-2.5 text-sm text-espresso focus:border-espresso focus:outline-none"
                              onChange={(e) =>
                                onChangeCustomer({
                                  alternativeContactCustomType: e.target.value,
                                })
                              }
                              placeholder="Tuliskan jenis kontak (misal: Telegram / LINE)"
                              type="text"
                              value={customer.alternativeContactCustomType ?? ""}
                            />
                          ) : null}

                          {altType ? (
                            <input
                              aria-label="Informasi kontak alternatif"
                              className="mt-2 w-full rounded-xl border border-cocoa/25 bg-cream/30 px-3.5 py-2.5 text-sm text-espresso focus:border-espresso focus:outline-none"
                              onChange={(e) =>
                                onChangeCustomer({ alternativeContact: e.target.value })
                              }
                              placeholder={
                                altType === "Instagram"
                                  ? "Contoh: @username_anda"
                                  : "Masukkan nomor atau akun kontak alternatif"
                              }
                              type="text"
                              value={customer.alternativeContact ?? ""}
                            />
                          ) : null}
                        </div>
                      </div>
                    ) : null}

                    {/* Checkpoint 2: Tanggal Busana Dibutuhkan */}
                    {cp.id === 2 ? (
                      <div className="flex flex-col gap-3">
                        <p className="text-xs text-muted">
                          Pemesanan memerlukan waktu pengerjaan minimal 14 hari kerja.
                        </p>
                        <div>
                          <label
                            className="block text-xs font-semibold uppercase tracking-[0.14em] text-cocoa"
                            htmlFor="cp2-target-date"
                          >
                            Pilih Tanggal *
                          </label>
                          <input
                            className="mt-1.5 w-full rounded-xl border border-cocoa/25 bg-cream/30 px-3.5 py-2.5 text-sm text-espresso focus:border-espresso focus:outline-none"
                            id="cp2-target-date"
                            min={minWorkingDate}
                            onChange={(e) => onChangeTargetDate(e.target.value)}
                            type="date"
                            value={targetDate}
                          />
                        </div>
                      </div>
                    ) : null}

                    {/* Checkpoint 3: Metode Penerimaan Pesanan */}
                    {cp.id === 3 ? (
                      <div className="flex flex-col gap-4">
                        <div className="grid gap-3 sm:grid-cols-2">
                          {(
                            [
                              {
                                id: "pickup" as DeliveryMethod,
                                title: "Pick Up (Ambil Langsung)",
                                desc: "Ambil pesanan secara langsung di butik resmi Celmira Tailor di Jayakarta, tanpa biaya pengiriman.",
                              },
                              {
                                id: "shipping" as DeliveryMethod,
                                title: "Delivery (Kirim ke Alamat)",
                                desc: "Pesanan dikirim ke alamat yang ditentukan pelanggan melalui layanan pengiriman.",
                              },
                            ] as const
                          ).map((opt) => {
                            const selected = delivery.method === opt.id;
                            return (
                              <button
                                aria-pressed={selected}
                                className={`cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                                  selected
                                    ? "border-espresso bg-espresso text-ivory shadow-xs"
                                    : "border-cocoa/20 bg-cream/30 text-espresso hover:border-cocoa/50"
                                }`}
                                key={opt.id}
                                onClick={() => onChangeDelivery({ method: opt.id })}
                                type="button"
                              >
                                <p className="text-sm font-semibold">{opt.title}</p>
                                <p
                                  className={`mt-1 text-xs leading-relaxed ${
                                    selected ? "text-ivory/80" : "text-muted"
                                  }`}
                                >
                                  {opt.desc}
                                </p>
                              </button>
                            );
                          })}
                        </div>

                        {delivery.method === "pickup" ? (
                          <div className="flex flex-col gap-3 rounded-xl border border-cocoa/15 bg-cream/35 p-4 text-xs">
                            <p className="font-semibold text-espresso">
                              Alamat Butik Celmira Tailor
                            </p>
                            <p className="text-muted">
                              Bayen RT 2, Purwomartani, Kalasan, Sleman, DI Yogyakarta (Official
                              Boutique Celmira Tailor)
                            </p>
                            <div className="overflow-hidden rounded-xl border border-cocoa/15">
                              <iframe
                                className="h-44 w-full border-0"
                                loading="lazy"
                                src="https://www.openstreetmap.org/export/embed.html?bbox=110.445%2C-7.772%2C110.475%2C-7.752&layer=mapnik&marker=-7.762%2C110.460"
                                title="Peta Lokasi Butik Celmira Tailor"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-3">
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div>
                                <label className="block text-xs font-medium text-espresso">
                                  Nama Penerima *
                                </label>
                                <input
                                  className="mt-1 w-full rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none"
                                  onChange={(e) =>
                                    onChangeDelivery({ recipientName: e.target.value })
                                  }
                                  type="text"
                                  value={delivery.recipientName ?? ""}
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-espresso">
                                  Nomor Telepon Penerima *
                                </label>
                                <input
                                  className="mt-1 w-full rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none"
                                  onChange={(e) =>
                                    onChangeDelivery({ recipientPhone: e.target.value })
                                  }
                                  type="tel"
                                  value={delivery.recipientPhone ?? ""}
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-espresso">
                                Alamat Lengkap *
                              </label>
                              <input
                                className="mt-1 w-full rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none"
                                onChange={(e) =>
                                  onChangeDelivery({ addressLine: e.target.value })
                                }
                                placeholder="Nama jalan, nomor rumah/bangunan"
                                type="text"
                                value={delivery.addressLine}
                              />
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                              <div>
                                <label className="block text-xs font-medium text-espresso">
                                  Kelurahan/Desa *
                                </label>
                                <input
                                  className="mt-1 w-full rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none"
                                  onChange={(e) =>
                                    onChangeDelivery({ subdistrict: e.target.value })
                                  }
                                  type="text"
                                  value={delivery.subdistrict ?? ""}
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-espresso">
                                  Kecamatan *
                                </label>
                                <input
                                  className="mt-1 w-full rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none"
                                  onChange={(e) =>
                                    onChangeDelivery({ district: e.target.value })
                                  }
                                  type="text"
                                  value={delivery.district ?? ""}
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-espresso">
                                  Kota/Kabupaten *
                                </label>
                                <input
                                  className="mt-1 w-full rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none"
                                  onChange={(e) => onChangeDelivery({ city: e.target.value })}
                                  type="text"
                                  value={delivery.city}
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-espresso">
                                  Provinsi *
                                </label>
                                <input
                                  className="mt-1 w-full rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none"
                                  onChange={(e) =>
                                    onChangeDelivery({ province: e.target.value })
                                  }
                                  type="text"
                                  value={delivery.province ?? ""}
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-espresso">
                                  Kode Pos *
                                </label>
                                <input
                                  className="mt-1 w-full rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none"
                                  onChange={(e) =>
                                    onChangeDelivery({ postalCode: e.target.value })
                                  }
                                  type="text"
                                  value={delivery.postalCode}
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-espresso">
                                  Patokan / Detail Tambahan
                                </label>
                                <input
                                  className="mt-1 w-full rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none"
                                  onChange={(e) =>
                                    onChangeDelivery({ landmark: e.target.value })
                                  }
                                  type="text"
                                  value={delivery.landmark ?? ""}
                                />
                              </div>
                            </div>

                            <div className="rounded-xl border border-cocoa/15 bg-cream/35 p-3 text-xs text-muted">
                              <p className="font-semibold text-espresso">
                                Ketentuan Pembayaran Delivery
                              </p>
                              <p className="mt-1">
                                DP sebesar 50% tetap dibayarkan di awal setelah harga disepakati.
                                Sisa pembayaran 50% beserta ongkos kirim dibayarkan saat pelunasan
                                (mendukung tunai/COD bila layanan pengiriman tersedia).
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : null}

                    {/* Checkpoint 4: Catatan Tambahan (Opsional) */}
                    {cp.id === 4 ? (
                      <div>
                        <textarea
                          aria-label="Catatan Tambahan (Opsional)"
                          className="min-h-[5rem] w-full rounded-xl border border-cocoa/25 bg-cream/30 px-3.5 py-2.5 text-sm text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                          onChange={(e) => onChangeAdditionalNote?.(e.target.value)}
                          placeholder="Tuliskan catatan tambahan atau instruksi khusus bila ada."
                          value={draft.specifications.notes}
                        />
                      </div>
                    ) : null}

                    {/* Checkpoint 5: Informasi Biaya dan Pembayaran */}
                    {cp.id === 5 ? (
                      <div className="flex flex-col gap-3 text-xs">
                        <dl className="divide-y divide-cocoa/12">
                          <div className="py-2.5">
                            <dt className="font-semibold text-espresso">Biaya Busana</dt>
                            <dd className="mt-0.5 text-muted">
                              Menunggu peninjauan dan konfirmasi harga dari pihak Celmira Tailor.
                            </dd>
                          </div>
                          <div className="py-2.5">
                            <dt className="font-semibold text-espresso">Ongkos Kirim</dt>
                            <dd className="mt-0.5 text-muted">
                              {delivery.method === "pickup"
                                ? "Rp0 (tanpa biaya pengiriman)."
                                : "Menunggu Konfirmasi — dihitung berdasarkan alamat dan layanan pengiriman."}
                            </dd>
                          </div>
                          <div className="py-2.5">
                            <dt className="font-semibold text-espresso">Uang Muka (DP)</dt>
                            <dd className="mt-0.5 text-muted">
                              DP sebesar 50% dari total biaya busana dan dibayarkan setelah harga
                              pesanan disepakati.
                            </dd>
                          </div>
                          <div className="py-2.5">
                            <dt className="font-semibold text-espresso">Pelunasan</dt>
                            <dd className="mt-0.5 text-muted">
                              Sisa pembayaran sebesar 50% dari biaya busana ditambah ongkos kirim
                              apabila menggunakan Delivery.
                            </dd>
                          </div>
                        </dl>
                        <p className="rounded-xl bg-cream/45 p-3 leading-relaxed text-muted">
                          Harga akhir dan rincian pembayaran akan ditentukan setelah pesanan
                          ditinjau oleh pihak Celmira Tailor. Setelah harga disepakati, pelanggan
                          melakukan pembayaran DP sebesar 50%, kemudian melunasi sisa pembayaran
                          beserta ongkos kirim apabila ada.
                        </p>
                      </div>
                    ) : null}

                    {localError ? (
                      <p className="mt-3 text-xs font-medium text-espresso" role="alert">
                        {localError}
                      </p>
                    ) : null}

                    {cp.id < 5 ? (
                      <div className="mt-4 flex justify-end">
                        <button
                          className="cursor-pointer rounded-full bg-espresso px-5 py-2 text-xs font-medium text-ivory transition-colors hover:bg-cocoa"
                          onClick={() => handleNextCheckpoint(cp.id)}
                          type="button"
                        >
                          Lanjutkan
                        </button>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {/* Ringkasan Pesanan (terpisah di bawah Vertical Stepper, sama seperti Tahap 1-3) */}
      <section className="overflow-hidden rounded-[1.25rem] border border-cocoa/25 bg-[#fffdf9] shadow-xs">
        <div className="flex items-center justify-between gap-2 border-b border-cocoa/12 bg-cream/55 px-5 py-3">
          <div>
            <p className="text-[0.5625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
              Catatan Pesanan
            </p>
            <h4 className="font-[family-name:var(--font-display)] text-base text-espresso">
              Ringkasan Pesanan
            </h4>
          </div>
          <span className="rounded-full border border-cocoa/20 bg-ivory px-2.5 py-0.5 text-[0.625rem] font-medium text-cocoa">
            Tahap 4
          </span>
        </div>
        <dl className="divide-y divide-cocoa/10 px-5 text-xs sm:text-sm">
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="font-semibold uppercase tracking-[0.1em] text-cocoa">Kategori</dt>
            <dd className="text-right font-medium text-espresso">{category?.name ?? "-"}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="font-semibold uppercase tracking-[0.1em] text-cocoa">Desain</dt>
            <dd className="text-right font-medium text-espresso">{designTitle}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="font-semibold uppercase tracking-[0.1em] text-cocoa">Kain</dt>
            <dd className="text-right font-medium text-espresso">{draft.specifications.fabric}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="font-semibold uppercase tracking-[0.1em] text-cocoa">Warna</dt>
            <dd className="flex items-center gap-1.5 font-medium text-espresso">
              <span
                className="inline-block h-3 w-3 rounded-full border border-cocoa/25"
                style={{ backgroundColor: draft.specifications.colorHex || "#d9bdb2" }}
              />
              {draft.specifications.colorName}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="font-semibold uppercase tracking-[0.1em] text-cocoa">Motif</dt>
            <dd className="text-right font-medium text-espresso">
              {draft.specifications.motif || details.motifs[0]?.label || "-"}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="font-semibold uppercase tracking-[0.1em] text-cocoa">
              Model Pakaian
            </dt>
            <dd className="text-right text-xs text-espresso sm:text-sm">
              {[
                draft.specifications.sleeveStyle,
                details.supportsCollar ? draft.specifications.collarStyle : "",
                draft.specifications.lengthOption,
              ]
                .filter(Boolean)
                .join(" · ")}
            </dd>
          </div>
          {measurementEntries.length > 0 ? (
            <div className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <dt className="font-semibold uppercase tracking-[0.1em] text-cocoa">Ukuran</dt>
              <dd className="flex flex-wrap justify-end gap-1.5">
                {measurementEntries.map((entry) => (
                  <span
                    className="rounded-full border border-cocoa/15 bg-cream/55 px-2.5 py-0.5 text-xs text-espresso"
                    key={entry}
                  >
                    {entry}
                  </span>
                ))}
              </dd>
            </div>
          ) : null}
          {draft.measurements.fitPreferenceOption ? (
            <div className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="font-semibold uppercase tracking-[0.1em] text-cocoa">
                Preferensi Ukuran
              </dt>
              <dd className="text-right text-espresso">
                {draft.measurements.fitPreferenceOption}
              </dd>
            </div>
          ) : null}
          {customer.fullName.trim() || customer.whatsapp.trim() ? (
            <div className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="font-semibold uppercase tracking-[0.1em] text-cocoa">Identitas</dt>
              <dd className="text-right text-espresso">
                {[customer.fullName, customer.whatsapp].filter(Boolean).join(" · ")}
              </dd>
            </div>
          ) : null}
          {targetDate ? (
            <div className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="font-semibold uppercase tracking-[0.1em] text-cocoa">
                Tanggal Dibutuhkan
              </dt>
              <dd className="text-right font-medium text-espresso">
                {formatDateOnlyId(targetDate)}
              </dd>
            </div>
          ) : null}
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="font-semibold uppercase tracking-[0.1em] text-cocoa">Penerimaan</dt>
            <dd className="text-right text-espresso">
              {delivery.method === "pickup"
                ? "Pick Up (Ambil Langsung)"
                : `Delivery${delivery.addressLine ? ` — ${delivery.addressLine}, ${delivery.city}` : ""}`}
            </dd>
          </div>
          {draft.specifications.notes.trim() ? (
            <div className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="font-semibold uppercase tracking-[0.1em] text-cocoa">
                Catatan Tambahan
              </dt>
              <dd className="text-right text-espresso">{draft.specifications.notes}</dd>
            </div>
          ) : null}
        </dl>
      </section>

      {onSubmitOrder ? (
        <button
          className="w-full cursor-pointer rounded-full bg-espresso px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-cocoa disabled:opacity-60"
          disabled={isSubmitting}
          onClick={onSubmitOrder}
          type="button"
        >
          {isSubmitting ? "Mengajukan Pesanan..." : "Ajukan Pesanan"}
        </button>
      ) : null}

      {errors.customer || errors.targetDate || errors.delivery ? (
        <p className="text-xs font-medium text-espresso" role="alert">
          {errors.customer || errors.targetDate || errors.delivery}
        </p>
      ) : null}
    </div>
  );
}
