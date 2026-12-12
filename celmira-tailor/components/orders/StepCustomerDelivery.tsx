"use client";

import { useEffect, useState } from "react";
import { CheckIcon } from "@/components/ui/icons";
import { celmiraDesignReferences, getCategoryById } from "@/lib/booking-options";
import { getCategorySpecificationConfig } from "@/lib/category-specifications";
import { COUNTRIES, INDONESIA_REGIONS } from "@/lib/indonesia-regions";
import { formatDateOnlyId } from "@/lib/order-tracking";
import {
  addWorkingDays,
  findFirstStage4Issue,
  getAltContactError,
  type Stage4Issue,
} from "@/lib/stage4-validation";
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
  validationSignal?: (Stage4Issue & { nonce: number }) | null;
};

const CHECKPOINTS = [
  { id: 1, title: "Identitas Pelanggan" },
  { id: 2, title: "Batas Waktu Pesanan" },
  { id: 3, title: "Metode Penerimaan Pesanan" },
  { id: 4, title: "Informasi Pembayaran dan Biaya" },
  { id: 5, title: "Ringkasan" },
] as const;

const ALT_CONTACT_TYPES = [
  "Nomor Telepon",
  "WhatsApp Lain",
  "Instagram",
  "LINE",
  "Telegram",
  "Facebook",
  "Email",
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
  validationSignal,
}: StepCustomerDeliveryProps) {
  const [activeCheckpoint, setActiveCheckpoint] = useState<number>(1);
  const [highestUnlocked, setHighestUnlocked] = useState<number>(1);
  const [localError, setLocalError] = useState<string | null>(null);
  const [showCheckpointErrors, setShowCheckpointErrors] = useState<Record<number, boolean>>({});
  const [selectedCountry, setSelectedCountry] = useState<string>(
    draft.delivery.country ?? (draft.delivery.province ? "Indonesia" : "")
  );

  const minWorkingDate = addWorkingDays(new Date(), 7);
  const { customer, delivery, targetDate } = draft;
  const altType = customer.alternativeContactType || "";

  useEffect(() => {
    if (!validationSignal) return;
    setShowCheckpointErrors((prev) => ({
      ...prev,
      [validationSignal.checkpointId]: true,
    }));
    setHighestUnlocked((prev) => Math.max(prev, validationSignal.checkpointId));
    setActiveCheckpoint(validationSignal.checkpointId);
    setLocalError(validationSignal.message);
    window.setTimeout(() => {
      const targetEl = document.getElementById(validationSignal.fieldId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
        if ("focus" in targetEl && typeof (targetEl as HTMLElement).focus === "function") {
          (targetEl as HTMLElement).focus();
        }
      }
    }, 80);
  }, [validationSignal]);

  function validateCheckpoint(stepId: number): string | null {
    const issue = findFirstStage4Issue(draft, minWorkingDate);
    if (issue && issue.checkpointId === stepId) {
      return issue.message;
    }
    return null;
  }

  function handleNextCheckpoint(currentId: number) {
    const err = validateCheckpoint(currentId);
    if (err) {
      setShowCheckpointErrors((prev) => ({ ...prev, [currentId]: true }));
      setLocalError(err);
      const issue = findFirstStage4Issue(draft, minWorkingDate);
      if (issue && issue.checkpointId === currentId) {
        window.setTimeout(() => {
          const el = document.getElementById(issue.fieldId);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
            if ("focus" in el && typeof (el as HTMLElement).focus === "function") {
              (el as HTMLElement).focus();
            }
          }
        }, 40);
      }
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
                            className={`mt-1.5 w-full rounded-xl border bg-cream/30 px-3.5 py-2.5 text-sm text-espresso focus:border-espresso focus:outline-none ${
                              (customer.fullName && /\d/.test(customer.fullName)) ||
                              (showCheckpointErrors[1] && !customer.fullName.trim())
                                ? "border-red-500"
                                : "border-cocoa/25"
                            }`}
                            id="cp1-fullname"
                            onChange={(e) => onChangeCustomer({ fullName: e.target.value })}
                            placeholder="Masukkan nama lengkap Anda"
                            type="text"
                            value={customer.fullName}
                          />
                          {customer.fullName && /\d/.test(customer.fullName) ? (
                            <p className="mt-1 text-xs text-red-600">
                              Harap masukkan nama dengan benar.
                            </p>
                          ) : showCheckpointErrors[1] && !customer.fullName.trim() ? (
                            <p className="mt-1 text-xs text-red-600">
                              Nama lengkap wajib diisi.
                            </p>
                          ) : null}
                        </div>

                        <div>
                          <label
                            className="block text-xs font-semibold uppercase tracking-[0.14em] text-cocoa"
                            htmlFor="cp1-whatsapp"
                          >
                            Nomor Aktif (WhatsApp) *
                          </label>
                          <input
                            className={`mt-1.5 w-full rounded-xl border bg-cream/30 px-3.5 py-2.5 text-sm text-espresso focus:border-espresso focus:outline-none ${
                              (customer.whatsapp &&
                                (/[^0-9]/.test(customer.whatsapp) ||
                                  customer.whatsapp.trim().length < 9 ||
                                  customer.whatsapp.trim().length > 15)) ||
                              (showCheckpointErrors[1] && !customer.whatsapp.trim())
                                ? "border-red-500"
                                : "border-cocoa/25"
                            }`}
                            id="cp1-whatsapp"
                            inputMode="numeric"
                            onChange={(e) => onChangeCustomer({ whatsapp: e.target.value })}
                            placeholder="Contoh: 081234567890"
                            type="tel"
                            value={customer.whatsapp}
                          />
                          {customer.whatsapp &&
                          (/[^0-9]/.test(customer.whatsapp) ||
                            customer.whatsapp.trim().length < 9 ||
                            customer.whatsapp.trim().length > 15) ? (
                            <p className="mt-1 text-xs text-red-600">
                              Harap isi dengan nomor telepon yang valid.
                            </p>
                          ) : showCheckpointErrors[1] && !customer.whatsapp.trim() ? (
                            <p className="mt-1 text-xs text-red-600">
                              Nomor Aktif (WhatsApp) wajib diisi.
                            </p>
                          ) : null}
                        </div>

                        <div>
                          <label
                            className="block text-xs font-semibold uppercase tracking-[0.14em] text-cocoa"
                            htmlFor="cp1-alt-type"
                          >
                            Kontak Alternatif *
                          </label>
                          <select
                            className={`mt-1.5 w-full rounded-xl border bg-cream/30 px-3.5 py-2.5 text-sm focus:border-espresso focus:outline-none ${
                              altType ? "text-espresso" : "text-muted/60"
                            } ${
                              showCheckpointErrors[1] && !altType
                                ? "border-red-500"
                                : "border-cocoa/25"
                            }`}
                            id="cp1-alt-type"
                            onChange={(e) =>
                              onChangeCustomer({ alternativeContactType: e.target.value })
                            }
                            value={altType}
                          >
                            <option className="text-muted/60" value="">
                              Pilih Jenis Kontak Alternatif
                            </option>
                            {ALT_CONTACT_TYPES.map((t) => (
                              <option className="text-espresso" key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                          {showCheckpointErrors[1] && !altType ? (
                            <p className="mt-1 text-xs text-red-600">
                              Pilih jenis kontak alternatif terlebih dahulu.
                            </p>
                          ) : null}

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
                            <>
                              <input
                                aria-label="Informasi kontak alternatif"
                                className={`mt-2 w-full rounded-xl border bg-cream/30 px-3.5 py-2.5 text-sm text-espresso focus:border-espresso focus:outline-none ${
                                  (customer.alternativeContact &&
                                    getAltContactError(altType, customer.alternativeContact)) ||
                                  (showCheckpointErrors[1] && !customer.alternativeContact?.trim())
                                    ? "border-red-500"
                                    : "border-cocoa/25"
                                }`}
                                id="cp1-alt-contact"
                                onChange={(e) =>
                                  onChangeCustomer({ alternativeContact: e.target.value })
                                }
                                placeholder={
                                  altType === "Instagram" || altType === "Telegram"
                                    ? "Contoh: @username_anda"
                                    : altType === "Email"
                                      ? "Contoh: nama@email.com"
                                      : altType === "Nomor Telepon" || altType === "WhatsApp Lain"
                                        ? "Contoh: 081234567890"
                                        : "Masukkan nomor atau akun kontak alternatif"
                                }
                                type={altType === "Email" ? "email" : "text"}
                                value={customer.alternativeContact ?? ""}
                              />
                              {customer.alternativeContact &&
                              getAltContactError(altType, customer.alternativeContact) ? (
                                <p className="mt-1 text-xs text-red-600">
                                  {getAltContactError(altType, customer.alternativeContact)}
                                </p>
                              ) : showCheckpointErrors[1] && !customer.alternativeContact?.trim() ? (
                                <p className="mt-1 text-xs text-red-600">
                                  Informasi kontak alternatif wajib diisi.
                                </p>
                              ) : null}
                            </>
                          ) : null}
                        </div>
                      </div>
                    ) : null}

                    {/* Checkpoint 2: Batas Waktu Pesanan */}
                    {cp.id === 2 ? (
                      <div className="flex flex-col gap-3">
                        <p className="text-xs leading-relaxed text-muted">
                          Pesanan jahit memerlukan waktu pengerjaan minimal 7 hari kerja (belum
                          termasuk waktu pengiriman).
                        </p>
                        <div>
                          <label
                            className="block text-xs font-semibold uppercase tracking-[0.14em] text-cocoa"
                            htmlFor="cp2-target-date"
                          >
                            Pilih Tanggal *
                          </label>
                          <input
                            className={`mt-1.5 w-full rounded-xl border bg-cream/30 px-3.5 py-2.5 text-sm text-espresso focus:border-espresso focus:outline-none ${
                              (targetDate && targetDate < minWorkingDate) ||
                              (showCheckpointErrors[2] && !targetDate)
                                ? "border-red-500"
                                : "border-cocoa/25"
                            }`}
                            id="cp2-target-date"
                            min={minWorkingDate}
                            onChange={(e) => onChangeTargetDate(e.target.value)}
                            type="date"
                            value={targetDate}
                          />
                          {targetDate && targetDate < minWorkingDate ? (
                            <p className="mt-1 text-xs text-red-600">
                              Batas waktu pesanan minimal 7 hari kerja.
                            </p>
                          ) : showCheckpointErrors[2] && !targetDate ? (
                            <p className="mt-1 text-xs text-red-600">
                              Batas waktu pesanan wajib dipilih.
                            </p>
                          ) : null}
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
                                desc: "Ambil pesanan secara langsung di butik resmi Celmira tanpa biaya pengiriman.",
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
                              Lokasi Butik Resmi Celmira
                            </p>
                            <div className="overflow-hidden rounded-xl border border-cocoa/15">
                              <iframe
                                className="h-44 w-full border-0"
                                loading="lazy"
                                src="https://www.openstreetmap.org/export/embed.html?bbox=110.445%2C-7.772%2C110.475%2C-7.752&layer=mapnik&marker=-7.762%2C110.460"
                                title="Peta Lokasi Butik Resmi Celmira"
                              />
                            </div>
                          </div>
                        ) : (
                          (() => {
                            const selectedProvinceObj = INDONESIA_REGIONS.find(
                              (p) => p.province.toLowerCase() === (delivery.province ?? "").trim().toLowerCase()
                            );
                            const cities = selectedProvinceObj?.cities ?? [];
                            const selectedCityObj = cities.find(
                              (c) => c.city.toLowerCase() === delivery.city.trim().toLowerCase()
                            );
                            const districts = selectedCityObj?.districts ?? [];
                            const selectedDistrictObj = districts.find(
                              (d) => d.district.toLowerCase() === (delivery.district ?? "").trim().toLowerCase()
                            );
                            const subdistricts = selectedDistrictObj?.subdistricts ?? [];
                            const selectedSubdistrictObj = subdistricts.find(
                              (s) => s.subdistrict.toLowerCase() === (delivery.subdistrict ?? "").trim().toLowerCase()
                            );
                            const postalOptions = selectedSubdistrictObj
                              ? [selectedSubdistrictObj.postalCode]
                              : [];

                            const composeAddress = (parts: {
                              landmark?: string;
                              subdistrict?: string;
                              district?: string;
                              city?: string;
                              province?: string;
                              postalCode?: string;
                              country?: string;
                            }) =>
                              [
                                parts.landmark?.trim(),
                                parts.subdistrict?.trim(),
                                parts.district?.trim(),
                                parts.city?.trim(),
                                parts.province?.trim(),
                                parts.postalCode?.trim(),
                                (parts.country ?? selectedCountry).trim(),
                              ]
                                .filter(Boolean)
                                .join(", ");

                            const pinLat = delivery.mapLat ?? -7.762;
                            const pinLng = delivery.mapLng ?? 110.46;
                            const bbox = `${(pinLng - 0.015).toFixed(4)}%2C${(pinLat - 0.01).toFixed(4)}%2C${(pinLng + 0.015).toFixed(4)}%2C${(pinLat + 0.01).toFixed(4)}`;

                            return (
                              <div className="flex flex-col gap-3">
                                <div className="grid gap-3 sm:grid-cols-2">
                                  <div>
                                    <label className="block text-xs font-medium text-espresso" htmlFor="cp3-recipient-name">
                                      Nama Penerima *
                                    </label>
                                    <input
                                      className={`mt-1 w-full rounded-xl border bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none ${
                                        (delivery.recipientName && /\d/.test(delivery.recipientName)) ||
                                        (showCheckpointErrors[3] && !delivery.recipientName?.trim())
                                          ? "border-red-500"
                                          : "border-cocoa/25"
                                      }`}
                                      id="cp3-recipient-name"
                                      onChange={(e) =>
                                        onChangeDelivery({ recipientName: e.target.value })
                                      }
                                      placeholder="Nama lengkap penerima"
                                      type="text"
                                      value={delivery.recipientName ?? ""}
                                    />
                                    {delivery.recipientName && /\d/.test(delivery.recipientName) ? (
                                      <p className="mt-1 text-xs text-red-600">
                                        Harap masukkan nama penerima dengan benar.
                                      </p>
                                    ) : showCheckpointErrors[3] && !delivery.recipientName?.trim() ? (
                                      <p className="mt-1 text-xs text-red-600">
                                        Nama penerima wajib diisi.
                                      </p>
                                    ) : null}
                                  </div>
                                  <div>
                                    <label className="block text-xs font-medium text-espresso" htmlFor="cp3-recipient-phone">
                                      Nomor Penerima *
                                    </label>
                                    <input
                                      className={`mt-1 w-full rounded-xl border bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none ${
                                        (delivery.recipientPhone &&
                                          (/[^0-9]/.test(delivery.recipientPhone) ||
                                            delivery.recipientPhone.trim().length < 9 ||
                                            delivery.recipientPhone.trim().length > 15)) ||
                                        (showCheckpointErrors[3] && !delivery.recipientPhone?.trim())
                                          ? "border-red-500"
                                          : "border-cocoa/25"
                                      }`}
                                      id="cp3-recipient-phone"
                                      inputMode="numeric"
                                      onChange={(e) =>
                                        onChangeDelivery({ recipientPhone: e.target.value })
                                      }
                                      placeholder="Contoh: 081234567890"
                                      type="tel"
                                      value={delivery.recipientPhone ?? ""}
                                    />
                                    {delivery.recipientPhone &&
                                    (/[^0-9]/.test(delivery.recipientPhone) ||
                                      delivery.recipientPhone.trim().length < 9 ||
                                      delivery.recipientPhone.trim().length > 15) ? (
                                      <p className="mt-1 text-xs text-red-600">
                                        Harap isi dengan nomor telepon yang valid.
                                      </p>
                                    ) : showCheckpointErrors[3] && !delivery.recipientPhone?.trim() ? (
                                      <p className="mt-1 text-xs text-red-600">
                                        Nomor penerima wajib diisi.
                                      </p>
                                    ) : null}
                                  </div>
                                </div>

                                <div className="flex flex-col gap-3 rounded-xl border border-cocoa/15 bg-cream/25 p-3.5">
                                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                                    Alamat
                                  </p>
                                  <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                      <label className="block text-xs font-medium text-espresso" htmlFor="cp3-country">
                                        Negara *
                                      </label>
                                      <input
                                        className={`mt-1 w-full rounded-xl border bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none ${
                                          showCheckpointErrors[3] && !selectedCountry.trim()
                                            ? "border-red-500"
                                            : "border-cocoa/25"
                                        }`}
                                        id="cp3-country"
                                        list="cp3-country-list"
                                        onChange={(e) => {
                                          const country = e.target.value;
                                          setSelectedCountry(country);
                                          onChangeDelivery({
                                            country,
                                            ...(country
                                              ? {
                                                  addressLine: composeAddress({
                                                    province: delivery.province,
                                                    city: delivery.city,
                                                    district: delivery.district,
                                                    subdistrict: delivery.subdistrict,
                                                    postalCode: delivery.postalCode,
                                                    landmark: delivery.landmark,
                                                    country,
                                                  }),
                                                }
                                              : {
                                                  province: "",
                                                  city: "",
                                                  district: "",
                                                  subdistrict: "",
                                                  postalCode: "",
                                                  addressLine: "",
                                                }),
                                          });
                                        }}
                                        placeholder="Pilih atau ketik negara"
                                        type="text"
                                        value={selectedCountry}
                                      />
                                      <datalist id="cp3-country-list">
                                        {COUNTRIES.map((country) => (
                                          <option key={country} value={country} />
                                        ))}
                                      </datalist>
                                      {showCheckpointErrors[3] && !selectedCountry.trim() ? (
                                        <p className="mt-1 text-xs text-red-600">
                                          Negara wajib diisi.
                                        </p>
                                      ) : null}
                                    </div>

                                    <div>
                                      <label className="block text-xs font-medium text-espresso" htmlFor="cp3-province">
                                        Provinsi *
                                      </label>
                                      <input
                                        className={`mt-1 w-full rounded-xl border bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none disabled:opacity-60 ${
                                          showCheckpointErrors[3] && !delivery.province?.trim()
                                            ? "border-red-500"
                                            : "border-cocoa/25"
                                        }`}
                                        disabled={!selectedCountry.trim()}
                                        id="cp3-province"
                                        list="cp3-province-list"
                                        onChange={(e) => {
                                          const province = e.target.value;
                                          onChangeDelivery({
                                            province,
                                            addressLine: composeAddress({
                                              province,
                                              city: delivery.city,
                                              district: delivery.district,
                                              subdistrict: delivery.subdistrict,
                                              postalCode: delivery.postalCode,
                                              landmark: delivery.landmark,
                                            }),
                                          });
                                        }}
                                        placeholder="Pilih atau ketik provinsi"
                                        type="text"
                                        value={delivery.province ?? ""}
                                      />
                                      <datalist id="cp3-province-list">
                                        {INDONESIA_REGIONS.map((p) => (
                                          <option key={p.province} value={p.province} />
                                        ))}
                                      </datalist>
                                      {showCheckpointErrors[3] && !delivery.province?.trim() ? (
                                        <p className="mt-1 text-xs text-red-600">
                                          Provinsi wajib diisi.
                                        </p>
                                      ) : null}
                                    </div>

                                    <div>
                                      <label className="block text-xs font-medium text-espresso" htmlFor="cp3-city">
                                        Kota/Kabupaten *
                                      </label>
                                      <input
                                        className={`mt-1 w-full rounded-xl border bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none disabled:opacity-60 ${
                                          showCheckpointErrors[3] && !delivery.city.trim()
                                            ? "border-red-500"
                                            : "border-cocoa/25"
                                        }`}
                                        disabled={!delivery.province?.trim()}
                                        id="cp3-city"
                                        list="cp3-city-list"
                                        onChange={(e) => {
                                          const city = e.target.value;
                                          onChangeDelivery({
                                            city,
                                            addressLine: composeAddress({
                                              province: delivery.province,
                                              city,
                                              district: delivery.district,
                                              subdistrict: delivery.subdistrict,
                                              postalCode: delivery.postalCode,
                                              landmark: delivery.landmark,
                                            }),
                                          });
                                        }}
                                        placeholder="Pilih atau ketik kota/kabupaten"
                                        type="text"
                                        value={delivery.city}
                                      />
                                      <datalist id="cp3-city-list">
                                        {cities.map((c) => (
                                          <option key={c.city} value={c.city} />
                                        ))}
                                      </datalist>
                                      {showCheckpointErrors[3] && !delivery.city.trim() ? (
                                        <p className="mt-1 text-xs text-red-600">
                                          Kota/Kabupaten wajib diisi.
                                        </p>
                                      ) : null}
                                    </div>

                                    <div>
                                      <label className="block text-xs font-medium text-espresso" htmlFor="cp3-district">
                                        Kecamatan *
                                      </label>
                                      <input
                                        className={`mt-1 w-full rounded-xl border bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none disabled:opacity-60 ${
                                          showCheckpointErrors[3] && !delivery.district?.trim()
                                            ? "border-red-500"
                                            : "border-cocoa/25"
                                        }`}
                                        disabled={!delivery.city.trim()}
                                        id="cp3-district"
                                        list="cp3-district-list"
                                        onChange={(e) => {
                                          const district = e.target.value;
                                          onChangeDelivery({
                                            district,
                                            addressLine: composeAddress({
                                              province: delivery.province,
                                              city: delivery.city,
                                              district,
                                              subdistrict: delivery.subdistrict,
                                              postalCode: delivery.postalCode,
                                              landmark: delivery.landmark,
                                            }),
                                          });
                                        }}
                                        placeholder="Pilih atau ketik kecamatan"
                                        type="text"
                                        value={delivery.district ?? ""}
                                      />
                                      <datalist id="cp3-district-list">
                                        {districts.map((d) => (
                                          <option key={d.district} value={d.district} />
                                        ))}
                                      </datalist>
                                      {showCheckpointErrors[3] && !delivery.district?.trim() ? (
                                        <p className="mt-1 text-xs text-red-600">
                                          Kecamatan wajib diisi.
                                        </p>
                                      ) : null}
                                    </div>

                                    <div>
                                      <label className="block text-xs font-medium text-espresso" htmlFor="cp3-subdistrict">
                                        Kelurahan/Desa *
                                      </label>
                                      <input
                                        className={`mt-1 w-full rounded-xl border bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none disabled:opacity-60 ${
                                          showCheckpointErrors[3] && !delivery.subdistrict?.trim()
                                            ? "border-red-500"
                                            : "border-cocoa/25"
                                        }`}
                                        disabled={!delivery.district?.trim()}
                                        id="cp3-subdistrict"
                                        list="cp3-subdistrict-list"
                                        onChange={(e) => {
                                          const subdistrict = e.target.value;
                                          const match = subdistricts.find(
                                            (s) => s.subdistrict.toLowerCase() === subdistrict.trim().toLowerCase()
                                          );
                                          const postalCode = match?.postalCode ?? delivery.postalCode;
                                          onChangeDelivery({
                                            subdistrict,
                                            postalCode,
                                            addressLine: composeAddress({
                                              province: delivery.province,
                                              city: delivery.city,
                                              district: delivery.district,
                                              subdistrict,
                                              postalCode,
                                              landmark: delivery.landmark,
                                            }),
                                          });
                                        }}
                                        placeholder="Pilih atau ketik kelurahan/desa"
                                        type="text"
                                        value={delivery.subdistrict ?? ""}
                                      />
                                      <datalist id="cp3-subdistrict-list">
                                        {subdistricts.map((s) => (
                                          <option key={s.subdistrict} value={s.subdistrict} />
                                        ))}
                                      </datalist>
                                      {showCheckpointErrors[3] && !delivery.subdistrict?.trim() ? (
                                        <p className="mt-1 text-xs text-red-600">
                                          Kelurahan/Desa wajib diisi.
                                        </p>
                                      ) : null}
                                    </div>

                                    <div>
                                      <label className="block text-xs font-medium text-espresso" htmlFor="cp3-postal">
                                        Kode Pos *
                                      </label>
                                      <input
                                        className={`mt-1 w-full rounded-xl border bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none disabled:opacity-60 ${
                                          (delivery.postalCode &&
                                            !/^[0-9]{5}$/.test(delivery.postalCode.trim())) ||
                                          (showCheckpointErrors[3] && !delivery.postalCode.trim())
                                            ? "border-red-500"
                                            : "border-cocoa/25"
                                        }`}
                                        disabled={!delivery.subdistrict?.trim()}
                                        id="cp3-postal"
                                        inputMode="numeric"
                                        list="cp3-postal-list"
                                        maxLength={5}
                                        onChange={(e) => {
                                          const postalCode = e.target.value;
                                          onChangeDelivery({
                                            postalCode,
                                            addressLine: composeAddress({
                                              province: delivery.province,
                                              city: delivery.city,
                                              district: delivery.district,
                                              subdistrict: delivery.subdistrict,
                                              postalCode,
                                              landmark: delivery.landmark,
                                            }),
                                          });
                                        }}
                                        placeholder="Pilih atau ketik kode pos (5 digit)"
                                        type="text"
                                        value={delivery.postalCode}
                                      />
                                      <datalist id="cp3-postal-list">
                                        {postalOptions.map((code) => (
                                          <option key={code} value={code} />
                                        ))}
                                      </datalist>
                                      {delivery.postalCode &&
                                      !/^[0-9]{5}$/.test(delivery.postalCode.trim()) ? (
                                        <p className="mt-1 text-xs text-red-600">
                                          Kode Pos harus terdiri dari 5 digit angka.
                                        </p>
                                      ) : showCheckpointErrors[3] && !delivery.postalCode.trim() ? (
                                        <p className="mt-1 text-xs text-red-600">
                                          Kode Pos wajib diisi.
                                        </p>
                                      ) : null}
                                    </div>

                                    <div className="sm:col-span-2">
                                      <label className="block text-xs font-medium text-espresso" htmlFor="cp3-landmark">
                                        Patokan Jalan atau Detail Tambahan
                                      </label>
                                      <input
                                        className="mt-1 w-full rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none"
                                        id="cp3-landmark"
                                        onChange={(e) => {
                                          const landmark = e.target.value;
                                          onChangeDelivery({
                                            landmark,
                                            addressLine: composeAddress({
                                              province: delivery.province,
                                              city: delivery.city,
                                              district: delivery.district,
                                              subdistrict: delivery.subdistrict,
                                              postalCode: delivery.postalCode,
                                              landmark,
                                            }),
                                          });
                                        }}
                                        placeholder="Nama jalan, nomor rumah, atau patokan lokasi"
                                        type="text"
                                        value={delivery.landmark ?? ""}
                                      />
                                    </div>

                                    {delivery.addressLine ? (
                                      <div className="rounded-lg border border-cocoa/15 bg-ivory px-3 py-2.5 text-xs sm:col-span-2">
                                        <p className="font-semibold text-cocoa">Alamat Lengkap</p>
                                        <p className="mt-0.5 text-espresso">{delivery.addressLine}</p>
                                      </div>
                                    ) : null}

                                    {/* Maps pada Alamat Delivery */}
                                    <div className="flex flex-col gap-2 rounded-xl border border-cocoa/15 bg-ivory p-3 text-xs sm:col-span-2">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <p className="font-semibold text-espresso">
                                          Peta Lokasi Pengiriman
                                        </p>
                                        <span className="text-[0.6875rem] tabular-nums text-muted">
                                          Titik: {pinLat.toFixed(4)}, {pinLng.toFixed(4)}
                                        </span>
                                      </div>
                                      <div className="overflow-hidden rounded-lg border border-cocoa/15">
                                        <iframe
                                          className="h-44 w-full border-0"
                                          loading="lazy"
                                          src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${pinLat.toFixed(4)}%2C${pinLng.toFixed(4)}`}
                                          title="Peta Lokasi Pengiriman"
                                        />
                                      </div>
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="text-[0.6875rem] text-muted">
                                          Geser titik lokasi:
                                        </span>
                                        {(
                                          [
                                            { label: "Utara", dLat: 0.004, dLng: 0 },
                                            { label: "Selatan", dLat: -0.004, dLng: 0 },
                                            { label: "Barat", dLat: 0, dLng: -0.004 },
                                            { label: "Timur", dLat: 0, dLng: 0.004 },
                                          ] as const
                                        ).map((dir) => (
                                          <button
                                            className="cursor-pointer rounded-full border border-cocoa/20 bg-cream/60 px-2.5 py-1 text-[0.6875rem] text-espresso hover:border-espresso"
                                            key={dir.label}
                                            onClick={() =>
                                              onChangeDelivery({
                                                mapLat: Number((pinLat + dir.dLat).toFixed(4)),
                                                mapLng: Number((pinLng + dir.dLng).toFixed(4)),
                                              })
                                            }
                                            type="button"
                                          >
                                            {dir.label}
                                          </button>
                                        ))}
                                        <button
                                          className="cursor-pointer rounded-full border border-cocoa/20 px-2.5 py-1 text-[0.6875rem] text-cocoa hover:border-espresso hover:text-espresso"
                                          onClick={() =>
                                            onChangeDelivery({ mapLat: -7.762, mapLng: 110.46 })
                                          }
                                          type="button"
                                        >
                                          Reset Titik
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })()
                        )}
                      </div>
                    ) : null}

                    {/* Checkpoint 4: Informasi Pembayaran dan Biaya */}
                    {cp.id === 4 ? (
                      <div className="flex flex-col gap-4 text-xs">
                        {/* Kotak Pertama: Ketentuan Pembayaran */}
                        <div className="rounded-xl border border-cocoa/18 bg-cream/35 p-4">
                          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                            Ketentuan Pembayaran
                          </p>
                          <ul className="mt-2 space-y-1.5 leading-relaxed text-espresso/90">
                            <li>
                              • Harga busana akan ditinjau dan dikonfirmasi terlebih dahulu oleh pihak
                              Celmira.
                            </li>
                            <li>• DP sebesar 50% dari harga busana dibayarkan melalui transfer.</li>
                            <li>• Pelunasan terdiri dari sisa 50% harga busana ditambah ongkos kirim.</li>
                            <li>• Pelunasan dapat dilakukan melalui Transfer atau COD.</li>
                            <li>
                              • Jika memilih COD, ongkos kirim dibayarkan bersamaan dengan pelunasan.
                            </li>
                          </ul>
                        </div>

                        {/* Kotak Kedua: Rincian Biaya (menyerupai nota) */}
                        <div className="rounded-xl border border-cocoa/20 bg-ivory p-4">
                          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                            Rincian Biaya
                          </p>
                          <dl className="mt-2.5 divide-y divide-cocoa/10 text-xs">
                            <div className="flex items-baseline justify-between gap-4 py-2">
                              <dt className="text-muted">Biaya Busana</dt>
                              <dd className="text-right font-medium text-espresso">
                                Menunggu Konfirmasi
                              </dd>
                            </div>
                            <div className="flex items-baseline justify-between gap-4 py-2">
                              <dt className="text-muted">Ongkos Kirim</dt>
                              <dd className="text-right font-medium text-espresso">
                                {delivery.method === "pickup"
                                  ? "Rp0 (Pick Up)"
                                  : "Menunggu Peninjauan dan Konfirmasi"}
                              </dd>
                            </div>
                            <div className="flex items-baseline justify-between gap-4 py-2">
                              <dt className="text-muted">Uang Muka (DP 50%)</dt>
                              <dd className="text-right font-medium text-espresso">
                                50% Harga Busana (Transfer)
                              </dd>
                            </div>
                            <div className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                              <dt className="text-muted">Pelunasan (Pilih Metode) *</dt>
                              <dd className="flex flex-col items-end gap-1" id="cp4-settlement-method">
                                <div className="flex flex-wrap gap-2">
                                  {(["Transfer", "COD"] as const).map((method) => {
                                    const active = delivery.settlementMethod === method;
                                    return (
                                      <button
                                        aria-pressed={active}
                                        className={`cursor-pointer rounded-full border px-3.5 py-1 text-xs font-medium transition-all ${
                                          active
                                            ? "border-espresso bg-espresso text-ivory shadow-2xs"
                                            : showCheckpointErrors[4] && !delivery.settlementMethod
                                              ? "border-red-500 bg-cream/40 text-espresso hover:border-espresso"
                                              : "border-cocoa/25 bg-cream/40 text-espresso hover:border-espresso"
                                        }`}
                                        key={method}
                                        onClick={() => onChangeDelivery({ settlementMethod: method })}
                                        type="button"
                                      >
                                        {method}
                                      </button>
                                    );
                                  })}
                                </div>
                                {showCheckpointErrors[4] && !delivery.settlementMethod ? (
                                  <p className="text-xs text-red-600">
                                    Pilih metode pelunasan (Transfer atau COD).
                                  </p>
                                ) : null}
                              </dd>
                            </div>
                          </dl>
                          <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-cocoa/25 pt-2.5">
                            <span className="font-semibold text-espresso">Total Biaya</span>
                            <span className="font-semibold text-espresso">
                              {delivery.method === "pickup"
                                ? "Menunggu Konfirmasi (Tanpa Ongkir)"
                                : "Menunggu Konfirmasi (+ Ongkir)"}
                            </span>
                          </div>
                        </div>

                        {/* Catatan Tambahan (Opsional) */}
                        <div>
                          <label
                            className="block text-xs font-semibold uppercase tracking-[0.14em] text-cocoa"
                            htmlFor="cp4-additional-notes"
                          >
                            Catatan Tambahan (Opsional)
                          </label>
                          <textarea
                            className="mt-1.5 min-h-[4.5rem] w-full rounded-xl border border-cocoa/25 bg-cream/30 px-3.5 py-2.5 text-sm text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                            id="cp4-additional-notes"
                            onChange={(e) => onChangeAdditionalNote?.(e.target.value)}
                            placeholder="Tuliskan permintaan atau informasi tambahan terkait pesanan bila ada."
                            value={draft.specifications.notes}
                          />
                        </div>
                      </div>
                    ) : null}

                    {/* Checkpoint 5: Ringkasan */}
                    {cp.id === 5 ? (
                      <div className="overflow-hidden rounded-[1.25rem] border border-cocoa/25 bg-[#fffdf9] shadow-xs">
                        <div className="flex items-center justify-between gap-2 border-b border-cocoa/12 bg-cream/55 px-5 py-3">
                          <div>
                            <p className="text-[0.5625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
                              Catatan Pesanan
                            </p>
                            <h4 className="font-[family-name:var(--font-display)] text-base text-espresso">
                              Ringkasan
                            </h4>
                          </div>
                          <span className="rounded-full border border-cocoa/20 bg-ivory px-2.5 py-0.5 text-[0.625rem] font-medium text-cocoa">
                            Tahap 4
                          </span>
                        </div>
                        <dl className="divide-y divide-cocoa/10 px-5 text-xs sm:text-sm">
                          <div className="flex items-baseline justify-between gap-4 py-2.5">
                            <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                              Kategori
                            </dt>
                            <dd className="text-right font-medium text-espresso">
                              {category?.name ?? "-"}
                            </dd>
                          </div>
                          <div className="flex items-baseline justify-between gap-4 py-2.5">
                            <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                              Desain
                            </dt>
                            <dd className="text-right font-medium text-espresso">{designTitle}</dd>
                          </div>
                          {draft.specifications.fabric ? (
                            <div className="flex items-baseline justify-between gap-4 py-2.5">
                              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                                Kain / Material
                              </dt>
                              <dd className="text-right font-medium text-espresso">
                                {(draft.specifications.fabric === "Kain dari Pelanggan" ||
                                  draft.specifications.fabric === "Lainnya") &&
                                draft.specifications.customFabricNote?.trim()
                                  ? draft.specifications.customFabricNote.trim()
                                  : draft.specifications.fabric}
                              </dd>
                            </div>
                          ) : null}
                          {draft.specifications.colorName ||
                          (draft.specifications.selectedColors &&
                            draft.specifications.selectedColors.length > 0) ? (
                            <div className="flex items-center justify-between gap-4 py-2.5">
                              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                                Warna
                              </dt>
                              <dd className="flex flex-wrap items-center justify-end gap-1.5 font-medium text-espresso">
                                {draft.specifications.selectedColors &&
                                draft.specifications.selectedColors.length > 0 ? (
                                  draft.specifications.selectedColors.map((col, idx) => (
                                    <span
                                      className="inline-flex items-center gap-1"
                                      key={`${col.hex}-${idx}`}
                                    >
                                      {idx > 0 ? <span className="opacity-70">+</span> : null}
                                      <span
                                        className="inline-block h-3 w-3 rounded-full border border-cocoa/25"
                                        style={{ backgroundColor: col.hex }}
                                      />
                                      <span>{col.name}</span>
                                    </span>
                                  ))
                                ) : (
                                  <span className="inline-flex items-center gap-1.5">
                                    <span
                                      className="inline-block h-3 w-3 rounded-full border border-cocoa/25"
                                      style={{
                                        backgroundColor: draft.specifications.colorHex || "#d9bdb2",
                                      }}
                                    />
                                    <span>{draft.specifications.colorName}</span>
                                  </span>
                                )}
                              </dd>
                            </div>
                          ) : null}
                          {draft.specifications.motif ? (
                            <div className="flex items-baseline justify-between gap-4 py-2.5">
                              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                                Motif
                              </dt>
                              <dd className="text-right font-medium text-espresso">
                                {draft.specifications.motif === "Lainnya" &&
                                draft.specifications.customMotifNote?.trim()
                                  ? draft.specifications.customMotifNote.trim()
                                  : draft.specifications.motif}
                              </dd>
                            </div>
                          ) : null}
                          {draft.specifications.sleeveStyle ||
                          (details.supportsCollar && draft.specifications.collarStyle) ? (
                            <div className="flex items-baseline justify-between gap-4 py-2.5">
                              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                                Model Pakaian
                              </dt>
                              <dd className="flex flex-wrap justify-end gap-1.5">
                                {[
                                  draft.specifications.sleeveStyle === "Lainnya" &&
                                  draft.specifications.customSleeveNote?.trim()
                                    ? draft.specifications.customSleeveNote.trim()
                                    : draft.specifications.sleeveStyle,
                                  details.supportsCollar
                                    ? draft.specifications.collarStyle === "Lainnya" &&
                                      draft.specifications.customCollarNote?.trim()
                                      ? draft.specifications.customCollarNote.trim()
                                      : draft.specifications.collarStyle
                                    : "",
                                ]
                                  .filter(Boolean)
                                  .map((item) => (
                                    <span
                                      className="rounded-full border border-cocoa/15 bg-cream/55 px-2.5 py-0.5 text-xs text-espresso"
                                      key={item}
                                    >
                                      {item}
                                    </span>
                                  ))}
                              </dd>
                            </div>
                          ) : null}
                          {[
                            details.supportsLace ? draft.specifications.laceDetail : "",
                            details.supportsEmbroidery ? draft.specifications.embroideryDetail : "",
                            details.supportsButtons ? draft.specifications.buttonStyle : "",
                            details.supportsZipper ? draft.specifications.zipperStyle : "",
                          ].some(Boolean) ? (
                            <div className="flex items-baseline justify-between gap-4 py-2.5">
                              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                                Detail Tambahan (Opsional)
                              </dt>
                              <dd className="text-right text-xs text-espresso sm:text-sm">
                                {[
                                  details.supportsLace ? draft.specifications.laceDetail : "",
                                  details.supportsEmbroidery
                                    ? draft.specifications.embroideryDetail
                                    : "",
                                  details.supportsButtons ? draft.specifications.buttonStyle : "",
                                  details.supportsZipper ? draft.specifications.zipperStyle : "",
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </dd>
                            </div>
                          ) : null}
                          {measurementEntries.length > 0 ? (
                            <div className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                                Ukuran
                              </dt>
                              <dd className="flex flex-col items-end gap-1.5">
                                {draft.measurements.sizeReference ? (
                                  <p className="text-xs font-medium text-espresso">
                                    Ukuran yang dipilih:{" "}
                                    <strong>{draft.measurements.sizeReference}</strong>
                                  </p>
                                ) : null}
                                <div className="flex flex-wrap justify-end gap-1.5">
                                  {measurementEntries.map((entry) => (
                                    <span
                                      className="rounded-full border border-cocoa/15 bg-cream/55 px-2.5 py-0.5 text-xs text-espresso"
                                      key={entry}
                                    >
                                      {entry}
                                    </span>
                                  ))}
                                </div>
                              </dd>
                            </div>
                          ) : null}
                          {draft.measurements.fitPreferenceOption ? (
                            <div className="flex items-baseline justify-between gap-4 py-2.5">
                              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                                Preferensi Ukuran
                              </dt>
                              <dd className="text-right font-medium text-espresso">
                                {draft.measurements.fitPreferenceOption}
                                {draft.measurements.fitPreferenceOption === "Lainnya" &&
                                draft.measurements.fitPreferenceNote
                                  ? ` (${draft.measurements.fitPreferenceNote})`
                                  : ""}
                              </dd>
                            </div>
                          ) : null}
                          {customer.fullName.trim() || customer.whatsapp.trim() ? (
                            <div className="flex items-baseline justify-between gap-4 py-2.5">
                              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                                Identitas
                              </dt>
                              <dd className="text-right text-espresso">
                                {[customer.fullName, customer.whatsapp].filter(Boolean).join(" · ")}
                              </dd>
                            </div>
                          ) : null}
                          {targetDate ? (
                            <div className="flex items-baseline justify-between gap-4 py-2.5">
                              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                                Batas Waktu Pesanan
                              </dt>
                              <dd className="text-right font-medium text-espresso">
                                {formatDateOnlyId(targetDate)}
                              </dd>
                            </div>
                          ) : null}
                          <div className="flex items-baseline justify-between gap-4 py-2.5">
                            <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                              Penerimaan
                            </dt>
                            <dd className="text-right text-espresso">
                              {delivery.method === "pickup"
                                ? "Pick Up (Ambil Langsung)"
                                : `Delivery${delivery.addressLine ? ` — ${delivery.addressLine}` : ""}`}
                            </dd>
                          </div>
                          {delivery.settlementMethod ? (
                            <div className="flex items-baseline justify-between gap-4 py-2.5">
                              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                                Metode Pelunasan
                              </dt>
                              <dd className="text-right font-medium text-espresso">
                                {delivery.settlementMethod}
                              </dd>
                            </div>
                          ) : null}
                          {draft.specifications.notes.trim() ? (
                            <div className="flex items-baseline justify-between gap-4 py-2.5">
                              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                                Catatan Tambahan
                              </dt>
                              <dd className="text-right text-espresso">
                                {draft.specifications.notes}
                              </dd>
                            </div>
                          ) : null}
                        </dl>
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
                          className="cursor-pointer rounded-full bg-espresso px-5 py-2 text-xs font-medium text-ivory transition-colors hover:bg-cocoa disabled:cursor-not-allowed disabled:opacity-50"
                          disabled={cp.id === 2 && (!targetDate || targetDate < minWorkingDate)}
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

      {/* Ringkasan Pesanan hanya ditampilkan pada Tahap 5 */}
      {false ? (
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
      ) : null}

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
