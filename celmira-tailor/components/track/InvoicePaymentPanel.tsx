"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { StatusBadge } from "@/components/track/StatusBadge";
import { buttonClass } from "@/components/ui/ButtonLink";
import { FieldErrorMessage, StatusMessage } from "@/components/ui/StatusMessage";
import {
  AlertCircleIcon,
  CheckIcon,
  ClockIcon,
  FileTextIcon,
  ReceiptIcon,
  ShieldIcon,
  UploadIcon,
} from "@/components/ui/icons";
import { createImageThumbnail, formatFileSize } from "@/lib/attachments";
import { validateAttachmentFile } from "@/lib/booking-validation";
import {
  getInvoicePaymentView,
  getVerificationStatusBadge,
  type InvoicePaymentView,
  type InvoiceVerificationBadge,
} from "@/lib/invoice-payment-view";
import {
  formatDateOnlyId,
  formatDateTimeId,
  formatRupiah,
  getDpDeadlineState,
  getLatestPaymentByStage,
  isPaymentVerified,
} from "@/lib/order-tracking";
import type {
  AdminPaymentConfig,
  PaymentRecord,
  PaymentStage,
  SubmittedOrder,
} from "@/lib/types/tailor";

type ProofUploadPayload = {
  stage: PaymentStage;
  file: File;
  customerNote?: string;
};

type InvoicePaymentPanelProps = {
  order: SubmittedOrder;
  paymentConfig: AdminPaymentConfig;
  onRespondQuote: (
    decision: "approve" | "reject",
    rejectionReason?: string
  ) => void | Promise<void>;
  onUploadProof: (payload: ProofUploadPayload) => boolean | void | Promise<boolean | void>;
  isBusy?: boolean;
  feedbackMessage?: string | null;
  errorMessage?: string | null;
};

const TARGET_PROOF_IMAGE_BYTES = 450 * 1024;

async function prepareProofImageFile(file: File): Promise<File> {
  if (
    typeof window === "undefined" ||
    file.type.toLowerCase() === "application/pdf" ||
    file.size <= TARGET_PROOF_IMAGE_BYTES
  ) {
    return file;
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1400;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const nextName = file.name.replace(/\.[^.]+$/, "") + ".jpg";
            resolve(new File([blob], nextName, { type: "image/jpeg" }));
          },
          "image/jpeg",
          0.8
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}


type PaymentProofUploaderProps = {
  stage: PaymentStage;
  disabled: boolean;
  onUpload: (payload: ProofUploadPayload) => boolean | void | Promise<boolean | void>;
};

function PaymentProofUploader({ stage, disabled, onUpload }: PaymentProofUploaderProps) {
  const [selectedFile, setSelectedFile] = useState<{
    file: File;
    name: string;
    mimeType: string;
    size: number;
    previewDataUrl?: string;
  } | null>(null);
  const [customerNote, setCustomerNote] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const validationError = validateAttachmentFile(file);
    if (validationError) {
      setFileError(validationError);
      setSelectedFile(null);
      return;
    }

    setFileError(null);
    setIsReading(true);
    try {
      const preparedFile = await prepareProofImageFile(file);
      const isPdf = preparedFile.type.toLowerCase() === "application/pdf";
      const previewDataUrl = isPdf ? undefined : await createImageThumbnail(preparedFile);
      setSelectedFile({
        file: preparedFile,
        name: preparedFile.name,
        mimeType: preparedFile.type,
        size: preparedFile.size,
        previewDataUrl,
      });
    } finally {
      setIsReading(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile) {
      setFileError("Pilih file bukti pembayaran (JPG, PNG, WEBP, atau PDF) terlebih dahulu.");
      return;
    }
    const ok = await onUpload({
      stage,
      file: selectedFile.file,
      customerNote: customerNote.trim() || undefined,
    });
    if (ok !== false) {
      setSelectedFile(null);
      setCustomerNote("");
      setFileError(null);
    }
  };

  const inputId = `proof-upload-${stage}`;

  return (
    <div className="mt-5 rounded-2xl border border-cocoa/15 bg-ivory p-4 sm:p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cocoa">
        Unggah Bukti Pembayaran {stage === "dp" ? "DP (50%)" : "Pelunasan"}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        Format yang diterima: JPG, PNG, WEBP, atau PDF (maks. 5 MB). Status pembayaran baru berubah
        menjadi lunas/terverifikasi setelah diperiksa manual oleh admin.
      </p>

      <div className="mt-3 flex flex-col gap-3">
        <label
          className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-cocoa/30 bg-cream/45 px-4 py-5 text-center transition-colors hover:border-cocoa/60 hover:bg-cream/75 ${
            disabled ? "pointer-events-none opacity-60" : ""
          }`}
          htmlFor={inputId}
        >
          <UploadIcon className="h-5 w-5 text-cocoa" />
          <span className="text-xs font-medium text-espresso">
            {isReading
              ? "Memproses file bukti..."
              : selectedFile
                ? `Terpilih: ${selectedFile.name} (${formatFileSize(selectedFile.size)})`
                : "Klik untuk memilih gambar atau PDF bukti transfer QRIS"}
          </span>
          <input
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="sr-only"
            disabled={disabled || isReading}
            id={inputId}
            onChange={handleFileChange}
            type="file"
          />
        </label>

        {selectedFile?.previewDataUrl ? (
          <div className="overflow-hidden rounded-xl border border-cocoa/15 bg-cream/30 p-2">
            <img
              alt={`Pratinjau ${selectedFile.name}`}
              className="mx-auto max-h-[120px] w-auto max-w-[120px] rounded-lg object-contain"
              src={selectedFile.previewDataUrl}
            />
          </div>
        ) : null}

        <div>
          <label
            className="block text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-muted"
            htmlFor={`${inputId}-note`}
          >
            Catatan Pembayaran (Opsional)
          </label>
          <input
            className="mt-1 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso placeholder:text-muted/65 focus:border-cocoa focus:outline-none"
            disabled={disabled}
            id={`${inputId}-note`}
            onChange={(event) => setCustomerNote(event.target.value)}
            placeholder="Contoh: Transfer QRIS atas nama Nadia pukul 14.20"
            type="text"
            value={customerNote}
          />
        </div>

        <FieldErrorMessage message={fileError} />

        <div className="flex justify-end">
          <button
            className={buttonClass("solid")}
            disabled={disabled || isReading || !selectedFile}
            onClick={() => void handleSubmit()}
            type="button"
          >
            {disabled ? "Mengunggah..." : "Kirim Bukti untuk Verifikasi Admin"}
          </button>
        </div>
      </div>
    </div>
  );
}

function OfficialQrisBox({ config }: { config: AdminPaymentConfig }) {
  const qrisSrc = config.qrisImageUrl ?? config.qrisImageDataUrl;
  return (
    <div className="rounded-2xl border border-cocoa/15 bg-cream/55 p-4 sm:p-5">
      <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
        QRIS Resmi Celmira Boutique
      </p>

      {qrisSrc ? (
        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="w-full max-w-[190px] shrink-0 overflow-hidden rounded-2xl border border-cocoa/15 bg-white p-2.5">
            <img
              alt={
                config.qrisMerchantName
                  ? `QRIS resmi ${config.qrisMerchantName}`
                  : "QRIS resmi Celmira Boutique"
              }
              className="h-auto w-full object-contain"
              src={qrisSrc}
            />
          </div>
          <div className="space-y-2 text-xs leading-relaxed text-muted">
            {config.qrisMerchantName ? (
              <p className="text-sm font-semibold text-espresso">{config.qrisMerchantName}</p>
            ) : null}
            <p>{config.paymentInstructions}</p>
            {config.qrisUpdatedAt ? (
              <p className="text-[0.6875rem] text-muted">
                Diperbarui admin: {formatDateTimeId(config.qrisUpdatedAt)}
              </p>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="mt-3 flex items-start gap-3 rounded-xl border border-rose/40 bg-ivory p-3.5 text-xs leading-relaxed text-muted">
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-cocoa" />
          <div>
            <p className="font-semibold text-espresso">QRIS resmi Celmira belum tersedia</p>
            <p className="mt-1">
              Tim Celmira Boutique belum mengaktifkan kode QRIS resmi pada tagihan ini, sehingga
              pembayaran melalui QRIS belum dapat dilakukan untuk sementara. Demi keamanan
              transaksi, jangan mengirim dana ke rekening atau kode QR pengganti; silakan tunggu
              pembaruan atau hubungi tim butik melalui halaman Chat.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function UploadedProofSummary({ record }: { record: PaymentRecord }) {
  if (!record.proofFileName) return null;
  const isPdf =
    record.proofMimeType === "application/pdf" || /\.pdf$/i.test(record.proofFileName);

  return (
    <div className="mt-4 rounded-2xl border border-cocoa/14 bg-ivory p-4 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-48">
          {record.proofPreviewDataUrl && isPdf ? (
            <a
              className="inline-flex max-w-full items-center gap-2 font-medium text-espresso transition-colors hover:text-cocoa hover:underline"
              href={record.proofPreviewDataUrl}
              rel="noreferrer"
              target="_blank"
            >
              <FileTextIcon className="h-4 w-4 shrink-0 text-cocoa" />
              <span className="break-all">{record.proofFileName}</span>
            </a>
          ) : (
            <p className="flex min-w-0 items-center gap-2 font-medium text-espresso">
              <FileTextIcon className="h-4 w-4 shrink-0 text-cocoa" />
              <span className="break-all">{record.proofFileName}</span>
            </p>
          )}
          <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-muted">
            {record.proofSize ? <span>{formatFileSize(record.proofSize)}</span> : null}
            {record.proofUploadedAt ? (
              <span>Diunggah: {formatDateTimeId(record.proofUploadedAt)}</span>
            ) : null}
          </div>
        </div>

        {record.proofPreviewDataUrl && !isPdf ? (
          <a
            aria-label={`Buka bukti pembayaran ${record.proofFileName}`}
            className="block shrink-0 overflow-hidden rounded-xl border border-cocoa/15 bg-cream/30 p-1.5 transition-colors hover:border-cocoa/45"
            href={record.proofPreviewDataUrl}
            rel="noreferrer"
            target="_blank"
          >
            <img
              alt={`Bukti pembayaran ${record.proofFileName}`}
              className="h-auto max-h-[120px] w-auto max-w-[120px] rounded-lg object-contain"
              src={record.proofPreviewDataUrl}
            />
          </a>
        ) : null}
      </div>

      {record.customerNote ? (
        <p className="mt-2.5 text-muted">
          <strong className="font-medium text-espresso">Catatan pelanggan:</strong>{" "}
          {record.customerNote}
        </p>
      ) : null}

      {record.verificationStatus === "terverifikasi" && record.verifiedAt ? (
        <p className="mt-2.5 flex items-center gap-1.5 font-medium text-emerald-800">
          <CheckIcon className="h-4 w-4" />
          {record.stage === "dp" ? "DP Dibayar · " : "Lunas · "}Diverifikasi admin pada{" "}
          {formatDateTimeId(record.verifiedAt)}
          {record.adminNote ? ` — ${record.adminNote}` : ""}
        </p>
      ) : null}

      {record.verificationStatus === "ditolak" ? (
        <p className="mt-2.5 rounded-xl border border-red-800/20 bg-red-50 px-3 py-2 font-medium text-red-900">
          Ditolak admin: {record.adminNote || "Bukti pembayaran belum sesuai."} Silakan unggah
          ulang bukti pembayaran yang benar.
        </p>
      ) : null}
    </div>
  );
}

function badgeClassForTone(tone: InvoiceVerificationBadge["tone"]): string {
  if (tone === "success") {
    return "border-status-success-border bg-status-success-bg text-status-success-text";
  }
  if (tone === "info") {
    return "border-status-info-border bg-status-info-bg text-status-info-text";
  }
  if (tone === "danger") {
    return "border-red-800/25 bg-red-50 text-red-900";
  }
  return "border-status-warning-border bg-status-warning-bg text-status-warning-text";
}

function PaymentSummarySection({
  order,
  view,
}: {
  order: SubmittedOrder;
  view: InvoicePaymentView;
}) {
  const { summary } = view;
  const latestDp = getLatestPaymentByStage(order, "dp");
  const latestSettlement = getLatestPaymentByStage(order, "pelunasan");

  const dpBadge: InvoiceVerificationBadge = summary.dpVerified
    ? { label: "DP Dibayar", tone: "success" }
    : latestDp?.verificationStatus === "menunggu_verifikasi_admin"
      ? { label: "Verifikasi", tone: "info" }
      : latestDp?.verificationStatus === "ditolak"
        ? { label: "Ditolak", tone: "danger" }
        : { label: "Belum Bayar", tone: "warning" };

  const settlementBadge: InvoiceVerificationBadge = summary.settlementVerified
    ? { label: "Lunas", tone: "success" }
    : latestSettlement?.verificationStatus === "menunggu_verifikasi_admin"
      ? { label: "Verifikasi", tone: "info" }
      : latestSettlement?.verificationStatus === "ditolak"
        ? { label: "Ditolak", tone: "danger" }
        : { label: "Belum Bayar", tone: "warning" };

  const shippingBadge: InvoiceVerificationBadge =
    order.delivery.method === "pickup" || summary.settlementVerified
      ? { label: "Lunas", tone: "success" }
      : { label: "Belum Bayar", tone: "warning" };

  const breakdown = [
    { label: "DP 50%", value: formatRupiah(summary.dpAmount), badge: dpBadge },
    {
      label: "Pelunasan",
      value: formatRupiah(summary.settlementAmount),
      badge: settlementBadge,
    },
    {
      label: "Ongkir",
      value:
        order.delivery.method === "pickup"
          ? "Rp 0"
          : order.invoice.shippingFee !== null
            ? formatRupiah(summary.shippingFee)
            : "Menunggu",
      badge: shippingBadge,
    },
  ];

  return (
    <div className="rounded-2xl border border-cocoa/14 bg-cream/45 p-4 sm:p-5">
      <dl className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-3">
        <div className="rounded-xl border border-cocoa/12 bg-ivory px-3.5 py-3">
          <dt className="text-[0.6875rem] font-medium uppercase tracking-[0.1em] text-muted">
            Total Biaya
          </dt>
          <dd className="mt-1 font-[family-name:var(--font-display)] text-lg text-espresso">
            {formatRupiah(summary.totalAmount)}
          </dd>
        </div>
        <div className="rounded-xl border border-status-success-border/70 bg-status-success-bg/60 px-3.5 py-3">
          <dt className="text-[0.6875rem] font-medium uppercase tracking-[0.1em] text-status-success-text/80">
            Sudah Dibayar
          </dt>
          <dd className="mt-1 font-[family-name:var(--font-display)] text-lg text-status-success-text">
            {formatRupiah(summary.paidAmount)}
          </dd>
        </div>
        <div className="rounded-xl border border-status-warning-border/80 bg-status-warning-bg/60 px-3.5 py-3">
          <dt className="text-[0.6875rem] font-medium uppercase tracking-[0.1em] text-status-warning-text/80">
            Sisa Tagihan
          </dt>
          <dd className="mt-1 font-[family-name:var(--font-display)] text-lg text-status-warning-text">
            {formatRupiah(summary.remainingAmount)}
          </dd>
        </div>
      </dl>

      <div className="mt-4">
        <div className="flex items-center justify-between gap-3 text-[0.6875rem] font-medium text-muted">
          <span>Progres pembayaran</span>
          <span>{summary.progressPercent}%</span>
        </div>
        <div
          aria-label="Progres pembayaran"
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={summary.progressPercent}
          className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-cocoa/12"
          role="progressbar"
        >
          <div
            className="h-full rounded-full bg-status-success-text transition-[width] duration-500"
            style={{ width: `${summary.progressPercent}%` }}
          />
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-2 border-t border-cocoa/10 pt-3 min-[380px]:grid-cols-3">
        {breakdown.map((item) => (
          <div
            className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-xl border border-cocoa/10 bg-ivory/70 px-3 py-2"
            key={item.label}
          >
            <dt className="text-[0.6875rem] text-muted">{item.label}</dt>
            <dd className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-espresso">{item.value}</span>
              <span
                className={`rounded-full border px-1.5 py-0.5 text-[0.625rem] font-semibold ${badgeClassForTone(item.badge.tone)}`}
              >
                {item.badge.label}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function InvoicePaymentPanel({
  order,
  paymentConfig,
  onRespondQuote,
  onUploadProof,
  isBusy = false,
  feedbackMessage,
  errorMessage,
}: InvoicePaymentPanelProps) {
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  const latestDp = getLatestPaymentByStage(order, "dp");
  const latestSettlement = getLatestPaymentByStage(order, "pelunasan");
  const dpVerified = isPaymentVerified(order, "dp");
  const settlementVerified = isPaymentVerified(order, "pelunasan");
  const dpDeadline = getDpDeadlineState(order);
  const isCancelled = order.status === "dibatalkan";

  const canUploadDp =
    !isCancelled &&
    order.invoice.quoteStatus === "disetujui" &&
    !dpVerified &&
    latestDp?.verificationStatus !== "menunggu_verifikasi_admin";

  const canUploadSettlement =
    !isCancelled &&
    Boolean(order.invoice.settlementInvoiceNumber) &&
    !settlementVerified &&
    latestSettlement?.verificationStatus !== "menunggu_verifikasi_admin";

  const invoiceView = getInvoicePaymentView(order);
  const historyKey = invoiceView.historyInvoices.map((item) => item.stage).join("|");
  const [openHistory, setOpenHistory] = useState<Record<PaymentStage, boolean>>({
    dp: false,
    pelunasan: false,
  });

  useEffect(() => {
    const handleBeforePrint = () => {
      setOpenHistory({ dp: true, pelunasan: true });
    };
    window.addEventListener("beforeprint", handleBeforePrint);
    return () => window.removeEventListener("beforeprint", handleBeforePrint);
  }, [historyKey]);

  const toggleHistoryItem = (stage: PaymentStage) => {
    setOpenHistory((prev) => ({ ...prev, [stage]: !prev[stage] }));
  };

  const dpInvoiceDetails = (
    <>
      <div className="mt-4 space-y-2 rounded-2xl border border-cocoa/12 bg-ivory p-4 text-sm">
        <div className="flex items-center justify-between gap-4 text-muted">
          <span>Total Biaya Jahit Disetujui</span>
          <span>{formatRupiah(order.invoice.tailoringFee)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-cocoa/10 pt-2.5 font-semibold text-espresso">
          <span>Tagihan DP (50% Biaya Jahit)</span>
          <span className="font-[family-name:var(--font-display)] text-lg">
            {formatRupiah(order.invoice.dpAmount)}
          </span>
        </div>
        <p className="text-[0.6875rem] text-muted">
          Biaya pengiriman tidak ditagihkan pada tahap DP. Sisa 50% biaya jahit dan ongkos
          kirim (jika dikirim) ditagihkan pada Invoice Pelunasan.
        </p>
      </div>

      <div
        className={`mt-4 flex items-start gap-3 rounded-2xl border p-4 text-xs leading-relaxed ${
          dpDeadline.protectedByProofUpload
            ? "border-emerald-800/20 bg-emerald-50/75 text-emerald-900"
            : dpDeadline.requiresAdminReview
              ? "border-red-800/20 bg-red-50/75 text-red-900"
              : "border-cocoa/15 bg-ivory text-muted"
        }`}
      >
        {dpDeadline.protectedByProofUpload ? (
          <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0" />
        ) : (
          <ClockIcon className="mt-0.5 h-4 w-4 shrink-0" />
        )}
        <div>
          <p className="font-semibold">
            {dpDeadline.protectedByProofUpload
              ? "Terlindungi dari pembatalan otomatis"
              : dpDeadline.requiresAdminReview
                ? "Batas pembayaran DP 24 jam telah terlewati"
                : "Segera selesaikan pembayaran DP (batas 24 jam)"}
          </p>
          <p className="mt-0.5">{dpDeadline.summary}</p>
        </div>
      </div>

      {!dpVerified && !isCancelled ? (
        <div className="mt-4">
          <OfficialQrisBox config={paymentConfig} />
        </div>
      ) : null}

      {latestDp ? <UploadedProofSummary record={latestDp} /> : null}

      {canUploadDp ? (
        <PaymentProofUploader
          disabled={isCancelled || isBusy}
          onUpload={onUploadProof}
          stage="dp"
        />
      ) : null}
    </>
  );

  const settlementInvoiceDetails = (
    <>
      <div className="mt-4 space-y-2 rounded-2xl border border-cocoa/12 bg-ivory p-4 text-sm">
        <div className="flex items-center justify-between gap-4 text-muted">
          <span>Sisa Biaya Jahit (50%)</span>
          <span>{formatRupiah(order.invoice.settlementTailoringAmount)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-muted">
          <span>
            {order.delivery.method === "shipping"
              ? "Biaya Pengiriman (Terpisah)"
              : "Biaya Pengiriman (Ambil Sendiri di Butik)"}
          </span>
          <span>
            {order.delivery.method === "shipping"
              ? formatRupiah(order.invoice.shippingFee)
              : "Rp 0 (Gratis)"}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-cocoa/10 pt-2.5 font-semibold text-espresso">
          <span>Total Tagihan Pelunasan</span>
          <span className="font-[family-name:var(--font-display)] text-lg">
            {formatRupiah(order.invoice.settlementTotalAmount)}
          </span>
        </div>
      </div>

      {!settlementVerified && !isCancelled ? (
        <div className="mt-4">
          <OfficialQrisBox config={paymentConfig} />
        </div>
      ) : null}

      {latestSettlement ? <UploadedProofSummary record={latestSettlement} /> : null}

      {canUploadSettlement ? (
        <PaymentProofUploader
          disabled={isCancelled || isBusy}
          onUpload={onUploadProof}
          stage="pelunasan"
        />
      ) : null}
    </>
  );

  return (
    <section
      className="scroll-mt-24 space-y-5 rounded-[1.75rem] border border-cocoa/14 bg-ivory p-6 focus:outline-none sm:p-7"
      id="invoice-panel"
      tabIndex={-1}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cocoa/10 pb-4">
        <h2 className="font-[family-name:var(--font-display)] text-xl text-espresso sm:text-2xl">
          Invoice &amp; Pembayaran
        </h2>

        {order.invoice.tailoringFee ? (
          <button
            className="no-print inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-cocoa/25 bg-ivory px-4 py-2 text-xs font-medium text-espresso transition-colors hover:border-espresso"
            onClick={() => window.print()}
            type="button"
          >
            <FileTextIcon className="h-3.5 w-3.5 text-cocoa" />
            Cetak PDF
          </button>
        ) : null}
      </div>

      <ul className="space-y-1.5 rounded-2xl border border-cocoa/12 bg-cream/55 px-4 py-3 text-sm leading-relaxed text-espresso">
        <li>Tahap 1: DP 50% dibayar sebelum produksi dimulai.</li>
        <li>Tahap 2: Pelunasan 50% + ongkir (bila dikirim) setelah jahitan selesai.</li>
      </ul>

      {order.invoice.tailoringFee !== null ? (
        <PaymentSummarySection order={order} view={invoiceView} />
      ) : null}

      {feedbackMessage ? (
        <StatusMessage variant="success">{feedbackMessage}</StatusMessage>
      ) : null}

      {errorMessage ? (
        <StatusMessage variant="error">{errorMessage}</StatusMessage>
      ) : null}

      {/* Status 0: Belum ada penawaran dari admin */}
      {order.invoice.quoteStatus === "belum_dikirim" ? (
        <p className="rounded-2xl border border-cocoa/14 bg-cream/55 px-4 py-3 text-sm font-medium text-espresso">
          Menunggu harga dari admin
        </p>
      ) : null}

      {/* Status 1: Penawaran dikirim — Menunggu persetujuan pelanggan */}
      {order.invoice.quoteStatus === "menunggu_persetujuan" && !isCancelled ? (
        <div className="rounded-2xl border border-cocoa/25 bg-cream/75 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ReceiptIcon className="h-4 w-4 text-cocoa" />
              <h4 className="font-[family-name:var(--font-display)] text-lg text-espresso">
                Penawaran Harga Akhir Siap Ditinjau
              </h4>
            </div>
            <StatusBadge label="Menunggu Persetujuan Anda" tone="info" />
          </div>

          <dl className="mt-4 grid gap-3 rounded-2xl border border-cocoa/12 bg-ivory p-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
                Total Biaya Jahit
              </dt>
              <dd className="mt-1 font-semibold text-espresso">
                {formatRupiah(order.invoice.tailoringFee)}
              </dd>
            </div>
            <div>
              <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
                DP 50% (Tahap 1)
              </dt>
              <dd className="mt-1 font-semibold text-espresso">
                {formatRupiah(order.invoice.dpAmount)}
              </dd>
            </div>
            <div>
              <dt className="text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
                Sisa 50% + Pengiriman
              </dt>
              <dd className="mt-1 font-medium text-espresso">
                {formatRupiah(order.invoice.settlementTailoringAmount)}
                <span className="block text-[0.6875rem] text-muted">
                  {order.delivery.method === "pickup"
                    ? "Tanpa ongkir (ambil di butik)"
                    : order.invoice.shippingFee !== null
                      ? `+ ongkir ${formatRupiah(order.invoice.shippingFee)}`
                      : "+ ongkir aktual saat selesai jahit"}
                </span>
              </dd>
            </div>
          </dl>

          {order.estimatedCompletionDate ? (
            <p className="mt-3 text-xs text-muted">
              <strong className="font-medium text-espresso">Estimasi selesai:</strong>{" "}
              {formatDateOnlyId(order.estimatedCompletionDate)}
            </p>
          ) : null}

          {order.invoice.quoteNote ? (
            <p className="mt-2 text-xs leading-relaxed text-muted">
              <strong className="font-medium text-espresso">Catatan admin:</strong>{" "}
              {order.invoice.quoteNote}
            </p>
          ) : null}

          <p className="mt-3 text-xs leading-relaxed text-muted">
            Dengan menyetujui penawaran, sistem akan menerbitkan{" "}
            <strong className="font-medium text-espresso">Invoice DP sebesar 50% biaya jahit</strong>{" "}
            dengan batas pembayaran{" "}
            <strong className="font-medium text-espresso">{paymentConfig.dpWindowHours} jam</strong>.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              className={buttonClass("solid")}
              disabled={isBusy}
              onClick={() => void onRespondQuote("approve")}
              type="button"
            >
              {isBusy ? "Memproses..." : "Setujui Penawaran & Terbitkan Invoice DP"}
            </button>
            <button
              className={buttonClass("outline")}
              disabled={isBusy}
              onClick={() => setShowRejectBox((prev) => !prev)}
              type="button"
            >
              Tolak Penawaran
            </button>
          </div>

          {showRejectBox ? (
            <div className="mt-4 rounded-2xl border border-cocoa/15 bg-ivory p-4">
              <label
                className="block text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-muted"
                htmlFor="quote-reject-reason"
              >
                Alasan Penolakan (Opsional)
              </label>
              <textarea
                className="mt-1.5 w-full rounded-xl border border-cocoa/20 bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-cocoa focus:outline-none"
                id="quote-reject-reason"
                onChange={(event) => setRejectionReason(event.target.value)}
                placeholder="Contoh: Ingin menyesuaikan pilihan bahan agar biaya lebih sesuai anggaran."
                rows={2}
                value={rejectionReason}
              />
              <div className="mt-3 flex justify-end gap-2">
                <button
                  className="rounded-full px-4 py-2 text-xs text-muted hover:text-espresso"
                  onClick={() => setShowRejectBox(false)}
                  type="button"
                >
                  Batal
                </button>
                <button
                  className="rounded-full border border-red-800/30 bg-red-50 px-5 py-2 text-xs font-medium text-red-900 transition-colors hover:bg-red-100"
                  onClick={() => {
                    onRespondQuote("reject", rejectionReason);
                    setShowRejectBox(false);
                    setRejectionReason("");
                  }}
                  type="button"
                >
                  Konfirmasi Tolak Penawaran
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {order.invoice.quoteStatus === "ditolak" ? (
        <div className="rounded-2xl border border-red-800/20 bg-red-50/70 p-5 text-xs leading-relaxed text-red-900">
          <p className="font-semibold">Penawaran harga sebelumnya ditolak.</p>
          {order.invoice.quoteRejectionReason ? (
            <p className="mt-1">Catatan: {order.invoice.quoteRejectionReason}</p>
          ) : null}
          <p className="mt-1.5 text-red-900/80">
            Admin dapat meninjau ulang dan mengirimkan penawaran baru apabila Anda ingin berdiskusi
            lebih lanjut.
          </p>
        </div>
      ) : null}

      {/* Invoice aktif paling atas dan terbuka otomatis */}
      {invoiceView.activeInvoice ? (
        <article className="rounded-2xl border border-cocoa/18 bg-cream/45 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-cocoa/12 pb-4">
            <div className="min-w-0">
              <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
                {invoiceView.activeInvoice.stage === "dp"
                  ? "Tahap 1 - Invoice Uang Muka (DP 50%)"
                  : "Tahap 2 - Invoice Pelunasan"}
              </p>
              <h3 className="mt-1 break-all font-[family-name:var(--font-display)] text-lg text-espresso">
                {invoiceView.activeInvoice.invoiceNumber}
              </h3>
              {invoiceView.activeInvoice.issuedAt ? (
                <p className="mt-0.5 text-[0.6875rem] text-muted">
                  Diterbitkan: {formatDateTimeId(invoiceView.activeInvoice.issuedAt)}
                </p>
              ) : null}
            </div>
            <StatusBadge
              label={invoiceView.activeInvoice.status.label}
              tone={invoiceView.activeInvoice.status.tone}
            />
          </div>
          {invoiceView.activeInvoice.stage === "dp"
            ? dpInvoiceDetails
            : settlementInvoiceDetails}
        </article>
      ) : invoiceView.historyInvoices.length > 0 &&
        !invoiceView.pendingSettlement ? (
        <p className="rounded-2xl border border-status-success-border/70 bg-status-success-bg/60 px-4 py-3 text-sm font-medium text-status-success-text">
          Semua invoice telah selesai dan terverifikasi.
        </p>
      ) : null}

      {invoiceView.pendingSettlement ? (
        <div className="rounded-2xl border border-dashed border-cocoa/25 bg-cream/40 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h3 className="font-[family-name:var(--font-display)] text-base text-espresso">
              Invoice Pelunasan Belum Diterbitkan
            </h3>
            <StatusBadge label="Menunggu Jahitan Selesai" tone="neutral" />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Invoice pelunasan (sisa 50% biaya jahit
            {order.delivery.method === "shipping"
              ? " + biaya pengiriman terpisah berdasarkan tarif kurir resmi"
              : ", tanpa biaya pengiriman karena ambil sendiri di butik"}
            ) akan diterbitkan setelah jahitan selesai dan busana lulus quality control.
          </p>
        </div>
      ) : null}

      {invoiceView.historyInvoices.length > 0 ? (
        <div className="rounded-2xl border border-cocoa/14 bg-cream/35">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cocoa/10 px-4 py-3">
            <h3 className="font-[family-name:var(--font-display)] text-base text-espresso">
              Riwayat Pembayaran
            </h3>
            <span className="text-[0.6875rem] text-muted">
              {invoiceView.historyInvoices.length} invoice selesai
            </span>
          </div>
          <ul className="divide-y divide-cocoa/10">
            {invoiceView.historyInvoices.map((item) => {
              const isOpen = openHistory[item.stage];
              const detailsId = `invoice-history-${item.stage}`;
              return (
                <li key={item.stage}>
                  <button
                    aria-controls={detailsId}
                    aria-expanded={isOpen}
                    className="flex min-h-[48px] w-full flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-4 py-3 text-left transition-colors hover:bg-cream/65 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-espresso"
                    onClick={() => toggleHistoryItem(item.stage)}
                    type="button"
                  >
                    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-xs font-semibold text-espresso">
                        {item.shortLabel}
                      </span>
                      <span className="break-all text-xs text-muted">
                        {item.invoiceNumber}
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-espresso">
                        {formatRupiah(item.amount)}
                      </span>
                      <StatusBadge label={item.status.label} tone={item.status.tone} />
                      <svg
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 text-cocoa transition-transform ${isOpen ? "rotate-180" : ""}`}
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <path
                          d="M6 9l6 6 6-6"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                        />
                      </svg>
                    </span>
                  </button>
                  <div
                    className={`${isOpen ? "block" : "hidden"} invoice-history-details border-t border-cocoa/10 px-4 pb-4 sm:px-5`}
                    id={detailsId}
                  >
                    {item.issuedAt ? (
                      <p className="pt-3 text-[0.6875rem] text-muted">
                        Diterbitkan: {formatDateTimeId(item.issuedAt)}
                      </p>
                    ) : null}
                    {item.stage === "dp" ? dpInvoiceDetails : settlementInvoiceDetails}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
