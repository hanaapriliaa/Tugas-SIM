"use client";

import {
  ResponsiveSpecPanel,
  type SpecPanelItem,
} from "@/components/orders/ResponsiveSpecPanel";
import { ArrowLeft, ArrowRight, MinusIcon, PlusIcon } from "@/components/ui/icons";
import { getCategoryById } from "@/lib/booking-options";
import { getRequiredMeasurementKeys } from "@/lib/booking-validation";
import { getCategorySpecificationConfig } from "@/lib/category-specifications";
import {
  DEFAULT_MEASUREMENT_TEMPLATES,
  formatMeasurementNumber,
  getMeasurementTemplateById,
  parseMeasurementNumeric,
  stepMeasurementValue,
  summarizeMeasurementProfile,
} from "@/lib/measurement-studio";
import type {
  CustomerMeasurements,
  GarmentCategoryId,
  MeasurementExtraValues,
  MeasurementInputMode,
  MeasurementProfile,
  MeasurementSizePreset,
  MeasurementTemplateField,
  MeasurementValues,
} from "@/lib/types/tailor";

type StepMeasurementsProps = {
  categoryId: GarmentCategoryId | "";
  measurements: CustomerMeasurements;
  profiles: MeasurementProfile[];
  activeFieldKey: string | null;
  errors: Record<string, string>;
  onFocusField: (fieldKey: string | null) => void;
  onChangeMode: (mode: MeasurementInputMode) => void;
  onChangeValue: (key: keyof MeasurementValues, value: string) => void;
  onChangeExtraValue: (key: string, value: string) => void;
  onApplyPreset: (preset: MeasurementSizePreset) => void;
  onSelectProfile: (profile: MeasurementProfile) => void;
  onChangeSampleNote: (note: string) => void;
  onChangeFitNote: (note: string) => void;
};

function getFieldValue(measurements: CustomerMeasurements, field: MeasurementTemplateField): string {
  if (field.storageTarget === "standard" && field.standardKey) {
    return measurements.values[field.standardKey] ?? "";
  }
  return measurements.extraValues?.[field.key] ?? "";
}

function isPresetActive(preset: MeasurementSizePreset, measurements: CustomerMeasurements): boolean {
  for (const [key, expected] of Object.entries(preset.values)) {
    if (typeof expected !== "number") continue;
    if (measurements.values[key as keyof MeasurementValues] !== formatMeasurementNumber(expected)) {
      return false;
    }
  }
  if (preset.extraValues) {
    for (const [key, expected] of Object.entries(preset.extraValues)) {
      if ((measurements.extraValues?.[key] ?? "") !== formatMeasurementNumber(expected)) {
        return false;
      }
    }
  }
  return true;
}

function getProportionWarnings(
  templateId: string,
  values: MeasurementValues,
  extraValues: MeasurementExtraValues | undefined
): string[] {
  const warnings: string[] = [];
  const bust = parseMeasurementNumeric(values.bust, 0);
  const waist = parseMeasurementNumeric(values.waist, 0);
  const hip = parseMeasurementNumeric(values.hip, 0);
  const front = parseMeasurementNumeric(values.garmentLength, 0);
  const back = parseMeasurementNumeric(extraValues?.backLength, 0);

  if (bust > 0 && waist > 0 && waist > bust + 12) {
    warnings.push(
      "Lingkar pinggang lebih besar lebih dari 12 cm dibanding lingkar badan. Pastikan kedua angka tidak tertukar."
    );
  }
  if (waist > 0 && hip > 0 && waist > hip + 8) {
    warnings.push(
      "Lingkar pinggang tercatat lebih besar dari lingkar panggul. Periksa kembali bila tidak disengaja."
    );
  }
  if (templateId === "hijab" && front > 0 && back > 0 && back < front) {
    warnings.push(
      "Panjang belakang mukena lebih pendek dari panjang depan. Pastikan sesuai model yang diinginkan."
    );
  }
  return warnings;
}

export function StepMeasurements({
  categoryId,
  measurements,
  profiles,
  activeFieldKey,
  errors,
  onFocusField,
  onChangeMode,
  onChangeValue,
  onChangeExtraValue,
  onApplyPreset,
  onSelectProfile,
  onChangeSampleNote,
  onChangeFitNote,
}: StepMeasurementsProps) {
  const category = getCategoryById(categoryId);
  const config = getCategorySpecificationConfig(categoryId);
  const fields = config.measurementFields;
  const requiredKeys = getRequiredMeasurementKeys(categoryId);
  const templateId = measurements.templateId ?? config.measurementTemplateId;
  const activeTemplate = getMeasurementTemplateById(templateId, DEFAULT_MEASUREMENT_TEMPLATES);

  const activeFieldIndex = Math.max(
    0,
    fields.findIndex((field) => field.key === activeFieldKey)
  );
  const warnings = getProportionWarnings(
    activeTemplate.id,
    measurements.values,
    measurements.extraValues
  );

  function updateTemplateField(field: MeasurementTemplateField, nextValue: string) {
    if (field.storageTarget === "standard" && field.standardKey) {
      onChangeValue(field.standardKey, nextValue);
    } else {
      onChangeExtraValue(field.key, nextValue);
    }
  }

  function stepActiveField(direction: -1 | 1) {
    const total = fields.length;
    if (total === 0) return;
    const nextIdx = (activeFieldIndex + direction + total) % total;
    const target = fields[nextIdx];
    if (target) onFocusField(target.key);
  }

  const modes: Array<{ id: MeasurementInputMode; title: string; subtitle: string }> = [
    { id: "manual", title: "Isi Ukuran (cm)", subtitle: "Atur langsung tiap bagian tubuh" },
    {
      id: "profile",
      title: "Profil Tersimpan",
      subtitle:
        profiles.length > 0
          ? `${profiles.length} profil tersimpan`
          : "Belum ada profil tersimpan",
    },
    {
      id: "sample_garment",
      title: "Replikasi Baju Contoh",
      subtitle: "Samakan dengan busana favorit",
    },
  ];

  const specItems: SpecPanelItem[] = fields.map((field) => {
    const raw = getFieldValue(measurements, field).trim();
    const isRequired =
      field.storageTarget === "standard" && field.standardKey
        ? requiredKeys.includes(field.standardKey)
        : field.required;
    const err =
      field.storageTarget === "standard" && field.standardKey
        ? errors[field.standardKey]
        : errors[field.key];

    return {
      id: field.key,
      label: field.shortLabel,
      value: raw ? `${raw} cm` : "Belum diisi",
      badge: isRequired ? "Wajib" : "Opsional",
      completed: Boolean(raw),
      hasError: Boolean(err),
    };
  });

  function renderMeasurementDetail(item: SpecPanelItem) {
    const field = fields.find((f) => f.key === item.id) ?? fields[0];
    if (!field) return null;

    const raw = getFieldValue(measurements, field);
    const numeric = parseMeasurementNumeric(raw, field.defaultValue);
    const clampedForSlider = Math.min(field.max, Math.max(field.min, numeric));
    const isRequired =
      field.storageTarget === "standard" && field.standardKey
        ? requiredKeys.includes(field.standardKey)
        : field.required;
    const error =
      field.storageTarget === "standard" && field.standardKey
        ? errors[field.standardKey]
        : errors[field.key];
    const atMin = numeric <= field.min;
    const atMax = numeric >= field.max;

    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-cocoa/10 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
                {field.label}
              </h3>
              <span className="rounded-full bg-ivory px-2.5 py-0.5 text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-cocoa">
                {isRequired ? "Wajib" : "Opsional"}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted">
              Rentang ideal: {field.min}–{field.max} cm · Kelipatan {field.step} cm
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              aria-label="Titik ukuran sebelumnya"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-cocoa/20 bg-ivory text-espresso hover:border-espresso"
              onClick={() => stepActiveField(-1)}
              type="button"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button
              aria-label="Titik ukuran berikutnya"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-cocoa/20 bg-ivory text-espresso hover:border-espresso"
              onClick={() => stepActiveField(1)}
              type="button"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Input Angka, Tombol +/- , dan Slider */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cocoa/12 bg-ivory p-3.5">
          <span className="text-xs font-medium text-muted">Masukkan ukuran (cm)</span>
          <div className="flex items-center gap-1.5">
            <button
              aria-label={`Kurangi ${field.label} sebesar ${field.step} cm`}
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-cocoa/25 bg-ivory text-espresso transition-colors hover:border-espresso hover:bg-cream disabled:cursor-not-allowed disabled:opacity-40"
              disabled={atMin}
              onClick={() =>
                updateTemplateField(field, stepMeasurementValue(raw, -field.step, field))
              }
              type="button"
            >
              <MinusIcon className="h-3.5 w-3.5" />
            </button>

            <div className="relative w-24">
              <input
                aria-invalid={Boolean(error)}
                aria-label={field.label}
                className="h-9 w-full rounded-xl border border-cocoa/25 bg-ivory pl-3 pr-8 text-right text-sm font-semibold text-espresso outline-none focus:border-espresso"
                id={`measure-${field.key}`}
                inputMode="decimal"
                max={field.max}
                min={field.min}
                onChange={(e) => updateTemplateField(field, e.target.value)}
                placeholder={String(field.defaultValue)}
                step={field.step}
                type="number"
                value={raw}
              />
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[0.6875rem] font-medium text-muted">
                cm
              </span>
            </div>

            <button
              aria-label={`Tambah ${field.label} sebesar ${field.step} cm`}
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-cocoa/25 bg-ivory text-espresso transition-colors hover:border-espresso hover:bg-cream disabled:cursor-not-allowed disabled:opacity-40"
              disabled={atMax}
              onClick={() =>
                updateTemplateField(field, stepMeasurementValue(raw, field.step, field))
              }
              type="button"
            >
              <PlusIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div>
          <input
            aria-label={`Slider ${field.label} dalam cm`}
            className="h-2 w-full cursor-pointer rounded-full accent-espresso"
            max={field.max}
            min={field.min}
            onChange={(e) => updateTemplateField(field, e.target.value)}
            step={field.step}
            type="range"
            value={clampedForSlider}
          />
          <div className="mt-1 flex items-center justify-between text-[0.625rem] text-muted">
            <span>{field.min} cm</span>
            <span className="font-medium text-cocoa">
              {raw.trim() ? `${raw.trim()} cm` : `Acuan bawaan: ${field.defaultValue} cm`}
            </span>
            <span>{field.max} cm</span>
          </div>
        </div>

        {error ? (
          <p className="text-xs font-medium text-espresso" role="alert">
            {error}
          </p>
        ) : null}

        {/* Panduan Pengukuran Kontekstual */}
        <div className="rounded-xl border border-cocoa/12 bg-ivory/90 p-3.5">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
            {field.guideTitle}
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs leading-relaxed text-espresso">
            {field.guideSteps.map((stepText) => (
              <li key={stepText}>{stepText}</li>
            ))}
          </ol>
          <p className="mt-2 rounded-lg bg-cream/65 px-3 py-2 text-[0.6875rem] leading-relaxed text-muted">
            <strong className="font-semibold text-cocoa">Tips Celmira:</strong> {field.tip}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <p className="eyebrow">Tahap 03 · Ukuran</p>
          <h2 className="text-2xl text-espresso sm:text-[1.75rem]">
            Isi Ukuran Anda
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            Daftar ukuran disesuaikan khusus untuk pola {category?.name ?? "busana"}. Klik setiap
            bagian ukuran untuk mengisi angka dalam cm — proporsi manekin ikut berubah langsung.
          </p>
        </div>
        <span className="rounded-full border border-cocoa/20 bg-ivory px-3 py-1 text-[0.625rem] font-medium uppercase tracking-[0.16em] text-cocoa">
          Satuan: cm
        </span>
      </div>

      {/* Mode Pengisian Ukuran */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3" role="tablist">
        {modes.map((mode) => {
          const active = measurements.mode === mode.id;
          return (
            <button
              aria-selected={active}
              className={`cursor-pointer rounded-2xl border p-3.5 text-left transition-all ${
                active
                  ? "border-espresso bg-espresso text-ivory"
                  : "border-cocoa/15 bg-ivory text-espresso hover:border-cocoa/45"
              }`}
              key={mode.id}
              onClick={() => onChangeMode(mode.id)}
              role="tab"
              type="button"
            >
              <span className="block text-sm font-medium">{mode.title}</span>
              <span
                className={`mt-0.5 block text-[0.6875rem] ${
                  active ? "text-ivory/80" : "text-muted"
                }`}
              >
                {mode.subtitle}
              </span>
            </button>
          );
        })}
      </div>

      {/* Panel Profil Tersimpan (bila mode profile) */}
      {measurements.mode === "profile" ? (
        <div className="rounded-2xl border border-cocoa/15 bg-cream/40 p-5">
          {profiles.length === 0 ? (
            <div>
              <p className="font-[family-name:var(--font-display)] text-lg text-espresso">
                Belum ada profil ukuran tersimpan
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Silakan isi ukuran langsung di tab &ldquo;Isi Ukuran (cm)&rdquo; menggunakan acuan
                cepat dan panduan pengukuran interaktif di bawah ini.
              </p>
              <button
                className="mt-4 cursor-pointer rounded-full bg-espresso px-5 py-2 text-xs font-medium uppercase tracking-[0.14em] text-ivory hover:bg-cocoa"
                onClick={() => onChangeMode("manual")}
                type="button"
              >
                Isi Ukuran Sekarang
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cocoa">
                Pilih Profil Ukuran Tersimpan
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {profiles.map((profile) => {
                  const selected = measurements.profileId === profile.id;
                  const tpl = getMeasurementTemplateById(profile.templateId);
                  const summary = summarizeMeasurementProfile(profile).slice(0, 3);
                  return (
                    <button
                      aria-pressed={selected}
                      className={`cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                        selected
                          ? "border-espresso bg-ivory ring-1 ring-espresso"
                          : "border-cocoa/15 bg-ivory/75 hover:border-cocoa/45"
                      }`}
                      key={profile.id}
                      onClick={() => onSelectProfile(profile)}
                      type="button"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-cream px-2 py-0.5 text-[0.5625rem] font-semibold uppercase tracking-[0.14em] text-cocoa">
                          {tpl.shortLabel}
                        </span>
                        {selected ? (
                          <span className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-espresso">
                            Dipilih
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1.5 font-[family-name:var(--font-display)] text-lg text-espresso">
                        {profile.label}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        {summary.length > 0
                          ? summary.map((item) => `${item.label} ${item.value}`).join(" · ")
                          : "Belum ada angka ukuran"}
                      </p>
                    </button>
                  );
                })}
              </div>
              {errors.profileId ? (
                <p className="text-xs text-espresso" role="alert">
                  {errors.profileId}
                </p>
              ) : null}
            </div>
          )}
        </div>
      ) : null}

      {measurements.mode === "sample_garment" ? (
        <div className="rounded-2xl border border-cocoa/15 bg-cream/45 p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cocoa">
            Replikasi dari Baju Contoh
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Cocok bagi pelanggan yang ingin menyamakan ukuran dengan busana favorit yang sudah pas
            di badan. Baju contoh dapat diantar ke butik atau dikirim setelah konfirmasi penawaran.
          </p>

          <label
            className="mt-4 block text-xs font-medium text-espresso"
            htmlFor="sample-garment-note"
          >
            Keterangan baju contoh &amp; penyesuaian yang diinginkan *
          </label>
          <textarea
            aria-invalid={Boolean(errors.sampleGarmentNote)}
            className="mt-1.5 min-h-[6rem] w-full rounded-xl border border-cocoa/25 bg-ivory px-4 py-3 text-sm text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
            id="sample-garment-note"
            onChange={(e) => onChangeSampleNote(e.target.value)}
            placeholder="Contoh: Mengirim gamis katun biru sebagai patokan lebar dada dan bahu, panjang ditambah 3 cm."
            value={measurements.sampleGarmentNote}
          />
          {errors.sampleGarmentNote ? (
            <p className="mt-1.5 text-xs text-espresso" role="alert">
              {errors.sampleGarmentNote}
            </p>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {/* Acuan Cepat S / M / L / XL */}
          {activeTemplate.sizePresets.length > 0 ? (
            <section className="rounded-2xl border border-cocoa/15 bg-cream/45 p-4 sm:p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cocoa">
                  Acuan Cepat ({activeTemplate.shortLabel})
                </p>
                <span className="text-[0.6875rem] text-muted">
                  Pilih ukuran awal, lalu ubah tiap bagian sesuai pita ukur Anda
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {activeTemplate.sizePresets.map((preset) => {
                  const active = isPresetActive(preset, measurements);
                  return (
                    <button
                      aria-pressed={active}
                      className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-left text-xs transition-colors ${
                        active
                          ? "border-espresso bg-espresso text-ivory"
                          : "border-cocoa/25 bg-ivory text-espresso hover:border-espresso hover:bg-cream"
                      }`}
                      key={preset.id}
                      onClick={() => onApplyPreset(preset)}
                      type="button"
                    >
                      <span className="font-semibold">{preset.label}</span>
                      <span
                        className={`ml-1.5 text-[0.6875rem] ${
                          active ? "text-ivory/80" : "text-muted"
                        }`}
                      >
                        {preset.summary}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Kelompok Spesifikasi Ukuran Interaktif (Desktop: Side Panel | Mobile: Accordion) */}
          <ResponsiveSpecPanel
            activeId={activeFieldKey}
            items={specItems}
            onSelect={(id) => onFocusField(id)}
            renderDetail={renderMeasurementDetail}
            title="Kelompok spesifikasi ukuran"
          />

          {warnings.length > 0 ? (
            <div
              className="rounded-2xl border border-rose/40 bg-cream/70 p-4 text-xs leading-relaxed text-espresso"
              role="note"
            >
              <p className="font-semibold uppercase tracking-[0.14em] text-cocoa">
                Cek Proporsi Ukuran
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-muted">
                {warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      )}

      <div>
        <label className="block text-xs font-medium text-espresso" htmlFor="fit-preference-note">
          Preferensi kelonggaran / postur (opsional)
        </label>
        <input
          className="mt-1.5 w-full rounded-xl border border-cocoa/25 bg-ivory px-4 py-2.5 text-sm text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
          id="fit-preference-note"
          onChange={(e) => onChangeFitNote(e.target.value)}
          placeholder="Contoh: Lebih suka potongan agak longgar di bagian lengan dan pinggang"
          type="text"
          value={measurements.fitPreferenceNote}
        />
      </div>
    </div>
  );
}
