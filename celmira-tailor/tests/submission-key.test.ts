import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  SUBMISSION_KEY_MAX_LENGTH,
  SUBMISSION_KEY_MIN_LENGTH,
  parseSubmissionKey,
} from "../lib/server/submission-key.ts";

describe("Kunci idempotensi pengajuan pesanan", () => {
  it("menerima kunci yang dikirim klien setelah merapikan spasi", () => {
    const parsed = parseSubmissionKey("  sub-3f8a2c1e-9b7d  ");
    assert.deepEqual(parsed, { ok: true, key: "sub-3f8a2c1e-9b7d" });
  });

  it("memperlakukan kunci kosong atau tidak dikirim sebagai tanpa kunci", () => {
    assert.deepEqual(parseSubmissionKey(undefined), { ok: true, key: null });
    assert.deepEqual(parseSubmissionKey(null), { ok: true, key: null });
    assert.deepEqual(parseSubmissionKey("   "), { ok: true, key: null });
  });

  it("menolak kunci yang terlalu pendek atau terlalu panjang", () => {
    const tooShort = parseSubmissionKey("a".repeat(SUBMISSION_KEY_MIN_LENGTH - 1));
    assert.equal(tooShort.ok, false);
    const tooLong = parseSubmissionKey("a".repeat(SUBMISSION_KEY_MAX_LENGTH + 1));
    assert.equal(tooLong.ok, false);
  });

  it("menolak kunci dengan karakter yang tidak diizinkan atau tipe salah", () => {
    assert.equal(parseSubmissionKey("kunci dengan spasi").ok, false);
    assert.equal(parseSubmissionKey("kunci/<script>").ok, false);
    assert.equal(parseSubmissionKey(12345678).ok, false);
  });
});
