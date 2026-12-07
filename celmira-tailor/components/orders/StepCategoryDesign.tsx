"use client";

import Image from "next/image";
import { useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from "react";
import { GarmentMannequinSvg } from "@/components/orders/OrderMannequinPreview";
import {
  ResponsiveSpecPanel,
  type SpecPanelItem,
} from "@/components/orders/ResponsiveSpecPanel";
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

const CATEGORY_PREVIEW_PHOTO: Partial<Record<GarmentCategoryId, { src: string; alt: string }>> = {
  kebaya: {
    src: "/images/portfolio/jahit-10.jpeg",
    alt: "Kebaya brokat maroon hasil jahitan Celmira Boutique",
  },
  gamis: {
    src: "/images/hero.png",
    alt: "Gamis flowy dusty rose koleksi Celmira Boutique",
  },
  "busana-pernikahan": {
    src: "/images/portfolio/jahit-11.jpeg",
    alt: "Kebaya brokat detail bordir hasil jahitan Celmira Boutique",
  },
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
  const [activeSpecId, setActiveSpecId] = useState<string | null>("sumber");
  const [showAllReferences, setShowAllReferences] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const filteredReferences =
    !draft.categoryId || showAllReferences
      ? celmiraDesignReferences
      : celmiraDesignReferences.filter((item) => item.categoryId === draft.categoryId);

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
      ? "Upload Desain Sendiri"
      : draft.designSource === "design-studio"
        ? "Rancangan Tersimpan"
        : "Koleksi Desain Celmira";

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
            : "Belum diunggah";

  const specItems: SpecPanelItem[] = [
    {
      id: "kategori",
      label: "Kategori",
      value: selectedCategory?.name ?? "Belum dipilih",
      completed: Boolean(selectedCategory),
      hasError: Boolean(errors.categoryId),
    },
    {
      id: "sumber",
      label: "Sumber Desain",
      value: summarySourceLabel,
      completed: true,
    },
    {
      id: "desain",
      label: "Spesifikasi Desain",
      value: summaryDesignLabel,
      completed:
        draft.designSource === "celmira"
          ? Boolean(draft.selectedCelmiraDesignId)
          : draft.designSource === "design-studio"
            ? Boolean(draft.selectedStudioDesignId)
            : Boolean(draft.customDesignTitle.trim()) && draft.attachments.length > 0,
      hasError: Boolean(errors.design || errors.customDesignTitle || errors.attachments),
    },
  ];

  function renderSpecDetail(item: SpecPanelItem) {
    if (item.id === "kategori") {
      return (
        <div className="flex flex-col gap-3">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
              Kategori Busana Pilihan
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Mengganti kategori akan memperbarui manekin serta seluruh pilihan desain, bahan, dan
              ukuran yang relevan.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {garmentCategories.map((cat) => {
              const active = draft.categoryId === cat.id;
              return (
                <button
                  aria-pressed={active}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-all ${
                    active
                      ? "border-espresso bg-espresso text-ivory"
                      : "border-cocoa/18 bg-ivory text-espresso hover:border-cocoa/45"
                  }`}
                  key={cat.id}
                  onClick={() => {
                    onSelectCategory(cat.id);
                    setActiveSpecId("desain");
                  }}
                  type="button"
                >
                  <div>
                    <span className="font-semibold">{cat.name}</span>
                    <span
                      className={`block text-[0.6875rem] ${
                        active ? "text-ivory/80" : "text-muted"
                      }`}
                    >
                      {cat.detail}
                    </span>
                  </div>
                  {active ? <CheckIcon className="h-3.5 w-3.5 shrink-0" /> : null}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (item.id === "sumber") {
      const sourceOptions: Array<{ id: "celmira" | "custom-upload"; label: string; hint: string }> =
        [
          {
            id: "celmira",
            label: "Koleksi Desain Celmira",
            hint: "Pilih langsung dari referensi busana yang tersedia sesuai kategori.",
          },
          {
            id: "custom-upload",
            label: "Upload Desain Sendiri",
            hint: "Unggah foto referensi, sketsa, atau PDF model pilihan Anda.",
          },
        ];

      return (
        <div className="flex flex-col gap-4">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
              Pilih Sumber Desain
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Tentukan apakah ingin memilih dari koleksi Celmira atau mengunggah referensi pribadi.
            </p>
          </div>

          {draft.designSource === "design-studio" && loadedStudioDesign ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cocoa/25 bg-ivory px-3.5 py-2.5 text-xs">
              <span>
                Rancangan tersimpan dimuat:{" "}
                <strong className="font-semibold text-espresso">{loadedStudioDesign.title}</strong>
              </span>
            </div>
          ) : null}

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
                  onClick={() => {
                    onChangeDesignSource(opt.id);
                    setActiveSpecId("desain");
                  }}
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
        </div>
      );
    }

    // item.id === "desain"
    if (draft.designSource === "custom-upload") {
      return (
        <div className="flex flex-col gap-4">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
              Upload Desain Sendiri
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Tuliskan nama konsep model dan unggah foto/sketsa/PDF acuan Anda.
            </p>
          </div>

          <div>
            <label
              className="block text-xs font-semibold uppercase tracking-[0.16em] text-cocoa"
              htmlFor="custom-design-title"
            >
              Nama / Konsep Model Busana *
            </label>
            <input
              aria-invalid={Boolean(errors.customDesignTitle)}
              className="mt-2 w-full rounded-xl border border-cocoa/25 bg-ivory px-4 py-2.5 text-sm text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
              id="custom-design-title"
              onChange={(e) => onUpdateCustomTitle(e.target.value)}
              placeholder={`Contoh: ${selectedCategory?.name ?? "Busana"} custom model sendiri`}
              type="text"
              value={draft.customDesignTitle}
            />
            {errors.customDesignTitle ? (
              <p className="mt-1.5 text-xs text-espresso" role="alert">
                {errors.customDesignTitle}
              </p>
            ) : null}
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cocoa">
                File Foto Referensi, Sketsa, atau PDF *
              </p>
              <span className="text-[0.6875rem] text-muted">
                {draft.attachments.length}/{MAX_ATTACHMENTS_COUNT} file
              </span>
            </div>

            <label
              className={`mt-2 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-5 py-6 text-center transition-colors ${
                isDragging
                  ? "border-espresso bg-cream/80"
                  : "border-cocoa/35 bg-ivory hover:border-cocoa hover:bg-cream/60"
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
                JPG, PNG, WEBP, atau PDF (maks. 5 MB per file).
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
                    className="flex flex-col gap-2.5 rounded-xl border border-cocoa/15 bg-ivory p-3 sm:flex-row sm:items-center"
                    key={file.id}
                  >
                    <div className="flex items-center gap-3 sm:min-w-0 sm:flex-1">
                      {file.kind === "image" && (file.url || file.previewDataUrl) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          alt={`Pratinjau ${file.name}`}
                          className="h-12 w-12 shrink-0 rounded-lg border border-cocoa/15 object-cover"
                          src={file.url ?? file.previewDataUrl}
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-cocoa/15 bg-cream text-cocoa">
                          <FileTextIcon className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-espresso">{file.name}</p>
                        <p className="text-[0.625rem] uppercase tracking-[0.1em] text-muted">
                          {file.kind === "pdf" ? "PDF" : "Gambar"} · {formatFileSize(file.size)}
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
      );
    }

    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
              Koleksi Desain {selectedCategory?.name ?? "Celmira"}
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Pilih referensi model yang sesuai dengan kategori Anda.
            </p>
          </div>
          <button
            className="cursor-pointer text-xs font-medium text-cocoa underline underline-offset-4 hover:text-espresso"
            onClick={() => setShowAllReferences((prev) => !prev)}
            type="button"
          >
            {showAllReferences ? "Filter kategori dipilih" : "Lihat semua koleksi"}
          </button>
        </div>

        {errors.design ? (
          <p className="rounded-xl border border-rose/60 bg-ivory px-3.5 py-2 text-xs text-espresso" role="alert">
            {errors.design}
          </p>
        ) : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filteredReferences.map((design) => {
            const isSelected = draft.selectedCelmiraDesignId === design.id;
            const designSpecs = {
              ...createInitialSpecifications(),
              ...design.defaults,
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
                {design.imageSrc ? (
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-sand/40">
                    <Image
                      alt={design.imageAlt ?? design.title}
                      className="h-full w-full object-cover object-top"
                      height={600}
                      src={design.imageSrc}
                      width={600}
                    />
                  </div>
                ) : (
                  <div className="aspect-[4/3] w-full bg-cream/65 p-2.5">
                    <GarmentMannequinSvg
                      categoryId={design.categoryId}
                      specifications={designSpecs}
                    />
                  </div>
                )}

                <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-[family-name:var(--font-display)] text-base text-espresso">
                      {design.title}
                    </h4>
                    {isSelected ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-espresso px-2 py-0.5 text-[0.5625rem] uppercase tracking-[0.12em] text-ivory">
                        <CheckIcon className="h-3 w-3" />
                        Dipilih
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs leading-relaxed text-muted">{design.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-8">
      {/* 1 & 2. Judul + Kartu Pilihan Kategori Busana (Horizontal Swipe Carousel) */}
      <section aria-labelledby="step1-category-heading" className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <p className="eyebrow">Tahap 01 · Kategori &amp; Desain</p>
            <h2 className="text-2xl text-espresso sm:text-[1.75rem]" id="step1-category-heading">
              Pilih Kategori dan Desain
            </h2>
            <p className="text-sm leading-relaxed text-muted">
              Pilih salah satu kartu kategori di bawah ini. Visualisasi manekin dan pilihan desain
              akan langsung muncul sesuai kategori pilihan Anda.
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
          aria-label="Pilihan kategori busana"
          className="mt-5 flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-3"
          ref={carouselRef}
          role="listbox"
        >
          {garmentCategories.map((category) => {
            const isSelected = draft.categoryId === category.id;
            const photo = CATEGORY_PREVIEW_PHOTO[category.id];
            const cardSpecs = getCategoryDefaultSpecifications(category.id);

            return (
              <button
                aria-selected={isSelected}
                className={`group flex w-[11.5rem] shrink-0 snap-start cursor-pointer flex-col overflow-hidden rounded-2xl border text-left transition-all duration-300 sm:w-[12.5rem] ${
                  isSelected
                    ? "border-espresso bg-espresso text-ivory shadow-sm ring-1 ring-espresso"
                    : "border-cocoa/15 bg-ivory text-espresso hover:border-cocoa/45 hover:bg-cream/55"
                }`}
                key={category.id}
                onClick={() => {
                  onSelectCategory(category.id);
                  setActiveSpecId((prev) => prev ?? "sumber");
                }}
                role="option"
                type="button"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-cream/65">
                  {photo ? (
                    <Image
                      alt={photo.alt}
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                      height={600}
                      src={photo.src}
                      width={600}
                    />
                  ) : (
                    <div className="h-full w-full p-2">
                      <GarmentMannequinSvg
                        categoryId={category.id}
                        specifications={cardSpecs}
                      />
                    </div>
                  )}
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

                <div className="flex flex-1 flex-col justify-between gap-1.5 p-3.5">
                  <p className="font-[family-name:var(--font-display)] text-base leading-snug">
                    {category.name}
                  </p>
                  <p
                    className={`line-clamp-2 text-[0.7rem] leading-relaxed ${
                      isSelected ? "text-ivory/80" : "text-muted"
                    }`}
                  >
                    {category.detail}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
        <p className="text-[0.6875rem] text-muted sm:hidden">
          Geser ke samping untuk melihat seluruh kategori busana.
        </p>
      </section>

      {/* 3 & 4. Visualisasi Manekin + Kelompok Spesifikasi Tahap 1 (hanya muncul setelah kategori dipilih) */}
      {!draft.categoryId ? (
        <div className="rounded-2xl border border-dashed border-cocoa/30 bg-cream/40 px-6 py-8 text-center">
          <p className="font-[family-name:var(--font-display)] text-lg text-espresso">
            Pilih salah satu kategori busana di atas
          </p>
          <p className="mt-1.5 text-sm text-muted">
            Visualisasi manekin dan pengaturan sumber desain akan langsung muncul setelah kategori
            dipilih.
          </p>
        </div>
      ) : (
        <div className="grid gap-7 border-t border-cocoa/12 pt-8 lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:gap-10">
          {/* Mobile: Manekin tepat di bawah kartu kategori (order-1); Desktop: Manekin di sebelah kanan (lg:order-2) */}
          {mannequinNode}

          {/* Mobile: Spesifikasi & Ringkasan di bawah manekin (order-2); Desktop: Di kiri (lg:order-1) */}
          <div className="order-2 flex min-w-0 flex-col gap-7 lg:order-1">
            <section aria-labelledby="step1-spec-group-heading">
              <div className="mb-4 flex flex-col gap-1">
                <h2 className="text-xl text-espresso sm:text-2xl" id="step1-spec-group-heading">
                  Spesifikasi Kategori &amp; Desain
                </h2>
                <p className="text-xs leading-relaxed text-muted sm:text-sm">
                  Klik setiap item di bawah untuk mengatur kategori, sumber desain, dan model
                  pilihan. Kain, warna, motif, lengan, dan ukuran akan diatur di tahap berikutnya.
                </p>
              </div>

              <ResponsiveSpecPanel
                activeId={activeSpecId}
                items={specItems}
                onSelect={setActiveSpecId}
                renderDetail={renderSpecDetail}
                title="Kelompok spesifikasi tahap pertama"
              />
            </section>

            {/* Ringkasan Pesanan Sementara Tahap 1 */}
            <section
              aria-labelledby="step1-temp-summary"
              className="rounded-2xl border border-cocoa/15 bg-cream/55 p-5"
            >
              <p
                className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-cocoa"
                id="step1-temp-summary"
              >
                Ringkasan Sementara Tahap 1
              </p>
              <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
                    Kategori Busana
                  </dt>
                  <dd className="mt-0.5 font-medium text-espresso">
                    {selectedCategory?.name ?? "Belum dipilih"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
                    Sumber Desain
                  </dt>
                  <dd className="mt-0.5 font-medium text-espresso">{summarySourceLabel}</dd>
                </div>
                <div>
                  <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
                    Desain / File Dipilih
                  </dt>
                  <dd className="mt-0.5 font-medium text-espresso">{summaryDesignLabel}</dd>
                </div>
              </dl>
            </section>

            {footerNavigation}
          </div>
        </div>
      )}
    </div>
  );
}
