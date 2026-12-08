import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

// Token warna resmi Celmira Tailor dari app/globals.css (@theme)
const BRAND_COLORS = {
  ivory: "#fbf7f2",
  cream: "#f5ece3",
  blush: "#d9bdb2",
  cocoa: "#704f46",
  espresso: "#3b2b25",
} as const;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function walkTsxFiles(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkTsxFiles(full));
    else if (entry.name.endsWith(".tsx")) out.push(full);
  }
  return out;
}

describe("ButtonLink Variant Contrast & Anti-Collision Guard", () => {
  it("semua varian ButtonLink memenuhi rasio kontras WCAG AA (>= 4.5:1) pada kondisi normal dan hover", () => {
    const pairs: Array<{ name: string; fg: string; bg: string }> = [
      { name: "solid normal (ivory on espresso)", fg: BRAND_COLORS.ivory, bg: BRAND_COLORS.espresso },
      { name: "solid hover (ivory on cocoa)", fg: BRAND_COLORS.ivory, bg: BRAND_COLORS.cocoa },
      { name: "outline normal (espresso on ivory)", fg: BRAND_COLORS.espresso, bg: BRAND_COLORS.ivory },
      { name: "outline hover (espresso on cream)", fg: BRAND_COLORS.espresso, bg: BRAND_COLORS.cream },
      { name: "solid-inverse normal (espresso on ivory)", fg: BRAND_COLORS.espresso, bg: BRAND_COLORS.ivory },
      { name: "solid-inverse hover (espresso on blush)", fg: BRAND_COLORS.espresso, bg: BRAND_COLORS.blush },
      { name: "outline-inverse normal (ivory on espresso)", fg: BRAND_COLORS.ivory, bg: BRAND_COLORS.espresso },
    ];

    for (const pair of pairs) {
      const ratio = contrastRatio(pair.fg, pair.bg);
      assert.ok(
        ratio >= 4.5,
        `Kontras ${pair.name} terlalu rendah: ${ratio.toFixed(2)}:1 (minimal 4.5:1)`
      );
    }
  });

  it("tidak ada pemanggilan <ButtonLink> yang menimpa bg-ivory/text-espresso secara manual (wajib pakai variant solid-inverse/outline-inverse)", () => {
    const root = process.cwd();
    const files = [
      ...walkTsxFiles(path.join(root, "app")),
      ...walkTsxFiles(path.join(root, "components")),
    ];

    for (const file of files) {
      const src = fs.readFileSync(file, "utf8");
      const hasCollision = /<ButtonLink[^>]*className="[^"]*\b(bg-ivory|text-ivory|text-espresso)\b[^"]*"/.test(
        src
      );
      assert.equal(
        hasCollision,
        false,
        `Ditemukan override warna manual pada <ButtonLink> di ${path.relative(root, file)}; gunakan variant="solid-inverse" atau "outline-inverse".`
      );
    }
  });
});
