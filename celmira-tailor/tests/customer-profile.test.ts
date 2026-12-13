import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createInitialOrderDraft } from "../lib/booking-options.ts";
import {
  groupOrdersByActivity,
  maskPhoneNumber,
  mergeSavedProfileIntoDraft,
  sanitizeDeliveryProfile,
} from "../lib/customer-profile.ts";

describe("Profil pelanggan tersimpan", () => {
  it("mengisi otomatis nama, kontak, dan alamat pada pesanan kedua", () => {
    const draft = createInitialOrderDraft();
    const merged = mergeSavedProfileIntoDraft(draft, {
      fullName: "Siti Aminah",
      whatsapp: "0812 0000 1111",
      email: "siti@example.com",
      delivery: {
        method: "shipping",
        recipientName: "Siti Aminah",
        recipientPhone: "081200001111",
        addressLine: "Jl. Melati No. 5",
        city: "Sleman",
        province: "DI Yogyakarta",
        postalCode: "55281",
        country: "Indonesia",
        courierNote: "",
      },
    });

    assert.equal(merged.customer.fullName, "Siti Aminah");
    assert.equal(merged.customer.whatsapp, "0812 0000 1111");
    assert.equal(merged.customer.email, "siti@example.com");
    assert.equal(merged.delivery.method, "shipping");
    assert.equal(merged.delivery.addressLine, "Jl. Melati No. 5");
    assert.equal(merged.delivery.city, "Sleman");
  });

  it("tidak menimpa data yang sudah diubah pelanggan pada draf", () => {
    const draft = createInitialOrderDraft();
    draft.customer.fullName = "Nama Baru";
    draft.customer.whatsapp = "081200009999";
    draft.delivery = {
      ...draft.delivery,
      method: "pickup",
      addressLine: "",
      city: "",
      postalCode: "",
    };

    const merged = mergeSavedProfileIntoDraft(draft, {
      fullName: "Nama Lama",
      whatsapp: "081200001111",
      delivery: { method: "shipping", addressLine: "Alamat Lama", city: "Bandung", postalCode: "40111" },
    });

    assert.equal(merged.customer.fullName, "Nama Baru");
    assert.equal(merged.customer.whatsapp, "081200009999");
    // Draf belum punya alamat, jadi alamat tersimpan boleh diisikan.
    assert.equal(merged.delivery.addressLine, "Alamat Lama");
  });

  it("menolak data pengiriman yang tidak dikenal atau tidak valid", () => {
    assert.equal(sanitizeDeliveryProfile(null), null);
    assert.equal(sanitizeDeliveryProfile({ method: "antar-antar" }), null);
    assert.equal(sanitizeDeliveryProfile("bukan objek"), null);
    const clean = sanitizeDeliveryProfile({
      method: "pickup",
      addressLine: "x".repeat(500),
      unknownField: "abaikan",
    });
    assert.ok(clean);
    assert.equal(clean.addressLine.length, 200);
    assert.equal((clean as Record<string, unknown>).unknownField, undefined);
  });
});

describe("Daftar pesanan akun", () => {
  it("memisahkan pesanan aktif dari pesanan selesai/dibatalkan", () => {
    const grouped = groupOrdersByActivity([
      { status: "dalam_produksi" },
      { status: "menunggu_dp" },
      { status: "selesai" },
      { status: "dibatalkan" },
    ]);
    assert.equal(grouped.active.length, 2);
    assert.equal(grouped.completed.length, 2);
  });

  it("menyamarkan nomor telepon yang ditampilkan", () => {
    assert.equal(maskPhoneNumber("081200001111"), "0812••••1111");
    assert.equal(maskPhoneNumber("123"), "123");
  });
});
