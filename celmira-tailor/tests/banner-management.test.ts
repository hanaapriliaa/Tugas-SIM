import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isBannerWithinSchedule,
  validateBannerAltText,
  validateBannerImageBytes,
  validateBannerLinkPath,
} from "../lib/server/banner-repo.ts";

describe("Banner Poster — Validasi & Jadwal", () => {
  it("menerima gambar JPEG/PNG/WEBP <= 2 MB dan menolak > 2 MB atau non-gambar", () => {
    const validPng = new Uint8Array(16);
    validPng.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    assert.equal(validateBannerImageBytes(validPng).ok, true);

    const tooBig = new Uint8Array(2 * 1024 * 1024 + 1);
    tooBig.set([0x89, 0x50, 0x4e, 0x47]);
    assert.equal(validateBannerImageBytes(tooBig).ok, false);

    const htmlFake = new TextEncoder().encode("<html>not an image</html>");
    assert.equal(validateBannerImageBytes(htmlFake).ok, false);
  });

  it("memvalidasi link_path hanya path internal yang diawali / dan bukan //", () => {
    assert.deepEqual(validateBannerLinkPath("/orders"), { ok: true, value: "/orders" });
    assert.deepEqual(validateBannerLinkPath(""), { ok: true, value: null });
    assert.equal(validateBannerLinkPath("https://evil.com").ok, false);
    assert.equal(validateBannerLinkPath("//evil.com").ok, false);
  });

  it("memvalidasi alt_text wajib diisi dan maksimal 120 karakter", () => {
    assert.equal(validateBannerAltText("").ok, false);
    assert.equal(validateBannerAltText("a".repeat(121)).ok, false);
    assert.deepEqual(validateBannerAltText("Promo Kebaya"), { ok: true, value: "Promo Kebaya" });
  });

  it("menyembunyikan banner nonaktif atau di luar jadwal start_at / end_at", () => {
    const now = "2026-12-15T12:00:00.000Z";
    assert.equal(
      isBannerWithinSchedule({ isActive: false, startAt: null, endAt: null }, now),
      false
    );
    assert.equal(
      isBannerWithinSchedule(
        { isActive: true, startAt: "2026-12-16T00:00:00.000Z", endAt: null },
        now
      ),
      false
    );
    assert.equal(
      isBannerWithinSchedule(
        { isActive: true, startAt: null, endAt: "2026-12-14T00:00:00.000Z" },
        now
      ),
      false
    );
    assert.equal(
      isBannerWithinSchedule(
        {
          isActive: true,
          startAt: "2026-12-15T00:00:00.000Z",
          endAt: "2026-12-16T00:00:00.000Z",
        },
        now
      ),
      true
    );
  });
});
