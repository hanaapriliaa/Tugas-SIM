"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { buttonClass } from "@/components/ui/ButtonLink";
import { StatusMessage } from "@/components/ui/StatusMessage";
import { CloseIcon, UploadIcon } from "@/components/ui/icons";

export type AdminBannerItem = {
  id: string;
  imageKey: string;
  imageUrl: string;
  altText: string;
  linkPath: string | null;
  sortOrder: number;
  isActive: boolean;
  startAt: string | null;
  endAt: string | null;
};

type BannerFormSheetProps = {
  initialBanner: AdminBannerItem | null;
  onClose: () => void;
  onSaved: (message: string) => void;
};

const LINK_OPTIONS = [
  { label: "Tanpa link", value: "" },
  { label: "Pesan Sekarang (/orders)", value: "/orders" },
  { label: "Katalog (/catalog)", value: "/catalog" },
  { label: "Design Studio (/design-studio)", value: "/design-studio" },
  { label: "Measurement Studio (/measurement-studio)", value: "/measurement-studio" },
];

export function BannerFormSheet({
  initialBanner,
  onClose,
  onSaved,
}: BannerFormSheetProps) {
  const [imageKey, setImageKey] = useState(initialBanner?.imageKey ?? "");
  const [previewUrl, setPreviewUrl] = useState(initialBanner?.imageUrl ?? "");
  const [altText, setAltText] = useState(initialBanner?.altText ?? "");
  const [linkPath, setLinkPath] = useState(initialBanner?.linkPath ?? "");
  const [startAt, setStartAt] = useState(
    initialBanner?.startAt ? initialBanner.startAt.slice(0, 16) : ""
  );
  const [endAt, setEndAt] = useState(
    initialBanner?.endAt ? initialBanner.endAt.slice(0, 16) : ""
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError(null);
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/banners/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { imageKey?: string; error?: string };
      if (!res.ok || !data.imageKey) {
        setError(data.error ?? "Gagal mengunggah poster.");
        return;
      }
      setImageKey(data.imageKey);
      setPreviewUrl(URL.createObjectURL(file));
    } catch {
      setError("Gagal mengunggah poster ke server.");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!imageKey) {
      setError("Unggah gambar poster terlebih dahulu.");
      return;
    }
    if (!altText.trim()) {
      setError("Alt text poster wajib diisi.");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        imageKey,
        altText: altText.trim(),
        linkPath: linkPath || null,
        startAt: startAt ? new Date(startAt).toISOString() : null,
        endAt: endAt ? new Date(endAt).toISOString() : null,
      };

      const url = initialBanner
        ? `/api/admin/banners/${encodeURIComponent(initialBanner.id)}`
        : "/api/admin/banners";
      const method = initialBanner ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Gagal menyimpan banner.");
        return;
      }

      onSaved(initialBanner ? "Banner diperbarui." : "Banner ditambahkan.");
    } catch {
      setError("Gagal menyimpan banner ke server.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      aria-labelledby="banner-sheet-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-espresso/45 sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
    >
      <div
        className="max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border border-sand bg-ivory p-5 shadow-xl sm:max-w-lg sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-sand pb-3">
          <h3
            className="font-[family-name:var(--font-display)] text-lg font-semibold text-espresso"
            id="banner-sheet-title"
          >
            {initialBanner ? "Ubah Banner Poster" : "Tambah Banner Poster"}
          </h3>
          <button
            aria-label="Tutup form banner"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink hover:bg-cream"
            onClick={onClose}
            type="button"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
          {error ? <StatusMessage variant="error">{error}</StatusMessage> : null}

          <div>
            <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-rose bg-cream/60 px-4 py-3 text-sm font-medium text-espresso hover:bg-cream">
              <UploadIcon className="h-4 w-4 text-cocoa" />
              <span>{isUploading ? "Mengunggah..." : "Unggah poster"}</span>
              <input
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={isUploading}
                onChange={(e) => void handleFileChange(e)}
                type="file"
              />
            </label>
            <p className="mt-1.5 text-xs text-muted">
              Ukuran ideal 1800x600 px, maks 2 MB
            </p>
          </div>

          {previewUrl ? (
            <div className="overflow-hidden rounded-2xl border border-sand bg-cream">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt={altText || "Pratinjau poster"}
                className="aspect-[3/1] w-full object-cover"
                src={previewUrl}
              />
            </div>
          ) : null}

          <div>
            <label className="block text-xs font-semibold text-espresso" htmlFor="banner-alt">
              Alt Text
            </label>
            <input
              className="mt-1 w-full rounded-xl border border-sand bg-white px-3 py-2.5 text-sm text-ink"
              id="banner-alt"
              maxLength={120}
              onChange={(e) => setAltText(e.target.value)}
              placeholder="Contoh: Promo Jahit Kebaya Wisuda"
              required
              type="text"
              value={altText}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-espresso" htmlFor="banner-link">
              Tujuan Link
            </label>
            <select
              className="mt-1 w-full rounded-xl border border-sand bg-white px-3 py-2.5 text-sm text-ink"
              id="banner-link"
              onChange={(e) => setLinkPath(e.target.value)}
              value={linkPath}
            >
              {LINK_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-espresso" htmlFor="banner-start">
                Mulai Tayang (Opsional)
              </label>
              <input
                className="mt-1 w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs text-ink"
                id="banner-start"
                onChange={(e) => setStartAt(e.target.value)}
                type="datetime-local"
                value={startAt}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-espresso" htmlFor="banner-end">
                Selesai Tayang (Opsional)
              </label>
              <input
                className="mt-1 w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs text-ink"
                id="banner-end"
                onChange={(e) => setEndAt(e.target.value)}
                type="datetime-local"
                value={endAt}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              className={buttonClass("outline")}
              onClick={onClose}
              type="button"
            >
              Batal
            </button>
            <button
              className={buttonClass("solid")}
              disabled={isSaving || isUploading}
              type="submit"
            >
              {isSaving ? "Menyimpan..." : "Simpan Banner"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
