"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Scissors,
  ShoppingBag,
} from "lucide-react";
import { StatusBadge } from "@/components/track/StatusBadge";
import { ORDER_STATUS_META, formatDateOnlyId } from "@/lib/order-tracking";
import { fetchAdminOrdersApi } from "@/lib/orders-client";
import type { OrderStatus, SubmittedOrder } from "@/lib/types/tailor";

type ActivityPeriod = "day" | "week" | "month" | "year";

const STATUS_COLORS: Record<OrderStatus, string> = {
  menunggu_penawaran: "#6f4e37",
  penawaran_dikirim: "#4b6482",
  penawaran_ditolak: "#b91c1c",
  menunggu_dp: "#b45309",
  menunggu_verifikasi_dp: "#0369a1",
  perlu_tinjauan_admin: "#c2410c",
  dalam_produksi: "#2563eb",
  selesai_jahit_menunggu_pelunasan: "#d97706",
  menunggu_verifikasi_pelunasan: "#0284c7",
  siap_diambil_atau_dikirim: "#15803d",
  dalam_pengiriman: "#0d9488",
  selesai: "#166534",
  dibatalkan: "#991b1b",
};

function getStatusPriority(status: OrderStatus): number {
  // 1. Disetujui & siap diproses
  if (status === "menunggu_dp" || status === "menunggu_verifikasi_dp") return 1;
  // 2. Sedang diproses
  if (
    status === "dalam_produksi" ||
    status === "selesai_jahit_menunggu_pelunasan" ||
    status === "menunggu_verifikasi_pelunasan" ||
    status === "siap_diambil_atau_dikirim" ||
    status === "dalam_pengiriman"
  ) {
    return 2;
  }
  // 3. Menunggu konfirmasi / keputusan
  if (
    status === "menunggu_penawaran" ||
    status === "penawaran_dikirim" ||
    status === "penawaran_ditolak" ||
    status === "perlu_tinjauan_admin"
  ) {
    return 3;
  }
  // 4. Selesai & dibatalkan
  return 4;
}

function isWaitingConfirmation(status: OrderStatus): boolean {
  return (
    status === "menunggu_penawaran" ||
    status === "penawaran_dikirim" ||
    status === "penawaran_ditolak" ||
    status === "perlu_tinjauan_admin"
  );
}

function isInProgress(status: OrderStatus): boolean {
  return (
    status === "menunggu_dp" ||
    status === "menunggu_verifikasi_dp" ||
    status === "dalam_produksi" ||
    status === "selesai_jahit_menunggu_pelunasan" ||
    status === "menunggu_verifikasi_pelunasan" ||
    status === "siap_diambil_atau_dikirim" ||
    status === "dalam_pengiriman"
  );
}

export function AdminDashboardOverview() {
  const [orders, setOrders] = useState<SubmittedOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<OrderStatus | "all">("all");
  const [activityPeriod, setActivityPeriod] = useState<ActivityPeriod>("week");

  useEffect(() => {
    let active = true;
    void fetchAdminOrdersApi()
      .then((res) => {
        if (!active) return;
        setOrders(res.orders);
      })
      .catch(() => {
        if (!active) return;
        setOrders([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const summary = useMemo(() => {
    const total = orders.length;
    const waiting = orders.filter((o) => isWaitingConfirmation(o.status)).length;
    const processing = orders.filter((o) => isInProgress(o.status)).length;
    const completed = orders.filter((o) => o.status === "selesai").length;
    return { total, waiting, processing, completed };
  }, [orders]);

  const statusBreakdown = useMemo(() => {
    const map = new Map<OrderStatus, number>();
    for (const order of orders) {
      map.set(order.status, (map.get(order.status) ?? 0) + 1);
    }
    return (Object.keys(ORDER_STATUS_META) as OrderStatus[])
      .map((status) => ({
        status,
        label: ORDER_STATUS_META[status].label,
        count: map.get(status) ?? 0,
        color: STATUS_COLORS[status],
      }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [orders]);

  const maxStatusCount = useMemo(
    () => Math.max(1, ...statusBreakdown.map((item) => item.count)),
    [statusBreakdown],
  );

  const donutSegments = useMemo(() => {
    const total = orders.length;
    if (total === 0) return [];
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    return statusBreakdown.map((item) => {
      const fraction = item.count / total;
      const length = fraction * circumference;
      const seg = {
        ...item,
        percentage: Math.round(fraction * 100),
        dasharray: `${length} ${circumference - length}`,
        dashoffset: -offset,
      };
      offset += length;
      return seg;
    });
  }, [orders.length, statusBreakdown]);

  const activityBuckets = useMemo(() => {
    const now = new Date();
    const buckets: {
      key: string;
      label: string;
      incoming: number;
      approved: number;
      inProgress: number;
      completed: number;
    }[] = [];

    if (activityPeriod === "day") {
      // 6 four-hour slots in today
      const slots = ["00-04", "04-08", "08-12", "12-16", "16-20", "20-24"];
      const startOfDay = new Date(now);
      startOfDay.setHours(0, 0, 0, 0);
      for (let i = 0; i < slots.length; i++) {
        buckets.push({
          key: `h-${i}`,
          label: slots[i],
          incoming: 0,
          approved: 0,
          inProgress: 0,
          completed: 0,
        });
      }
      for (const order of orders) {
        const d = new Date(order.createdAt);
        if (d >= startOfDay) {
          const idx = Math.min(5, Math.floor(d.getHours() / 4));
          buckets[idx].incoming += 1;
          if (order.status === "menunggu_dp" || order.status === "menunggu_verifikasi_dp") {
            buckets[idx].approved += 1;
          } else if (isInProgress(order.status)) {
            buckets[idx].inProgress += 1;
          } else if (order.status === "selesai") {
            buckets[idx].completed += 1;
          }
        }
      }
    } else if (activityPeriod === "week") {
      // Last 7 days
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString("id-ID", { weekday: "short", day: "numeric" });
        buckets.push({ key, label, incoming: 0, approved: 0, inProgress: 0, completed: 0 });
      }
      for (const order of orders) {
        const key = new Date(order.createdAt).toISOString().slice(0, 10);
        const target = buckets.find((b) => b.key === key);
        if (target) {
          target.incoming += 1;
          if (order.status === "menunggu_dp" || order.status === "menunggu_verifikasi_dp") {
            target.approved += 1;
          } else if (isInProgress(order.status)) {
            target.inProgress += 1;
          } else if (order.status === "selesai") {
            target.completed += 1;
          }
        }
      }
    } else if (activityPeriod === "month") {
      // 4 weeks of current month
      for (let w = 1; w <= 4; w++) {
        buckets.push({
          key: `w-${w}`,
          label: `Minggu ${w}`,
          incoming: 0,
          approved: 0,
          inProgress: 0,
          completed: 0,
        });
      }
      for (const order of orders) {
        const d = new Date(order.createdAt);
        if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) {
          const wIdx = Math.min(3, Math.floor((d.getDate() - 1) / 7));
          buckets[wIdx].incoming += 1;
          if (order.status === "menunggu_dp" || order.status === "menunggu_verifikasi_dp") {
            buckets[wIdx].approved += 1;
          } else if (isInProgress(order.status)) {
            buckets[wIdx].inProgress += 1;
          } else if (order.status === "selesai") {
            buckets[wIdx].completed += 1;
          }
        }
      }
    } else {
      // Last 6 months (use local year-month to avoid UTC shift in UTC+7)
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        const label = d.toLocaleDateString("id-ID", { month: "short" });
        buckets.push({ key, label, incoming: 0, approved: 0, inProgress: 0, completed: 0 });
      }
      for (const order of orders) {
        const orderDate = new Date(order.createdAt);
        const key = `${orderDate.getFullYear()}-${String(orderDate.getMonth() + 1).padStart(2, "0")}`;
        const target = buckets.find((b) => b.key === key);
        if (target) {
          target.incoming += 1;
          if (order.status === "menunggu_dp" || order.status === "menunggu_verifikasi_dp") {
            target.approved += 1;
          } else if (isInProgress(order.status)) {
            target.inProgress += 1;
          } else if (order.status === "selesai") {
            target.completed += 1;
          }
        }
      }
    }
    return buckets;
  }, [activityPeriod, orders]);

  const maxActivityCount = useMemo(
    () => Math.max(1, ...activityBuckets.map((b) => b.incoming)),
    [activityBuckets],
  );

  const previewOrders = useMemo(() => {
    return orders
      .filter((o) => (selectedStatusFilter === "all" ? true : o.status === selectedStatusFilter))
      .sort((a, b) => {
        const pDiff = getStatusPriority(a.status) - getStatusPriority(b.status);
        if (pDiff !== 0) return pDiff;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      })
      .slice(0, 6);
  }, [orders, selectedStatusFilter]);

  return (
    <div className="space-y-6">
      {/* 1. Judul Dashboard & Sapaan Singkat */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-2xl text-espresso">
            Selamat Datang, Admin Celmira
          </h2>
          <p className="mt-1 text-sm text-muted">
            Pantau rekapitulasi pesanan, perkembangan aktivitas usaha, dan antrean prioritas produksi.
          </p>
        </div>
        {selectedStatusFilter !== "all" ? (
          <button
            className="rounded-full border border-red-800/25 bg-red-50 px-3.5 py-1.5 text-xs font-medium text-red-900 hover:bg-red-100"
            onClick={() => setSelectedStatusFilter("all")}
            type="button"
          >
            Reset Filter: {ORDER_STATUS_META[selectedStatusFilter].label}
          </button>
        ) : null}
      </div>

      {/* 2. Rekapitulasi Pesanan (Kartu Ringkasan + Donut & Bar Chart) */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Pesanan", value: summary.total, icon: ShoppingBag },
          { label: "Menunggu Konfirmasi", value: summary.waiting, icon: Clock },
          { label: "Sedang Diproses", value: summary.processing, icon: Scissors },
          { label: "Pesanan Selesai", value: summary.completed, icon: CheckCircle2 },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              className="rounded-[1.25rem] border border-cocoa/14 bg-ivory p-5 shadow-xs"
              key={card.label}
            >
              <div className="flex items-center justify-between">
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cocoa">
                  {card.label}
                </p>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream text-cocoa">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 font-[family-name:var(--font-display)] text-2xl text-espresso">
                {loading ? "—" : card.value}
              </p>
            </div>
          );
        })}
      </section>

      <section className="grid gap-6 lg:grid-cols-12">
        {/* Donut Chart */}
        <div className="rounded-[1.5rem] border border-cocoa/14 bg-ivory p-5 sm:p-6 lg:col-span-5">
          <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
            Proporsi Status Pesanan
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            Klik status pada diagram untuk memfilter tabel pesanan di bawah.
          </p>

          {orders.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-xs text-muted">
              {loading ? "Memuat data pesanan..." : "Belum ada data pesanan."}
            </div>
          ) : (
            <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
              <div className="relative h-36 w-36 shrink-0">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 140 140">
                  <circle cx="70" cy="70" fill="transparent" r="52" stroke="#f3ece4" strokeWidth="18" />
                  {donutSegments.map((seg) => (
                    <circle
                      className="cursor-pointer transition-opacity hover:opacity-80"
                      cx="70"
                      cy="70"
                      fill="transparent"
                      key={seg.status}
                      onClick={() =>
                        setSelectedStatusFilter(
                          selectedStatusFilter === seg.status ? "all" : seg.status,
                        )
                      }
                      r="52"
                      stroke={seg.color}
                      strokeDasharray={seg.dasharray}
                      strokeDashoffset={seg.dashoffset}
                      strokeWidth={selectedStatusFilter === seg.status ? "21" : "18"}
                    >
                      <title>{`${seg.label}: ${seg.count} (${seg.percentage}%)`}</title>
                    </circle>
                  ))}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-[family-name:var(--font-display)] text-2xl text-espresso">
                    {orders.length}
                  </span>
                  <span className="text-[0.625rem] uppercase tracking-[0.12em] text-muted">
                    Total
                  </span>
                </div>
              </div>

              <div className="w-full min-w-0 flex-1 space-y-1.5">
                {donutSegments.map((seg) => {
                  const active = selectedStatusFilter === seg.status;
                  return (
                    <button
                      className={`flex w-full min-w-0 items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-xs transition-colors ${
                        active ? "bg-cocoa/12 font-semibold text-espresso" : "hover:bg-cream/60"
                      }`}
                      key={seg.status}
                      onClick={() => setSelectedStatusFilter(active ? "all" : seg.status)}
                      type="button"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: seg.color }}
                        />
                        <span className="truncate">{seg.label}</span>
                      </span>
                      <span className="shrink-0 whitespace-nowrap font-medium text-espresso">
                        {seg.count} ({seg.percentage}%)
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bar Chart */}
        <div className="rounded-[1.5rem] border border-cocoa/14 bg-ivory p-5 sm:p-6 lg:col-span-7">
          <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
            Jumlah Pesanan per Kategori Status
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            Klik batang status untuk menyaring preview tabel pesanan.
          </p>

          {statusBreakdown.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-xs text-muted">
              {loading ? "Memuat data..." : "Belum ada data status pesanan."}
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {statusBreakdown.map((item) => {
                const widthPercent = Math.max(8, Math.round((item.count / maxStatusCount) * 100));
                const active = selectedStatusFilter === item.status;
                return (
                  <button
                    className={`block w-full rounded-lg p-1.5 text-left transition-colors ${
                      active ? "bg-cocoa/10 ring-1 ring-cocoa/35" : "hover:bg-cream/60"
                    }`}
                    key={item.status}
                    onClick={() => setSelectedStatusFilter(active ? "all" : item.status)}
                    title={`${item.label}: ${item.count} pesanan`}
                    type="button"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-espresso">{item.label}</span>
                      <span className="ml-2 shrink-0 font-semibold text-cocoa">{item.count}</span>
                    </div>
                    <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-cream">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${widthPercent}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 3. Overview Aktivitas dengan Filter Hari, Minggu, Bulan, Tahun */}
      <section className="rounded-[1.5rem] border border-cocoa/14 bg-ivory p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
              Overview Aktivitas
            </h3>
            <p className="text-xs text-muted">
              Perkembangan pesanan masuk, disetujui, dikerjakan, dan selesai berdasarkan periode.
            </p>
          </div>
          <div className="flex rounded-full border border-cocoa/20 bg-cream/60 p-1 text-xs">
            {(
              [
                { id: "day", label: "Hari" },
                { id: "week", label: "Minggu" },
                { id: "month", label: "Bulan" },
                { id: "year", label: "Tahun" },
              ] as const
            ).map((p) => (
              <button
                className={`rounded-full px-3.5 py-1 font-medium transition-colors ${
                  activityPeriod === p.id
                    ? "bg-espresso text-ivory"
                    : "text-muted hover:text-espresso"
                }`}
                key={p.id}
                onClick={() => setActivityPeriod(p.id)}
                type="button"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {activityBuckets.every((b) => b.incoming === 0) ? (
          <div className="mt-6 flex h-48 items-center justify-center rounded-xl border border-dashed border-cocoa/18 bg-cream/25 text-xs text-muted">
            {loading ? "Memuat aktivitas pesanan..." : "Belum ada aktivitas pesanan pada periode ini."}
          </div>
        ) : (
          <div className="mt-6 flex h-48 items-end justify-between gap-3 border-b border-cocoa/15 pb-3">
            {activityBuckets.map((bucket) => {
              const heightPct =
                bucket.incoming === 0
                  ? 0
                  : Math.max(10, Math.round((bucket.incoming / maxActivityCount) * 100));
              return (
                <div
                  className="flex flex-1 flex-col items-center justify-end gap-1.5"
                  key={bucket.key}
                  title={`${bucket.label} — Masuk: ${bucket.incoming}, Disetujui: ${bucket.approved}, Dikerjakan: ${bucket.inProgress}, Selesai: ${bucket.completed}`}
                >
                  <span className="text-xs font-semibold text-espresso">{bucket.incoming}</span>
                  <div className="flex h-32 w-full items-end justify-center">
                    {heightPct > 0 ? (
                      <div
                        className="w-full max-w-[2.5rem] rounded-t-xl bg-cocoa/85 transition-all duration-300 hover:bg-espresso"
                        style={{ height: `${heightPct}%` }}
                      />
                    ) : (
                      <div className="h-0.5 w-full max-w-[2.5rem] rounded-full bg-cocoa/15" />
                    )}
                  </div>
                  <span className="truncate text-[0.6875rem] text-muted">{bucket.label}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Preview Tabel Pesanan (Diurutkan Berdasarkan Prioritas Pemrosesan) */}
      <section className="rounded-[1.5rem] border border-cocoa/14 bg-ivory p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
              Preview Tabel Pesanan
            </h3>
            <p className="text-xs text-muted">
              Diurutkan dari pesanan siap diproses, sedang diproses, menunggu konfirmasi, hingga selesai.
            </p>
          </div>
          <Link
            className="inline-flex items-center gap-1.5 rounded-full border border-cocoa/25 px-3.5 py-1.5 text-xs font-medium text-espresso transition-colors hover:border-espresso"
            href="/admin/pesanan"
          >
            Lihat Semua Pesanan
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-cocoa/12 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cocoa">
                <th className="py-3 pr-4">Kode Pesanan</th>
                <th className="py-3 pr-4">Nama Pelanggan</th>
                <th className="py-3 pr-4">Jenis Busana</th>
                <th className="py-3 pr-4">Tanggal Pesanan</th>
                <th className="py-3 pr-4">Status Pesanan</th>
                <th className="py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cocoa/10">
              {previewOrders.length === 0 ? (
                <tr>
                  <td className="py-6 text-center text-xs text-muted" colSpan={6}>
                    {loading ? "Memuat daftar pesanan..." : "Tidak ada pesanan pada filter ini."}
                  </td>
                </tr>
              ) : (
                previewOrders.map((order) => {
                  const statusMeta = ORDER_STATUS_META[order.status];
                  return (
                    <tr className="hover:bg-cream/35" key={order.id}>
                      <td className="py-3.5 pr-4 font-semibold text-espresso">
                        {order.orderCode || order.id}
                      </td>
                      <td className="py-3.5 pr-4 text-espresso">{order.customer.fullName}</td>
                      <td className="py-3.5 pr-4 text-muted">{order.categoryName || "-"}</td>
                      <td className="py-3.5 pr-4 text-muted">
                        {formatDateOnlyId(order.createdAt)}
                      </td>
                      <td className="py-3.5 pr-4">
                        <StatusBadge label={statusMeta.label} tone={statusMeta.tone} />
                      </td>
                      <td className="py-3.5 text-right">
                        <Link
                          className="inline-flex items-center gap-1 rounded-full border border-cocoa/25 px-3 py-1 text-xs font-medium text-espresso transition-colors hover:border-espresso"
                          href={`/admin/pesanan?order=${encodeURIComponent(order.id)}`}
                        >
                          Detail
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
