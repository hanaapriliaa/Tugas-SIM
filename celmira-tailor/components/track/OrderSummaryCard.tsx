"use client";

import { useState } from "react";
import { CollapsibleDetail } from "@/components/track/CollapsibleDetail";
import { ImageIcon, SlidersIcon } from "@/components/ui/icons";
import type { SubmittedOrder } from "@/lib/types/tailor";

type OrderSummaryCardProps = {
  order: SubmittedOrder;
};

export function OrderSummaryCard({ order }: OrderSummaryCardProps) {
  const [isOpen, setIsOpen] = useState(false);

  const firstImage = order.attachments.find(
    (att) => att.kind === "image" && (att.url || att.previewDataUrl)
  );
  const thumbSrc = firstImage?.url ?? firstImage?.previewDataUrl ?? null;

  const measurementLabel =
    order.measurements.mode === "profile"
      ? order.measurements.profileName || "Profil tersimpan"
      : order.measurements.mode === "sample_garment"
        ? "Baju contoh"
        : "Input manual";

  return (
    <CollapsibleDetail
      asBottomSheetOnMobile
      id={`order-summary-${order.id}`}
      isOpen={isOpen}
      onToggle={() => setIsOpen((prev) => !prev)}
      summary={
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-cocoa/15 bg-cream text-cocoa">
            {thumbSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                alt={order.designTitle}
                className="h-full w-full object-cover"
                src={thumbSrc}
              />
            ) : firstImage ? (
              <ImageIcon className="h-5 w-5" />
            ) : (
              <SlidersIcon className="h-5 w-5" />
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-espresso">
              {order.designModelName || order.designTitle}
            </p>
            <p className="truncate text-xs text-muted">
              {order.specifications.fabric} · {order.specifications.colorName}
            </p>
          </div>
        </div>
      }
      title="Detail Spesifikasi"
    >
      <dl className="grid gap-2.5 sm:grid-cols-2">
        <div className="flex items-center justify-between gap-2 border-b border-cocoa/8 pb-2 sm:block sm:border-b-0 sm:pb-0">
          <dt className="text-muted">Kategori</dt>
          <dd className="font-medium text-espresso">{order.categoryName}</dd>
        </div>
        <div className="flex items-center justify-between gap-2 border-b border-cocoa/8 pb-2 sm:block sm:border-b-0 sm:pb-0">
          <dt className="text-muted">Bahan &amp; Warna</dt>
          <dd className="font-medium text-espresso">
            {order.specifications.fabric} · {order.specifications.colorName}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2 border-b border-cocoa/8 pb-2 sm:block sm:border-b-0 sm:pb-0">
          <dt className="text-muted">Lengan &amp; Kerah</dt>
          <dd className="font-medium text-espresso">
            {order.specifications.sleeveStyle} · {order.specifications.collarStyle}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2 border-b border-cocoa/8 pb-2 sm:block sm:border-b-0 sm:pb-0">
          <dt className="text-muted">Panjang Busana</dt>
          <dd className="font-medium text-espresso">{order.specifications.lengthOption}</dd>
        </div>
        <div className="flex items-center justify-between gap-2 sm:block">
          <dt className="text-muted">Metode Ukuran</dt>
          <dd className="font-medium text-espresso">{measurementLabel}</dd>
        </div>
      </dl>
    </CollapsibleDetail>
  );
}
