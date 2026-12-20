"use client";

import { useEffect, useState } from "react";
import { SleeveIllustrationIcon } from "@/components/orders/OrderMannequinPreview";
import {
  ResponsiveSpecPanel,
  type SpecPanelItem,
} from "@/components/orders/ResponsiveSpecPanel";
import { CheckIcon } from "@/components/ui/icons";
import {
  celmiraDesignReferences,
  colorPaletteOptions,
  getCategoryById,
} from "@/lib/booking-options";
import { getCategorySpecificationConfig } from "@/lib/category-specifications";
import type {
  DesignStudioSavedConfig,
  GarmentSpecifications,
  OrderDraft,
} from "@/lib/types/tailor";

type StepGarmentDetailsProps = {
  draft: OrderDraft;
  savedDesigns: DesignStudioSavedConfig[];
  errors: Record<string, string>;
  activeSpecId?: string | null;
  onSelectSpecId?: (id: string | null) => void;
  onChange: (patch: Partial<GarmentSpecifications>) => void;
};

export function StepGarmentDetails({
  draft,
  savedDesigns,
  errors,
  activeSpecId: controlledActiveSpecId,
  onSelectSpecId,
  onChange,
}: StepGarmentDetailsProps) {
  const [internalActiveSpecId, setInternalActiveSpecId] = useState<string | null>("fabric");
  const activeSpecId =
    controlledActiveSpecId !== undefined ? controlledActiveSpecId : internalActiveSpecId;
  const setActiveSpecId = (id: string | null) => {
    setInternalActiveSpecId(id);
    onSelectSpecId?.(id);
  };
  const config = getCategorySpecificationConfig(draft.categoryId);
  const { details } = config;
  const specifications = draft.specifications;

  const category = getCategoryById(draft.categoryId);
  const celmiraRef = celmiraDesignReferences.find(
    (item) => item.id === draft.selectedCelmiraDesignId
  );
  const studioRef = savedDesigns.find((item) => item.id === draft.selectedStudioDesignId);

  const designLabel =
    draft.designSource === "celmira"
      ? celmiraRef?.title ?? "Koleksi Celmira"
      : draft.designSource === "design-studio"
        ? studioRef?.title ?? "Rancangan Terpilih"
        : draft.customDesignTitle.trim() || "Desain Custom Pelanggan";

  const finishingParts = [
    details.supportsLace ? specifications.laceDetail : null,
    details.supportsEmbroidery ? specifications.embroideryDetail : null,
    details.supportsButtons ? specifications.buttonStyle : null,
    details.supportsZipper ? specifications.zipperStyle : null,
  ]
    .filter((v): v is string => Boolean(v))
    .filter((v) => !v.startsWith("Tanpa"));

  const finishingValue =
    finishingParts.length > 0
      ? finishingParts.slice(0, 2).join(" · ")
      : specifications.notes.trim()
        ? "Catatan khusus penjahit"
        : "Standar rapi Celmira";

  const specItems: SpecPanelItem[] = [
    {
      id: "fabric",
      label: "Kain / Material",
      value: specifications.fabric || "Belum dipilih",
      completed: Boolean(specifications.fabric.trim()),
      hasError: Boolean(errors.fabric),
    },
    {
      id: "color",
      label: "Warna",
      value: specifications.colorName || "Belum dipilih",
      colorHex: specifications.colorHex || "#d9bdb2",
      completed: Boolean(specifications.colorName.trim()),
      hasError: Boolean(errors.colorName),
    },
    {
      id: "motif",
      label: "Motif",
      value: specifications.motif || details.motifs[0]?.label || "Polos",
      completed: Boolean(specifications.motif || details.motifs[0]),
    },
    {
      id: "sleeve",
      label: details.sleeveSectionLabel,
      value: specifications.sleeveStyle || "Belum dipilih",
      completed: Boolean(specifications.sleeveStyle.trim()),
      hasError: Boolean(errors.sleeveStyle),
    },
    ...(details.supportsCollar
      ? [
          {
            id: "collar",
            label: "Model Kerah",
            value: specifications.collarStyle || "Belum dipilih",
            completed: Boolean(specifications.collarStyle.trim()),
            hasError: Boolean(errors.collarStyle),
          } satisfies SpecPanelItem,
        ]
      : []),
    {
      id: "length",
      label: "Panjang Busana",
      value: specifications.lengthOption || "Belum dipilih",
      completed: Boolean(specifications.lengthOption.trim()),
      hasError: Boolean(errors.lengthOption),
    },
    {
      id: "finishing",
      label: "Finishing & Pelengkap",
      value: finishingValue,
      completed: true,
    },
  ];

  // Bila kategori berganti dan tab aktif sebelumnya tidak ada (mis. Model Kerah pada Mukena),
  // pastikan tab kembali ke opsi valid yang tersedia.
  useEffect(() => {
    if (activeSpecId && !specItems.some((item) => item.id === activeSpecId)) {
      setActiveSpecId(specItems[0]?.id ?? "fabric");
    }
  }, [draft.categoryId]); // eslint-disable-line react-hooks/exhaustive-deps

  function renderSpecDetail(item: SpecPanelItem) {
    switch (item.id) {
      case "fabric":
        return (
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
                Kain &amp; Material ({category?.name ?? "Busana"})
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Pilihan bahan berikut disesuaikan dengan karakteristik {category?.name ?? "busana"}.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" id="spec-fabric">
              {details.fabrics.map((fabric) => {
                const active = specifications.fabric === fabric.value;
                return (
                  <button
                    aria-pressed={active}
                    className={`flex cursor-pointer flex-col justify-between gap-1 rounded-xl border p-3.5 text-left transition-all ${
                      active
                        ? "border-espresso bg-espresso text-ivory shadow-xs"
                        : "border-cocoa/18 bg-ivory text-espresso hover:border-cocoa/45"
                    }`}
                    key={fabric.value}
                    onClick={() => onChange({ fabric: fabric.value })}
                    type="button"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">{fabric.label}</span>
                      {active ? <CheckIcon className="h-3.5 w-3.5 shrink-0" /> : null}
                    </div>
                    {fabric.description ? (
                      <span
                        className={`text-[0.6875rem] leading-snug ${
                          active ? "text-ivory/80" : "text-muted"
                        }`}
                      >
                        {fabric.description}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {errors.fabric ? (
              <p className="text-xs text-espresso" role="alert">
                {errors.fabric}
              </p>
            ) : null}

            <div>
              <label className="block text-xs font-medium text-muted" htmlFor="spec-fabric-note">
                Catatan kain tambahan (opsional)
              </label>
              <input
                className="mt-1.5 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2 text-sm text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                id="spec-fabric-note"
                onChange={(e) => onChange({ customFabricNote: e.target.value })}
                placeholder="Contoh: Detail bahan khusus atau kain bawa sendiri"
                type="text"
                value={specifications.customFabricNote}
              />
            </div>
          </div>
        );

      case "color":
        return (
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
                Pilih Warna Utama
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Warna pilihan langsung diterapkan pada manekin secara real-time.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {colorPaletteOptions.map((swatch) => {
                const active =
                  specifications.colorName.toLowerCase() === swatch.name.toLowerCase();
                return (
                  <button
                    aria-label={swatch.name}
                    aria-pressed={active}
                    className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-all ${
                      active
                        ? "border-espresso bg-espresso text-ivory shadow-xs"
                        : "border-cocoa/20 bg-ivory text-espresso hover:border-cocoa/50"
                    }`}
                    key={swatch.name}
                    onClick={() => onChange({ colorName: swatch.name, colorHex: swatch.hex })}
                    type="button"
                  >
                    <span
                      className="h-4 w-4 rounded-full border border-cocoa/25"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    {swatch.name}
                  </button>
                );
              })}
            </div>

            <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <div>
                <label className="block text-xs font-medium text-muted" htmlFor="spec-color-name">
                  Nama warna atau catatan warna khusus
                </label>
                <input
                  aria-invalid={Boolean(errors.colorName)}
                  className="mt-1.5 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2 text-sm text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                  id="spec-color-name"
                  onChange={(e) => onChange({ colorName: e.target.value })}
                  placeholder="Contoh: Merah Marun, Dusty Rose, Emerald"
                  type="text"
                  value={specifications.colorName}
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-cocoa/20 bg-ivory px-3 py-2 text-xs text-muted">
                <span>Swatch</span>
                <input
                  aria-label="Pilih warna acuan"
                  className="h-7 w-9 cursor-pointer border-0 bg-transparent p-0"
                  onChange={(e) => onChange({ colorHex: e.target.value })}
                  type="color"
                  value={specifications.colorHex || "#d9bdb2"}
                />
              </label>
            </div>
            {errors.colorName ? (
              <p className="text-xs text-espresso" role="alert">
                {errors.colorName}
              </p>
            ) : null}
          </div>
        );

      case "motif":
        return (
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
                Pilihan Motif ({category?.name ?? "Busana"})
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Tampilan motif langsung terlihat pada visualisasi manekin.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {details.motifs.map((motifOpt) => {
                const active = (specifications.motif ?? "") === motifOpt.value;
                return (
                  <button
                    aria-pressed={active}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border p-3.5 text-left text-xs transition-all ${
                      active
                        ? "border-espresso bg-espresso text-ivory shadow-xs"
                        : "border-cocoa/18 bg-ivory text-espresso hover:border-cocoa/45"
                    }`}
                    key={motifOpt.value}
                    onClick={() => onChange({ motif: motifOpt.value })}
                    type="button"
                  >
                    <span className="font-semibold">{motifOpt.label}</span>
                    {active ? <CheckIcon className="h-3.5 w-3.5 shrink-0" /> : null}
                  </button>
                );
              })}
            </div>
          </div>
        );

      case "sleeve":
        return (
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
                {details.sleeveSectionLabel}
              </h3>
              <p className="mt-0.5 text-xs text-muted">{details.sleeveSectionDescription}</p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" id="spec-sleeve">
              {details.sleeves.map((sleeveOpt) => {
                const active = specifications.sleeveStyle === sleeveOpt.value;
                return (
                  <button
                    aria-pressed={active}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 text-left transition-all ${
                      active
                        ? "border-espresso bg-espresso text-ivory shadow-xs"
                        : "border-cocoa/18 bg-ivory text-espresso hover:border-cocoa/45"
                    }`}
                    key={sleeveOpt.value}
                    onClick={() => onChange({ sleeveStyle: sleeveOpt.value })}
                    type="button"
                  >
                    <SleeveIllustrationIcon variant={sleeveOpt.visualKey} />
                    <span className="min-w-0 flex-1 text-xs font-semibold leading-snug">
                      {sleeveOpt.label}
                    </span>
                    {active ? <CheckIcon className="h-3.5 w-3.5 shrink-0" /> : null}
                  </button>
                );
              })}
            </div>
            {errors.sleeveStyle ? (
              <p className="text-xs text-espresso" role="alert">
                {errors.sleeveStyle}
              </p>
            ) : null}
          </div>
        );

      case "collar":
        return (
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
                Model Kerah
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Sesuaikan bentuk garis leher dan kerah untuk {category?.name ?? "busana"}.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" id="spec-collar">
              {details.collars.map((collar) => {
                const active = specifications.collarStyle === collar.value;
                return (
                  <button
                    aria-pressed={active}
                    className={`flex cursor-pointer flex-col gap-1 rounded-xl border p-3.5 text-left transition-all ${
                      active
                        ? "border-espresso bg-espresso text-ivory shadow-xs"
                        : "border-cocoa/18 bg-ivory text-espresso hover:border-cocoa/45"
                    }`}
                    key={collar.value}
                    onClick={() => onChange({ collarStyle: collar.value })}
                    type="button"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">{collar.label}</span>
                      {active ? <CheckIcon className="h-3.5 w-3.5 shrink-0" /> : null}
                    </div>
                    {collar.description ? (
                      <span
                        className={`text-[0.6875rem] ${
                          active ? "text-ivory/80" : "text-muted"
                        }`}
                      >
                        {collar.description}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            {errors.collarStyle ? (
              <p className="text-xs text-espresso" role="alert">
                {errors.collarStyle}
              </p>
            ) : null}
          </div>
        );

      case "length":
        return (
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
                Panjang Busana
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Pilih proporsi jatuhan panjang busana pada manekin.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" id="spec-length">
              {details.lengths.map((lenOpt) => {
                const active = specifications.lengthOption === lenOpt.value;
                return (
                  <button
                    aria-pressed={active}
                    className={`flex cursor-pointer flex-col gap-1 rounded-xl border p-3.5 text-left transition-all ${
                      active
                        ? "border-espresso bg-espresso text-ivory shadow-xs"
                        : "border-cocoa/18 bg-ivory text-espresso hover:border-cocoa/45"
                    }`}
                    key={lenOpt.value}
                    onClick={() => onChange({ lengthOption: lenOpt.value })}
                    type="button"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">{lenOpt.label}</span>
                      {active ? <CheckIcon className="h-3.5 w-3.5 shrink-0" /> : null}
                    </div>
                    {lenOpt.description ? (
                      <span
                        className={`text-[0.6875rem] ${
                          active ? "text-ivory/80" : "text-muted"
                        }`}
                      >
                        {lenOpt.description}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            {errors.lengthOption ? (
              <p className="text-xs text-espresso" role="alert">
                {errors.lengthOption}
              </p>
            ) : null}
          </div>
        );

      case "finishing":
      default:
        return (
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
                Finishing &amp; Pelengkap
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Detail pelengkap berikut hanya menampilkan opsi yang relevan untuk{" "}
                {category?.name ?? "kategori ini"}.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {details.supportsLace ? (
                <div>
                  <label className="block text-xs font-medium text-espresso" htmlFor="spec-lace">
                    Renda / Aksen Lace
                  </label>
                  <select
                    className="mt-1.5 w-full rounded-xl border border-cocoa/25 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-espresso focus:outline-none"
                    id="spec-lace"
                    onChange={(e) => onChange({ laceDetail: e.target.value })}
                    value={specifications.laceDetail}
                  >
                    {details.laceOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              {details.supportsEmbroidery ? (
                <div>
                  <label
                    className="block text-xs font-medium text-espresso"
                    htmlFor="spec-embroidery"
                  >
                    Bordir / Payet
                  </label>
                  <select
                    className="mt-1.5 w-full rounded-xl border border-cocoa/25 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-espresso focus:outline-none"
                    id="spec-embroidery"
                    onChange={(e) => onChange({ embroideryDetail: e.target.value })}
                    value={specifications.embroideryDetail}
                  >
                    {details.embroideryOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              {details.supportsButtons ? (
                <div>
                  <label className="block text-xs font-medium text-espresso" htmlFor="spec-buttons">
                    Model Kancing
                  </label>
                  <select
                    className="mt-1.5 w-full rounded-xl border border-cocoa/25 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-espresso focus:outline-none"
                    id="spec-buttons"
                    onChange={(e) => onChange({ buttonStyle: e.target.value })}
                    value={specifications.buttonStyle}
                  >
                    {details.buttonOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              {details.supportsZipper ? (
                <div>
                  <label className="block text-xs font-medium text-espresso" htmlFor="spec-zipper">
                    Model Resleting
                  </label>
                  <select
                    className="mt-1.5 w-full rounded-xl border border-cocoa/25 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-espresso focus:outline-none"
                    id="spec-zipper"
                    onChange={(e) => onChange({ zipperStyle: e.target.value })}
                    value={specifications.zipperStyle}
                  >
                    {details.zipperOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>

            <div>
              <label className="block text-xs font-medium text-espresso" htmlFor="spec-notes">
                Catatan Khusus &amp; Pelengkap (Opsional)
              </label>
              <textarea
                className="mt-1.5 min-h-[4.5rem] w-full rounded-xl border border-cocoa/25 bg-ivory px-3.5 py-2.5 text-sm text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                id="spec-notes"
                onChange={(e) => onChange({ notes: e.target.value })}
                placeholder="Contoh: Tambah saku dalam, lapis furing penuh, atau penyesuaian manset."
                value={specifications.notes}
              />
            </div>
          </div>
        );
    }
  }

  const finishingSummary = [
    details.supportsLace && specifications.laceDetail
      ? specifications.laceDetail === "Lainnya" && specifications.customLaceNote
        ? `Renda: ${specifications.customLaceNote}`
        : specifications.laceDetail
      : "",
    details.supportsEmbroidery && specifications.embroideryDetail
      ? specifications.embroideryDetail === "Lainnya" && specifications.customEmbroideryNote
        ? `Bordir/Payet: ${specifications.customEmbroideryNote}`
        : specifications.embroideryDetail
      : "",
    details.supportsButtons && specifications.buttonStyle
      ? specifications.buttonStyle === "Lainnya" && specifications.customButtonNote
        ? `Kancing: ${specifications.customButtonNote}`
        : specifications.buttonStyle
      : "",
    details.supportsZipper && specifications.zipperStyle
      ? specifications.zipperStyle === "Lainnya" && specifications.customZipperNote
        ? `Resleting: ${specifications.customZipperNote}`
        : specifications.zipperStyle
      : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex flex-col gap-6">
      {/* Detail (Tambahan) */}
      <section className="rounded-2xl border border-cocoa/15 bg-ivory p-5">
        <div className="mb-4 border-b border-cocoa/10 pb-3">
          <h2 className="font-[family-name:var(--font-display)] text-xl text-espresso">
            Detail Tambahan (Opsional)
          </h2>
        </div>

        <div className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {details.supportsLace ? (
              <div>
                <label className="block text-xs font-medium text-espresso" htmlFor="spec-lace">
                  Renda / Lace
                </label>
                <select
                  className={`mt-1.5 w-full rounded-xl border border-cocoa/25 bg-cream/35 px-3.5 py-2.5 text-sm focus:border-espresso focus:outline-none [&>option]:text-espresso ${
                    specifications.laceDetail ? "text-espresso" : "text-muted/60"
                  }`}
                  id="spec-lace"
                  onChange={(e) => onChange({ laceDetail: e.target.value })}
                  value={specifications.laceDetail}
                >
                  <option disabled hidden value="">
                    Pilih Renda / Lace
                  </option>
                  {details.laceOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  <option value="Lainnya">Lainnya</option>
                </select>
                {specifications.laceDetail === "Lainnya" ? (
                  <input
                    aria-label="Catatan renda atau lace"
                    className="mt-2 w-full rounded-xl border border-cocoa/25 bg-cream/35 px-3 py-2 text-xs text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                    onChange={(e) => onChange({ customLaceNote: e.target.value })}
                    placeholder="Catatan Renda / Lace yang Diinginkan"
                    type="text"
                    value={specifications.customLaceNote ?? ""}
                  />
                ) : null}
              </div>
            ) : null}

            {details.supportsEmbroidery ? (
              <div>
                <label
                  className="block text-xs font-medium text-espresso"
                  htmlFor="spec-embroidery"
                >
                  Bordir / Payet
                </label>
                <select
                  className={`mt-1.5 w-full rounded-xl border border-cocoa/25 bg-cream/35 px-3.5 py-2.5 text-sm focus:border-espresso focus:outline-none [&>option]:text-espresso ${
                    specifications.embroideryDetail ? "text-espresso" : "text-muted/60"
                  }`}
                  id="spec-embroidery"
                  onChange={(e) => onChange({ embroideryDetail: e.target.value })}
                  value={specifications.embroideryDetail}
                >
                  <option disabled hidden value="">
                    Pilih Bordir / Payet
                  </option>
                  {details.embroideryOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  <option value="Lainnya">Lainnya</option>
                </select>
                {specifications.embroideryDetail === "Lainnya" ? (
                  <input
                    aria-label="Catatan bordir atau payet"
                    className="mt-2 w-full rounded-xl border border-cocoa/25 bg-cream/35 px-3 py-2 text-xs text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                    onChange={(e) => onChange({ customEmbroideryNote: e.target.value })}
                    placeholder="Catatan Bordir / Payet yang Diinginkan"
                    type="text"
                    value={specifications.customEmbroideryNote ?? ""}
                  />
                ) : null}
              </div>
            ) : null}

            {details.supportsButtons ? (
              <div>
                <label className="block text-xs font-medium text-espresso" htmlFor="spec-buttons">
                  Model Kancing
                </label>
                <select
                  className={`mt-1.5 w-full rounded-xl border border-cocoa/25 bg-cream/35 px-3.5 py-2.5 text-sm focus:border-espresso focus:outline-none [&>option]:text-espresso ${
                    specifications.buttonStyle ? "text-espresso" : "text-muted/60"
                  }`}
                  id="spec-buttons"
                  onChange={(e) => onChange({ buttonStyle: e.target.value })}
                  value={specifications.buttonStyle}
                >
                  <option disabled hidden value="">
                    Pilih Model Kancing
                  </option>
                  {details.buttonOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  <option value="Lainnya">Lainnya</option>
                </select>
                {specifications.buttonStyle === "Lainnya" ? (
                  <input
                    aria-label="Catatan model kancing"
                    className="mt-2 w-full rounded-xl border border-cocoa/25 bg-cream/35 px-3 py-2 text-xs text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                    onChange={(e) => onChange({ customButtonNote: e.target.value })}
                    placeholder="Catatan Model Kancing yang Diinginkan"
                    type="text"
                    value={specifications.customButtonNote ?? ""}
                  />
                ) : null}
              </div>
            ) : null}

            {details.supportsZipper ? (
              <div>
                <label className="block text-xs font-medium text-espresso" htmlFor="spec-zipper">
                  Model Resleting
                </label>
                <select
                  className={`mt-1.5 w-full rounded-xl border border-cocoa/25 bg-cream/35 px-3.5 py-2.5 text-sm focus:border-espresso focus:outline-none [&>option]:text-espresso ${
                    specifications.zipperStyle ? "text-espresso" : "text-muted/60"
                  }`}
                  id="spec-zipper"
                  onChange={(e) => onChange({ zipperStyle: e.target.value })}
                  value={specifications.zipperStyle}
                >
                  <option disabled hidden value="">
                    Pilih Model Resleting
                  </option>
                  {details.zipperOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  <option value="Lainnya">Lainnya</option>
                </select>
                {specifications.zipperStyle === "Lainnya" ? (
                  <input
                    aria-label="Catatan model resleting"
                    className="mt-2 w-full rounded-xl border border-cocoa/25 bg-cream/35 px-3 py-2 text-xs text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                    onChange={(e) => onChange({ customZipperNote: e.target.value })}
                    placeholder="Catatan Model Resleting yang Diinginkan"
                    type="text"
                    value={specifications.customZipperNote ?? ""}
                  />
                ) : null}
              </div>
            ) : null}
          </div>

          <div>
            <label className="block text-xs font-medium text-espresso" htmlFor="spec-notes">
              Catatan Tambahan (Opsional)
            </label>
            <textarea
              className="mt-1.5 min-h-[4.5rem] w-full rounded-xl border border-cocoa/25 bg-cream/35 px-3.5 py-2.5 text-sm text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
              id="spec-notes"
              onChange={(e) => onChange({ notes: e.target.value })}
              placeholder="Contoh: Tambah saku dalam, lapis furing penuh, atau penyesuaian manset."
              value={specifications.notes}
            />
          </div>
        </div>
      </section>

      {/* Catatan Pesanan (Ringkasan Tahap 1 + Tahap 2) */}
      <section
        aria-labelledby="step2-live-summary"
        className="overflow-hidden rounded-[1.25rem] border border-cocoa/25 bg-[#fffdf9] shadow-xs"
      >
        <div className="flex items-center justify-between gap-2 border-b border-cocoa/12 bg-cream/55 px-5 py-3">
          <div>
            <p className="text-[0.5625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
              Catatan Pesanan
            </p>
            <h3
              className="font-[family-name:var(--font-display)] text-base text-espresso"
              id="step2-live-summary"
            >
              Ringkasan
            </h3>
          </div>
          <span className="rounded-full border border-cocoa/20 bg-ivory px-2.5 py-0.5 text-[0.625rem] font-medium text-cocoa">
            Tahap 2
          </span>
        </div>

        <dl className="divide-y divide-cocoa/10 px-5 text-sm">
          {category ? (
            <div className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                Kategori
              </dt>
              <dd className="text-right font-medium text-espresso">{category.name}</dd>
            </div>
          ) : null}
          {draft.designSource ? (
            <div className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                Desain
              </dt>
              <dd className="text-left sm:text-right">
                <p className="text-xs text-muted">
                  {draft.designSource === "custom-upload"
                    ? "Desain Sendiri"
                    : draft.designSource === "design-studio"
                      ? "Rancangan Tersimpan"
                      : "Desain Koleksi (Katalog)"}
                </p>
                {designLabel &&
                designLabel !== "Belum dipilih" &&
                designLabel !== "Desain Sendiri" &&
                !(draft.designSource === "custom-upload" && !draft.customDesignTitle.trim() && draft.attachments.length === 0) ? (
                  <p className="mt-0.5 font-medium text-espresso">{designLabel}</p>
                ) : null}
              </dd>
            </div>
          ) : null}
          {specifications.fabric ? (
            <div className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                Kain / Material
              </dt>
              <dd className="text-right font-medium text-espresso">
                {specifications.fabric}
                {specifications.customFabricNote ? ` (${specifications.customFabricNote})` : ""}
              </dd>
            </div>
          ) : null}
          {specifications.useFuring ? (
            <div className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                Furing
              </dt>
              <dd className="text-right font-medium text-espresso">Menggunakan Furing</dd>
            </div>
          ) : null}
          {specifications.colorName || specifications.colorHex ? (
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                Warna
              </dt>
              <dd className="flex flex-wrap items-center justify-end gap-1.5 font-medium text-espresso">
                {specifications.selectedColors && specifications.selectedColors.length > 0 ? (
                  specifications.selectedColors.map((col, idx) => (
                    <span className="inline-flex items-center gap-1.5" key={`${col.hex}-${idx}`}>
                      {idx > 0 ? <span className="text-muted">+</span> : null}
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
                      style={{ backgroundColor: specifications.colorHex || "#ffffff" }}
                    />
                    <span>{specifications.colorName || specifications.colorHex}</span>
                  </span>
                )}
              </dd>
            </div>
          ) : null}
          {specifications.motif ? (
            <div className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                Motif
              </dt>
              <dd className="text-right font-medium text-espresso">
                {specifications.motif}
                {specifications.motif === "Lainnya" && specifications.customMotifNote
                  ? ` (${specifications.customMotifNote})`
                  : ""}
              </dd>
            </div>
          ) : null}
          {[
            specifications.sleeveStyle === "Lainnya" && specifications.customSleeveNote
              ? `Lainnya (${specifications.customSleeveNote})`
              : specifications.sleeveStyle,
            details.supportsCollar ? specifications.collarStyle : "",
            specifications.lengthOption,
          ].filter(Boolean).length > 0 ? (
            <div className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                Model Pakaian
              </dt>
              <dd className="flex flex-wrap justify-end gap-1.5 text-xs text-espresso sm:text-sm">
                {[
                  specifications.sleeveStyle === "Lainnya" && specifications.customSleeveNote
                    ? `Lainnya (${specifications.customSleeveNote})`
                    : specifications.sleeveStyle,
                  details.supportsCollar
                    ? specifications.collarStyle === "Lainnya" && specifications.customCollarNote
                      ? `Lainnya (${specifications.customCollarNote})`
                      : specifications.collarStyle
                    : "",
                  specifications.lengthOption,
                ]
                  .filter(Boolean)
                  .map((item, idx) => (
                    <span
                      className="rounded-full bg-cream px-2.5 py-0.5 text-xs text-cocoa"
                      key={`${item}-${idx}`}
                    >
                      {item}
                    </span>
                  ))}
              </dd>
            </div>
          ) : null}
          {finishingSummary ? (
            <div className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                Detail Tambahan (Opsional)
              </dt>
              <dd className="text-right text-xs text-espresso sm:text-sm">
                {finishingSummary}
              </dd>
            </div>
          ) : null}
          {specifications.notes.trim() ? (
            <div className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                Catatan Tambahan (Opsional)
              </dt>
              <dd className="text-right text-xs text-espresso sm:text-sm">
                {specifications.notes}
              </dd>
            </div>
          ) : null}
        </dl>
      </section>
    </div>
  );
}
