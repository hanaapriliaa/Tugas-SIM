"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { BOOKING_STEPS, BookingStepper } from "@/components/orders/BookingStepper";
import { CustomerAccountOtpModal } from "@/components/orders/CustomerAccountOtpModal";
import { OrderConfirmationView } from "@/components/orders/OrderConfirmationView";
import { OrderMannequinPreview } from "@/components/orders/OrderMannequinPreview";
import { StepCategoryDesign } from "@/components/orders/StepCategoryDesign";
import {
  StepCustomerDelivery,
  type PublicProductionScheduleInfo,
} from "@/components/orders/StepCustomerDelivery";
import { StepGarmentDetails } from "@/components/orders/StepGarmentDetails";
import {
  SIZE_REFERENCE_OPTIONS,
  StepMeasurements,
} from "@/components/orders/StepMeasurements";
import { StepOrderReview } from "@/components/orders/StepOrderReview";
import { buttonClass } from "@/components/ui/ButtonLink";
import { StatusMessage } from "@/components/ui/StatusMessage";
import { ArrowLeft, ArrowRight, CheckIcon } from "@/components/ui/icons";
import {
  celmiraDesignReferences,
  createInitialOrderDraft,
  createInitialSpecifications,
  getCategoryById,
  getCategoryDefaultSpecifications,
} from "@/lib/booking-options";
import {
  getCategorySpecificationConfig,
  reconcileDraftForCategorySwitch,
} from "@/lib/category-specifications";
import {
  validateStep1,
  validateStep2,
  validateStep3,
  validateStep4,
  validateStep5,
} from "@/lib/booking-validation";
import {
  formatMeasurementNumber,
  getDefaultTemplateForCategory,
} from "@/lib/measurement-studio";
import { mergeSavedProfileIntoDraft } from "@/lib/customer-profile";
import { OrdersApiError, fetchCustomerOrdersApi, submitOrderApi } from "@/lib/orders-client";
import type { CustomerAccountInfo } from "@/lib/orders-client";
import { getMaxUnlockedStep, resolveBookingStepGuard } from "@/lib/site-nav";
import {
  addWorkingDays,
  findFirstStage4Issue,
  type Stage4Issue,
} from "@/lib/stage4-validation";
import { fetchMeasurementProfilesApi, fetchSavedDesignsApi } from "@/lib/studio-client";
import {
  clearBookingDraft,
  loadBookingDraft,
  saveBookingDraft,
  saveSubmittedOrder,
} from "@/lib/storage/tailor-store";
import type {
  CelmiraDesignReference,
  CustomerIdentity,
  DeliveryDetails,
  DesignSourceType,
  DesignStudioSavedConfig,
  GarmentCategoryId,
  GarmentSpecifications,
  MeasurementInputMode,
  MeasurementProfile,
  MeasurementSizePreset,
  MeasurementTemplateField,
  MeasurementValues,
  OrderDraft,
  ReferenceAttachment,
  SubmittedOrder,
} from "@/lib/types/tailor";

type SubmissionModalState =
  | null
  | { status: "submitting" }
  | { status: "error"; message: string }
  | { status: "success"; order: SubmittedOrder };

export function CustomerBookingFlow() {
  const searchParams = useSearchParams();

  const [draft, setDraft] = useState<OrderDraft>(createInitialOrderDraft);
  const [hydrated, setHydrated] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedDesigns, setSavedDesigns] = useState<DesignStudioSavedConfig[]>([]);
  const [measurementProfiles, setMeasurementProfiles] = useState<MeasurementProfile[]>([]);
  const [productionSchedule, setProductionSchedule] =
    useState<PublicProductionScheduleInfo | null>(null);
  const [submittedOrder, setSubmittedOrder] = useState<SubmittedOrder | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [activeMeasurementKey, setActiveMeasurementKey] = useState<string | null>(null);
  const [activeDetailSpecKey, setActiveDetailSpecKey] = useState<string | null>("fabric");
  const [submissionModal, setSubmissionModal] = useState<SubmissionModalState>(null);
  const [categorySwitchNotice, setCategorySwitchNotice] = useState<string | null>(null);
  const [stepGuardNotice, setStepGuardNotice] = useState<string | null>(null);
  const [account, setAccount] = useState<CustomerAccountInfo | null>(null);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState<{ isNewAccount: boolean } | null>(null);
  const [redirectCountdown, setRedirectCountdown] = useState<number | null>(null);
  const [redirectCancelled, setRedirectCancelled] = useState(false);
  // Satu kunci idempotensi per pengajuan; dipakai ulang saat OTP diulang agar
  // server tidak pernah membuat pesanan ganda.
  const submissionKeyRef = useRef<string | null>(null);
  const submitInFlightRef = useRef(false);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const storedDraft = loadBookingDraft();
      let designs: DesignStudioSavedConfig[] = [];
      let profiles: MeasurementProfile[] = [];
      let sessionContact: { fullName: string; whatsapp: string; email: string } | null = null;
      let accountInfo: CustomerAccountInfo | null = null;

      try {
        const [designsRes, profilesRes, ordersRes, scheduleRes] = await Promise.all([
          fetchSavedDesignsApi(),
          fetchMeasurementProfilesApi(),
          fetchCustomerOrdersApi().catch(() => ({ orders: [], customerContact: null, account: null })),
          fetch("/api/site/production-schedule", { cache: "no-store" })
            .then((r) => (r.ok ? (r.json() as Promise<PublicProductionScheduleInfo>) : null))
            .catch(() => null),
        ]);
        if (!active) return;
        designs = designsRes.designs;
        profiles = profilesRes.profiles;
        sessionContact = ordersRes.customerContact;
        accountInfo = ordersRes.account ?? null;
        if (scheduleRes) {
          setProductionSchedule(scheduleRes);
        }
      } catch {
        // Pengguna tetap dapat memilih desain Celmira & mengisi ukuran langsung
      }

      if (!active) return;

      const urlParams =
        typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
      const getParam = (key: string) => searchParams.get(key) ?? urlParams?.get(key) ?? null;

      const categoryParam = getParam("category") as GarmentCategoryId | null;
      const celmiraDesignParam = getParam("celmiraDesignId");
      const designParam = getParam("designId");
      const measurementParam = getParam("measurementId");

      let nextDraft = storedDraft;

      if (categoryParam && getCategoryById(categoryParam)) {
        nextDraft = {
          ...nextDraft,
          categoryId: categoryParam,
          specifications: getCategoryDefaultSpecifications(categoryParam),
        };
      }

      if (celmiraDesignParam) {
        const celmiraDesign = celmiraDesignReferences.find(
          (item) => item.id === celmiraDesignParam
        );
        if (celmiraDesign) {
          nextDraft = {
            ...nextDraft,
            categoryId: celmiraDesign.categoryId,
            designSource: "celmira",
            selectedCelmiraDesignId: celmiraDesign.id,
            specifications: {
              ...nextDraft.specifications,
              ...celmiraDesign.defaults,
            },
          };
        }
      }

      if (designParam) {
        const studioDesign = designs.find((item) => item.id === designParam);
        if (studioDesign) {
          nextDraft = {
            ...nextDraft,
            categoryId: studioDesign.categoryId,
            designSource: "design-studio",
            selectedStudioDesignId: studioDesign.id,
            specifications: { ...studioDesign.specifications },
            attachments: studioDesign.attachments.map((att) => ({ ...att })),
          };
        }
      }

      if (measurementParam) {
        const profile = profiles.find((item) => item.id === measurementParam);
        if (profile) {
          const hasExistingDesignChoice =
            Boolean(nextDraft.selectedCelmiraDesignId) ||
            Boolean(nextDraft.selectedStudioDesignId) ||
            nextDraft.attachments.length > 0;
          const resolvedCategoryId =
            (!hasExistingDesignChoice && profile.categoryHint) ||
            nextDraft.categoryId ||
            profile.categoryHint ||
            "";

          nextDraft = {
            ...nextDraft,
            categoryId: resolvedCategoryId,
            measurements: {
              ...nextDraft.measurements,
              mode: "profile",
              profileId: profile.id,
              profileName: profile.label,
              templateId: profile.templateId,
              values: { ...profile.values },
              extraValues: profile.extraValues ? { ...profile.extraValues } : undefined,
              fitPreferenceNote:
                nextDraft.measurements.fitPreferenceNote || profile.notes || "",
            },
          };
        }
      }

      if (sessionContact || accountInfo) {
        nextDraft = mergeSavedProfileIntoDraft(nextDraft, {
          fullName: accountInfo?.fullName ?? sessionContact?.fullName,
          whatsapp: sessionContact?.whatsapp ?? accountInfo?.phone,
          email: accountInfo?.email ?? sessionContact?.email,
          delivery: accountInfo?.delivery ?? null,
        });
      }

      setSavedDesigns(designs);
      setMeasurementProfiles(profiles);
      setAccount(accountInfo);
      setDraft(nextDraft);
      setHydrated(true);
    }

    void bootstrap();
    return () => {
      active = false;
    };
  }, [searchParams]);

  useEffect(() => {
    if (!hydrated || submittedOrder) return;
    saveBookingDraft(draft);
  }, [draft, hydrated, submittedOrder]);

  // Arahkan otomatis ke Status Pesanan setelah nomor pesanan ditampilkan.
  useEffect(() => {
    if (submissionModal?.status !== "success") {
      setRedirectCountdown(null);
      setRedirectCancelled(false);
      return;
    }
    if (redirectCancelled) {
      setRedirectCountdown(null);
      return;
    }
    const orderCode = submissionModal.order.orderCode;
    setRedirectCountdown(8);
    const interval = window.setInterval(() => {
      setRedirectCountdown((current) => (current === null ? null : Math.max(0, current - 1)));
    }, 1000);
    const timeout = window.setTimeout(() => {
      window.location.href = `/track?code=${encodeURIComponent(orderCode)}`;
    }, 8000);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
    };
  }, [submissionModal, redirectCancelled]);

  // Satu sumber kebenaran langkah tertinggi yang sah, dihitung langsung dari data draf aktual
  const maxUnlockedStep = useMemo(
    () => getMaxUnlockedStep(draft, { blockedDates: productionSchedule?.blockedDates }),
    [draft, productionSchedule]
  );

  // Jika draf berubah menjadi tidak valid di langkah sebelumnya, kunci ulang & arahkan ke langkah sah
  useEffect(() => {
    if (!hydrated || submittedOrder) return;
    if (currentStep > maxUnlockedStep) {
      setCurrentStep(maxUnlockedStep);
    }
  }, [currentStep, maxUnlockedStep, hydrated, submittedOrder]);

  // Sinkronkan posisi langkah aktif & batas terkunci ke sidebar/drawer
  useEffect(() => {
    if (!hydrated || submittedOrder) return;
    window.dispatchEvent(
      new CustomEvent("celmira:booking-step-change", {
        detail: { step: currentStep, maxUnlockedStep },
      })
    );
  }, [currentStep, maxUnlockedStep, hydrated, submittedOrder]);

  // Tangani deep-link ?langkah=1..5, klik submenu sidebar, dan tombol back/forward browser
  const requestedLangkahParam = searchParams.get("langkah");
  useEffect(() => {
    if (!hydrated || submittedOrder) return;

    const applyRequestedStep = (requestedStep: number) => {
      if (!Number.isInteger(requestedStep) || requestedStep < 1 || requestedStep > 5) return;
      const guard = resolveBookingStepGuard(
        requestedStep,
        (step) => validateForStep(step, draft).valid
      );
      setCurrentStep(guard.allowedStep);
      window.dispatchEvent(
        new CustomEvent("celmira:booking-step-change", {
          detail: { step: guard.allowedStep, maxUnlockedStep },
        })
      );
      if (guard.blocked) {
        setStepGuardNotice(guard.message);
        setErrors(validateForStep(guard.allowedStep, draft).errors);
      } else {
        setStepGuardNotice(null);
        setErrors({});
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const rawParam = Number(requestedLangkahParam);
    if (Number.isInteger(rawParam) && rawParam >= 1 && rawParam <= 5) {
      applyRequestedStep(rawParam);
    }

    const onStepRequest = (event: Event) => {
      const step = (event as CustomEvent<{ step?: number }>).detail?.step;
      if (typeof step === "number") {
        applyRequestedStep(step);
      }
    };
    const onPopState = () => {
      const urlStep = Number(new URLSearchParams(window.location.search).get("langkah"));
      if (Number.isInteger(urlStep) && urlStep >= 1 && urlStep <= 5) {
        applyRequestedStep(urlStep);
      }
    };
    window.addEventListener("celmira:booking-step-request", onStepRequest);
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("celmira:booking-step-request", onStepRequest);
      window.removeEventListener("popstate", onPopState);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, submittedOrder, requestedLangkahParam, maxUnlockedStep]);

  useEffect(() => {
    const config = getCategorySpecificationConfig(draft.categoryId);
    if (!activeMeasurementKey || !config.measurementFields.some((f) => f.key === activeMeasurementKey)) {
      setActiveMeasurementKey(config.measurementFields[0]?.key ?? null);
    }
  }, [draft.categoryId, activeMeasurementKey]);

  function validateForStep(step: number, candidate: OrderDraft) {
    switch (step) {
      case 1:
        return validateStep1(candidate);
      case 2:
        return validateStep2(candidate);
      case 3:
        return validateStep3(candidate);
      case 4: {
        const base = validateStep4(candidate);
        const blocked = productionSchedule?.blockedDates.find(
          (item) => item.date === candidate.targetDate
        );
        if (blocked) {
          return {
            valid: false,
            errors: {
              ...base.errors,
              targetDate: `Tanggal ${blocked.date} tidak tersedia (${blocked.reason}). Pilih tanggal target lain.`,
            },
          };
        }
        return base;
      }
      case 5:
        return validateStep5(candidate);
      default:
        return { valid: true, errors: {} };
    }
  }

  const [validationToast, setValidationToast] = useState<string | null>(null);
  const [stage4ValidationSignal, setStage4ValidationSignal] = useState<
    (Stage4Issue & { nonce: number }) | null
  >(null);

  useEffect(() => {
    if (!validationToast) return;
    const timer = window.setTimeout(() => setValidationToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [validationToast]);

  const isCurrentStepValid = useMemo(() => {
    if (currentStep === 5) return validateStep5(draft).valid;
    return validateForStep(currentStep, draft).valid;
  }, [currentStep, draft, productionSchedule]);

  function handleNext() {
    if (currentStep === 4) {
      const minWorkingDate = addWorkingDays(new Date(), 7);
      const stage4Issue = findFirstStage4Issue(draft, minWorkingDate);
      if (stage4Issue) {
        setStage4ValidationSignal({ ...stage4Issue, nonce: Date.now() });
        setValidationToast(stage4Issue.message);
        window.setTimeout(() => {
          const targetEl = document.getElementById(stage4Issue.fieldId);
          if (targetEl) {
            targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
            const inputEl = targetEl.matches("input, textarea, select")
              ? targetEl
              : targetEl.querySelector<HTMLElement>("input, textarea, select");
            inputEl?.focus({ preventScroll: true });
          }
        }, 60);
        return;
      }
      const step4Check = validateForStep(4, draft);
      if (!step4Check.valid) {
        setErrors(step4Check.errors);
        const firstMsg =
          Object.values(step4Check.errors).find((msg) => Boolean(msg)) ??
          "Data identitas atau pengiriman belum lengkap sehingga Anda belum dapat melanjutkan ke tahap Ringkasan. Periksa kolom bertanda merah lalu lengkapi data yang diminta.";
        setValidationToast(firstMsg);
        window.setTimeout(() => {
          const invalidEl = document.querySelector<HTMLElement>('[aria-invalid="true"]');
          if (invalidEl) {
            invalidEl.scrollIntoView({ behavior: "smooth", block: "center" });
            invalidEl.focus({ preventScroll: true });
          } else {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }, 60);
        return;
      }
      setValidationToast(null);
      setErrors({});
      setStepGuardNotice(null);
      setCurrentStep(5);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (currentStep === 3) {
      const missingMannequinField = activeCategoryConfig.measurementFields.find((f) => {
        const val =
          f.storageTarget === "standard" && f.standardKey
            ? draft.measurements.values[f.standardKey]?.trim()
            : draft.measurements.extraValues?.[f.key]?.trim();
        return !val;
      });
      if (missingMannequinField) {
        const mannequinEl = document.querySelector(
          'svg[aria-label^="Visualisasi manekin"]'
        );
        if (mannequinEl) {
          mannequinEl.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        setValidationToast(
          `Ukuran ${missingMannequinField.label} belum diisi sehingga Anda belum dapat melanjutkan ke tahap Identitas. Klik titik ukuran pada manekin atau pilih acuan ukuran S–XXL untuk melengkapinya.`
        );
        return;
      }
      const prefOpt = draft.measurements.fitPreferenceOption;
      const prefNote = draft.measurements.fitPreferenceNote?.trim();
      if (!prefOpt || (prefOpt === "Lainnya" && !prefNote)) {
        const prefEl = document.getElementById("section-preferensi-ukuran");
        if (prefEl) {
          prefEl.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        setValidationToast(
          prefOpt === "Lainnya"
            ? "Catatan preferensi ukuran belum diisi sehingga penjahit belum mengetahui kenyamanan potongan yang diinginkan. Tuliskan keterangan pada kolom Lainnya di bagian Preferensi Ukuran sebelum melanjutkan."
            : "Preferensi kenyamanan ukuran belum dipilih sehingga Anda belum dapat melanjutkan ke tahap Identitas. Pilih salah satu opsi (misalnya Pas Badan atau Longgar) pada bagian Preferensi Ukuran."
        );
        return;
      }
    }

    const result = validateForStep(currentStep, draft);
    if (!result.valid) {
      setErrors(result.errors);
      if (currentStep === 1) {
        const targetId = result.errors.categoryId
          ? "step1-category-heading"
          : "step1-design-heading";
        const targetEl = document.getElementById(targetId);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        setValidationToast(
          result.errors.categoryId
            ? "Kategori busana belum dipilih sehingga Anda belum dapat melanjutkan ke tahap Detail Desain. Pilih salah satu jenis pakaian di bagian atas terlebih dahulu."
            : "Pilihan desain belum ditentukan sehingga Anda belum dapat melanjutkan ke tahap Detail Desain. Pilih Desain Koleksi (Katalog) atau Desain Sendiri terlebih dahulu."
        );
      } else if (currentStep === 2) {
        const detailTargetId = result.errors.laceDetail
          ? "spec-lace"
          : result.errors.embroideryDetail
            ? "spec-embroidery"
            : result.errors.buttonStyle
              ? "spec-buttons"
              : result.errors.zipperStyle
                ? "spec-zipper"
                : null;
        const targetEl = detailTargetId
          ? document.getElementById(detailTargetId)
          : document.querySelector('svg[aria-label^="Visualisasi manekin"]');
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        const hasMissingOtherNote =
          ((draft.specifications.fabric === "Lainnya" ||
            draft.specifications.fabric === "Kain dari Pelanggan") &&
            !draft.specifications.customFabricNote?.trim()) ||
          (draft.specifications.motif === "Lainnya" &&
            !draft.specifications.customMotifNote?.trim()) ||
          (draft.specifications.sleeveStyle === "Lainnya" &&
            !draft.specifications.customSleeveNote?.trim()) ||
          (draft.specifications.collarStyle === "Lainnya" &&
            !draft.specifications.customCollarNote?.trim()) ||
          (draft.specifications.laceDetail === "Lainnya" &&
            !draft.specifications.customLaceNote?.trim()) ||
          (draft.specifications.embroideryDetail === "Lainnya" &&
            !draft.specifications.customEmbroideryNote?.trim()) ||
          (draft.specifications.buttonStyle === "Lainnya" &&
            !draft.specifications.customButtonNote?.trim()) ||
          (draft.specifications.zipperStyle === "Lainnya" &&
            !draft.specifications.customZipperNote?.trim());
        const missingSpecLabels = [
          result.errors.fabric ? "Kain" : null,
          result.errors.colorName ? "Warna" : null,
          result.errors.sleeveStyle ? "Model Lengan" : null,
          result.errors.collarStyle ? "Model Kerah" : null,
          result.errors.motif ? "Motif" : null,
        ].filter(Boolean);
        setValidationToast(
          hasMissingOtherNote
            ? "Catatan untuk opsi khusus (Lainnya) belum diisi sehingga detail desain belum dapat disimpan. Tuliskan keterangan yang Anda inginkan pada kolom catatan sebelum melanjutkan ke tahap Ukuran."
            : missingSpecLabels.length > 0
              ? `Detail desain (${missingSpecLabels.join(", ")}) belum lengkap sehingga Anda belum dapat melanjutkan ke tahap Ukuran. Lengkapi pilihan tersebut pada formulir atau panel Visualisasi.`
              : "Sebagian detail desain wajib belum terisi sehingga Anda belum dapat melanjutkan ke tahap Ukuran. Periksa kembali seluruh pilihan spesifikasi sebelum melanjutkan."
        );
      } else if (currentStep === 3) {
        const mannequinEl = document.querySelector(
          'svg[aria-label^="Visualisasi manekin"]'
        );
        if (mannequinEl) {
          mannequinEl.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        setValidationToast(
          Object.values(result.errors)[0] ??
            "Data ukuran wajib belum lengkap sehingga Anda belum dapat melanjutkan ke tahap Identitas. Lengkapi angka ukuran tubuh pada formulir atau pilih acuan ukuran terlebih dahulu."
        );
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }

    setValidationToast(null);
    setErrors({});
    setStepGuardNotice(null);
    if (currentStep < 5) {
      const next = currentStep + 1;
      setCurrentStep(next);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handleBack() {
    setErrors({});
    setCurrentStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function createSubmissionKey(): string {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return `sub-${crypto.randomUUID()}`;
    }
    return `sub-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  async function submitOrderWithAccount(orderDraft: OrderDraft = draft) {
    // Cegah klik ganda: satu pengajuan hanya boleh berjalan sekali pada satu waktu.
    if (submitInFlightRef.current) return;
    submitInFlightRef.current = true;
    const submissionKey = submissionKeyRef.current ?? createSubmissionKey();
    submissionKeyRef.current = submissionKey;

    setIsSubmitting(true);
    setSubmitError(null);
    setSubmissionModal({ status: "submitting" });

    try {
      const matchedStudio =
        orderDraft.designSource === "design-studio"
          ? savedDesigns.find((item) => item.id === orderDraft.selectedStudioDesignId)
          : undefined;
      const { order: created } = await submitOrderApi(
        orderDraft,
        matchedStudio?.title,
        submissionKey
      );
      submissionKeyRef.current = null;
      saveSubmittedOrder(created);
      clearBookingDraft();
      setErrors({});
      setSubmittedOrder(null);
      setAuthNotice((prev) => prev ?? { isNewAccount: false });
      setSubmissionModal({ status: "success", order: created });
    } catch (err) {
      if (err instanceof OrdersApiError && (err.status === 401 || err.code === "ACCOUNT_LOGIN_REQUIRED")) {
        // Sesi akun berakhir di tengah pengajuan: minta verifikasi OTP lalu kirim
        // ulang memakai kunci yang sama agar tidak terjadi pesanan ganda.
        setAccount(null);
        setSubmissionModal(null);
        setOtpModalOpen(true);
        return;
      }
      if (err instanceof OrdersApiError && err.errors) {
        setErrors(err.errors);
      }
      const message =
        err instanceof Error
          ? err.message
          : "Gagal mengirim pesanan ke server. Pastikan koneksi Anda stabil dan coba lagi.";
      setSubmitError(message);
      setSubmissionModal({ status: "error", message });
    } finally {
      submitInFlightRef.current = false;
      setIsSubmitting(false);
    }
  }

  async function handleSubmit() {
    const result = validateStep5(draft);
    if (!result.valid) {
      setErrors(result.errors);
      const firstMsg =
        Object.values(result.errors).find((msg) => Boolean(msg)) ??
        "Setujui ketentuan pengajuan pesanan dan alur penawaran terlebih dahulu.";
      setValidationToast(firstMsg);
      window.setTimeout(() => {
        const targetEl =
          document.getElementById("agreed-to-terms-checkbox") ??
          document.querySelector<HTMLElement>('[aria-invalid="true"]');
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
          targetEl.focus({ preventScroll: true });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }, 60);
      return;
    }

    if (!account) {
      setSubmitError(null);
      setOtpModalOpen(true);
      return;
    }

    await submitOrderWithAccount();
  }

  function handleOtpAuthenticated(nextAccount: CustomerAccountInfo, isNewAccount: boolean) {
    setAccount(nextAccount);
    setAuthNotice({ isNewAccount });
    setOtpModalOpen(false);
    const nextDraft: OrderDraft = {
      ...draft,
      customer: {
        ...draft.customer,
        fullName: draft.customer.fullName || nextAccount.fullName || "",
        whatsapp: nextAccount.phone || draft.customer.whatsapp,
        email: draft.customer.email || nextAccount.email || "",
      },
    };
    setDraft(nextDraft);
    // Kirim pesanan yang tertunda setelah akun terverifikasi/dibuat.
    window.setTimeout(() => {
      void submitOrderWithAccount(nextDraft);
    }, 0);
  }

  function handleResetNewOrder() {
    clearBookingDraft();
    submissionKeyRef.current = null;
    submitInFlightRef.current = false;
    setDraft(createInitialOrderDraft());
    setSubmittedOrder(null);
    setSubmissionModal(null);
    setAuthNotice(null);
    setCategorySwitchNotice(null);
    setCurrentStep(1);
    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSelectCategory(categoryId: GarmentCategoryId) {
    setErrors((prev) => {
      const next = { ...prev };
      delete next.categoryId;
      delete next.design;
      return next;
    });

    if (draft.categoryId === categoryId) {
      setCategorySwitchNotice(null);
      setDraft((prev) => ({
        ...prev,
        categoryId: "",
        selectedCelmiraDesignId: "",
      }));
      return;
    }

    const reconciled = reconcileDraftForCategorySwitch(draft, categoryId);
    setDraft({
      ...reconciled.nextDraft,
      designSource: "",
      selectedCelmiraDesignId: "",
      customDesignTitle: "",
      attachments: [],
      specifications: {
        ...reconciled.nextDraft.specifications,
        fabric: "",
        customFabricNote: "",
        colorName: "",
        colorHex: "#ffffff",
        selectedColors: [],
        motif: "",
        sleeveStyle: "",
        collarStyle: "",
        lengthOption: "",
        laceDetail: "",
        embroideryDetail: "",
        buttonStyle: "",
        zipperStyle: "",
      },
    });

    const config = getCategorySpecificationConfig(reconciled.nextDraft.categoryId);
    setActiveMeasurementKey(config.measurementFields[0]?.key ?? null);

    if (reconciled.requiresConfirmation && maxUnlockedStep > 1) {
      const nextName = getCategoryById(categoryId)?.name ?? categoryId;
      setCategorySwitchNotice(
        `Kategori busana diubah ke ${nextName}. Karena jenis pakaian berubah, pilihan detail desain dan ukuran sebelumnya dikembalikan ke pengaturan awal agar sesuai dengan ${nextName}. Periksa kembali desain dan ukuran Anda sebelum melanjutkan.`
      );
    } else {
      setCategorySwitchNotice(null);
    }
  }

  function handleSelectCelmiraDesign(design: CelmiraDesignReference) {
    setErrors((prev) => {
      const next = { ...prev };
      delete next.design;
      delete next.categoryId;
      return next;
    });

    setDraft((prev) => {
      if (prev.selectedCelmiraDesignId === design.id) {
        return {
          ...prev,
          selectedCelmiraDesignId: "",
        };
      }
      const nextCategoryId = prev.categoryId || design.categoryId;
      return {
        ...prev,
        categoryId: nextCategoryId,
        selectedCelmiraDesignId: design.id,
        specifications: {
          ...createInitialSpecifications(),
          fabric: "",
          colorName: "",
          colorHex: "",
          selectedColors: [],
          motif: "",
          lengthOption: "",
          laceDetail: "",
          embroideryDetail: "",
          buttonStyle: "",
          zipperStyle: "",
          sleeveStyle: design.defaults.sleeveStyle,
          collarStyle: design.defaults.collarStyle,
        },
      };
    });
  }

  function handleApplyMeasurementPreset(preset: MeasurementSizePreset) {
    setErrors({});
    setDraft((prev) => {
      const nextValues = { ...prev.measurements.values };
      for (const [key, val] of Object.entries(preset.values)) {
        if (typeof val === "number") {
          nextValues[key as keyof MeasurementValues] = formatMeasurementNumber(val);
        }
      }
      const nextExtra = { ...(prev.measurements.extraValues ?? {}) };
      if (preset.extraValues) {
        for (const [key, val] of Object.entries(preset.extraValues)) {
          nextExtra[key] = formatMeasurementNumber(val);
        }
      }
      return {
        ...prev,
        measurements: {
          ...prev.measurements,
          templateId:
            prev.measurements.templateId ?? getDefaultTemplateForCategory(prev.categoryId),
          values: nextValues,
          extraValues: Object.keys(nextExtra).length > 0 ? nextExtra : undefined,
        },
      };
    });
  }

  if (submittedOrder) {
    return (
      <div className="shell py-14 sm:py-20">
        <OrderConfirmationView onCreateAnother={handleResetNewOrder} order={submittedOrder} />
      </div>
    );
  }

  const selectedCelmiraDesign = celmiraDesignReferences.find(
    (item) => item.id === draft.selectedCelmiraDesignId
  );
  const uploadedPreviewAttachment = draft.attachments.find(
    (att) => att.kind === "image" && Boolean(att.url || att.previewDataUrl)
  );
  const selectedCategoryName = getCategoryById(draft.categoryId)?.name;

  const selectedDesignLabel =
    draft.designSource === "celmira"
      ? selectedCelmiraDesign
        ? `Desain Koleksi (Katalog) · ${selectedCelmiraDesign.title}`
        : "Desain Koleksi (Katalog)"
      : draft.designSource === "custom-upload"
        ? draft.customDesignTitle.trim()
          ? `Desain Sendiri · ${draft.customDesignTitle.trim()}`
          : "Desain Sendiri"
        : "Pilihlah Desain";

  const mannequinMeta = {
    stageBadge: "Visualisasi",
    title: selectedCategoryName ?? "Kategori",
    subtitle: selectedDesignLabel,
    proportionMode: (currentStep >= 3 ? "measurement" : "spec") as "spec" | "measurement",
    showMeasurementOverlay: currentStep === 3,
  };

  const nextCtaLabel = "Lanjutkan";

  const activeCategoryConfig = getCategorySpecificationConfig(draft.categoryId);

  const step1FooterNavigation = (
    <div className="flex flex-col-reverse gap-3 border-t border-cocoa/12 pt-6 sm:flex-row sm:items-center sm:justify-between">
      <div />
      <button
        className={buttonClass(
          "solid",
          "disabled:bg-muted/35 disabled:text-ink/50 disabled:shadow-none"
        )}
        disabled={!isCurrentStepValid}
        onClick={handleNext}
        type="button"
      >
        {nextCtaLabel}
        <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" />
      </button>
    </div>
  );

  function handleQuickUpdateMeasurement(field: MeasurementTemplateField, value: string) {
    setDraft((prev) => {
      const nextMode =
        prev.measurements.mode === "sample_garment" ? "manual" : prev.measurements.mode;
      if (field.storageTarget === "standard" && field.standardKey) {
        return {
          ...prev,
          measurements: {
            ...prev.measurements,
            mode: nextMode,
            sizeReference: undefined,
            values: {
              ...prev.measurements.values,
              [field.standardKey]: value,
            },
          },
        };
      }
      return {
        ...prev,
        measurements: {
          ...prev.measurements,
          mode: nextMode,
          sizeReference: undefined,
          extraValues: {
            ...(prev.measurements.extraValues ?? {}),
            [field.key]: value,
          },
        },
      };
    });
  }

  const renderMannequin = (isStep1 = false) => (
    <OrderMannequinPreview
      activeMeasurementKey={activeMeasurementKey}
      categoryId={draft.categoryId}
      designSource={draft.designSource}
      hideDetailSummary={isStep1}
      measurementFieldsOverride={
        currentStep === 3 ? activeCategoryConfig.measurementFields : undefined
      }
      measurements={draft.measurements}
      onChipFeatureFocus={(specKey) => setActiveDetailSpecKey(specKey)}
      onSelectCategoryQuick={handleSelectCategory}
      onSelectMeasurementField={
        currentStep === 3 ? (key) => setActiveMeasurementKey(key) : undefined
      }
      onUpdateMeasurementQuick={
        currentStep === 3 ? handleQuickUpdateMeasurement : undefined
      }
      lockedSpecKeys={
        currentStep === 2 && draft.designSource === "celmira"
          ? ["sleeve", "collar"]
          : []
      }
      onUpdateSpecificationsQuick={
        currentStep === 2
          ? (patch) =>
              setDraft((prev) => ({
                ...prev,
                specifications: { ...prev.specifications, ...patch },
              }))
          : undefined
      }
      proportionMode={mannequinMeta.proportionMode}
      selectedCelmiraDesign={selectedCelmiraDesign}
      showMeasurementOverlay={mannequinMeta.showMeasurementOverlay}
      specifications={
        isStep1
          ? {
              ...(selectedCelmiraDesign
                ? draft.specifications
                : getCategoryDefaultSpecifications(draft.categoryId)),
              ...(!selectedCelmiraDesign
                ? {
                    fabric: "Polos",
                    collarStyle: "",
                  }
                : {}),
              laceDetail: "Tanpa renda tambahan",
              embroideryDetail: "Tanpa bordir tambahan",
              buttonStyle: "",
              zipperStyle: "",
              colorName: "Putih",
              colorHex: "#ffffff",
              selectedColors: [{ name: "Putih", hex: "#ffffff" }],
              motif: "Polos",
            }
          : draft.specifications
      }
      stageBadge={mannequinMeta.stageBadge}
      subtitle={mannequinMeta.subtitle}
      title={mannequinMeta.title}
      uploadedPreviewAttachment={uploadedPreviewAttachment}
    />
  );

  return (
    <div>
      {validationToast ? (
        <div
          className="fixed bottom-6 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-start justify-between gap-3 rounded-2xl border border-sand bg-ivory px-5 py-3.5 text-sm text-rose-800 shadow-xl"
          role="alert"
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-rose-900">
              Data Belum Lengkap
            </p>
            <p className="mt-0.5 text-xs font-medium leading-relaxed text-rose-800 sm:text-sm">
              {validationToast}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {currentStep === 4 && stage4ValidationSignal ? (
              <button
                className="cursor-pointer rounded-full bg-cream px-3 py-1 text-xs font-semibold text-rose-900 transition-colors hover:bg-sand"
                onClick={() => {
                  const targetEl = document.getElementById(stage4ValidationSignal.fieldId);
                  if (targetEl) {
                    targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
                    if ("focus" in targetEl && typeof (targetEl as HTMLElement).focus === "function") {
                      (targetEl as HTMLElement).focus();
                    }
                  }
                }}
                type="button"
              >
                Lengkapi Data
              </button>
            ) : null}
            <button
              aria-label="Tutup pemberitahuan"
              className="shrink-0 rounded-full px-2 py-0.5 text-xs text-rose-800/80 transition-colors hover:bg-cream hover:text-rose-900"
              onClick={() => setValidationToast(null)}
              type="button"
            >
              ✕
            </button>
          </div>
        </div>
      ) : null}
      <section className="shell pb-8 pt-10 sm:pt-14">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-2.5">
            <p className="eyebrow">Pesanan (Custom)</p>
            <h1 className="text-balance text-[2.1rem] leading-[1.1] text-espresso sm:text-[2.75rem]">
              Buat Pesanan Jahit Anda.
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted sm:text-[0.95rem]">
              Silahkan ikuti 5 tahapan berikut dengan visualisasi yang telah disediakan
              untuk menyelesaikan pesanan jahit Anda.
            </p>
          </div>
          <button
            className="w-fit cursor-pointer text-xs font-medium uppercase tracking-[0.14em] text-muted underline underline-offset-4 transition-colors hover:text-espresso"
            onClick={handleResetNewOrder}
            type="button"
          >
            Buat Pesanan Baru
          </button>
        </div>
      </section>

      <BookingStepper
        currentStep={currentStep}
        highestUnlockedStep={maxUnlockedStep}
        onLockedStepClick={(lockedStep) => {
          const activeStepTitle =
            BOOKING_STEPS.find((s) => s.number === maxUnlockedStep)?.shortTitle ??
            `Langkah ${maxUnlockedStep}`;
          const targetStepTitle =
            BOOKING_STEPS.find((s) => s.number === lockedStep)?.shortTitle ??
            `Langkah ${lockedStep}`;
          setStepGuardNotice(
            `Data pada langkah ${maxUnlockedStep} (${activeStepTitle}) belum lengkap sehingga Anda belum dapat berpindah ke langkah ${lockedStep} (${targetStepTitle}). Lengkapi kolom wajib pada langkah saat ini, lalu klik Lanjutkan.`
          );
          setErrors(validateForStep(maxUnlockedStep, draft).errors);
        }}
        onSelectStep={(step) => {
          setErrors({});
          setStepGuardNotice(null);
          setCurrentStep(step);
        }}
      />

      {stepGuardNotice ? (
        <div className="shell pt-4">
          <StatusMessage title="Tahapan belum dapat dibuka" variant="warning">
            {stepGuardNotice}
          </StatusMessage>
        </div>
      ) : null}

      <div className="shell py-6 sm:py-10 lg:py-12">
        {currentStep === 1 ? (
          <StepCategoryDesign
            draft={draft}
            errors={errors}
            footerNavigation={step1FooterNavigation}
            mannequinNode={draft.categoryId ? renderMannequin(true) : undefined}
            onAddAttachments={(files: ReferenceAttachment[]) => {
              setErrors((prev) => {
                const next = { ...prev };
                delete next.attachments;
                return next;
              });
              setDraft((prev) => ({
                ...prev,
                attachments: [...prev.attachments, ...files],
              }));
            }}
            onChangeDesignSource={(designSource: DesignSourceType) => {
              setErrors({});
              setValidationToast(null);
              setDraft((prev) => ({
                ...prev,
                designSource: prev.designSource === designSource ? "" : designSource,
                selectedCelmiraDesignId: "",
                selectedStudioDesignId: "",
                customDesignTitle: "",
                specifications: {
                  ...createInitialSpecifications(),
                  fabric: "",
                  colorName: "",
                  colorHex: "",
                  selectedColors: [],
                  motif: "",
                  sleeveStyle: "",
                  collarStyle: "",
                  lengthOption: "",
                  laceDetail: "",
                  embroideryDetail: "",
                  buttonStyle: "",
                  zipperStyle: "",
                },
              }));
            }}
            onRemoveAttachment={(id) =>
              setDraft((prev) => ({
                ...prev,
                attachments: prev.attachments.filter((item) => item.id !== id),
              }))
            }
            onSelectCategory={handleSelectCategory}
            onSelectCelmiraDesign={handleSelectCelmiraDesign}
            onUpdateAttachmentNote={(id, note) =>
              setDraft((prev) => ({
                ...prev,
                attachments: prev.attachments.map((item) =>
                  item.id === id ? { ...item, note } : item
                ),
              }))
            }
            onUpdateCustomTitle={(customDesignTitle) =>
              setDraft((prev) => ({ ...prev, customDesignTitle }))
            }
            savedDesigns={savedDesigns}
          />
        ) : (
          <>
            {currentStep === 3 ? (() => {
              const selectedRefCode =
                draft.measurements.sizeReference || "Tidak Menggunakan Acuan";
              const selectedRefInfo = SIZE_REFERENCE_OPTIONS.find(
                (opt) => opt.code === selectedRefCode
              );
              return (
                <section className="mb-7 rounded-2xl border border-cocoa/15 bg-ivory p-5">
                  <h2 className="font-[family-name:var(--font-display)] text-xl text-espresso">
                    Acuan Ukuran
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {SIZE_REFERENCE_OPTIONS.filter(
                      (opt) => opt.code !== "Tidak Menggunakan Acuan"
                    ).map((opt) => {
                      const active = selectedRefCode === opt.code;
                      return (
                        <button
                          aria-pressed={active}
                          className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-medium transition-all ${
                            active
                              ? "border-espresso bg-espresso text-ivory shadow-xs"
                              : "border-cocoa/22 bg-cream/35 text-espresso hover:border-espresso/60"
                          }`}
                          key={opt.code}
                          onClick={() => {
                            setErrors({});
                            setDraft((prev) => {
                              const isTogglingOff = prev.measurements.sizeReference === opt.code;
                              return {
                                ...prev,
                                measurements: {
                                  ...prev.measurements,
                                  mode:
                                    isTogglingOff || opt.code === "Tidak Menggunakan Acuan"
                                      ? "sample_garment"
                                      : "manual",
                                  sizeReference: isTogglingOff ? undefined : opt.code,
                                  values:
                                    !isTogglingOff && opt.values
                                      ? (() => {
                                          const cat = prev.categoryId.toLowerCase();
                                          const categoryLengthByPreset: Record<string, string> =
                                            cat === "kebaya"
                                              ? { S: "80", M: "83", L: "86", XL: "89", XXL: "92" }
                                              : cat === "atasan" || cat === "kemeja" || cat === "jas-blazer"
                                                ? { S: "64", M: "67", L: "70", XL: "73", XXL: "76" }
                                                : {};
                                          const adjustedLength = categoryLengthByPreset[opt.code];
                                          return {
                                            ...prev.measurements.values,
                                            ...opt.values,
                                            ...(adjustedLength ? { garmentLength: adjustedLength } : {}),
                                          };
                                        })()
                                      : {
                                          bust: "",
                                          waist: "",
                                          hip: "",
                                          shoulderWidth: "",
                                          sleeveLength: "",
                                          garmentLength: "",
                                          neckCircumference: "",
                                          extraValues:
                                    !isTogglingOff && opt.extraValues
                                      ? {
                                          ...(prev.measurements.extraValues ?? {}),
                                          ...opt.extraValues,
                                        }
                                      : undefined,
                                },
                                  extraValues:
                                    !isTogglingOff && opt.extraValues
                                      ? {
                                          ...(prev.measurements.extraValues ?? {}),
                                          ...opt.extraValues,
                                        }
                                      : undefined,
                                },
                              };
                            });
                          }}
                          type="button"
                        >
                          {opt.code}
                        </button>
                      );
                    })}
                  </div>
                  {selectedRefInfo &&
                  selectedRefInfo.weightRange &&
                  selectedRefInfo.heightRange ? (
                    <div className="mt-4 rounded-xl border border-cocoa/15 bg-cream/45 px-4 py-3 text-xs text-espresso">
                      <p className="font-medium">
                        Ukuran {selectedRefInfo.code}{" "}
                        <span className="font-normal text-muted">
                          (Berat badan: {selectedRefInfo.weightRange}, Tinggi badan:{" "}
                          {selectedRefInfo.heightRange})
                        </span>
                      </p>
                    </div>
                  ) : null}
                </section>
              );
            })() : null}
          <div className="grid gap-7 sm:gap-8 lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:gap-10">
            {/* Kolom Formulir: Di bawah manekin pada mobile/tablet, di sebelah kiri pada desktop */}
            <div className={`${currentStep === 4 || currentStep === 5 ? "order-1" : "order-2"} min-w-0 lg:order-1`}>
              {currentStep === 2 ? (
                <StepGarmentDetails
                  activeSpecId={activeDetailSpecKey}
                  draft={draft}
                  errors={errors}
                  onChange={(patch: Partial<GarmentSpecifications>) =>
                    setDraft((prev) => ({
                      ...prev,
                      specifications: { ...prev.specifications, ...patch },
                    }))
                  }
                  onSelectSpecId={setActiveDetailSpecKey}
                  savedDesigns={savedDesigns}
                />
              ) : null}

              {currentStep === 3 ? (
                <StepMeasurements
                  activeFieldKey={activeMeasurementKey}
                  categoryId={draft.categoryId}
                  errors={errors}
                  measurements={draft.measurements}
                  onApplyPreset={handleApplyMeasurementPreset}
                  onChangeExtraValue={(key, value) =>
                    setDraft((prev) => ({
                      ...prev,
                      measurements: {
                        ...prev.measurements,
                        extraValues: {
                          ...(prev.measurements.extraValues ?? {}),
                          [key]: value,
                        },
                      },
                    }))
                  }
                  onChangeFitNote={(fitPreferenceNote) =>
                    setDraft((prev) => ({
                      ...prev,
                      measurements: { ...prev.measurements, fitPreferenceNote },
                    }))
                  }
                  onChangeHeightCm={(heightCm) =>
                    setDraft((prev) => ({
                      ...prev,
                      measurements: { ...prev.measurements, heightCm },
                    }))
                  }
                  onChangeWeightKg={(weightKg) =>
                    setDraft((prev) => ({
                      ...prev,
                      measurements: { ...prev.measurements, weightKg },
                    }))
                  }
                  specifications={draft.specifications}
                  designLabel={selectedDesignLabel}
                  onSelectSizeReference={(sizeReference, refValues) => {
                    setErrors({});
                    setDraft((prev) => ({
                      ...prev,
                      measurements: {
                        ...prev.measurements,
                        mode: sizeReference === "Tidak Menggunakan Acuan" ? "sample_garment" : "manual",
                        sizeReference,
                        values: refValues
                          ? { ...prev.measurements.values, ...refValues }
                          : {
                              bust: "",
                              waist: "",
                              hip: "",
                              shoulderWidth: "",
                              sleeveLength: "",
                              garmentLength: "",
                              neckCircumference: "",
                            },
                      },
                    }));
                  }}
                  hideSizeReference={true}
                  onChangeFitPreferenceOption={(fitPreferenceOption) =>
                    setDraft((prev) => ({
                      ...prev,
                      measurements: {
                        ...prev.measurements,
                        fitPreferenceOption:
                          prev.measurements.fitPreferenceOption === fitPreferenceOption
                            ? ""
                            : fitPreferenceOption,
                      },
                    }))
                  }
                  onChangeMode={(mode: MeasurementInputMode) => {
                    setErrors({});
                    setDraft((prev) => ({
                      ...prev,
                      measurements: {
                        ...prev.measurements,
                        mode,
                        templateId:
                          prev.measurements.templateId ??
                          getDefaultTemplateForCategory(prev.categoryId),
                      },
                    }));
                  }}
                  onChangeSampleNote={(sampleGarmentNote) =>
                    setDraft((prev) => ({
                      ...prev,
                      measurements: { ...prev.measurements, sampleGarmentNote },
                    }))
                  }
                  onChangeValue={(key: keyof MeasurementValues, value: string) =>
                    setDraft((prev) => ({
                      ...prev,
                      measurements: {
                        ...prev.measurements,
                        values: { ...prev.measurements.values, [key]: value },
                      },
                    }))
                  }
                  onFocusField={setActiveMeasurementKey}
                  onSelectProfile={(profile) => {
                    setErrors({});
                    setDraft((prev) => ({
                      ...prev,
                      measurements: {
                        ...prev.measurements,
                        mode: "profile",
                        profileId: profile.id,
                        profileName: profile.label,
                        templateId: profile.templateId,
                        values: { ...profile.values },
                        extraValues: profile.extraValues ? { ...profile.extraValues } : undefined,
                        fitPreferenceNote:
                          prev.measurements.fitPreferenceNote || profile.notes || "",
                      },
                    }));
                  }}
                  profiles={measurementProfiles}
                />
              ) : null}

              {currentStep === 4 ? (
                <StepCustomerDelivery
                  draft={draft}
                  errors={errors}
                  onChangeCustomer={(patch: Partial<CustomerIdentity>) =>
                    setDraft((prev) => ({
                      ...prev,
                      customer: { ...prev.customer, ...patch },
                    }))
                  }
                  onChangeDelivery={(patch: Partial<DeliveryDetails>) =>
                    setDraft((prev) => ({
                      ...prev,
                      delivery: { ...prev.delivery, ...patch },
                    }))
                  }
                  onChangeTargetDate={(targetDate) => setDraft((prev) => ({ ...prev, targetDate }))}
                  productionSchedule={productionSchedule}
                  savedDesigns={savedDesigns}
                  validationSignal={stage4ValidationSignal}
                />
              ) : null}

              {currentStep === 5 ? (
                <StepOrderReview
                  draft={draft}
                  errors={errors}
                  mannequinSlot={renderMannequin(false)}
                  onChangeAdditionalNote={(notes) =>
                    setDraft((prev) => ({
                      ...prev,
                      specifications: { ...prev.specifications, notes },
                    }))
                  }
                  onJumpToStep={(step) => {
                    setErrors({});
                    setCurrentStep(step);
                  }}
                  onToggleAgreed={(agreedToTerms) =>
                    setDraft((prev) => ({ ...prev, agreedToTerms }))
                  }
                  savedDesigns={savedDesigns}
                />
              ) : null}

              {submitError ? (
                <div
                  className="mt-6 rounded-2xl border border-red-800/20 bg-red-50 px-4 py-3 text-xs font-medium text-red-900"
                  role="alert"
                >
                  {submitError}
                </div>
              ) : null}

              {/* Navigasi Bawah (Desktop: di bawah form kiri) */}
              <div className="mt-8 hidden flex-col-reverse gap-3 border-t border-cocoa/12 pt-6 sm:flex-row sm:items-center sm:justify-between lg:flex">
                <button
                  className={buttonClass("outline")}
                  disabled={isSubmitting}
                  onClick={handleBack}
                  type="button"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Kembali
                </button>

                {currentStep < 5 ? (
                  <button
        className={buttonClass(
          "solid",
          "disabled:bg-muted/35 disabled:text-ink/50 disabled:shadow-none"
        )}
        disabled={!isCurrentStepValid}
        onClick={handleNext}
        type="button"
      >
                    {nextCtaLabel}
                    <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" />
                  </button>
                ) : (
                  <button
                    className={buttonClass("solid")}
                    disabled={isSubmitting}
                    onClick={() => void handleSubmit()}
                    type="button"
                  >
                    {isSubmitting ? "Mengajukan Pesanan..." : "Ajukan Pesanan Custom"}
                    <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" />
                  </button>
                )}
              </div>
            </div>

            {/* Kolom Kanan: Visualisasi Manekin Terintegrasi */}
            {currentStep === 5 ? (
              <div className="order-2 hidden lg:block">{renderMannequin(false)}</div>
            ) : (
              renderMannequin(false)
            )}
          </div>

          {/* Navigasi Bawah (Mobile/Tablet: di bawah visualisasi manekin) */}
          <div className="mt-8 flex flex-col-reverse gap-3 border-t border-cocoa/12 pt-6 sm:flex-row sm:items-center sm:justify-between lg:hidden">
            <button
              className={buttonClass("outline")}
              disabled={isSubmitting}
              onClick={handleBack}
              type="button"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali
            </button>

            {currentStep < 5 ? (
              <button
        className={buttonClass(
          "solid",
          "disabled:bg-muted/35 disabled:text-ink/50 disabled:shadow-none"
        )}
        disabled={!isCurrentStepValid}
        onClick={handleNext}
        type="button"
      >
                {nextCtaLabel}
                <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" />
              </button>
            ) : (
              <button
                className={buttonClass("solid")}
                disabled={isSubmitting}
                onClick={() => void handleSubmit()}
                type="button"
              >
                {isSubmitting ? "Mengajukan Pesanan..." : "Ajukan Pesanan Custom"}
                <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" />
              </button>
            )}
          </div>
          </>
        )}

        {currentStep === 1 && categorySwitchNotice ? (
          <div
            className="mt-5 flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-status-warning-border bg-status-warning-bg px-4 py-3 text-xs leading-relaxed text-status-warning-text"
            role="status"
          >
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Penyesuaian Kategori Busana</p>
              <p className="mt-0.5">{categorySwitchNotice}</p>
            </div>
            <button
              className="cursor-pointer font-medium text-status-warning-text underline underline-offset-4 hover:opacity-80"
              onClick={() => setCategorySwitchNotice(null)}
              type="button"
            >
              Tutup
            </button>
          </div>
        ) : null}
      </div>

      {/* Modal Konfirmasi Pengajuan Pesanan Custom */}
      {submissionModal ? (
        <div
          aria-labelledby="order-submission-modal-title"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/55 p-4 backdrop-blur-xs"
          role="dialog"
        >
          <div className="w-full max-w-lg rounded-[1.75rem] border border-cocoa/20 bg-ivory p-6 shadow-xl sm:p-7">
            {submissionModal.status === "submitting" ? (
              <div className="flex flex-col gap-3 text-center">
                <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
                  Mengirim Pengajuan
                </p>
                <h2
                  className="font-[family-name:var(--font-display)] text-2xl text-espresso"
                  id="order-submission-modal-title"
                >
                  Pesanan custom sedang diajukan...
                </h2>
                <p className="text-sm leading-relaxed text-muted">
                  Mohon tunggu sebentar sementara sistem menyimpan rincian busana, ukuran, dan
                  referensi Anda untuk pemeriksaan pihak Celmira.
                </p>
              </div>
            ) : null}

            {submissionModal.status === "error" ? (
              <div className="flex flex-col gap-4">
                <div>
                  <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-rose">
                    Pengajuan Belum Tersimpan
                  </p>
                  <h2
                    className="mt-1 font-[family-name:var(--font-display)] text-2xl text-espresso"
                    id="order-submission-modal-title"
                  >
                    Pengajuan pesanan gagal dikirim
                  </h2>
                  <p className="mt-2 rounded-xl border border-rose/35 bg-cream/60 p-3 text-sm text-espresso">
                    {submissionModal.message}
                  </p>
                </div>
                <div className="flex flex-wrap justify-end gap-3">
                  <button
                    className={buttonClass("outline")}
                    onClick={() => setSubmissionModal(null)}
                    type="button"
                  >
                    Periksa Data
                  </button>
                  <button
                    className={buttonClass("solid")}
                    onClick={() => void handleSubmit()}
                    type="button"
                  >
                    Coba Ajukan Lagi
                  </button>
                </div>
              </div>
            ) : null}

            {submissionModal.status === "success" ? (
              <div className="flex flex-col gap-5">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-espresso text-ivory">
                    <CheckIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
                      Pengajuan Tersimpan
                    </p>
                    <h2
                      className="mt-0.5 font-[family-name:var(--font-display)] text-2xl text-espresso"
                      id="order-submission-modal-title"
                    >
                      Pengajuan Pesanan Berhasil!
                    </h2>
                  </div>
                </div>

                <div className="rounded-2xl border border-cocoa/15 bg-cream/55 p-4 text-sm">
                  {authNotice ? (
                    <div className="mb-3 rounded-xl border border-emerald-800/20 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                      <p className="font-semibold">
                        {authNotice.isNewAccount
                          ? "Akun Celmira berhasil dibuat."
                          : "Berhasil masuk ke akun lama Anda."}
                      </p>
                      <p className="mt-0.5 leading-relaxed">
                        {authNotice.isNewAccount
                          ? "Pesanan ini otomatis tersimpan sebagai pesanan pertama pada akun nomor telepon Anda."
                          : "Pesanan baru otomatis tersimpan pada akun yang sama — tidak ada akun baru yang dibuat."}
                      </p>
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <div>
                      <p className="text-[0.625rem] uppercase tracking-[0.14em] text-muted">
                        Kode Referensi Pesanan
                      </p>
                      <p className="font-[family-name:var(--font-display)] text-xl font-semibold text-espresso">
                        {submissionModal.order.orderCode}
                      </p>
                    </div>
                    <div>
                      <p className="text-[0.625rem] uppercase tracking-[0.14em] text-muted">
                        Kode Akses
                      </p>
                      <p className="font-mono text-base font-semibold tracking-[0.14em] text-cocoa">
                        {submissionModal.order.trackingAccessCode}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-muted sm:text-sm">
                  Pengajuan pesanan Anda telah berhasil diterima dan tersimpan di akun Celmira Anda.
                  Seluruh pesanan aktif maupun selesai dapat dilihat kembali melalui Status Pesanan.
                  {redirectCountdown !== null
                    ? ` Membuka Status Pesanan otomatis dalam ${redirectCountdown} detik.`
                    : redirectCancelled
                      ? " Pengalihan otomatis dibatalkan. Gunakan tombol Lihat Status Pesanan di bawah bila sudah siap."
                      : ""}
                </p>

                {redirectCountdown !== null ? (
                  <button
                    className="self-start text-xs font-medium text-cocoa underline underline-offset-4 hover:text-espresso"
                    onClick={() => setRedirectCancelled(true)}
                    type="button"
                  >
                    Batalkan pengalihan otomatis
                  </button>
                ) : null}

                <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-end">
                  <button
                    className={buttonClass("outline")}
                    onClick={() => {
                      setSubmittedOrder(submissionModal.order);
                      setSubmissionModal(null);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    type="button"
                  >
                    Lihat Ringkasan Bukti
                  </button>
                  <Link
                    className={buttonClass("solid")}
                    href={`/track?code=${encodeURIComponent(submissionModal.order.orderCode)}`}
                  >
                    Lihat Status Pesanan
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <CustomerAccountOtpModal
        initialEmail={draft.customer.email}
        initialFullName={draft.customer.fullName}
        initialPhone={draft.customer.whatsapp}
        onAuthenticated={handleOtpAuthenticated}
        onClose={() => setOtpModalOpen(false)}
        open={otpModalOpen}
      />
    </div>
  );
}
