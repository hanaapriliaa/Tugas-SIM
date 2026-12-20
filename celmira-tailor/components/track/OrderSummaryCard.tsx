"use client";

import { useState } from "react";
import { CollapsibleDetail } from "@/components/track/CollapsibleDetail";
import { OrderShippingInfo } from "@/components/track/OrderShippingInfo";
import { ImageIcon, SlidersIcon } from "@/components/ui/icons";
import { getMeasurementTemplateById } from "@/lib/measurement-studio";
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

  const recipientOrCustomerName =
    order.delivery.recipientName?.trim() || order.customer.fullName;

  const measurementLabel =
    order.measurements.mode === "profile"
      ? order.measurements.profileName || "Profil tersimpan"
      : order.measurements.mode === "sample_garment"
        ? "Baju contoh"
        : "Input manual";

  const measurementEntries = (
    [
      ["Lingkar badan", order.measurements.values.bust],
      ["Lingkar pinggang", order.measurements.values.waist],
      ["Lingkar panggul", order.measurements.values.hip],
      ["Lebar bahu", order.measurements.values.shoulderWidth],
      ["Panjang lengan", order.measurements.values.sleeveLength],
      ["Panjang busana", order.measurements.values.garmentLength],
      ["Lingkar leher", order.measurements.values.neckCircumference],
      ...(order.measurements.templateId && order.measurements.extraValues
        ? getMeasurementTemplateById(order.measurements.templateId)
            .fields.filter((f) => f.storageTarget === "extra")
            .map((f): [string, string] => [
              f.shortLabel,
              order.measurements.extraValues?.[f.key] ?? "",
            ])
        : []),
    ] as Array<[string, string]>
  ).filter(([, val]) => val.trim().length > 0);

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
              {order.categoryName} a.n. {recipientOrCustomerName}
            </p>
            <p className="truncate text-xs text-muted">
              {order.specifications.fabric} · {order.specifications.colorName}
            </p>
          </div>
        </div>
      }
      title="Pesanan Kamu"
    >
      <div className="space-y-5">
        {/* a. Detail Model */}
        <div>
          <h4 className="mb-2 text-xs font-semibold text-espresso">Detail Model</h4>
          <dl className="grid gap-2 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-2 border-b border-cocoa/8 pb-1.5 sm:block sm:border-b-0 sm:pb-0">
              <dt className="text-muted">Model</dt>
              <dd className="font-medium text-espresso">
                {order.designModelName || order.designTitle}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-cocoa/8 pb-1.5 sm:block sm:border-b-0 sm:pb-0">
              <dt className="text-muted">Bahan &amp; Warna</dt>
              <dd className="font-medium text-espresso">
                {order.specifications.fabric} · {order.specifications.colorName}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-cocoa/8 pb-1.5 sm:block sm:border-b-0 sm:pb-0">
              <dt className="text-muted">Lengan &amp; Kerah</dt>
              <dd className="font-medium text-espresso">
                {order.specifications.sleeveStyle} · {order.specifications.collarStyle}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-cocoa/8 pb-1.5 sm:block sm:border-b-0 sm:pb-0">
              <dt className="text-muted">Panjang Busana</dt>
              <dd className="font-medium text-espresso">
                {order.specifications.lengthOption}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 sm:block">
              <dt className="text-muted">Metode Ukuran</dt>
              <dd className="font-medium text-espresso">{measurementLabel}</dd>
            </div>
          </dl>
        </div>

        {/* b. Ukuran */}
        <div className="border-t border-cocoa/10 pt-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-semibold text-espresso">Ukuran</h4>
            {order.measurements.templateId ? (
              <span className="text-[0.6875rem] text-muted">
                {getMeasurementTemplateById(order.measurements.templateId).shortLabel}
              </span>
            ) : null}
          </div>

          {order.measurements.mode === "sample_garment" ? (
            <p className="text-espresso">
              {order.measurements.sampleGarmentNote || "Replikasi baju contoh."}
            </p>
          ) : (
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {measurementEntries.map(([label, val]) => (
                <div
                  className="rounded-xl border border-cocoa/10 bg-cream/40 px-2.5 py-2"
                  key={label}
                >
                  <dt className="text-[0.6875rem] text-muted">{label}</dt>
                  <dd className="mt-0.5 font-semibold text-espresso">{val} cm</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="mt-2 text-[0.6875rem] text-muted">
            Ukuran tidak dapat diubah
          </p>
        </div>

        {/* c. Pengiriman */}
        <div className="border-t border-cocoa/10 pt-4" id="shipping-panel">
          <OrderShippingInfo order={order} />
        </div>

        {/* d. Referensi desain (hanya tampil jika ada file) */}
        {order.attachments.length > 0 ? (
          <div className="border-t border-cocoa/10 pt-4">
            <h4 className="mb-2 text-xs font-semibold text-espresso">
              Referensi Desain ({order.attachments.length})
            </h4>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {order.attachments.map((att) => {
                const src = att.url ?? att.previewDataUrl;
                return (
                  <a
                    className="flex items-center gap-2 rounded-xl border border-cocoa/15 bg-cream/40 p-2 text-espresso transition-colors hover:border-espresso"
                    href={src || "#"}
                    key={att.id}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {att.kind === "image" && src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        alt={att.name}
                        className="h-10 w-10 shrink-0 rounded-lg object-cover"
                        src={src}
                      />
                    ) : null}
                    <span className="min-w-0 truncate font-medium">{att.name}</span>
                  </a>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </CollapsibleDetail>
  );
}
