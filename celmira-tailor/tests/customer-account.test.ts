import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CUSTOMER_ACCOUNT_SCHEMA_STATEMENTS } from "../lib/server/customer-account-schema.ts";
import {
  formatPhoneForDisplay,
  normalizePhoneNumber,
} from "../lib/server/customer-account.ts";

describe("Akun pelanggan Celmira — normalisasi nomor & skema", () => {
  it("menormalisasi variasi nomor telepon Indonesia ke format 62", () => {
    assert.equal(normalizePhoneNumber("0812-3456-7890"), "6281234567890");
    assert.equal(normalizePhoneNumber("+62 812 3456 7890"), "6281234567890");
    assert.equal(normalizePhoneNumber("62 812 3456 7890"), "6281234567890");
    assert.equal(normalizePhoneNumber("0062 812 3456 7890"), "6281234567890");
    assert.equal(normalizePhoneNumber("81234567890"), "6281234567890");
  });

  it("menolak nomor yang terlalu pendek atau kosong", () => {
    assert.equal(normalizePhoneNumber(""), null);
    assert.equal(normalizePhoneNumber("0812"), null);
    assert.equal(normalizePhoneNumber("abc"), null);
  });

  it("memformat nomor 62 menjadi tampilan lokal yang ramah dibaca", () => {
    assert.equal(formatPhoneForDisplay("6281234567890"), "0812 3456 7890");
  });

  it("menyediakan tabel akun, sesi, dan tantangan OTP yang unik per nomor", () => {
    const ddl = CUSTOMER_ACCOUNT_SCHEMA_STATEMENTS.join("\n");
    assert.match(ddl, /CREATE TABLE IF NOT EXISTS customer_accounts/i);
    assert.match(ddl, /phone_norm TEXT NOT NULL UNIQUE/i);
    assert.match(ddl, /CREATE TABLE IF NOT EXISTS customer_account_sessions/i);
    assert.match(ddl, /CREATE TABLE IF NOT EXISTS customer_otp_challenges/i);
    assert.match(ddl, /CHECK \(channel IN \('whatsapp','sms'\)\)/i);
  });
});
