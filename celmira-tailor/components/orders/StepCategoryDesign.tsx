"use client";

import { useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from "react";
import { GarmentMannequinSvg } from "@/components/orders/OrderMannequinPreview";
import {
  ArrowLeft,
  ArrowRight,
  CheckIcon,
  FileTextIcon,
  TrashIcon,
  UploadIcon,
} from "@/components/ui/icons";
import { formatFileSize, processAttachmentFiles } from "@/lib/attachments";
import {
  celmiraDesignReferences,
  createInitialSpecifications,
  garmentCategories,
  getCategoryById,
  getCategoryDefaultSpecifications,
} from "@/lib/booking-options";
import { MAX_ATTACHMENTS_COUNT } from "@/lib/booking-validation";
import type {
  CelmiraDesignReference,
  DesignSourceType,
  DesignStudioSavedConfig,
  GarmentCategoryId,
  OrderDraft,
  ReferenceAttachment,
} from "@/lib/types/tailor";

type StepCategoryDesignProps = {
  draft: OrderDraft;
  savedDesigns: DesignStudioSavedConfig[];
  errors: Record<string, string>;
  mannequinNode?: ReactNode;
  footerNavigation?: ReactNode;
  onSelectCategory: (categoryId: GarmentCategoryId) => void;
  onChangeDesignSource: (source: DesignSourceType) => void;
  onSelectCelmiraDesign: (design: CelmiraDesignReference) => void;
  onUpdateCustomTitle: (title: string) => void;
  onAddAttachments: (files: ReferenceAttachment[]) => void;
  onRemoveAttachment: (id: string) => void;
  onUpdateAttachmentNote: (id: string, note: string) => void;
};

export function StepCategoryDesign({
  draft,
  savedDesigns,
  errors,
  mannequinNode,
  footerNavigation,
  onSelectCategory,
  onChangeDesignSource,
  onSelectCelmiraDesign,
  onUpdateCustomTitle,
  onAddAttachments,
  onRemoveAttachment,
  onUpdateAttachmentNote,
}: StepCategoryDesignProps) {
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const filteredReferences = draft.categoryId
    ? celmiraDesignReferences.filter((item) => item.categoryId === draft.categoryId)
    : celmiraDesignReferences;

  const selectedCategory = getCategoryById(draft.categoryId);
  const selectedCelmiraRef = celmiraDesignReferences.find(
    (item) => item.id === draft.selectedCelmiraDesignId
  );
  const loadedStudioDesign = savedDesigns.find(
    (item) => item.id === draft.selectedStudioDesignId
  );

  function scrollCarousel(direction: -1 | 1) {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 260, behavior: "smooth" });
  }

  async function processFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);

    const { attachments, error } = await processAttachmentFiles(
      fileList,
      draft.attachments.length
    );
    if (error) setUploadError(error);
    if (attachments.length > 0) {
      onAddAttachments(attachments);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    void processFiles(event.target.files);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    void processFiles(event.dataTransfer.files);
  }

  const summarySourceLabel =
    draft.designSource === "custom-upload"
      ? "Desain Sendiri"
      : draft.designSource === "design-studio"
        ? "Rancangan Tersimpan"
        : draft.designSource === "celmira"
          ? "Desain Koleksi (Katalog)"
          : "Belum dipilih";

  const summaryDesignLabel =
    draft.designSource === "celmira"
      ? selectedCelmiraRef?.title ?? "Belum dipilih"
      : draft.designSource === "design-studio"
        ? loadedStudioDesign?.title ?? "Belum dipilih"
        : draft.customDesignTitle.trim()
          ? draft.attachments.length > 0
            ? `${draft.customDesignTitle.trim()} (${draft.attachments.map((f) => f.name).join(", ")})`
            : draft.customDesignTitle.trim()
          : draft.attachments.length > 0
            ? draft.attachments.map((f) => f.name).join(", ")
            : draft.designSource === "custom-upload"
              ? ""
              : "Belum dipilih";

  const sourceOptions: Array<{
    id: "celmira" | "custom-upload";
    label: string;
    hint: string;
  }> = [
    {
      id: "celmira",
      label: "Desain Koleksi (Katalog)",
      hint: "Pilih desain dari koleksi katalog Celmira sesuai yang Anda inginkan.",
    },
    {
      id: "custom-upload",
      label: "Desain Sendiri",
      hint: "Pilih desain pribadi yang Anda inginkan (gambar sketsa atau referensi).",
    },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-8">
      {/* 1. Bagian Kategori */}
      <section aria-labelledby="step1-category-heading" className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-2xl text-espresso sm:text-[1.75rem]" id="step1-category-heading">
              Kategori
            </h2>
            <p className="text-sm leading-relaxed text-muted">
              Pilih kategori yang Anda inginkan dan visualisasi akan ditampilkan sesuai pilihan Anda.
            </p>
          </div>

          <div className="hidden items-center gap-2 sm:flex">
            <button
              aria-label="Geser daftar kategori ke kiri"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-cocoa/25 bg-ivory text-espresso transition-colors hover:border-espresso hover:bg-cream"
              onClick={() => scrollCarousel(-1)}
              type="button"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              aria-label="Geser daftar kategori ke kanan"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-cocoa/25 bg-ivory text-espresso transition-colors hover:border-espresso hover:bg-cream"
              onClick={() => scrollCarousel(1)}
              type="button"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {errors.categoryId ? (
          <p
            className="mt-3 rounded-xl border border-rose/60 bg-cream px-4 py-2.5 text-sm text-espresso"
            role="alert"
          >
            {errors.categoryId}
          </p>
        ) : null}

        <div
          aria-label="Pilihan kategori"
          className="mt-3 flex snap-x snap-mandatory scroll-px-2 gap-3.5 overflow-x-auto px-2 pt-2 pb-3"
          ref={carouselRef}
          role="listbox"
        >
          {garmentCategories.map((category) => {
            const isSelected = draft.categoryId === category.id;
            const baseSpecs = getCategoryDefaultSpecifications(category.id);
            const cardSpecs = {
              ...baseSpecs,
              fabric: "Polos",
              colorName: "Putih",
              colorHex: "#ffffff",
              selectedColors: [{ name: "Putih", hex: "#ffffff" }],
              motif: "Polos",
              collarStyle: "",
              laceDetail: "Tanpa renda tambahan",
              embroideryDetail: "Tanpa bordir tambahan",
              buttonStyle: "",
              zipperStyle: "",
              ...(category.id === "kebaya"
                ? { lengthOption: "Pinggul / Tunik Pendek" }
                : {}),
            };

            return (
              <button
                aria-selected={isSelected}
                className={`group flex w-[11rem] shrink-0 snap-start cursor-pointer flex-col overflow-hidden rounded-2xl border text-left transition-all duration-300 sm:w-[12rem] ${
                  isSelected
                    ? "border-espresso bg-espresso text-ivory shadow-sm ring-1 ring-espresso"
                    : "border-cocoa/15 bg-ivory text-espresso hover:border-cocoa/45 hover:bg-cream/55"
                }`}
                key={category.id}
                onClick={() => onSelectCategory(category.id)}
                role="option"
                type="button"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-cream/65 p-2">
                  <GarmentMannequinSvg
                    categoryId={category.id}
                    specifications={cardSpecs}
                  />
                  <span
                    className={`absolute left-2.5 top-2.5 rounded-full px-2 py-0.5 text-[0.625rem] font-semibold tracking-[0.16em] ${
                      isSelected ? "bg-espresso/90 text-ivory" : "bg-ivory/90 text-cocoa"
                    }`}
                  >
                    {category.index}
                  </span>
                  {isSelected ? (
                    <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-espresso px-2 py-0.5 text-[0.625rem] font-medium text-ivory">
                      <CheckIcon className="h-3 w-3" />
                      Dipilih
                    </span>
                  ) : null}
                </div>

                <div className="px-3.5 py-3">
                  <p className="font-[family-name:var(--font-display)] text-base leading-snug">
                    {category.name}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
        <p className="text-[0.6875rem] text-muted sm:hidden">
          Geser ke samping untuk melihat seluruh kategori.
        </p>
      </section>

      {/* 2. Visualisasi + Bagian Desain (muncul setelah kategori dipilih) */}
      {!draft.categoryId ? (
        <div className="rounded-2xl border border-dashed border-cocoa/30 bg-cream/40 px-6 py-8 text-center">
          <p className="font-[family-name:var(--font-display)] text-lg text-espresso">
            Pilih kategori di atas
          </p>
          <p className="mt-1.5 text-sm text-muted">
            Setelah kategori dipilih, visualisasi desain akan langsung ditampilkan sesuai pilihan
            Anda.
          </p>
        </div>
      ) : (
        <div className="grid gap-7 border-t border-cocoa/12 pt-8 lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:gap-10">
          {/* Mobile: Manekin tepat di bawah kartu kategori (order-1); Desktop: Manekin di sebelah kanan (lg:order-2) */}
          {mannequinNode}

          {/* Mobile: Desain & Ringkasan di bawah manekin (order-2); Desktop: Di kiri (lg:order-1) */}
          <div className="order-2 flex min-w-0 flex-col gap-7 lg:order-1">
            <section aria-labelledby="step1-design-heading">
              <div className="mb-4 flex flex-col gap-1">
                <h2 className="text-xl text-espresso sm:text-2xl" id="step1-design-heading">
                  Desain
                </h2>
                <p className="text-xs leading-relaxed text-muted sm:text-sm">
                  Pilih desain yang Anda inginkan.
                </p>
              </div>

              {draft.designSource === "design-studio" && loadedStudioDesign ? (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cocoa/25 bg-ivory px-3.5 py-2.5 text-xs">
                  <span>
                    Rancangan tersimpan dimuat:{" "}
                    <strong className="font-semibold text-espresso">
                      {loadedStudioDesign.title}
                    </strong>
                  </span>
                </div>
              ) : null}

              {/* Pilihan Sumber Desain: A. Desain Koleksi (Katalog) / B. Desain Sendiri */}
              <div className="grid gap-3 sm:grid-cols-2">
                {sourceOptions.map((opt) => {
                  const active = draft.designSource === opt.id;
                  return (
                    <button
                      aria-pressed={active}
                      className={`cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                        active
                          ? "border-espresso bg-espresso text-ivory shadow-xs"
                          : "border-cocoa/18 bg-ivory text-espresso hover:border-cocoa/45"
                      }`}
                      key={opt.id}
                      onClick={() => onChangeDesignSource(opt.id)}
                      type="button"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold">{opt.label}</span>
                        {active ? <CheckIcon className="h-4 w-4 shrink-0" /> : null}
                      </div>
                      <span
                        className={`mt-1 block text-xs leading-relaxed ${
                          active ? "text-ivory/80" : "text-muted"
                        }`}
                      >
                        {opt.hint}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Konten Sumber Desain Terpilih */}
              {draft.designSource ? (
              <div className="mt-5">
                {draft.designSource === "custom-upload" ? (
                  <div className="flex flex-col gap-4 rounded-2xl border border-cocoa/15 bg-ivory p-5">
                    <div className="rounded-2xl border border-cocoa/30 bg-cream px-4 py-3.5 text-sm font-medium leading-relaxed text-espresso">
                      Anda akan membuat desain sendiri dengan memilih berbagai detail yang tersedia sesuai keinginan dengan visualisasi secara langsung pada tahap berikutnya.
                    </div>

                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cocoa">
                          Unggah Gambar atau Referensi Desain (Opsional)
                        </p>
                        <span className="text-[0.6875rem] text-muted">
                          {draft.attachments.length}/{MAX_ATTACHMENTS_COUNT} file
                        </span>
                      </div>

                      <label
                        className={`mt-2 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-5 py-6 text-center transition-colors ${
                          isDragging
                            ? "border-espresso bg-cream/80"
                            : "border-cocoa/35 bg-cream/25 hover:border-cocoa hover:bg-cream/60"
                        }`}
                        htmlFor="booking-reference-upload"
                        onDragLeave={() => setIsDragging(false)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDragging(true);
                        }}
                        onDrop={handleDrop}
                      >
                        <UploadIcon className="h-5 w-5 text-cocoa" />
                        <span className="text-sm font-medium text-espresso">
                          Klik untuk memilih atau seret file ke area ini
                        </span>
                        <span className="text-xs text-muted">
                          JPG, PNG, WEBP, atau PDF.
                        </span>
                        <input
                          accept="image/jpeg,image/png,image/webp,application/pdf"
                          className="sr-only"
                          id="booking-reference-upload"
                          multiple
                          onChange={handleFileChange}
                          type="file"
                        />
                      </label>

                      {errors.attachments ? (
                        <p className="mt-2 text-xs font-medium text-espresso" role="alert">
                          {errors.attachments}
                        </p>
                      ) : null}
                      {uploadError ? (
                        <p className="mt-2 text-xs font-medium text-espresso" role="alert">
                          {uploadError}
                        </p>
                      ) : null}

                      {draft.attachments.length > 0 ? (
                        <ul className="mt-3 flex flex-col gap-2.5">
                          {draft.attachments.map((file) => (
                            <li
                              className="flex flex-col gap-2.5 rounded-xl border border-cocoa/15 bg-cream/35 p-3 sm:flex-row sm:items-center"
                              key={file.id}
                            >
                              <div className="flex items-center gap-3 sm:min-w-0 sm:flex-1">
                                {file.kind === "image" && (file.url || file.previewDataUrl) ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    alt={`Pratinjau ${file.name}`}
                                    className="h-14 w-14 shrink-0 rounded-lg border border-cocoa/15 object-cover"
                                    src={file.url ?? file.previewDataUrl}
                                  />
                                ) : (
                                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-cocoa/15 bg-cream text-cocoa">
                                    <FileTextIcon className="h-5 w-5" />
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-semibold text-espresso">
                                    {file.name}
                                  </p>
                                  <p className="text-[0.625rem] uppercase tracking-[0.1em] text-muted">
                                    {file.kind === "pdf" ? "PDF" : "Gambar"} ·{" "}
                                    {formatFileSize(file.size)}
                                  </p>
                                  <input
                                    aria-label={`Catatan untuk ${file.name}`}
                                    className="mt-1 w-full rounded-lg border border-cocoa/20 bg-ivory px-2.5 py-1 text-xs text-espresso placeholder:text-muted/60 focus:border-cocoa focus:outline-none"
                                    onChange={(e) => onUpdateAttachmentNote(file.id, e.target.value)}
                                    placeholder="Catatan detail yang ditiru"
                                    type="text"
                                    value={file.note ?? ""}
                                  />
                                </div>
                              </div>
                              <button
                                aria-label={`Hapus lampiran ${file.name}`}
                                className="inline-flex cursor-pointer items-center justify-center gap-1 self-end rounded-full border border-cocoa/20 px-2.5 py-1 text-[0.6875rem] text-muted hover:border-espresso hover:text-espresso sm:self-center"
                                onClick={() => onRemoveAttachment(file.id)}
                                type="button"
                              >
                                <TrashIcon className="h-3 w-3" />
                                Hapus
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {errors.design ? (
                      <p
                        className="rounded-xl border border-rose/60 bg-ivory px-3.5 py-2 text-xs text-espresso"
                        role="alert"
                      >
                        {errors.design}
                      </p>
                    ) : null}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {filteredReferences.map((design) => {
                        const isSelected = draft.selectedCelmiraDesignId === design.id;
                        const designSpecs = {
                          ...createInitialSpecifications(),
                          ...design.defaults,
                          fabric: "Polos",
                          colorName: "Putih",
                          colorHex: "#ffffff",
                          selectedColors: [{ name: "Putih", hex: "#ffffff" }],
                          motif: "Polos",
                          buttonStyle: "",
                          zipperStyle: "",
                          laceDetail: "Tanpa renda tambahan",
                          embroideryDetail: "Tanpa bordir tambahan",
                          notes: design.title,
                        };
                        return (
                          <button
                            aria-pressed={isSelected}
                            className={`flex cursor-pointer flex-col overflow-hidden rounded-2xl border text-left transition-all ${
                              isSelected
                                ? "border-espresso bg-ivory ring-1 ring-espresso"
                                : "border-cocoa/15 bg-ivory/85 hover:border-cocoa/45"
                            }`}
                            key={design.id}
                            onClick={() => onSelectCelmiraDesign(design)}
                            type="button"
                          >
                            <div className="aspect-[4/3] w-full bg-cream/65 p-2.5">
                              <GarmentMannequinSvg
                                categoryId={design.categoryId}
                                specifications={designSpecs}
                              />
                            </div>

                            <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="font-[family-name:var(--font-display)] text-base text-espresso">
                                  {design.title}
                                </h3>
                                {isSelected ? (
                                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-espresso px-2 py-0.5 text-[0.5625rem] uppercase tracking-[0.12em] text-ivory">
                                    <CheckIcon className="h-3 w-3" />
                                    Dipilih
                                  </span>
                                ) : null}
                              </div>
                              <p className="text-xs leading-relaxed text-muted">
                                {design.description}
                              </p>
                              <div className="flex flex-wrap gap-1 pt-1">
                                <span className="rounded-full bg-cream px-2 py-0.5 text-[0.625rem] text-cocoa">
                                  {design.defaults.sleeveStyle}
                                </span>
                                <span className="rounded-full bg-cream px-2 py-0.5 text-[0.625rem] text-cocoa">
                                  {design.defaults.collarStyle}
                                </span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
              ) : null}
            </section>

            {/* Ringkasan (Catatan Pesanan) */}
            <section
              aria-labelledby="step1-temp-summary"
              className="overflow-hidden rounded-[1.25rem] border border-cocoa/25 bg-[#fffdf9] shadow-xs"
            >
              <div className="flex items-center justify-between gap-2 border-b border-cocoa/12 bg-cream/55 px-5 py-3">
                <div>
                  <p className="text-[0.5625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
                    Catatan Pesanan
                  </p>
                  <h3
                    className="font-[family-name:var(--font-display)] text-base text-espresso"
                    id="step1-temp-summary"
                  >
                    Ringkasan
                  </h3>
                </div>
                <span className="rounded-full border border-cocoa/20 bg-ivory px-2.5 py-0.5 text-[0.625rem] font-medium text-cocoa">
                  Tahap 1
                </span>
              </div>

              <dl className="divide-y divide-cocoa/10 px-5 text-sm">
                {selectedCategory ? (
                  <div className="flex items-baseline justify-between gap-4 py-3">
                    <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                      Kategori
                    </dt>
                    <dd className="text-right font-medium text-espresso">
                      {selectedCategory.name}
                    </dd>
                  </div>
                ) : null}
                {draft.designSource ? (
                  <div className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cocoa">
                      Desain
                    </dt>
                    <dd className="text-left sm:text-right">
                      <p className="text-xs text-muted">{summarySourceLabel}</p>
                      {summaryDesignLabel ? (
                        <p className="mt-0.5 font-medium text-espresso">{summaryDesignLabel}</p>
                      ) : null}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </section>

            {footerNavigation}
          </div>
        </div>
      )}
    </div>
  );
}
