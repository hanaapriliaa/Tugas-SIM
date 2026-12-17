"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { SIMULATED_ADMIN_ORDERS } from "@/lib/admin-order-simulation";
import { getCategoryById } from "@/lib/booking-options";
import { fetchAdminOrdersApi } from "@/lib/orders-client";
import { ORDER_STATUS_META, formatDateOnlyId } from "@/lib/order-tracking";
import {
  CUSTOMER_JOURNEY_STAGES,
  getCustomerJourneyStageDefinition,
} from "@/lib/order-journey";
import type { SubmittedOrder } from "@/lib/types/tailor";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

const TONE_BADGE_CLASS: Record<string, string> = {
  neutral: "bg-cocoa/15 text-espresso border-cocoa/25",
  info: "bg-sky-100 text-sky-900 border-sky-300",
  warning: "bg-amber-100 text-amber-900 border-amber-300",
  success: "bg-emerald-100 text-emerald-900 border-emerald-300",
  danger: "bg-rose-100 text-rose-900 border-rose-300",
};

const TONE_BAR_CLASS: Record<string, string> = {
  neutral: "bg-cocoa text-ivory",
  info: "bg-sky-700 text-white",
  warning: "bg-amber-600 text-white",
  success: "bg-emerald-700 text-white",
  danger: "bg-rose-700 text-white",
};

function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function diffDaysInclusive(startYmd: string, endYmd: string): number {
  const s = new Date(`${startYmd}T00:00:00`);
  const e = new Date(`${endYmd}T00:00:00`);
  const diff = Math.round((e.getTime() - s.getTime()) / 86_400_000) + 1;
  return Math.max(1, diff);
}

export function AdminOrderCalendarWorkspace() {
  const today = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0-indexed
  const [selectedDate, setSelectedDate] = useState<string>(toYmd(today));
  const [isDateModalOpen, setIsDateModalOpen] = useState(false);

  useEffect(() => {
    if (!isDateModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsDateModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDateModalOpen]);

  const [orders, setOrders] = useState<SubmittedOrder[]>([]);
  const [isSimulated, setIsSimulated] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("semua");
  const [categoryFilter, setCategoryFilter] = useState<string>("semua");
  const [rangeStart, setRangeStart] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await fetchAdminOrdersApi();
        if (active) {
          setOrders(data.orders);
          setIsSimulated(false);
        }
      } catch {
        if (active && process.env.NODE_ENV === "development") {
          setOrders(SIMULATED_ADMIN_ORDERS);
          setIsSimulated(true);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const scheduledOrders = useMemo(() => {
    return orders
      .map((o) => {
        const startDate = o.createdAt.slice(0, 10);
        const endDate = (o.estimatedCompletionDate || o.targetDate || startDate).slice(0, 10);
        const normalizedEnd = endDate >= startDate ? endDate : startDate;
        return {
          order: o,
          startDate,
          endDate: normalizedEnd,
          durationDays: diffDaysInclusive(startDate, normalizedEnd),
          categoryName: getCategoryById(o.categoryId)?.name ?? o.categoryId,
          statusMeta: ORDER_STATUS_META[o.status] ?? {
            label: o.status,
            description: "",
            tone: "neutral",
          },
        };
      })
      .filter((item) => {
        const q = searchQuery.trim().toLowerCase();
        const matchesSearch =
          !q ||
          item.order.id.toLowerCase().includes(q) ||
          item.order.customer.fullName.toLowerCase().includes(q);
        const isCancelled =
          item.order.status === "rejected" || item.order.status === "cancelled";
        const matchesStatus =
          statusFilter === "semua"
            ? true
            : statusFilter === "dibatalkan"
              ? isCancelled
              : !isCancelled &&
                getCustomerJourneyStageDefinition(
                  item.order.status,
                  item.order.productionStage
                )?.key === statusFilter;
        const matchesCategory =
          categoryFilter === "semua" || item.order.categoryId === categoryFilter;
        const matchesRange =
          !rangeStart || (item.startDate <= rangeStart && item.endDate >= rangeStart);
        return matchesSearch && matchesStatus && matchesCategory && matchesRange;
      })
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [orders, searchQuery, statusFilter, categoryFilter, rangeStart]);

  // Build Monday-Sunday calendar grid for viewYear / viewMonth
  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const lastOfMonth = new Date(viewYear, viewMonth + 1, 0);
    // JS getDay(): 0=Sun..6=Sat -> Mon=0..Sun=6
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const totalCells = Math.ceil((startOffset + lastOfMonth.getDate()) / 7) * 7;

    const cells: Array<{ ymd: string; dayNum: number; inMonth: boolean }> = [];
    for (let i = 0; i < totalCells; i++) {
      const d = new Date(viewYear, viewMonth, 1 - startOffset + i);
      cells.push({
        ymd: toYmd(d),
        dayNum: d.getDate(),
        inMonth: d.getMonth() === viewMonth,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const ordersOnSelectedDate = useMemo(() => {
    return scheduledOrders.filter(
      (item) => selectedDate >= item.startDate && selectedDate <= item.endDate
    );
  }, [scheduledOrders, selectedDate]);

  const monthLabel = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(new Date(viewYear, viewMonth, 1));

  const uniqueCategories = useMemo(() => {
    const map = new Map<string, string>();
    for (const o of orders) {
      map.set(o.categoryId, getCategoryById(o.categoryId)?.name ?? o.categoryId);
    }
    return Array.from(map.entries());
  }, [orders]);

  return (
    <div className="flex flex-col gap-6">

      {/* Filter & Pencarian */}
      <section className="grid gap-3 rounded-2xl border border-cocoa/15 bg-ivory p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            aria-label="Cari ID pesanan atau nama pelanggan"
            className="w-full rounded-xl border border-cocoa/25 bg-cream/30 py-2 pl-8 pr-3 text-xs text-espresso focus:border-espresso focus:outline-none"
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari ID / nama pelanggan..."
            type="search"
            value={searchQuery}
          />
        </div>
        <select
          aria-label="Filter status pesanan"
          className="rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none"
          onChange={(e) => setStatusFilter(e.target.value)}
          value={statusFilter}
        >
          <option value="semua">Semua Status</option>
          {CUSTOMER_JOURNEY_STAGES.map((stage) => (
            <option key={stage.key} value={stage.key}>
              {stage.label}
            </option>
          ))}
          <option value="dibatalkan">Dibatalkan</option>
        </select>
        <select
          aria-label="Filter jenis pesanan"
          className="rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none"
          onChange={(e) => setCategoryFilter(e.target.value)}
          value={categoryFilter}
        >
          <option value="semua">Semua Jenis Pesanan</option>
          {uniqueCategories.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <input
          aria-label="Filter tanggal"
          className="rounded-xl border border-cocoa/25 bg-cream/30 px-3 py-2 text-xs text-espresso focus:border-espresso focus:outline-none"
          onChange={(e) => setRangeStart(e.target.value)}
          type="date"
          value={rangeStart}
        />
      </section>

      {/* Kalender Bulanan */}
      <div>
        <section className="rounded-2xl border border-cocoa/15 bg-ivory p-4 shadow-2xs sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cocoa/12 pb-4">
            <h2 className="font-[family-name:var(--font-display)] text-xl capitalize text-espresso">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-2">
              <button
                aria-label="Bulan sebelumnya"
                className="cursor-pointer rounded-full border border-cocoa/20 p-1.5 text-espresso hover:bg-cream"
                onClick={() => {
                  if (viewMonth === 0) {
                    setViewYear((y) => y - 1);
                    setViewMonth(11);
                  } else {
                    setViewMonth((m) => m - 1);
                  }
                }}
                type="button"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                className="cursor-pointer rounded-full border border-cocoa/20 px-3 py-1 text-xs font-medium text-espresso hover:bg-cream"
                onClick={() => {
                  setViewYear(today.getFullYear());
                  setViewMonth(today.getMonth());
                  setSelectedDate(toYmd(today));
                }}
                type="button"
              >
                Hari Ini
              </button>
              <button
                aria-label="Bulan berikutnya"
                className="cursor-pointer rounded-full border border-cocoa/20 p-1.5 text-espresso hover:bg-cream"
                onClick={() => {
                  if (viewMonth === 11) {
                    setViewYear((y) => y + 1);
                    setViewMonth(0);
                  } else {
                    setViewMonth((m) => m + 1);
                  }
                }}
                type="button"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Header Hari Senin-Minggu */}
          <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-cocoa">
            {WEEKDAYS.map((day) => (
              <div className="py-1.5" key={day}>
                {day}
              </div>
            ))}
          </div>

          {/* Grid Tanggal */}
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((cell) => {
              const dayOrders = scheduledOrders.filter(
                (item) => cell.ymd >= item.startDate && cell.ymd <= item.endDate
              );
              const isSelected = selectedDate === cell.ymd;
              const isToday = cell.ymd === toYmd(today);
              return (
                <button
                  className={`flex min-h-[4.5rem] cursor-pointer flex-col items-stretch justify-between rounded-xl border p-1.5 text-left transition-all ${
                    isSelected
                      ? "border-espresso bg-cream/80 ring-2 ring-espresso/20"
                      : cell.inMonth
                        ? "border-cocoa/12 bg-ivory hover:border-cocoa/40"
                        : "border-transparent bg-cream/25 opacity-50"
                  }`}
                  key={cell.ymd}
                  onClick={() => {
                    setSelectedDate(cell.ymd);
                    setIsDateModalOpen(true);
                  }}
                  type="button"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-medium ${
                        isToday
                          ? "rounded-full bg-espresso px-1.5 py-0.5 text-[0.6875rem] text-ivory"
                          : "text-espresso"
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                    {dayOrders.length > 0 ? (
                      <span className="text-[0.625rem] font-semibold text-cocoa">
                        {dayOrders.length}
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-1 flex flex-col gap-0.5">
                    {dayOrders.slice(0, 2).map((item) => (
                      <span
                        className={`truncate rounded px-1 py-0.5 text-[0.5625rem] font-medium ${
                          TONE_BAR_CLASS[item.statusMeta.tone] ?? TONE_BAR_CLASS.neutral
                        }`}
                        key={item.order.id}
                        title={`${item.order.id} · ${item.order.customer.fullName}`}
                      >
                        {item.order.customer.fullName}
                      </span>
                    ))}
                    {dayOrders.length > 2 ? (
                      <span className="text-[0.5625rem] text-muted">
                        +{dayOrders.length - 2} lainnya
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Legenda Warna Status Resmi */}
          <div className="mt-4 flex flex-wrap gap-3 border-t border-cocoa/12 pt-3 text-[0.6875rem] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-cocoa" /> Menunggu Penawaran / Tinjauan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-700" /> Penawaran / Produksi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> Menunggu Pembayaran / Verifikasi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-700" /> Selesai / Siap
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-700" /> Ditolak / Dibatalkan
            </span>
          </div>
        </section>

      </div>

      {/* Pop-up / Modal Pesanan pada Tanggal Terpilih (ala Google Calendar) */}
      {isDateModalOpen ? (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm"
          onClick={() => setIsDateModalOpen(false)}
          role="dialog"
        >
          <div
            className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-cocoa/15 bg-ivory shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-cocoa/12 px-5 py-4">
              <div>
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-cocoa">
                  Pesanan Tanggal
                </p>
                <h3 className="font-[family-name:var(--font-display)] text-lg text-espresso">
                  {formatDateOnlyId(selectedDate)}
                </h3>
              </div>
              <button
                aria-label="Tutup"
                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full text-lg text-muted transition-colors hover:bg-cream hover:text-espresso"
                onClick={() => setIsDateModalOpen(false)}
                type="button"
              >
                ×
              </button>
            </div>

            <div className="overflow-y-auto px-5 py-4">
              {ordersOnSelectedDate.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted">
                  Tidak ada pesanan pada tanggal ini.
                </p>
              ) : (
                <ul className="divide-y divide-cocoa/10">
                  {ordersOnSelectedDate.map((item) => (
                    <li className="flex flex-col gap-2 py-3.5 text-xs first:pt-0 last:pb-0" key={item.order.id}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-espresso">{item.order.id}</span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[0.625rem] font-medium ${
                            TONE_BADGE_CLASS[item.statusMeta.tone] ?? TONE_BADGE_CLASS.neutral
                          }`}
                        >
                          {item.statusMeta.label}
                        </span>
                      </div>
                      <p className="font-medium text-espresso">{item.order.customer.fullName}</p>
                      <p className="text-muted">
                        {item.categoryName} · {item.order.specifications.fabric}
                      </p>
                      <p className="text-muted">
                        Jadwal: {formatDateOnlyId(item.startDate)} – {formatDateOnlyId(item.endDate)} (
                        {item.durationDays} hari)
                      </p>
                      <div className="pt-1">
                        <Link
                          className="text-xs font-medium text-cocoa underline underline-offset-4 hover:text-espresso"
                          href="/admin/pesanan"
                        >
                          Lihat Detail
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Daftar Jadwal Pesanan di Bawah Kalender */}
      <section className="overflow-hidden rounded-2xl border border-cocoa/15 bg-ivory shadow-2xs">
        <div className="border-b border-cocoa/12 px-5 py-4">
          <h2 className="font-[family-name:var(--font-display)] text-lg text-espresso">
            Daftar Jadwal Pesanan
          </h2>
          <p className="text-xs text-muted">
            Diurutkan berdasarkan tanggal mulai terdekat.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-left text-xs">
            <thead className="border-b border-cocoa/12 bg-cream/45 text-[0.6875rem] uppercase tracking-[0.12em] text-cocoa">
              <tr>
                <th className="px-4 py-3">ID Pesanan</th>
                <th className="px-4 py-3">Nama Pelanggan</th>
                <th className="px-4 py-3">Jenis Pesanan</th>
                <th className="px-4 py-3">Tanggal Mulai</th>
                <th className="px-4 py-3">Tanggal Selesai</th>
                <th className="px-4 py-3">Durasi</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cocoa/10">
              {scheduledOrders.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-center text-muted" colSpan={8}>
                    Belum ada jadwal pesanan yang sesuai filter.
                  </td>
                </tr>
              ) : (
                scheduledOrders.map((item) => (
                  <tr className="hover:bg-cream/25" key={item.order.id}>
                    <td className="px-4 py-3 font-medium text-espresso">{item.order.id}</td>
                    <td className="px-4 py-3 text-espresso">{item.order.customer.fullName}</td>
                    <td className="px-4 py-3 text-muted">{item.categoryName}</td>
                    <td className="px-4 py-3 text-muted">{formatDateOnlyId(item.startDate)}</td>
                    <td className="px-4 py-3 text-muted">{formatDateOnlyId(item.endDate)}</td>
                    <td className="px-4 py-3">{item.durationDays} hari</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-medium ${
                          TONE_BADGE_CLASS[item.statusMeta.tone] ?? TONE_BADGE_CLASS.neutral
                        }`}
                      >
                        {item.statusMeta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        className="text-xs font-medium text-cocoa underline underline-offset-4 hover:text-espresso"
                        href="/admin/pesanan"
                      >
                        Lihat Detail
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
