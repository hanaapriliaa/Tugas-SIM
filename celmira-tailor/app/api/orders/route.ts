import { validateStep5 } from "@/lib/booking-validation";
import { getOrInitProductionCapacityInDb } from "@/lib/server/admin-repo";
import {
  getCustomerSession,
  getOrCreateCustomerSession,
  updateCustomerSessionIdentity,
} from "@/lib/server/auth";
import {
  getCustomerAccountSession,
  normalizePhoneNumber,
  upsertCustomerAccountByPhone,
} from "@/lib/server/customer-account";
import { broadcastChatEvent, getChatEnv } from "@/lib/server/cf-env";
import {
  createOrderInDb,
  getOrderBySubmissionKeyInDb,
  grantTrackingAccessCookie,
  listOrdersByAccountInDb,
  listOrdersByCustomerSessionInDb,
  saveOrderInDb,
} from "@/lib/server/order-repo";
import { deleteOrderFile, storeOrderFile } from "@/lib/server/order-storage";
import {
  getDesignByIdInDb,
  getMeasurementProfileByIdInDb,
} from "@/lib/server/studio-repo";
import { extractStudioFileIdFromUrl, getStudioFileById } from "@/lib/server/studio-storage";
import { parseSubmissionKey } from "@/lib/server/submission-key";
import type { OrderDraft, ReferenceAttachment } from "@/lib/types/tailor";

export async function GET(request: Request) {
  const env = getChatEnv();
  const account = await getCustomerAccountSession(request, env.DB);
  const session = await getCustomerSession(request, env.DB);

  if (account) {
    const orders = await listOrdersByAccountInDb(env.DB, {
      accountId: account.id,
      phoneNorm: account.phoneNorm,
    });
    const latestOrder = orders[0];
    return Response.json(
      {
        orders,
        customerContact: {
          fullName: account.fullName ?? latestOrder?.customer.fullName ?? "",
          whatsapp: account.phoneDisplay ?? latestOrder?.customer.whatsapp ?? "",
          email: account.email ?? latestOrder?.customer.email ?? "",
        },
        account: {
          id: account.id,
          phone: account.phoneDisplay,
          phoneNorm: account.phoneNorm,
          fullName: account.fullName,
          email: account.email,
          delivery: account.delivery ?? latestOrder?.delivery ?? null,
          createdAt: account.createdAt,
        },
        serverTime: new Date().toISOString(),
      },
      { status: 200, headers: { "cache-control": "no-store" } }
    );
  }

  if (!session) {
    return Response.json(
      {
        orders: [],
        customerContact: null,
        account: null,
        serverTime: new Date().toISOString(),
      },
      { status: 200, headers: { "cache-control": "no-store" } }
    );
  }

  const orders = await listOrdersByCustomerSessionInDb(env.DB, session.id);
  const latestOrder = orders[0];
  const customerContact =
    session.customerName || session.customerWhatsappNorm || latestOrder
      ? {
          fullName: session.customerName ?? latestOrder?.customer.fullName ?? "",
          whatsapp: session.customerWhatsappNorm ?? latestOrder?.customer.whatsapp ?? "",
          email: session.customerEmail ?? latestOrder?.customer.email ?? "",
        }
      : null;

  return Response.json(
    {
      orders,
      customerContact,
      account: null,
      serverTime: new Date().toISOString(),
    },
    { status: 200, headers: { "cache-control": "no-store" } }
  );
}

function decodeDataUrlToBytes(dataUrl: string): Uint8Array | null {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx <= 0) return null;
  const meta = dataUrl.slice(0, commaIdx);
  if (!meta.includes(";base64")) return null;
  try {
    const binary = atob(dataUrl.slice(commaIdx + 1));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const env = getChatEnv();

  const account = await getCustomerAccountSession(request, env.DB);
  if (!account) {
    return Response.json(
      {
        error: "Verifikasi nomor telepon diperlukan sebelum pesanan diajukan.",
        code: "ACCOUNT_LOGIN_REQUIRED",
      },
      { status: 401 }
    );
  }

  const { session, setCookieHeader: customerCookie } = await getOrCreateCustomerSession(
    request,
    env.DB
  );

  const contentType = request.headers.get("content-type") ?? "";
  let draft: OrderDraft | null = null;
  let studioDesignTitle: string | undefined;
  let submissionKey: string | null = null;
  const multipartFiles: File[] = [];

  if (contentType.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return Response.json({ error: "Form data pengajuan pesanan tidak valid." }, { status: 400 });
    }
    const rawPayload = formData.get("payload");
    if (typeof rawPayload !== "string") {
      return Response.json({ error: "Payload pesanan wajib disertakan." }, { status: 400 });
    }
    try {
      const parsed = JSON.parse(rawPayload) as {
        draft?: OrderDraft;
        studioDesignTitle?: string;
        submissionKey?: string;
      };
      draft = parsed.draft ?? null;
      studioDesignTitle = parsed.studioDesignTitle;
      const parsedKey = parseSubmissionKey(parsed.submissionKey);
      if (!parsedKey.ok) {
        return Response.json({ error: parsedKey.error }, { status: 400 });
      }
      submissionKey = parsedKey.key;
    } catch {
      return Response.json({ error: "Format JSON payload pesanan tidak valid." }, { status: 400 });
    }
    for (const entry of formData.getAll("files")) {
      if (entry instanceof File && entry.size > 0) {
        multipartFiles.push(entry);
      }
    }
  } else {
    try {
      const body = (await request.json()) as {
        draft?: OrderDraft;
        studioDesignTitle?: string;
        submissionKey?: string;
      };
      draft = body.draft ?? null;
      studioDesignTitle = body.studioDesignTitle;
      const parsedKey = parseSubmissionKey(body.submissionKey);
      if (!parsedKey.ok) {
        return Response.json({ error: parsedKey.error }, { status: 400 });
      }
      submissionKey = parsedKey.key;
    } catch {
      return Response.json({ error: "Payload JSON tidak valid." }, { status: 400 });
    }
  }

  // Idempotensi: kunci pengajuan yang sama selalu mengembalikan pesanan yang
  // sudah ada, sehingga klik berulang / OTP ulang tidak membuat pesanan ganda.
  if (submissionKey) {
    const existing = await getOrderBySubmissionKeyInDb(env.DB, submissionKey, account.id);
    if (existing) {
      if (existing.customerAccountId && existing.customerAccountId !== account.id) {
        return Response.json(
          { error: "Kunci pengajuan tidak cocok dengan akun ini.", code: "SUBMISSION_KEY_CONFLICT" },
          { status: 409 }
        );
      }
      const trackingCookie = await grantTrackingAccessCookie(
        request,
        env.DB,
        existing.order.orderCode
      );
      const headers = new Headers({
        "content-type": "application/json",
        "cache-control": "no-store",
      });
      if (customerCookie) headers.append("set-cookie", customerCookie);
      if (trackingCookie) headers.append("set-cookie", trackingCookie);
      return new Response(
        JSON.stringify({
          order: existing.order,
          account: {
            id: account.id,
            phone: account.phoneDisplay,
            phoneNorm: account.phoneNorm,
            fullName: account.fullName,
            email: account.email,
            delivery: account.delivery ?? null,
            createdAt: account.createdAt,
          },
          idempotentReplay: true,
          duplicate: true,
        }),
        { status: 200, headers }
      );
    }
  }

  if (!draft) {
    return Response.json({ error: "Data draft pesanan tidak ditemukan." }, { status: 400 });
  }

  const validation = validateStep5(draft);
  if (!validation.valid) {
    const firstError = Object.values(validation.errors)[0] ?? "Data pesanan belum lengkap.";
    return Response.json(
      { error: firstError, errors: validation.errors },
      { status: 400 }
    );
  }

  const draftPhoneNorm = normalizePhoneNumber(draft.customer.whatsapp);
  if (!draftPhoneNorm || draftPhoneNorm !== account.phoneNorm) {
    const msg =
      "Nomor WhatsApp pada pesanan harus sama dengan nomor akun yang sudah diverifikasi. Perbarui nomor pada langkah Identitas.";
    return Response.json({ error: msg, errors: { whatsapp: msg } }, { status: 400 });
  }

  // Periksa tanggal libur / blokir jadwal yang ditetapkan admin di D1
  try {
    const capacity = await getOrInitProductionCapacityInDb(env.DB);
    const blockedMatch = capacity.blockedDates.find((item) => item.date === draft.targetDate);
    if (blockedMatch) {
      const msg = `Tanggal target ${draft.targetDate} tidak tersedia (${blockedMatch.reason}). Silakan pilih tanggal lain.`;
      return Response.json(
        { error: msg, errors: { targetDate: msg } },
        { status: 400 }
      );
    }
  } catch {
    // Abaikan jika tabel kapasitas sementara belum siap
  }

  // Resolusi & validasi kepemilikan data Design Studio serta Measurement Profile dari D1
  let resolvedDraft: OrderDraft = draft;
  let resolvedStudioTitle = studioDesignTitle;
  let resolvedStudioModelName: string | undefined;
  let linkedStudioAttachments: ReferenceAttachment[] = [];

  if (draft.designSource === "design-studio" && draft.selectedStudioDesignId) {
    const foundDesign = await getDesignByIdInDb(env.DB, draft.selectedStudioDesignId);
    if (foundDesign) {
      if (foundDesign.customerSessionId !== session.id) {
        return Response.json(
          { error: "Desain yang dipilih tidak dimiliki oleh sesi pelanggan Anda." },
          { status: 403 }
        );
      }
      resolvedStudioTitle = resolvedStudioTitle || foundDesign.design.title;
      resolvedStudioModelName = foundDesign.design.modelName;
      linkedStudioAttachments = foundDesign.design.attachments;
      resolvedDraft = {
        ...resolvedDraft,
        specifications: {
          ...foundDesign.design.specifications,
          ...resolvedDraft.specifications,
        },
      };
    }
  }

  if (draft.measurements.mode === "profile" && draft.measurements.profileId) {
    const foundProfile = await getMeasurementProfileByIdInDb(env.DB, draft.measurements.profileId);
    if (foundProfile) {
      if (foundProfile.customerSessionId !== session.id) {
        return Response.json(
          { error: "Profil ukuran yang dipilih tidak dimiliki oleh sesi pelanggan Anda." },
          { status: 403 }
        );
      }
      resolvedDraft = {
        ...resolvedDraft,
        measurements: {
          ...resolvedDraft.measurements,
          profileId: foundProfile.profile.id,
          profileName: resolvedDraft.measurements.profileName?.trim() || foundProfile.profile.label,
          templateId: resolvedDraft.measurements.templateId || foundProfile.profile.templateId,
          values: {
            ...foundProfile.profile.values,
            ...resolvedDraft.measurements.values,
          },
          extraValues:
            resolvedDraft.measurements.extraValues ?? foundProfile.profile.extraValues
              ? {
                  ...(foundProfile.profile.extraValues ?? {}),
                  ...(resolvedDraft.measurements.extraValues ?? {}),
                }
              : undefined,
          fitPreferenceNote:
            resolvedDraft.measurements.fitPreferenceNote || foundProfile.profile.notes || "",
        },
      };
    }
  }

  // Buat record order terlebih dahulu untuk mendapatkan order.id
  let order = await createOrderInDb(env.DB, {
    draft: resolvedDraft,
    customerSessionId: session.id,
    customerAccountId: account.id,
    studioDesignTitle: resolvedStudioTitle,
    studioDesignModelName: resolvedStudioModelName,
    storedAttachments: [],
    submissionKey,
  });

  const storedAttachments: ReferenceAttachment[] = [];
  const uploadedFileIds: string[] = [];

  async function copyStudioFileToOrder(att: ReferenceAttachment): Promise<ReferenceAttachment | null> {
    const studioFileId = extractStudioFileIdFromUrl(att.url);
    if (!studioFileId) return null;
    const studioFile = await getStudioFileById(env.DB, studioFileId);
    if (!studioFile || studioFile.customerSessionId !== session.id) return null;
    const bucket = env.CHAT_ATTACHMENTS;
    if (!bucket || typeof bucket.get !== "function") return null;
    const r2Obj = await bucket.get(studioFile.r2Key);
    if (!r2Obj) return null;
    const bytes = new Uint8Array(await r2Obj.arrayBuffer());
    const copied = await storeOrderFile(env.DB, env.CHAT_ATTACHMENTS, {
      orderId: order.id,
      kind: "order_reference",
      fileName: studioFile.fileName,
      bytes,
    });
    if (!copied.ok) return null;
    uploadedFileIds.push(copied.file.id);
    return {
      id: copied.file.id,
      name: copied.file.fileName,
      size: copied.file.sizeBytes,
      mimeType: copied.file.mimeType,
      kind: copied.file.mimeType === "application/pdf" ? "pdf" : "image",
      url: copied.file.url,
      note: att.note,
    };
  }

  try {
    // 1. Jika ada file biner dari multipart/form-data
    for (const file of multipartFiles.slice(0, 6)) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const stored = await storeOrderFile(env.DB, env.CHAT_ATTACHMENTS, {
        orderId: order.id,
        kind: "order_reference",
        fileName: file.name,
        bytes,
      });
      if (!stored.ok) {
        for (const fid of uploadedFileIds) {
          await deleteOrderFile(env.DB, env.CHAT_ATTACHMENTS, fid);
        }
        await env.DB.prepare(`DELETE FROM orders WHERE id = ?`).bind(order.id).run();
        return Response.json({ error: stored.error }, { status: 400 });
      }
      uploadedFileIds.push(stored.file.id);
      storedAttachments.push({
        id: stored.file.id,
        name: stored.file.fileName,
        size: stored.file.sizeBytes,
        mimeType: stored.file.mimeType,
        kind: stored.file.mimeType === "application/pdf" ? "pdf" : "image",
        url: stored.file.url,
      });
    }

    // 2. Gabungkan lampiran dari draft + Design Studio (hindari duplikat URL studio)
    const combinedDraftAttachments: ReferenceAttachment[] = Array.isArray(draft.attachments)
      ? [...draft.attachments]
      : [];
    const seenUrls = new Set(
      combinedDraftAttachments.map((item) => item.url).filter((u): u is string => Boolean(u))
    );
    for (const studioAtt of linkedStudioAttachments) {
      if (!studioAtt.url || !seenUrls.has(studioAtt.url)) {
        combinedDraftAttachments.push(studioAtt);
        if (studioAtt.url) seenUrls.add(studioAtt.url);
      }
    }

    // 3. Salin file Design Studio (R2 -> order_files privat) atau konversi previewDataUrl ke R2
    if (multipartFiles.length === 0 && combinedDraftAttachments.length > 0) {
      for (const att of combinedDraftAttachments.slice(0, 6)) {
        const copiedFromStudio = await copyStudioFileToOrder(att);
        if (copiedFromStudio) {
          storedAttachments.push(copiedFromStudio);
          continue;
        }
        if (att.previewDataUrl) {
          const bytes = decodeDataUrlToBytes(att.previewDataUrl);
          if (bytes && bytes.byteLength > 0) {
            const stored = await storeOrderFile(env.DB, env.CHAT_ATTACHMENTS, {
              orderId: order.id,
              kind: "order_reference",
              fileName: att.name,
              bytes,
            });
            if (stored.ok) {
              uploadedFileIds.push(stored.file.id);
              storedAttachments.push({
                id: stored.file.id,
                name: stored.file.fileName,
                size: stored.file.sizeBytes,
                mimeType: stored.file.mimeType,
                kind: stored.file.mimeType === "application/pdf" ? "pdf" : "image",
                url: stored.file.url,
                note: att.note,
              });
              continue;
            }
          }
        }
        // Fallback metadata saja (tanpa dataUrl besar)
        storedAttachments.push({
          id: att.id,
          name: att.name,
          size: att.size,
          mimeType: att.mimeType,
          kind: att.kind,
          url: att.url,
          note: att.note,
        });
      }
    }

    if (storedAttachments.length > 0) {
      order = await saveOrderInDb(env.DB, {
        ...order,
        attachments: storedAttachments,
      });
    }
  } catch (err) {
    for (const fid of uploadedFileIds) {
      await deleteOrderFile(env.DB, env.CHAT_ATTACHMENTS, fid);
    }
    await env.DB.prepare(`DELETE FROM orders WHERE id = ?`).bind(order.id).run();
    const message = err instanceof Error ? err.message : "Gagal menyimpan lampiran pesanan.";
    return Response.json({ error: message }, { status: 500 });
  }

  // Hubungkan identitas kontak pelanggan ke guest session & thread chat tanpa nama
  await updateCustomerSessionIdentity(env.DB, session.id, {
    fullName: order.customer.fullName,
    whatsapp: order.customer.whatsapp,
    email: order.customer.email,
  });

  // Simpan profil terbaru pada akun agar tidak perlu diisi ulang pada pesanan berikutnya.
  const updatedAccount = await upsertCustomerAccountByPhone(env.DB, {
    phoneNorm: account.phoneNorm,
    fullName: order.customer.fullName,
    whatsapp: order.customer.whatsapp,
    email: order.customer.email,
    delivery: order.delivery,
  });

  const trackingCookie = await grantTrackingAccessCookie(request, env.DB, order.orderCode);

  await broadcastChatEvent(env.CHAT_HUB, ["role:admin", `customer:${session.id}`], {
    type: "order:updated",
    orderId: order.id,
    orderCode: order.orderCode,
    status: order.status,
    updatedAt: order.updatedAt,
  });

  const headers = new Headers({
    "content-type": "application/json",
    "cache-control": "no-store",
  });
  if (customerCookie) headers.append("set-cookie", customerCookie);
  if (trackingCookie) headers.append("set-cookie", trackingCookie);

  return new Response(JSON.stringify({ order, account: updatedAccount }), { status: 201, headers });
}
