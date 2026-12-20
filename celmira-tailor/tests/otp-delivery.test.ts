import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { deliverCustomerOtpCode } from "../lib/server/customer-account.ts";

const baseParams = {
  phoneNorm: "6281234567890",
  phoneDisplay: "0812 3456 7890",
  code: "123456",
  channel: "whatsapp" as const,
};

describe("Pengiriman OTP — keamanan mode lokal", () => {
  it("tidak mengembalikan kode OTP saat mode lokal tidak diizinkan", async () => {
    const result = await deliverCustomerOtpCode(
      {},
      { ...baseParams, allowLocalDisplay: false }
    );
    assert.equal(result.delivered, false);
    assert.equal(result.mode, "provider");
    assert.equal(result.devCode, undefined, "kode OTP tidak boleh bocor di produksi");
  });

  it("menampilkan kode hanya saat mode pengembangan lokal diizinkan", async () => {
    const result = await deliverCustomerOtpCode(
      {},
      { ...baseParams, allowLocalDisplay: true }
    );
    assert.equal(result.delivered, false);
    assert.equal(result.mode, "local-display");
    assert.equal(result.devCode, "123456");
  });

  it("mengirim OTP ke Fonnte dan menolak respons yang tidak menyatakan berhasil", async () => {
    const originalFetch = globalThis.fetch;
    let sentRequest:
      | { url: string; authorization: string | null; body: URLSearchParams }
      | undefined;
    globalThis.fetch = (async (input: unknown, init?: RequestInit) => {
      sentRequest = {
        url: String(input),
        authorization: new Headers(init?.headers).get("authorization"),
        body: new URLSearchParams(String(init?.body ?? "")),
      };
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as typeof fetch;

    try {
      const result = await deliverCustomerOtpCode(
        { FONNTE_API_TOKEN: "uji-token" },
        baseParams
      );
      assert.equal(result.delivered, false);
      assert.match(result.message, /menolak/i);
      assert.equal(sentRequest?.url, "https://api.fonnte.com/send");
      assert.equal(sentRequest?.authorization, "uji-token");
      assert.equal(sentRequest?.body.get("target"), "6281234567890");
      assert.equal(sentRequest?.body.get("countryCode"), "62");
      assert.match(sentRequest?.body.get("message") ?? "", /123456/);
      assert.doesNotMatch(sentRequest?.body.get("message") ?? "", /uji-token/);
      assert.equal(result.devCode, undefined);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("menganggap OTP terkirim hanya bila Fonnte menerima permintaan", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ status: true }), { status: 200 })) as typeof fetch;

    try {
      const result = await deliverCustomerOtpCode(
        { FONNTE_API_TOKEN: "uji-token" },
        baseParams
      );
      assert.equal(result.delivered, true);
      assert.equal(result.mode, "provider");
      assert.equal(result.devCode, undefined);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("menolak kanal SMS karena provider yang dipilih hanya mengirim WhatsApp", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (() => {
      throw new Error("SMS seharusnya tidak memanggil Fonnte");
    }) as typeof fetch;

    try {
      const result = await deliverCustomerOtpCode(
        { FONNTE_API_TOKEN: "uji-token" },
        { ...baseParams, channel: "sms" }
      );
      assert.equal(result.delivered, false);
      assert.match(result.message, /SMS belum tersedia/i);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("mengembalikan error aman bila Fonnte gagal dihubungi", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (() => Promise.reject(new Error("network unavailable"))) as typeof fetch;

    try {
      const result = await deliverCustomerOtpCode(
        { FONNTE_API_TOKEN: "uji-token" },
        baseParams
      );
      assert.equal(result.delivered, false);
      assert.equal(result.message, "Gagal menghubungi penyedia OTP. Silakan coba lagi.");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
