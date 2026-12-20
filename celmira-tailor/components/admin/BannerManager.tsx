"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BannerFormSheet,
  type AdminBannerItem,
} from "@/components/admin/BannerFormSheet";
import { buttonClass } from "@/components/ui/ButtonLink";
import { StatusMessage } from "@/components/ui/StatusMessage";
import { PlusIcon, TrashIcon } from "@/components/ui/icons";

function resolveBannerStatusBadge(banner: AdminBannerItem): {
  label: string;
  classes: string;
} {
  if (!banner.isActive) {
    return {
      label: "Nonaktif",
      classes: "border-sand bg-cream text-muted",
    };
  }
  const nowIso = new Date().toISOString();
  if (banner.startAt && banner.startAt > nowIso) {
    return {
      label: "Terjadwal",
      classes: "border-status-info-border bg-status-info-bg text-status-info-text",
    };
  }
  if (banner.endAt && banner.endAt < nowIso) {
    return {
      label: "Berakhir",
      classes: "border-sand bg-cream text-muted",
    };
  }
  return {
    label: "Aktif",
    classes: "border-status-success-border bg-status-success-bg text-status-success-text",
  };
}

export function BannerManager() {
  const [banners, setBanners] = useState<AdminBannerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editingBanner, setEditingBanner] = useState<AdminBannerItem | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const loadBanners = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/banners");
      const data = (await res.json()) as { banners?: AdminBannerItem[]; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Gagal memuat banner.");
        return;
      }
      setBanners(data.banners ?? []);
      setError(null);
    } catch {
      if (process.env.NODE_ENV === "development") {
        setBanners([]);
        setError(null);
      } else {
        setError("Gagal memuat daftar banner.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBanners();
  }, [loadBanners]);

  async function handleToggleActive(banner: AdminBannerItem) {
    const res = await fetch(`/api/admin/banners/${encodeURIComponent(banner.id)}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ isActive: !banner.isActive }),
    });
    if (res.ok) {
      setToast(banner.isActive ? "Banner dinonaktifkan." : "Banner diaktifkan.");
      await loadBanners();
    }
  }

  async function handleDelete(banner: AdminBannerItem) {
    if (!window.confirm(`Hapus banner "${banner.altText}"?`)) return;
    const res = await fetch(`/api/admin/banners/${encodeURIComponent(banner.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setToast("Banner dihapus.");
      await loadBanners();
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= banners.length) return;
    const next = [...banners];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    setBanners(next);

    const res = await fetch("/api/admin/banners/reorder", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderedIds: next.map((b) => b.id) }),
    });
    if (res.ok) {
      setToast("Urutan banner disimpan.");
    }
  }

  return (
    <section className="mt-10 border-t border-sand pt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-espresso">
            Banner Poster
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Maksimal 8 poster tampil di bagian atas beranda customer.
          </p>
        </div>

        <button
          className={buttonClass("solid")}
          disabled={banners.length >= 8}
          onClick={() => {
            setEditingBanner(null);
            setIsFormOpen(true);
          }}
          type="button"
        >
          <PlusIcon className="h-4 w-4" />
          Tambah Banner
        </button>
      </div>

      {toast ? (
        <div className="mt-4">
          <StatusMessage variant="success">{toast}</StatusMessage>
        </div>
      ) : null}

      {error ? (
        <div className="mt-4">
          <StatusMessage variant="error">{error}</StatusMessage>
        </div>
      ) : null}

      {loading ? (
        <div className="mt-4 h-24 animate-pulse rounded-2xl bg-cream" />
      ) : banners.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-sand bg-cream/50 px-4 py-4 text-xs text-muted">
          Belum ada banner poster.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {banners.map((banner, idx) => {
            const badge = resolveBannerStatusBadge(banner);
            return (
              <div
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sand bg-white p-3.5 shadow-xs"
                key={banner.id}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt={banner.altText}
                    className="h-14 w-28 shrink-0 rounded-xl border border-sand object-cover"
                    src={banner.imageUrl}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-espresso">
                        {banner.altText}
                      </p>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[0.6875rem] font-semibold ${badge.classes}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {banner.linkPath || "Tanpa link"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    aria-label="Geser ke atas"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-sand text-xs font-semibold text-ink hover:bg-cream disabled:opacity-40"
                    disabled={idx === 0}
                    onClick={() => void handleMove(idx, -1)}
                    type="button"
                  >
                    ↑
                  </button>
                  <button
                    aria-label="Geser ke bawah"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-sand text-xs font-semibold text-ink hover:bg-cream disabled:opacity-40"
                    disabled={idx === banners.length - 1}
                    onClick={() => void handleMove(idx, 1)}
                    type="button"
                  >
                    ↓
                  </button>
                  <button
                    className="min-h-[40px] rounded-lg border border-sand px-3 text-xs font-medium text-ink hover:bg-cream"
                    onClick={() => void handleToggleActive(banner)}
                    type="button"
                  >
                    {banner.isActive ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                  <button
                    className="min-h-[40px] rounded-lg border border-sand px-3 text-xs font-medium text-ink hover:bg-cream"
                    onClick={() => {
                      setEditingBanner(banner);
                      setIsFormOpen(true);
                    }}
                    type="button"
                  >
                    Edit
                  </button>
                  <button
                    aria-label={`Hapus banner ${banner.altText}`}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-status-error-border text-status-error-text hover:bg-status-error-bg"
                    onClick={() => void handleDelete(banner)}
                    type="button"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isFormOpen ? (
        <BannerFormSheet
          initialBanner={editingBanner}
          onClose={() => setIsFormOpen(false)}
          onSaved={(msg) => {
            setIsFormOpen(false);
            setToast(msg);
            void loadBanners();
          }}
        />
      ) : null}
    </section>
  );
}
