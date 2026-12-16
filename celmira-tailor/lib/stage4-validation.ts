import type { OrderDraft } from "./types/tailor";

export function addWorkingDays(start: Date, workingDays: number): string {
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  let added = 0;
  while (added < workingDays) {
    cursor.setDate(cursor.getDate() + 1);
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) {
      added += 1;
    }
  }
  const yyyy = cursor.getFullYear();
  const mm = String(cursor.getMonth() + 1).padStart(2, "0");
  const dd = String(cursor.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function getAltContactError(type: string, value: string): string | null {
  const altVal = value.trim();
  if (!altVal) return null;
  if (
    (type === "Nomor Telepon" || type === "WhatsApp Lain") &&
    (/[^0-9]/.test(altVal) || altVal.length < 9 || altVal.length > 15)
  ) {
    return `Format ${type} tidak valid (harus 9–15 digit angka).`;
  }
  if (type === "Instagram" || type === "TikTok" || type === "Twitter/X") {
    if (!altVal.startsWith("@") || altVal.length < 5 || !/^@[A-Za-z0-9._]{4,30}$/.test(altVal)) {
      return `Username ${type} wajib diawali @ dan minimal 5 karakter (contoh: @celmira.tailor).`;
    }
  }
  if (type === "LINE" && !/^[A-Za-z0-9._-]{2,30}$/.test(altVal)) {
    return "Format ID LINE tidak valid (minimal 2 karakter tanpa spasi).";
  }
  if (type === "Telegram") {
    if (!altVal.startsWith("@") || altVal.length < 5 || !/^@[A-Za-z0-9_]{4,32}$/.test(altVal)) {
      return "Username Telegram wajib diawali @ dan minimal 5 karakter (contoh: @celmira.tailor).";
    }
  }
  if (type === "Facebook" && altVal.length < 3) {
    return "Masukkan nama atau tautan profil Facebook yang valid.";
  }
  if (type === "Email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(altVal)) {
    return "Format alamat Email tidak valid (contoh: nama@domain.com).";
  }
  return null;
}

export type Stage4Issue = {
  checkpointId: 1 | 2 | 3 | 4;
  fieldId: string;
  message: string;
};

export function findFirstStage4Issue(
  draft: OrderDraft,
  minWorkingDate: string
): Stage4Issue | null {
  const { customer, delivery, targetDate } = draft;
  const altType = customer.alternativeContactType || "";

  // Checkpoint 1: Identitas Pelanggan
  if (!customer.fullName.trim()) {
    return {
      checkpointId: 1,
      fieldId: "cp1-fullname",
      message: "Nama lengkap wajib diisi.",
    };
  }
  if (/\d/.test(customer.fullName)) {
    return {
      checkpointId: 1,
      fieldId: "cp1-fullname",
      message: "Harap masukkan nama dengan benar (tidak boleh mengandung angka).",
    };
  }
  if (!customer.whatsapp.trim()) {
    return {
      checkpointId: 1,
      fieldId: "cp1-whatsapp",
      message: "Nomor Aktif (WhatsApp) wajib diisi.",
    };
  }
  if (
    /[^0-9]/.test(customer.whatsapp.trim()) ||
    customer.whatsapp.trim().length < 9 ||
    customer.whatsapp.trim().length > 15
  ) {
    return {
      checkpointId: 1,
      fieldId: "cp1-whatsapp",
      message: "Harap isi dengan nomor telepon yang valid (9–15 digit angka).",
    };
  }
  if (!altType) {
    return {
      checkpointId: 1,
      fieldId: "cp1-alt-type",
      message: "Pilih jenis kontak alternatif terlebih dahulu.",
    };
  }
  if (!customer.alternativeContact?.trim()) {
    return {
      checkpointId: 1,
      fieldId: "cp1-alt-contact",
      message: "Informasi kontak alternatif wajib diisi.",
    };
  }
  const altErr = getAltContactError(altType, customer.alternativeContact);
  if (altErr) {
    return {
      checkpointId: 1,
      fieldId: "cp1-alt-contact",
      message: altErr,
    };
  }

  // Checkpoint 2: Batas Waktu Pesanan
  if (!targetDate) {
    return {
      checkpointId: 2,
      fieldId: "cp2-target-date",
      message: "Batas waktu pesanan wajib dipilih.",
    };
  }
  if (targetDate < minWorkingDate) {
    return {
      checkpointId: 2,
      fieldId: "cp2-target-date",
      message: "Batas waktu pesanan minimal 7 hari kerja.",
    };
  }

  // Checkpoint 3: Metode Penerimaan Pesanan
  if (delivery.method === "shipping") {
    if (!delivery.recipientName?.trim()) {
      return {
        checkpointId: 3,
        fieldId: "cp3-recipient-name",
        message: "Nama penerima wajib diisi.",
      };
    }
    if (/\d/.test(delivery.recipientName)) {
      return {
        checkpointId: 3,
        fieldId: "cp3-recipient-name",
        message: "Harap masukkan nama penerima dengan benar.",
      };
    }
    const recPhone = delivery.recipientPhone?.trim() ?? "";
    if (!recPhone) {
      return {
        checkpointId: 3,
        fieldId: "cp3-recipient-phone",
        message: "Nomor penerima wajib diisi.",
      };
    }
    if (/[^0-9]/.test(recPhone) || recPhone.length < 9 || recPhone.length > 15) {
      return {
        checkpointId: 3,
        fieldId: "cp3-recipient-phone",
        message: "Harap isi dengan nomor telepon yang valid (9–15 digit angka).",
      };
    }
    const country = delivery.country?.trim() || (delivery.province?.trim() ? "Indonesia" : "");
    if (!country) {
      return {
        checkpointId: 3,
        fieldId: "cp3-country",
        message: "Negara tujuan pengiriman wajib diisi.",
      };
    }
    if (!delivery.province?.trim()) {
      return {
        checkpointId: 3,
        fieldId: "cp3-province",
        message: "Provinsi tujuan pengiriman wajib diisi.",
      };
    }
    if (!delivery.city.trim()) {
      return {
        checkpointId: 3,
        fieldId: "cp3-city",
        message: "Kota/Kabupaten tujuan pengiriman wajib diisi.",
      };
    }
    if (!delivery.district?.trim()) {
      return {
        checkpointId: 3,
        fieldId: "cp3-district",
        message: "Kecamatan tujuan pengiriman wajib diisi.",
      };
    }
    if (!delivery.subdistrict?.trim()) {
      return {
        checkpointId: 3,
        fieldId: "cp3-subdistrict",
        message: "Kelurahan/Desa tujuan pengiriman wajib diisi.",
      };
    }
    if (!delivery.postalCode.trim()) {
      return {
        checkpointId: 3,
        fieldId: "cp3-postal",
        message: "Kode Pos tujuan pengiriman wajib diisi.",
      };
    }
    if (!/^[0-9]{5}$/.test(delivery.postalCode.trim())) {
      return {
        checkpointId: 3,
        fieldId: "cp3-postal",
        message: "Kode Pos harus terdiri dari 5 digit angka.",
      };
    }
  }

  // Checkpoint 4: Informasi Pembayaran dan Biaya
  if (!delivery.settlementMethod) {
    return {
      checkpointId: 4,
      fieldId: "cp4-settlement-method",
      message: "Pilih metode pembayaran pelunasan (Transfer atau COD) terlebih dahulu.",
    };
  }

  return null;
}
