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

  it("mode penyedia mengirim kode ke webhook tanpa menyertakannya di hasil", async () => {
    const originalFetch = globalThis.fetch;
    const sentBodies: Array<{ code?: string }> = [];
    globalThis.fetch = (async (_input: unknown, init?: { body?: unknown }) => {
      sentBodies.push(JSON.parse(String(init?.body ?? "{}")) as { code?: string });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as typeof fetch;

    try {
      const result = await deliverCustomerOtpCode(
        {
          OTP_DELIVERY_WEBHOOK_URL: "https://otp.example.test/send",
          OTP_DELIVERY_WEBHOOK_TOKEN: "uji-token",
        },
        baseParams
      );
      assert.equal(result.delivered, true);
      assert.equal(result.mode, "provider");
      assert.equal(result.devCode, undefined);
      assert.equal(sentBodies[0]?.code, "123456", "kode dikirim ke penyedia, bukan ke klien");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
