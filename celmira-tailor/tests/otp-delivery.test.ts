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
});
