"use client";

import { getCategoryById } from "@/lib/booking-options";
import { getCategorySpecificationConfig } from "@/lib/category-specifications";
import type {
  CustomerMeasurements,
  GarmentCategoryId,
  GarmentSpecifications,
  MeasurementInputMode,
  MeasurementProfile,
  MeasurementSizePreset,
  MeasurementValues,
} from "@/lib/types/tailor";

type SizeReferenceCode = "S" | "M" | "L" | "XL" | "XXL" | "Tidak Menggunakan Acuan";

export const SIZE_REFERENCE_OPTIONS: Array<{
  code: SizeReferenceCode;
  weightRange?: string;
  heightRange?: string;
  values?: Partial<MeasurementValues>;
}> = [
  {
    code: "S",
    weightRange: "42–50 kg",
    heightRange: "150–158 cm",
    values: {
      bust: "88",
      waist: "70",
      hip: "94",
      shoulderWidth: "36",
      sleeveLength: "53",
      garmentLength: "132",
      neckCircumference: "36",
    },
  },
  {
    code: "M",
    weightRange: "51–60 kg",
    heightRange: "156–164 cm",
    values: {
      bust: "94",
      waist: "76",
      hip: "100",
      shoulderWidth: "38",
      sleeveLength: "55",
      garmentLength: "136",
      neckCircumference: "38",
    },
  },
  {
    code: "L",
    weightRange: "61–72 kg",
    heightRange: "162–170 cm",
    values: {
      bust: "102",
      waist: "84",
      hip: "108",
      shoulderWidth: "41",
      sleeveLength: "57",
      garmentLength: "140",
      neckCircumference: "40",
    },
  },
  {
    code: "XL",
    weightRange: "73–85 kg",
    heightRange: "166–176 cm",
    values: {
      bust: "110",
      waist: "92",
      hip: "116",
      shoulderWidth: "43",
      sleeveLength: "59",
      garmentLength: "142",
      neckCircumference: "42",
    },
  },
  {
    code: "XXL",
    weightRange: "86–100 kg",
    heightRange: "170–182 cm",
    values: {
      bust: "118",
      waist: "100",
      hip: "124",
      shoulderWidth: "45",
      sleeveLength: "61",
      garmentLength: "144",
      neckCircumference: "44",
    },
  },
  {
    code: "Tidak Menggunakan Acuan",
  },
];

const FIT_PREFERENCE_OPTIONS = [
  "Pas Badan",
  "Sedikit Longgar",
  "Longgar",
  "Oversized",
  "Lainnya",
];

type StepMeasurementsProps = {
  categoryId: GarmentCategoryId | "";
  measurements: CustomerMeasurements;
  specifications?: GarmentSpecifications;
  designLabel?: string;
  profiles: MeasurementProfile[];
  errors: Record<string, string>;
  activeFieldKey: string | null;
  onFocusField: (fieldKey: string) => void;
  onChangeMode: (mode: MeasurementInputMode) => void;
  onSelectProfile: (profile: MeasurementProfile) => void;
  onApplyPreset: (preset: MeasurementSizePreset) => void;
  onChangeValue: (key: keyof MeasurementValues, value: string) => void;
  onChangeExtraValue: (key: string, value: string) => void;
  onChangeSampleNote: (note: string) => void;
  onChangeFitNote: (note: string) => void;
  onChangeHeightCm?: (value: string) => void;
  onChangeWeightKg?: (value: string) => void;
  onChangeFitPreferenceOption?: (option: string) => void;
  onSelectSizeReference?: (
    code: string,
    values?: Partial<MeasurementValues>
  ) => void;
  hideSizeReference?: boolean;
};

export function StepMeasurements({
  categoryId,
  measurements,
  specifications,
  designLabel,
  errors,
  onChangeFitNote,
  onChangeFitPreferenceOption,
  onSelectSizeReference,
  hideSizeReference = false,
}: StepMeasurementsProps) {
  const category = getCategoryById(categoryId);
  const categoryConfig = getCategorySpecificationConfig(categoryId);
  const { details } = categoryConfig;
  const selectedRefCode = measurements.sizeReference || "Tidak Menggunakan Acuan";
  const selectedRefInfo = SIZE_REFERENCE_OPTIONS.find(
    (opt) => opt.code === selectedRefCode
  );

  const finishingSummary = specifications
    ? [
        details.supportsLace && specifications.laceDetail ? specifications.laceDetail : "",
        details.supportsEmbroidery && specifications.embroideryDetail
          ? specifications.embroideryDetail
          : "",
        details.supportsButtons && specifications.buttonStyle
          ? specifications.buttonStyle
          : "",
        details.supportsZipper && specifications.zipperStyle
          ? specifications.zipperStyle
          : "",
      ]
        .filter(Boolean)
        .join(" · ")
    : "";

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Acuan Ukuran */}
      {!hideSizeReference ? (
      <section className="rounded-2xl border border-cocoa/15 bg-ivory p-5">
        <h2 className="font-[family-name:var(--font-display)] text-xl text-espresso">
          Acuan Ukuran
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {SIZE_REFERENCE_OPTIONS.map((opt) => {
            const active = selectedRefCode === opt.code;
            return (
              <button
                aria-pressed={active}
                className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? "border-espresso bg-espresso text-ivory shadow-xs"
                    : "border-cocoa/22 bg-cream/35 text-espresso hover:border-espresso/60"
                }`}
                key={opt.code}
                onClick={() => onSelectSizeReference?.(opt.code, opt.values)}
                type="button"
              >
                {opt.code}
              </button>
            );
          })}
        </div>

        {/* 2. Informasi Berat & Tinggi Badan (hanya jika memilih S..XXL) */}
        {selectedRefInfo &&
        selectedRefInfo.weightRange &&
        selectedRefInfo.heightRange ? (
          <div className="mt-4 rounded-xl border border-cocoa/15 bg-cream/45 p-4 text-xs">
            <p className="font-semibold text-espresso">Ukuran {selectedRefInfo.code}</p>
            <ul className="mt-1.5 space-y-1 text-muted">
              <li>
                Berat Badan:{" "}
                <strong className="font-medium text-espresso">
                  {selectedRefInfo.weightRange}
                </strong>
              </li>
              <li>
                Tinggi Badan:{" "}
                <strong className="font-medium text-espresso">
                  {selectedRefInfo.heightRange}
                </strong>
              </li>
            </ul>
          </div>
        ) : null}

        {errors.measurements ? (
          <p className="mt-3 text-xs font-medium text-espresso" role="alert">
            {errors.measurements}
          </p>
        ) : null}
      </section>
      ) : null}

      {/* 3 & 4. Cara Mengukur & Tips Pengukuran */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-cocoa/15 bg-ivory p-4">
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-cocoa">
            Cara Mengukur
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-muted">
            <li>• Gunakan pita ukur atau meteran jahit.</li>
            <li>• Pastikan posisi tubuh berdiri tegak dan rileks.</li>
            <li>• Pastikan pita ukur tidak terlalu ketat maupun longgar.</li>
            <li>• Ukur sesuai posisi bagian tubuh pada ilustrasi manekin.</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-cocoa/15 bg-ivory p-4">
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-cocoa">
            Tips Pengukuran
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-muted">
            <li>• Gunakan pakaian yang tidak terlalu tebal saat mengukur.</li>
            <li>• Hindari menarik pita ukur terlalu kencang.</li>
            <li>• Lakukan pengukuran dalam posisi tubuh yang natural.</li>
            <li>• Bila memungkinkan, minta bantuan orang lain agar lebih akurat.</li>
          </ul>
        </div>
      </section>

      {/* 5. Preferensi Ukuran */}
      <section className="rounded-2xl border border-cocoa/15 bg-ivory p-5">
        <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
          Preferensi Ukuran
        </h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {FIT_PREFERENCE_OPTIONS.map((option) => {
            const active = measurements.fitPreferenceOption === option;
            return (
              <button
                aria-pressed={active}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs transition-all ${
                  active
                    ? "border-espresso bg-espresso font-medium text-ivory"
                    : "border-cocoa/22 bg-cream/35 text-espresso hover:border-cocoa/50"
                }`}
                key={option}
                onClick={() => onChangeFitPreferenceOption?.(option)}
                type="button"
              >
                {option}
              </button>
            );
          })}
        </div>
        {measurements.fitPreferenceOption === "Lainnya" ? (
          <input
            aria-label="Catatan preferensi ukuran"
            className="mt-3 w-full rounded-xl border border-cocoa/25 bg-cream/35 px-3.5 py-2 text-sm text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
            onChange={(e) => onChangeFitNote(e.target.value)}
            placeholder="Tuliskan preferensi ukuran yang Anda inginkan"
            type="text"
            value={measurements.fitPreferenceNote}
          />
        ) : null}
      </section>

      {/* 6. Ringkasan Pesanan (Tahap 1 + Tahap 2 + Tahap 3) */}
      <section
        aria-labelledby="step3-summary-heading"
        className="overflow-hidden rounded-[1.25rem] border border-cocoa/25 bg-[#fffdf9] shadow-xs"
      >
        <div className="flex items-center justify-between gap-2 border-b border-cocoa/12 bg-cream/55 px-5 py-3">
          <div>
            <p className="text-[0.5625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
              Catatan Pesanan
            </p>
            <h3
              className="font-[family-name:var(--font-display)] text-base text-espresso"
              id="step3-summary-heading"
            >
              Ringkasan
            </h3>
          </div>
          <span className="rounded-full border border-cocoa/20 bg-ivory px-2.5 py-0.5 text-[0.625rem] font-medium text-cocoa">
            Tahap 3
          </span>
        </div>

        <dl className="divide-y divide-cocoa/10 px-5 text-sm">
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
              Kategori
            </dt>
            <dd className="text-right font-medium text-espresso">{category?.name ?? "-"}</dd>
          </div>
          {designLabel ? (
            <div className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                Desain
              </dt>
              <dd className="text-right font-medium text-espresso">{designLabel}</dd>
            </div>
          ) : null}
          {specifications ? (
            <>
              <div className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                  Kain
                </dt>
                <dd className="text-right font-medium text-espresso">
                  {specifications.fabric}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                  Warna
                </dt>
                <dd className="flex items-center gap-1.5 font-medium text-espresso">
                  <span
                    className="inline-block h-3 w-3 rounded-full border border-cocoa/25"
                    style={{ backgroundColor: specifications.colorHex || "#d9bdb2" }}
                  />
                  {specifications.colorName}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                  Motif
                </dt>
                <dd className="text-right font-medium text-espresso">
                  {specifications.motif || details.motifs[0]?.label || "-"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                  Model Pakaian
                </dt>
                <dd className="text-right text-xs text-espresso sm:text-sm">
                  {[
                    specifications.sleeveStyle,
                    details.supportsCollar ? specifications.collarStyle : "",
                    specifications.lengthOption,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </dd>
              </div>
              {finishingSummary ? (
                <div className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                    Detail (Tambahan)
                  </dt>
                  <dd className="text-right text-xs text-espresso sm:text-sm">
                    {finishingSummary}
                  </dd>
                </div>
              ) : null}
            </>
          ) : null}

          {categoryConfig.measurementFields.some((f) =>
            f.storageTarget === "standard" && f.standardKey
              ? Boolean(measurements.values[f.standardKey]?.trim())
              : Boolean(measurements.extraValues?.[f.key]?.trim())
          ) ? (
            <div className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                Ukuran
              </dt>
              <dd className="flex flex-wrap justify-end gap-1.5">
                {categoryConfig.measurementFields.map((f) => {
                  const val =
                    f.storageTarget === "standard" && f.standardKey
                      ? measurements.values[f.standardKey]?.trim()
                      : measurements.extraValues?.[f.key]?.trim();
                  if (!val) return null;
                  return (
                    <span
                      className="rounded-full border border-cocoa/15 bg-cream/55 px-2.5 py-0.5 text-xs text-espresso"
                      key={f.key}
                    >
                      {f.shortLabel}: <strong>{val} cm</strong>
                    </span>
                  );
                })}
              </dd>
            </div>
          ) : null}
          {measurements.fitPreferenceOption ? (
            <div className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                Preferensi Ukuran
              </dt>
              <dd className="text-right font-medium text-espresso">
                {measurements.fitPreferenceOption}
                {measurements.fitPreferenceOption === "Lainnya" &&
                measurements.fitPreferenceNote
                  ? ` (${measurements.fitPreferenceNote})`
                  : ""}
              </dd>
            </div>
          ) : null}
        </dl>
      </section>
    </div>
  );
}
