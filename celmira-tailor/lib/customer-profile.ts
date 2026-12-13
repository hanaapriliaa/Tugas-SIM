import type { DeliveryDetails, DeliveryMethod, OrderDraft } from "./types/tailor.ts";

/**
 * Profil pelanggan yang tersimpan pada akun dan dipakai ulang pada pesanan
 * berikutnya. Nomor WhatsApp tetap harus nomor akun (divalidasi server).
 */
export type SavedCustomerProfile = {
  fullName?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  delivery?: Partial<DeliveryDetails> | null;
};

const DELIVERY_TEXT_KEYS = [
  "recipientName",
  "recipientPhone",
  "addressLine",
  "subdistrict",
  "district",
  "city",
  "province",
  "country",
  "postalCode",
  "landmark",
  "courierNote",
] as const;

const DELIVERY_TEXT_MAX_LENGTH = 200;

function readText(source: Record<string, unknown>, key: string): string | undefined {
  const value = source[key];
  if (typeof value !== "string") return undefined;
  const clean = value.trim().slice(0, DELIVERY_TEXT_MAX_LENGTH);
  return clean || undefined;
}

/**
 * Membersihkan data pengiriman yang datang dari klien sebelum disimpan ke akun.
 * Hanya field yang dikenal yang dipertahankan agar payload JSON tidak menjadi
 * tempat menyimpan data sembarang.
 */
export function sanitizeDeliveryProfile(raw: unknown): DeliveryDetails | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const source = raw as Record<string, unknown>;
  const method: DeliveryMethod | null =
    source.method === "shipping" ? "shipping" : source.method === "pickup" ? "pickup" : null;
  if (!method) return null;

  const result: DeliveryDetails = {
    method,
    addressLine: "",
    city: "",
    postalCode: "",
    courierNote: "",
  };

  for (const key of DELIVERY_TEXT_KEYS) {
    const text = readText(source, key);
    if (text) {
      (result as unknown as Record<string, string>)[key] = text;
    }
  }

  if (typeof source.mapLat === "number" && Number.isFinite(source.mapLat)) {
    result.mapLat = source.mapLat;
  }
  if (typeof source.mapLng === "number" && Number.isFinite(source.mapLng)) {
    result.mapLng = source.mapLng;
  }
  if (source.settlementMethod === "Transfer" || source.settlementMethod === "COD") {
    result.settlementMethod = source.settlementMethod;
  }

  return result;
}

function hasDeliveryAddress(delivery: DeliveryDetails): boolean {
  return Boolean(
    delivery.addressLine.trim() ||
      delivery.recipientName?.trim() ||
      delivery.city.trim() ||
      delivery.postalCode.trim()
  );
}

/**
 * Mengisi draf pesanan baru dari profil akun. Nilai yang sudah diisi pelanggan
 * pada draf tidak ditimpa, sehingga pelanggan tetap bisa mengubahnya.
 */
export function mergeSavedProfileIntoDraft(
  draft: OrderDraft,
  profile: SavedCustomerProfile | null | undefined
): OrderDraft {
  if (!profile) return draft;

  const customer = {
    ...draft.customer,
    fullName: draft.customer.fullName.trim()
      ? draft.customer.fullName
      : profile.fullName?.trim() || "",
    whatsapp: draft.customer.whatsapp.trim()
      ? draft.customer.whatsapp
      : profile.whatsapp?.trim() || "",
    email: draft.customer.email.trim() ? draft.customer.email : profile.email?.trim() || "",
  };

  const savedDelivery = sanitizeDeliveryProfile(profile.delivery);
  let delivery = draft.delivery;
  if (savedDelivery && !hasDeliveryAddress(draft.delivery)) {
    delivery = {
      ...savedDelivery,
      // Pertahankan catatan draf bila sudah ada isinya.
      courierNote: draft.delivery.courierNote.trim() || savedDelivery.courierNote,
    };
  }

  return { ...draft, customer, delivery };
}

/** Label bagian daftar pesanan akun: aktif vs selesai/arsip. */
export function isArchivedOrderStatus(status: string): boolean {
  return status === "selesai" || status === "dibatalkan";
}

export function groupOrdersByActivity<T extends { status: string }>(
  orders: readonly T[]
): { active: T[]; completed: T[] } {
  const active: T[] = [];
  const completed: T[] = [];
  for (const order of orders) {
    if (isArchivedOrderStatus(order.status)) completed.push(order);
    else active.push(order);
  }
  return { active, completed };
}

/** Menyamarkan nomor telepon untuk ditampilkan di halaman akun. */
export function maskPhoneNumber(value: string): string {
  const digits = (value ?? "").replace(/\D/g, "");
  if (digits.length <= 6) return digits;
  return `${digits.slice(0, 4)}${"•".repeat(Math.max(3, digits.length - 8))}${digits.slice(-4)}`;
}
