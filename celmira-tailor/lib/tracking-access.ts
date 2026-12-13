/**
 * Aturan akses detail pesanan pada `/api/track/[orderCode]`.
 *
 * - Admin dan pengunjung yang sudah lolos 2FA (cookie tracking) selalu boleh.
 * - Pemilik sesi guest hanya boleh membuka pesanan milik sesi itu.
 * - Pemilik sesi akun hanya boleh membuka pesanan milik akun itu
 *   (`customer_account_id`), bukan sekadar nomor telepon yang sama.
 * - Selain itu wajib verifikasi 2FA.
 */
export type TrackingAccessContext = {
  isAdmin: boolean;
  hasTrackingSession: boolean;
  customerSessionId: string | null;
  customerAccountId: string | null;
  orderCustomerSessionId: string | null;
  orderCustomerAccountId: string | null;
};

export function canAccessOrderTracking(context: TrackingAccessContext): boolean {
  if (context.isAdmin || context.hasTrackingSession) return true;

  if (
    context.customerSessionId &&
    context.orderCustomerSessionId &&
    context.customerSessionId === context.orderCustomerSessionId
  ) {
    return true;
  }

  if (
    context.customerAccountId &&
    context.orderCustomerAccountId &&
    context.customerAccountId === context.orderCustomerAccountId
  ) {
    return true;
  }

  return false;
}
