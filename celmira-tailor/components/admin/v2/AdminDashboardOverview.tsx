"use client";

import Link from "next/link";
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Scissors,
  ShoppingBag,
  Wallet,
} from "lucide-react";

const SUMMARY_CARDS = [
  {
    label: "Total Pesanan",
    value: "48",
    icon: ShoppingBag,
  },
  {
    label: "Menunggu Konfirmasi",
    value: "6",
    icon: Clock,
  },
  {
    label: "Sedang Diproses",
    value: "14",
    icon: Scissors,
  },
  {
    label: "Pesanan Selesai",
    value: "28",
    icon: CheckCircle2,
  },
  {
    label: "Total Pemasukan",
    value: "Rp 38.450.000",
    icon: Wallet,
  },
] as const;

const RECENT_ORDERS = [
  {
    id: "CLM-2612-014",
    customer: "Alya Putri",
    type: "Kebaya Custom",
    date: "17 Des 2026",
    status: "Menunggu Konfirmasi",
  },
  {
    id: "CLM-2612-013",
    customer: "Nadia Kusuma",
    type: "Gamis Satin",
    date: "16 Des 2026",
    status: "Sedang Diproses",
  },
  {
    id: "CLM-2612-012",
    customer: "Rizky Pratama",
    type: "Kemeja Pria",
    date: "15 Des 2026",
    status: "Sedang Diproses",
  },
  {
    id: "CLM-2612-011",
    customer: "Sinta Maharani",
    type: "Busana Wisuda",
    date: "14 Des 2026",
    status: "Selesai",
  },
] as const;

const ACTIVITY_BARS = [
  { label: "Jul", value: 45 },
  { label: "Agu", value: 62 },
  { label: "Sep", value: 54 },
  { label: "Okt", value: 78 },
  { label: "Nov", value: 86 },
  { label: "Des", value: 94 },
] as const;

const UPCOMING_ORDERS = [
  {
    id: "CLM-2612-009",
    customer: "Dina Kartika",
    item: "Kebaya Brokat",
    due: "20 Des 2026",
  },
  {
    id: "CLM-2612-010",
    customer: "Farhan Hakim",
    item: "Blazer Formal",
    due: "22 Des 2026",
  },
  {
    id: "CLM-2612-013",
    customer: "Nadia Kusuma",
    item: "Gamis Satin",
    due: "24 Des 2026",
  },
] as const;

export function AdminDashboardOverview() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">
          Ringkasan aktivitas bisnis Celmira Tailor.
        </p>
        <span className="rounded-full border border-cocoa/20 bg-ivory px-3 py-1 text-[0.6875rem] font-medium text-cocoa">
          Data Simulasi (Pratinjau)
        </span>
      </div>

      {/* A. Summary Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {SUMMARY_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <article
              className="rounded-2xl border border-cocoa/15 bg-ivory p-4 shadow-2xs"
              key={card.label}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted">{card.label}</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cream text-cocoa">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 font-[family-name:var(--font-display)] text-2xl text-espresso">
                {card.value}
              </p>
            </article>
          );
        })}
      </section>

      {/* C & D: Overview Aktivitas + Upcoming Orders */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* C. Overview Aktivitas */}
        <section className="rounded-2xl border border-cocoa/15 bg-ivory p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-lg text-espresso">
                Overview Aktivitas
              </h2>
              <p className="text-xs text-muted">Tren pesanan 6 bulan terakhir (simulasi)</p>
            </div>
          </div>
          <div className="mt-6 flex h-44 items-end gap-3 sm:gap-5">
            {ACTIVITY_BARS.map((bar) => (
              <div className="flex flex-1 flex-col items-center gap-2" key={bar.label}>
                <div className="flex h-36 w-full items-end justify-center rounded-xl bg-cream/50 p-1.5">
                  <div
                    className="w-full max-w-[2.25rem] rounded-lg bg-espresso/85 transition-all"
                    style={{ height: `${bar.value}%` }}
                  />
                </div>
                <span className="text-[0.6875rem] font-medium text-muted">{bar.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* D. Upcoming Orders */}
        <section className="rounded-2xl border border-cocoa/15 bg-ivory p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-lg text-espresso">
                Upcoming Orders
              </h2>
              <p className="text-xs text-muted">Jadwal pengerjaan terdekat</p>
            </div>
            <CalendarClock className="h-4 w-4 text-cocoa" />
          </div>
          <ul className="mt-4 divide-y divide-cocoa/10">
            {UPCOMING_ORDERS.map((item) => (
              <li className="flex items-center justify-between gap-3 py-3" key={item.id}>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-espresso">{item.customer}</p>
                  <p className="truncate text-xs text-muted">
                    {item.id} · {item.item}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-cocoa/20 bg-cream/60 px-2.5 py-0.5 text-[0.6875rem] font-medium text-espresso">
                  {item.due}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* B. Recent Orders */}
      <section className="overflow-hidden rounded-2xl border border-cocoa/15 bg-ivory shadow-2xs">
        <div className="flex items-center justify-between gap-3 border-b border-cocoa/12 px-5 py-4">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-lg text-espresso">
              Recent Orders
            </h2>
            <p className="text-xs text-muted">Daftar pengajuan pesanan terbaru</p>
          </div>
          <Link
            className="text-xs font-medium text-cocoa underline underline-offset-4 hover:text-espresso"
            href="/admin/pesanan"
          >
            Lihat Semua
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[38rem] text-left text-xs sm:text-sm">
            <thead className="border-b border-cocoa/12 bg-cream/45 text-[0.6875rem] uppercase tracking-[0.12em] text-cocoa">
              <tr>
                <th className="px-5 py-3 font-semibold">ID Pesanan</th>
                <th className="px-5 py-3 font-semibold">Nama Pelanggan</th>
                <th className="px-5 py-3 font-semibold">Jenis Pesanan</th>
                <th className="px-5 py-3 font-semibold">Tanggal Pengajuan</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Aksi Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cocoa/10">
              {RECENT_ORDERS.map((order) => (
                <tr className="hover:bg-cream/25" key={order.id}>
                  <td className="px-5 py-3.5 font-medium text-espresso">{order.id}</td>
                  <td className="px-5 py-3.5 text-espresso">{order.customer}</td>
                  <td className="px-5 py-3.5 text-muted">{order.type}</td>
                  <td className="px-5 py-3.5 text-muted">{order.date}</td>
                  <td className="px-5 py-3.5">
                    <span className="inline-flex rounded-full border border-cocoa/20 bg-cream/60 px-2.5 py-0.5 text-[0.6875rem] font-medium text-espresso">
                      {order.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      className="text-xs font-medium text-cocoa underline underline-offset-4 hover:text-espresso"
                      href="/admin/pesanan"
                    >
                      Detail
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
