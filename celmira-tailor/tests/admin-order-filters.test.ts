import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ADMIN_ORDER_FILTER_TABS,
  getAdminOrderFilterCategory,
  matchesAdminOrderFilter,
  type AdminOrderFilter,
} from "../lib/admin-order-filters.ts";
import type {
  OrderStatus,
  PaymentRecord,
  SubmittedOrder,
} from "../lib/types/tailor.ts";

function makeOrder(
  status: OrderStatus,
  overrides: Partial<SubmittedOrder> = {}
): SubmittedOrder {
  return {
    id: `ord-${status}`,
    orderCode: `CT-TEST-${status}`,
    status,
    invoice: {
      quoteStatus: "menunggu_penawaran",
      tailoringFee: null,
      shippingFee: null,
      dpAmount: null,
      settlementTailoringAmount: null,
      settlementTotalAmount: null,
      ...overrides.invoice,
    },
    payments: overrides.payments ?? [],
    ...overrides,
  } as SubmittedOrder;
}

function getMatchingTabs(order: SubmittedOrder): AdminOrderFilter[] {
  return ADMIN_ORDER_FILTER_TABS.map((t) => t.id).filter((id) =>
    matchesAdminOrderFilter(order, id)
  );
}

describe("admin-order-filters", () => {
  const cases: Array<{
    name: string;
    order: SubmittedOrder;
    expected: AdminOrderFilter;
  }> = [
    {
      name: "pesanan baru belum masuk Penawaran -> Semua",
      order: makeOrder("menunggu_penawaran"),
      expected: "all",
    },
    {
      name: "penawaran dikirim / menunggu persetujuan pelanggan -> Penawaran",
      order: makeOrder("penawaran_dikirim"),
      expected: "needs_quote",
    },
    {
      name: "penawaran ditolak / perlu revisi -> Penawaran",
      order: makeOrder("penawaran_ditolak"),
      expected: "needs_quote",
    },
    {
      name: "menunggu pembayaran DP -> Verifikasi",
      order: makeOrder("menunggu_dp"),
      expected: "needs_verify",
    },
    {
      name: "menunggu verifikasi DP -> Verifikasi",
      order: makeOrder("menunggu_verifikasi_dp"),
      expected: "needs_verify",
    },
    {
      name: "DP disetujui, produksi berlangsung -> Produksi",
      order: makeOrder("dalam_produksi"),
      expected: "production",
    },
    {
      name: "siap diambil atau dikirim (tahap 8) -> Pengiriman",
      order: makeOrder("siap_diambil_atau_dikirim"),
      expected: "delivery",
    },
    {
      name: "dalam pengiriman (tahap 9) -> Pengiriman",
      order: makeOrder("dalam_pengiriman"),
      expected: "delivery",
    },
    {
      name: "produksi selesai, menunggu pelunasan -> Tinjauan",
      order: makeOrder("selesai_jahit_menunggu_pelunasan"),
      expected: "attention",
    },
    {
      name: "bukti pelunasan menunggu verifikasi -> Tinjauan (bukan Verifikasi)",
      order: makeOrder("menunggu_verifikasi_pelunasan"),
      expected: "attention",
    },
    {
      name: "bukti pelunasan ditolak -> Tinjauan",
      order: makeOrder("selesai_jahit_menunggu_pelunasan", {
        payments: [
          {
            id: "pay-settle-rej",
            stage: "pelunasan",
            tailoringPortion: 250000,
            shippingPortion: 0,
            totalAmount: 250000,
            method: "qris",
            verificationStatus: "ditolak",
          } satisfies PaymentRecord,
        ],
      }),
      expected: "attention",
    },
    {
      name: "perlu tinjauan admin -> Tinjauan",
      order: makeOrder("perlu_tinjauan_admin"),
      expected: "attention",
    },
    {
      name: "pelunasan disetujui dan pesanan selesai -> Riwayat",
      order: makeOrder("selesai"),
      expected: "closed",
    },
    {
      name: "pesanan dibatalkan -> Riwayat",
      order: makeOrder("dibatalkan"),
      expected: "closed",
    },
  ];

  for (const tc of cases) {
    it(tc.name, () => {
      assert.equal(getAdminOrderFilterCategory(tc.order), tc.expected);
      assert.deepEqual(getMatchingTabs(tc.order), [tc.expected]);
    });
  }

  it("jumlah seluruh tab selalu sama dengan total pesanan (mutually exclusive)", () => {
    const orders = cases.map((tc) => tc.order);
    const totalAcrossTabs = ADMIN_ORDER_FILTER_TABS.reduce(
      (sum, tab) =>
        sum + orders.filter((o) => matchesAdminOrderFilter(o, tab.id)).length,
      0
    );
    assert.equal(totalAcrossTabs, orders.length);
  });

  it("berpindah kategori saat status pesanan berubah", () => {
    assert.equal(getAdminOrderFilterCategory(makeOrder("menunggu_penawaran")), "all");
    assert.equal(getAdminOrderFilterCategory(makeOrder("penawaran_dikirim")), "needs_quote");
    assert.equal(getAdminOrderFilterCategory(makeOrder("menunggu_verifikasi_dp")), "needs_verify");
    assert.equal(getAdminOrderFilterCategory(makeOrder("dalam_produksi")), "production");
    assert.equal(getAdminOrderFilterCategory(makeOrder("selesai_jahit_menunggu_pelunasan")), "attention");
    assert.equal(getAdminOrderFilterCategory(makeOrder("menunggu_verifikasi_pelunasan")), "attention");
    assert.equal(getAdminOrderFilterCategory(makeOrder("siap_diambil_atau_dikirim")), "delivery");
    assert.equal(getAdminOrderFilterCategory(makeOrder("dalam_pengiriman")), "delivery");
    assert.equal(getAdminOrderFilterCategory(makeOrder("selesai")), "closed");
    assert.equal(getAdminOrderFilterCategory(makeOrder("dibatalkan")), "closed");
  });

  it("urutan 7 tab final sesuai spesifikasi", () => {
    assert.deepEqual(
      ADMIN_ORDER_FILTER_TABS.map((t) => t.label),
      ["Semua", "Penawaran", "Verifikasi", "Produksi", "Tinjauan", "Pengiriman", "Riwayat"]
    );
  });
});
