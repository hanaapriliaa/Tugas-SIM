import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPreliminaryCostEstimate,
  createInitialOrderDraft,
  getCategoryDefaultSpecifications,
} from "../lib/booking-options.ts";
import {
  getCategorySpecificationConfig,
  reconcileDraftForCategorySwitch,
} from "../lib/category-specifications.ts";
import {
  getMinimumTargetDate,
  isValidOptionalEmail,
  isValidWhatsappNumber,
  validateAttachmentFile,
  validateStep1,
  validateStep2,
  validateStep3,
  validateStep4,
  validateStep5,
} from "../lib/booking-validation.ts";

test("validateAttachmentFile menerima JPG/PNG/WEBP/PDF <= 5 MB dan menolak selainnya", () => {
  assert.equal(
    validateAttachmentFile({ name: "kebaya.jpg", size: 1024 * 500, type: "image/jpeg" }),
    null
  );
  assert.equal(
    validateAttachmentFile({ name: "sketsa.pdf", size: 1024 * 1024, type: "application/pdf" }),
    null
  );
  assert.ok(
    validateAttachmentFile({ name: "doc.exe", size: 1000, type: "application/x-msdownload" })
  );
  assert.ok(validateAttachmentFile({ name: "empty.png", size: 0, type: "image/png" }));
  assert.ok(
    validateAttachmentFile({ name: "besar.png", size: 6 * 1024 * 1024, type: "image/png" })
  );
});

test("validateStep1 mewajibkan kategori dan acuan desain atau lampiran upload", () => {
  const draft = createInitialOrderDraft();
  const emptyResult = validateStep1(draft);
  assert.equal(emptyResult.valid, false);
  assert.ok(emptyResult.errors.categoryId);
  assert.ok(emptyResult.errors.design);

  draft.categoryId = "kebaya";
  draft.designSource = "custom-upload";
  const uploadMissing = validateStep1(draft);
  assert.equal(uploadMissing.valid, false);
  assert.ok(uploadMissing.errors.attachments);
  assert.ok(uploadMissing.errors.customDesignTitle);

  draft.customDesignTitle = "Kebaya Akad Payet";
  draft.attachments.push({
    id: "att-1",
    name: "referensi.png",
    size: 20480,
    mimeType: "image/png",
    kind: "image",
  });
  assert.equal(validateStep1(draft).valid, true);
});

test("validateStep2 memeriksa detail kain, warna, lengan, kerah, dan panjang", () => {
  const draft = createInitialOrderDraft();
  assert.equal(validateStep2(draft).valid, true);

  draft.specifications.colorName = "";
  const missingColor = validateStep2(draft);
  assert.equal(missingColor.valid, false);
  assert.ok(missingColor.errors.colorName);
});

test("validateStep3 menyesuaikan syarat ukuran berdasarkan kategori dan mode", () => {
  const draft = createInitialOrderDraft();
  draft.categoryId = "kebaya";
  assert.equal(validateStep3(draft).valid, false);

  draft.categoryId = "mukena";
  draft.measurements.values.garmentLength = "125";
  assert.equal(validateStep3(draft).valid, true);

  draft.categoryId = "gamis";
  draft.measurements.mode = "sample_garment";
  assert.equal(validateStep3(draft).valid, false);

  draft.measurements.sampleGarmentNote = "Kirim gamis katun ukuran paling nyaman dipakai.";
  assert.equal(validateStep3(draft).valid, true);
});

test("validateStep4 memvalidasi WhatsApp, email opsional, alamat kirim, dan target tanggal", () => {
  const refDate = new Date("2026-11-25T10:00:00.000Z");
  assert.equal(getMinimumTargetDate(refDate), "2026-11-28");
  assert.equal(isValidWhatsappNumber("0812-3456-7890"), true);
  assert.equal(isValidWhatsappNumber("+62 812 3456 7890"), true);
  assert.equal(isValidWhatsappNumber("12345"), false);
  assert.equal(isValidOptionalEmail(""), true);
  assert.equal(isValidOptionalEmail("pelanggan@celmira.id"), true);
  assert.equal(isValidOptionalEmail("bukan-email"), false);

  const draft = createInitialOrderDraft();
  draft.customer.fullName = "Ayu Lestari";
  draft.customer.whatsapp = "081234567890";
  draft.delivery.method = "shipping";
  draft.targetDate = "2026-11-27";

  const badDeliveryAndDate = validateStep4(draft, refDate);
  assert.equal(badDeliveryAndDate.valid, false);
  assert.ok(badDeliveryAndDate.errors.addressLine);
  assert.ok(badDeliveryAndDate.errors.city);
  assert.ok(badDeliveryAndDate.errors.targetDate);

  draft.delivery.addressLine = "Jl. Kaliurang KM 7, Sleman, Yogyakarta";
  draft.delivery.city = "Sleman";
  draft.delivery.postalCode = "55281";
  draft.targetDate = "2026-12-10";
  assert.equal(validateStep4(draft, refDate).valid, true);
});

test("validateStep5 mewajibkan seluruh langkah valid dan persetujuan alur penawaran", () => {
  const refDate = new Date("2026-11-25T10:00:00.000Z");
  const draft = createInitialOrderDraft();
  draft.categoryId = "kebaya";
  draft.designSource = "celmira";
  draft.selectedCelmiraDesignId = "celmira-kebaya-brokat-panjang";
  draft.measurements.values = {
    bust: "92",
    waist: "74",
    hip: "98",
    shoulderWidth: "38",
    sleeveLength: "56",
    garmentLength: "105",
    neckCircumference: "36",
  };
  draft.customer = {
    fullName: "Nadia Putri",
    whatsapp: "081234567890",
    email: "",
  };
  draft.delivery.method = "pickup";
  draft.targetDate = "2026-12-15";

  assert.equal(validateStep5(draft, refDate).valid, false);
  draft.agreedToTerms = true;
  assert.equal(validateStep5(draft, refDate).valid, true);
});

test("buildPreliminaryCostEstimate memisahkan komponen biaya dan tidak mengenakan ongkir untuk self pickup", () => {
  const draft = createInitialOrderDraft();
  draft.categoryId = "kebaya";
  draft.specifications = getCategoryDefaultSpecifications("kebaya");
  draft.delivery.method = "pickup";

  const pickupEstimate = buildPreliminaryCostEstimate(draft);
  assert.match(pickupEstimate.tailoringFeeLabel, /Belum dihitung/i);
  assert.match(pickupEstimate.addOnFeeLabel, /Belum dihitung/i);
  assert.match(pickupEstimate.shippingFeeLabel, /Tidak dikenakan/i);
  assert.equal(pickupEstimate.shippingNotCharged, true);

  draft.delivery.method = "shipping";
  const deliveryEstimate = buildPreliminaryCostEstimate(draft);
  assert.match(deliveryEstimate.shippingFeeLabel, /Belum dihitung/i);
  assert.equal(deliveryEstimate.shippingNotCharged, false);
});

test("validateStep4 memvalidasi kontak alternatif bila diisi", () => {
  const refDate = new Date("2026-11-25T10:00:00.000Z");
  const draft = createInitialOrderDraft();
  draft.customer.fullName = "Rina Wijaya";
  draft.customer.whatsapp = "081234567890";
  draft.customer.alternativeContact = "123";
  draft.targetDate = "2026-12-10";

  const shortAlt = validateStep4(draft, refDate);
  assert.equal(shortAlt.valid, false);
  assert.ok(shortAlt.errors.alternativeContact);

  draft.customer.alternativeContact = "081987654321 (Ibu)";
  assert.equal(validateStep4(draft, refDate).valid, true);
});

test("getCategorySpecificationConfig menyesuaikan kain, motif, model, finishing, dan ukuran per kategori", () => {
  const kemeja = getCategorySpecificationConfig("kemeja-pria");
  assert.equal(kemeja.details.supportsLace, false);
  assert.equal(kemeja.details.supportsCollar, true);
  assert.ok(kemeja.details.fabrics.some((f) => f.value.includes("Poplin")));
  assert.ok(kemeja.details.motifs.some((m) => m.value.includes("Kotak")));
  assert.ok(kemeja.measurementFields.some((f) => f.key === "wristCircumference"));

  const mukena = getCategorySpecificationConfig("mukena");
  assert.equal(mukena.details.supportsCollar, false);
  assert.equal(mukena.details.supportsLace, true);
  assert.ok(mukena.details.sleeves.some((s) => s.value.includes("Terusan")));
  assert.ok(mukena.measurementFields.some((f) => f.key === "skirtLength"));

  const kebaya = getCategorySpecificationConfig("kebaya");
  assert.equal(kebaya.details.supportsLace, true);
  assert.equal(kebaya.details.supportsEmbroidery, true);
  assert.ok(kebaya.measurementFields.some((f) => f.key === "armCircumference"));
});

test("reconcileDraftForCategorySwitch meminta konfirmasi saat pilihan kustom berubah kategori", () => {
  const draft = createInitialOrderDraft();
  draft.categoryId = "kebaya";
  draft.specifications = {
    ...getCategoryDefaultSpecifications("kebaya"),
    colorName: "Merah",
    colorHex: "#b91c1c",
    sleeveStyle: "Lengan Puff",
  };
  draft.measurements.values.bust = "96";

  const switched = reconcileDraftForCategorySwitch(draft, "kemeja-pria");
  assert.equal(switched.requiresConfirmation, true);
  assert.ok(switched.resetSummary.length > 0);
  assert.equal(switched.nextDraft.categoryId, "kemeja-pria");
  assert.notEqual(switched.nextDraft.specifications.sleeveStyle, "Lengan Puff");
  assert.equal(switched.nextDraft.specifications.laceDetail, "Tanpa renda tambahan");
});
