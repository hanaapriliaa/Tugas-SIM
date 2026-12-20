import { TruckIcon } from "@/components/ui/icons";
import { shouldShowShippingInfo } from "@/lib/order-status-presentation";
import { site } from "@/lib/site";
import type { SubmittedOrder } from "@/lib/types/tailor";

type OrderShippingInfoProps = {
  order: SubmittedOrder;
};

/**
 * Ringkasan pengiriman/pengambilan untuk pelanggan. Data kurir dan resi
 * hanya diisi admin; tidak ada integrasi kurir atau nomor pelacakan palsu.
 */
export function OrderShippingInfo({ order }: OrderShippingInfoProps) {
  const shouldShow = shouldShowShippingInfo(order);

  if (!shouldShow) return null;

  return (
    <section
      className="scroll-mt-24 rounded-[1.75rem] border border-cocoa/14 bg-ivory p-6 focus:outline-none sm:p-7"
      id="shipping-panel"
      tabIndex={-1}
    >
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-cocoa">
        <TruckIcon className="h-4 w-4" />
        <span>
          {order.delivery.method === "shipping"
            ? "Informasi Pengiriman"
            : "Informasi Pengambilan di Butik"}
        </span>
      </div>

      {order.delivery.method === "shipping" ? (
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
              Jasa Pengiriman
            </dt>
            <dd className="mt-0.5 font-medium text-espresso">
              {order.courierName || "Menunggu input admin"}
            </dd>
          </div>
          <div>
            <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
              Nomor Resi
            </dt>
            <dd className="mt-0.5 font-mono text-sm font-medium text-espresso">
              {order.trackingNumber || "Belum tersedia"}
            </dd>
          </div>
          <div>
            <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
              Alamat Tujuan
            </dt>
            <dd className="mt-0.5 text-xs leading-relaxed text-espresso">
              {order.delivery.addressLine}, {order.delivery.city}
              {order.delivery.postalCode ? ` ${order.delivery.postalCode}` : ""}
            </dd>
          </div>
        </dl>
      ) : (
        <div className="mt-3 space-y-1 text-xs leading-relaxed text-espresso">
          <p className="font-medium">{site.location.address.join(", ")}</p>
          {order.pickupReadyNote ? (
            <p className="text-muted">Catatan admin: {order.pickupReadyNote}</p>
          ) : null}
        </div>
      )}
    </section>
  );
}
