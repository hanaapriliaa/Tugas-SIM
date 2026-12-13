import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canAccessOrderTracking } from "../lib/tracking-access.ts";

const base = {
  isAdmin: false,
  hasTrackingSession: false,
  customerSessionId: null,
  customerAccountId: null,
  orderCustomerSessionId: "sess-lama",
  orderCustomerAccountId: "acct-pemilik",
};

describe("Akses detail pesanan /track", () => {
  it("pemilik sesi akun boleh membuka pesanan akunnya tanpa verifikasi ulang", () => {
    assert.equal(
      canAccessOrderTracking({ ...base, customerAccountId: "acct-pemilik" }),
      true
    );
  });

  it("akun lain tidak boleh membuka pesanan meskipun nomor teleponnya sama", () => {
    assert.equal(
      canAccessOrderTracking({ ...base, customerAccountId: "acct-lain" }),
      false
    );
  });

  it("pengunjung tanpa sesi akun tetap wajib verifikasi 2FA", () => {
    assert.equal(canAccessOrderTracking({ ...base }), false);
    assert.equal(
      canAccessOrderTracking({
        ...base,
        customerSessionId: "sess-lain",
        customerAccountId: null,
      }),
      false
    );
  });

  it("pemilik sesi guest dan pengunjung yang sudah 2FA tetap boleh", () => {
    assert.equal(
      canAccessOrderTracking({ ...base, customerSessionId: "sess-lama" }),
      true
    );
    assert.equal(canAccessOrderTracking({ ...base, hasTrackingSession: true }), true);
  });

  it("admin selalu boleh membuka detail pesanan", () => {
    assert.equal(canAccessOrderTracking({ ...base, isAdmin: true }), true);
  });
});
