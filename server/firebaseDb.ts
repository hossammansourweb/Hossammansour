import { cert, getApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth as getFirebaseAdminAuth } from "firebase-admin/auth";
import { getFirestore, type DocumentData, type Firestore } from "firebase-admin/firestore";

type Role = "user" | "admin" | "receptionist" | "content_editor";
type BookingStatus = "new" | "confirmed" | "completed" | "cancelled" | "no_show";
type ConfirmationMethod = "phone" | "email" | "whatsapp";

export type FirebaseUser = {
  id: number; openId: string; name: string | null; email: string | null; phone: string | null;
  loginMethod: string | null; role: Role; createdAt: Date; updatedAt: Date; lastSignedIn: Date;
};

type Service = { id: number; name: string; shortDescription: string; details: string | null; imageUrl: string | null; durationMinutes: number; priceCents: number | null; isVisible: boolean; sortOrder: number; createdAt: Date; updatedAt: Date };
type Branch = { id: number; name: string; address: string; phone: string; mapUrl: string | null; isActive: boolean; sortOrder: number; createdAt: Date; updatedAt: Date };
type Schedule = { id: number; branchId: number; weekday: number; startsAtMinute: number; endsAtMinute: number; slotMinutes: number; isActive: boolean; createdAt: Date; updatedAt: Date };
type ScheduleException = { id: number; branchId: number; date: string; type: "closed" | "custom_hours"; startsAtMinute: number | null; endsAtMinute: number | null; reason: string | null; createdAt: Date };
type Appointment = { id: number; bookingCode: string; patientUserId: number; serviceId: number; branchId: number; patientName: string; patientPhone: string; patientEmail: string | null; confirmationMethod: ConfirmationMethod; startsAt: Date; endsAt: Date; status: BookingStatus; patientNote: string | null; internalNote: string | null; cancellationReason: string | null; createdAt: Date; updatedAt: Date };
type Faq = { id: number; category: string; question: string; answer: string; isVisible: boolean; sortOrder: number; createdAt: Date; updatedAt: Date };
type ContentEntry = { id: number; contentKey: string; value: unknown; isVisible: boolean; updatedByUserId: number | null; createdAt: Date; updatedAt: Date };
type AuditLog = { id: number; actorUserId: number; action: string; targetType: string; targetId: string | null; summary: string; createdAt: Date };
type NotificationTemplate = { id: number; channel: "email" | "sms" | "whatsapp"; event: "booking_confirmation" | "reminder" | "cancellation" | "reschedule"; isEnabled: boolean; template: string; updatedByUserId: number | null; updatedAt: Date };

const collections = ["users", "branches", "services", "faqs", "workingSchedules", "scheduleExceptions", "appointments", "contentEntries", "notificationTemplates", "auditLogs"] as const;
type CollectionName = (typeof collections)[number];
let firestore: Firestore | null = null;

function asDate(value: unknown, fallback = new Date()) {
  if (value instanceof Date) return value;
  if (value && typeof value === "object" && "toDate" in value && typeof (value as { toDate?: unknown }).toDate === "function") return (value as { toDate: () => Date }).toDate();
  const parsed = value ? new Date(String(value)) : fallback;
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

export function getFirebaseApp(): App {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error("إعداد Firebase الخادمي غير متاح.");
  const serviceAccount = JSON.parse(raw);
  return getApps().some(app => app.name === "clinic-firebase") ? getApp("clinic-firebase") : initializeApp({ credential: cert(serviceAccount) }, "clinic-firebase");
}

export function getFirebaseDb() {
  if (firestore) return firestore;
  const app = getFirebaseApp();
  firestore = getFirestore(app);
  return firestore;
}

export type GoogleFirebaseIdentity = { uid: string; name: string | null; email: string };
export type EmailPasswordFirebaseIdentity = { uid: string; name: string | null; email: string; emailVerified: boolean };

export async function verifyGoogleFirebaseIdToken(idToken: string): Promise<GoogleFirebaseIdentity> {
  const decoded = await getFirebaseAdminAuth(getFirebaseApp()).verifyIdToken(idToken, true);
  if (decoded.firebase?.sign_in_provider !== "google.com" || decoded.email_verified !== true || typeof decoded.email !== "string" || !decoded.email.trim()) {
    throw new Error("رمز الدخول لا يعود لمزوّد Google.");
  }
  return {
    uid: decoded.uid,
    name: typeof decoded.name === "string" && decoded.name.trim() ? decoded.name.trim() : null,
    email: decoded.email.trim(),
  };
}

export async function verifyEmailPasswordFirebaseIdToken(idToken: string): Promise<EmailPasswordFirebaseIdentity> {
  const decoded = await getFirebaseAdminAuth(getFirebaseApp()).verifyIdToken(idToken, true);
  if (decoded.firebase?.sign_in_provider !== "password" || typeof decoded.email !== "string" || !decoded.email.trim()) {
    throw new Error("رمز الدخول لا يعود لحساب البريد وكلمة المرور.");
  }
  return {
    uid: decoded.uid,
    name: typeof decoded.name === "string" && decoded.name.trim() ? decoded.name.trim() : null,
    email: decoded.email.trim(),
    emailVerified: decoded.email_verified === true,
  };
}

function collection(name: CollectionName) { return getFirebaseDb().collection(name); }
function docTo<T>(document: { id: string; data: () => DocumentData | undefined }) { return { id: Number(document.id), ...(document.data() ?? {}) } as T; }
async function byId<T>(name: CollectionName, id: number) { const snapshot = await collection(name).doc(String(id)).get(); return snapshot.exists ? docTo<T>(snapshot) : undefined; }
async function all<T>(name: CollectionName) { const snapshot = await collection(name).get(); return snapshot.docs.map(docTo<T>); }
const numericOrder = <T extends { id: number; sortOrder: number }>(items: T[]) => items.sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
const byCreatedDescending = <T extends { createdAt: Date }>(items: T[]) => items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

async function nextId(name: CollectionName) {
  const db = getFirebaseDb();
  return db.runTransaction(async transaction => {
    const counter = db.collection("_meta").doc(`counter_${name}`);
    const current = await transaction.get(counter);
    const id = Number(current.data()?.nextId ?? 1);
    transaction.set(counter, { nextId: id + 1 }, { merge: true });
    return id;
  });
}

async function writeNew<T extends object>(name: CollectionName, values: T) {
  const id = await nextId(name);
  await collection(name).doc(String(id)).set({ id, ...values });
  return id;
}

export async function upsertUser(input: Partial<FirebaseUser> & Pick<FirebaseUser, "openId">) {
  const db = getFirebaseDb();
  const existing = await db.collection("users").where("openId", "==", input.openId).limit(1).get();
  const now = new Date();
  if (existing.empty) {
    const id = await nextId("users");
    const role: Role = input.role ?? (input.openId === process.env.OWNER_OPEN_ID ? "admin" : "user");
    await db.collection("users").doc(String(id)).set({ id, openId: input.openId, name: input.name ?? null, email: input.email ?? null, phone: input.phone ?? null, loginMethod: input.loginMethod ?? null, role, createdAt: now, updatedAt: now, lastSignedIn: input.lastSignedIn ?? now });
    return;
  }
  await existing.docs[0].ref.set({ ...Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)), updatedAt: now, lastSignedIn: input.lastSignedIn ?? now }, { merge: true });
}

export async function getUserByOpenId(openId: string) {
  const snapshot = await collection("users").where("openId", "==", openId).limit(1).get();
  return snapshot.empty ? undefined : normalizeUser(docTo<FirebaseUser>(snapshot.docs[0]));
}
export async function getUsersByEmail(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) return [];
  const users = (await all<FirebaseUser>("users")).map(normalizeUser);
  return users.filter(user => user.email?.trim().toLowerCase() === normalizedEmail);
}

export async function getOrCreateGoogleUser(identity: GoogleFirebaseIdentity) {
  const db = getFirebaseDb();
  const identityRef = db.collection("authIdentities").doc(`google_${identity.uid}`);
  const existingIdentity = await identityRef.get();
  const mappedOpenId = existingIdentity.data()?.openId;
  if (typeof mappedOpenId === "string") {
    const mappedUser = await getUserByOpenId(mappedOpenId);
    if (mappedUser) {
      await upsertUser({ openId: mappedUser.openId, name: identity.name ?? mappedUser.name, email: mappedUser.email ?? identity.email, loginMethod: "google", lastSignedIn: new Date() });
      return (await getUserByOpenId(mappedUser.openId))!;
    }
  }

  const matchedUsers = await getUsersByEmail(identity.email);
  if (matchedUsers.length > 1) {
    throw new Error("تعذر ربط Google تلقائيًا لأن أكثر من حساب يستخدم البريد نفسه. يرجى التواصل مع إدارة العيادة.");
  }
  const matchedUser = matchedUsers[0];
  if (matchedUser) {
    await identityRef.set({ provider: "google.com", providerUid: identity.uid, openId: matchedUser.openId, userId: matchedUser.id, email: identity.email, createdAt: new Date(), updatedAt: new Date() }, { merge: true });
    await upsertUser({ openId: matchedUser.openId, name: identity.name ?? matchedUser.name, email: matchedUser.email ?? identity.email, loginMethod: "google", lastSignedIn: new Date() });
    return (await getUserByOpenId(matchedUser.openId))!;
  }

  const openId = `firebase:${identity.uid}`;
  await upsertUser({ openId, name: identity.name, email: identity.email, loginMethod: "google", lastSignedIn: new Date() });
  const createdUser = await getUserByOpenId(openId);
  if (!createdUser) throw new Error("تعذر إنشاء حساب Google.");
  await identityRef.set({ provider: "google.com", providerUid: identity.uid, openId: createdUser.openId, userId: createdUser.id, email: identity.email, createdAt: new Date(), updatedAt: new Date() }, { merge: true });
  return createdUser;
}

export async function getOrCreateEmailPasswordUser(identity: EmailPasswordFirebaseIdentity, phone?: string) {
  const db = getFirebaseDb();
  const identityRef = db.collection("authIdentities").doc(`password_${identity.uid}`);
  const existingIdentity = await identityRef.get();
  const mappedOpenId = existingIdentity.data()?.openId;
  if (typeof mappedOpenId === "string") {
    const mappedUser = await getUserByOpenId(mappedOpenId);
    if (mappedUser) {
      await upsertUser({ openId: mappedUser.openId, name: identity.name ?? mappedUser.name, email: mappedUser.email ?? identity.email, phone: phone ?? mappedUser.phone, loginMethod: "email_password", lastSignedIn: new Date() });
      return (await getUserByOpenId(mappedUser.openId))!;
    }
  }

  const matchedUsers = await getUsersByEmail(identity.email);
  if (matchedUsers.length > 1) {
    throw new Error("تعذر ربط الحساب تلقائيًا لأن أكثر من حساب يستخدم البريد نفسه. يرجى التواصل مع إدارة العيادة.");
  }
  const matchedUser = matchedUsers[0];
  if (matchedUser) {
    if (!identity.emailVerified) {
      throw new Error("يرجى تأكيد البريد الإلكتروني أولًا قبل ربطه بحساب قائم.");
    }
    await identityRef.set({ provider: "password", providerUid: identity.uid, openId: matchedUser.openId, userId: matchedUser.id, email: identity.email, createdAt: new Date(), updatedAt: new Date() }, { merge: true });
    await upsertUser({ openId: matchedUser.openId, name: identity.name ?? matchedUser.name, email: matchedUser.email ?? identity.email, phone: phone ?? matchedUser.phone, loginMethod: "email_password", lastSignedIn: new Date() });
    return (await getUserByOpenId(matchedUser.openId))!;
  }

  const openId = `firebase:password:${identity.uid}`;
  await upsertUser({ openId, name: identity.name, email: identity.email, phone, loginMethod: "email_password", lastSignedIn: new Date() });
  const createdUser = await getUserByOpenId(openId);
  if (!createdUser) throw new Error("تعذر إنشاء حساب البريد الإلكتروني.");
  await identityRef.set({ provider: "password", providerUid: identity.uid, openId: createdUser.openId, userId: createdUser.id, email: identity.email, createdAt: new Date(), updatedAt: new Date() }, { merge: true });
  return createdUser;
}
const normalizeUser = (user: FirebaseUser): FirebaseUser => ({ ...user, name: user.name ?? null, email: user.email ?? null, phone: user.phone ?? null, loginMethod: user.loginMethod ?? null, role: user.role ?? "user", createdAt: asDate(user.createdAt), updatedAt: asDate(user.updatedAt), lastSignedIn: asDate(user.lastSignedIn) });
const normalizeService = (row: Service): Service => ({ ...row, details: row.details ?? null, imageUrl: row.imageUrl ?? null, priceCents: row.priceCents ?? null, createdAt: asDate(row.createdAt), updatedAt: asDate(row.updatedAt) });
const normalizeBranch = (row: Branch): Branch => ({ ...row, mapUrl: row.mapUrl ?? null, createdAt: asDate(row.createdAt), updatedAt: asDate(row.updatedAt) });
const normalizeAppointment = (row: Appointment): Appointment => ({ ...row, patientEmail: row.patientEmail ?? null, patientNote: row.patientNote ?? null, internalNote: row.internalNote ?? null, cancellationReason: row.cancellationReason ?? null, startsAt: asDate(row.startsAt), endsAt: asDate(row.endsAt), createdAt: asDate(row.createdAt), updatedAt: asDate(row.updatedAt) });

export async function listPublicServices() { return numericOrder((await all<Service>("services")).map(normalizeService).filter(item => item.isVisible)); }
export async function listPublicFaqs() { return numericOrder((await all<Faq>("faqs")).filter(item => item.isVisible).map(item => ({ ...item, createdAt: asDate(item.createdAt), updatedAt: asDate(item.updatedAt) }))); }
export async function listActiveBranches() { return numericOrder((await all<Branch>("branches")).map(normalizeBranch).filter(item => item.isActive)); }
export async function getPublicContent(contentKey: string) { const rows = (await all<ContentEntry>("contentEntries")).filter(item => item.contentKey === contentKey && item.isVisible); const row = rows[0]; return row ? { ...row, updatedByUserId: row.updatedByUserId ?? null, createdAt: asDate(row.createdAt), updatedAt: asDate(row.updatedAt) } : undefined; }

export async function listAvailableSlots(input: { branchId: number; serviceId: number; date: string }) {
  const branch = await byId<Branch>("branches", input.branchId); const service = await byId<Service>("services", input.serviceId);
  if (!branch?.isActive || !service?.isVisible) return [];
  const dateStart = new Date(`${input.date}T00:00:00.000Z`); const dateEnd = new Date(dateStart.getTime() + 86_400_000);
  if (Number.isNaN(dateStart.getTime()) || dateEnd <= new Date()) return [];
  const exception = (await all<ScheduleException>("scheduleExceptions")).find(item => item.branchId === input.branchId && item.date === input.date);
  if (exception?.type === "closed") return [];
  const schedules = (await all<Schedule>("workingSchedules")).filter(item => item.branchId === input.branchId && item.weekday === dateStart.getUTCDay() && item.isActive);
  const windows = exception?.type === "custom_hours" && exception.startsAtMinute != null && exception.endsAtMinute != null ? [{ startsAtMinute: exception.startsAtMinute, endsAtMinute: exception.endsAtMinute, slotMinutes: service.durationMinutes }] : schedules;
  const booked = (await all<Appointment>("appointments")).map(normalizeAppointment).filter(item => item.branchId === input.branchId && item.startsAt >= dateStart && item.startsAt < dateEnd);
  const reserved = new Set(booked.map(item => item.startsAt.getTime())); const result: Date[] = []; const now = new Date();
  for (const window of windows) for (let minute = window.startsAtMinute; minute + service.durationMinutes <= window.endsAtMinute; minute += Math.max(window.slotMinutes, service.durationMinutes)) { const slot = new Date(dateStart.getTime() + minute * 60_000); if (slot > now && !reserved.has(slot.getTime())) result.push(slot); }
  return result;
}

export async function createAppointment(input: { patientUserId: number; serviceId: number; branchId: number; patientName: string; patientPhone: string; patientEmail?: string; confirmationMethod: ConfirmationMethod; startsAt: Date; patientNote?: string }) {
  if (input.startsAt <= new Date()) throw new Error("لا يمكن حجز موعد في وقت مضى.");
  const service = await byId<Service>("services", input.serviceId); if (!service?.isVisible) throw new Error("الخدمة المختارة غير متاحة.");
  const available = await listAvailableSlots({ branchId: input.branchId, serviceId: input.serviceId, date: input.startsAt.toISOString().slice(0, 10) });
  if (!available.some(item => item.getTime() === input.startsAt.getTime())) throw new Error("هذا الموعد لم يعد متاحًا. يرجى اختيار وقت آخر.");
  const db = getFirebaseDb(); const lockId = `${input.branchId}_${input.startsAt.getTime()}`; const now = new Date(); const id = await nextId("appointments"); const bookingCode = `HSM-${input.startsAt.getUTCFullYear()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`; const endsAt = new Date(input.startsAt.getTime() + service.durationMinutes * 60_000);
  await db.runTransaction(async transaction => { const lock = db.collection("appointmentLocks").doc(lockId); if ((await transaction.get(lock)).exists) throw new Error("هذا الموعد لم يعد متاحًا. يرجى اختيار وقت آخر."); transaction.set(lock, { appointmentId: id, branchId: input.branchId, startsAt: input.startsAt }); transaction.set(db.collection("appointments").doc(String(id)), { id, bookingCode, ...input, patientEmail: input.patientEmail ?? null, patientNote: input.patientNote ?? null, startsAt: input.startsAt, endsAt, status: "new", internalNote: null, cancellationReason: null, createdAt: now, updatedAt: now }); });
  return normalizeAppointment((await byId<Appointment>("appointments", id))!);
}

export async function listPatientAppointments(patientUserId: number) { const services = new Map((await all<Service>("services")).map(normalizeService).map(item => [item.id, item])); const branches = new Map((await all<Branch>("branches")).map(normalizeBranch).map(item => [item.id, item])); return (await all<Appointment>("appointments")).map(normalizeAppointment).filter(item => item.patientUserId === patientUserId && services.has(item.serviceId) && branches.has(item.branchId)).sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime()).map(appointment => ({ appointment, service: services.get(appointment.serviceId)!, branch: branches.get(appointment.branchId)! })); }
export async function cancelPatientAppointment(input: { id: number; patientUserId: number; reason?: string }) { const current = await byId<Appointment>("appointments", input.id); if (!current || current.patientUserId !== input.patientUserId) throw new Error("الموعد غير موجود أو ليس ضمن حسابك."); if (asDate(current.startsAt) <= new Date()) throw new Error("لا يمكن إلغاء موعد بدأ بالفعل."); await collection("appointments").doc(String(input.id)).set({ status: "cancelled", cancellationReason: input.reason ?? null, updatedAt: new Date() }, { merge: true }); }
export async function reschedulePatientAppointment(input: { previousAppointmentId: number; patientUserId: number; serviceId: number; branchId: number; patientName: string; patientPhone: string; patientEmail?: string; confirmationMethod: ConfirmationMethod; startsAt: Date; patientNote?: string }) { const previous = await byId<Appointment>("appointments", input.previousAppointmentId); if (!previous || previous.patientUserId !== input.patientUserId || !["new", "confirmed"].includes(previous.status) || asDate(previous.startsAt) <= new Date()) throw new Error("لا يمكن إعادة جدولة هذا الموعد."); const replacement = await createAppointment(input); await collection("appointments").doc(String(previous.id)).set({ status: "cancelled", cancellationReason: `تمت إعادة الجدولة إلى ${replacement.bookingCode}`, updatedAt: new Date() }, { merge: true }); return replacement; }

export async function listAdminAppointments(filters?: { status?: BookingStatus; branchId?: number; serviceId?: number; date?: string }) { const services = new Map((await all<Service>("services")).map(normalizeService).map(item => [item.id, item])); const branches = new Map((await all<Branch>("branches")).map(normalizeBranch).map(item => [item.id, item])); const start = filters?.date ? new Date(`${filters.date}T00:00:00.000Z`) : null; const end = start ? new Date(start.getTime() + 86_400_000) : null; return (await all<Appointment>("appointments")).map(normalizeAppointment).filter(item => (!filters?.status || item.status === filters.status) && (!filters?.branchId || item.branchId === filters.branchId) && (!filters?.serviceId || item.serviceId === filters.serviceId) && (!start || (item.startsAt >= start && item.startsAt < end!)) && services.has(item.serviceId) && branches.has(item.branchId)).sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime()).map(appointment => ({ appointment, service: services.get(appointment.serviceId)!, branch: branches.get(appointment.branchId)! })); }
export async function updateAppointmentStatus(input: { id: number; status: BookingStatus; internalNote?: string }) { await collection("appointments").doc(String(input.id)).set({ status: input.status, internalNote: input.internalNote ?? null, updatedAt: new Date() }, { merge: true }); }

export async function listAllServices() { return numericOrder((await all<Service>("services")).map(normalizeService)); }
export async function listAllBranches() { return numericOrder((await all<Branch>("branches")).map(normalizeBranch)); }
export async function listAllFaqs() { return numericOrder((await all<Faq>("faqs")).map(item => ({ ...item, createdAt: asDate(item.createdAt), updatedAt: asDate(item.updatedAt) }))); }
export async function listAllAuditLogs() { return byCreatedDescending((await all<AuditLog>("auditLogs")).map(item => ({ ...item, targetId: item.targetId ?? null, createdAt: asDate(item.createdAt) }))).slice(0, 100); }
export async function listNotificationTemplates() { return (await all<NotificationTemplate>("notificationTemplates")).map(item => ({ ...item, updatedByUserId: item.updatedByUserId ?? null, updatedAt: asDate(item.updatedAt) })); }
export async function listAllContent() { return (await all<ContentEntry>("contentEntries")).map(item => ({ ...item, updatedByUserId: item.updatedByUserId ?? null, createdAt: asDate(item.createdAt), updatedAt: asDate(item.updatedAt) })).sort((a, b) => a.contentKey.localeCompare(b.contentKey)); }
export async function createAuditLog(input: { actorUserId: number; action: string; targetType: string; targetId?: string; summary: string }) { await writeNew("auditLogs", { ...input, targetId: input.targetId ?? null, createdAt: new Date() }); }

export async function saveService(input: { id?: number; name: string; shortDescription: string; details?: string; imageUrl?: string; durationMinutes: number; priceCents?: number | null; isVisible: boolean; sortOrder: number }) { const now = new Date(); const values = { ...input, details: input.details ?? null, imageUrl: input.imageUrl ?? null, priceCents: input.priceCents ?? null, updatedAt: now }; if (input.id) { await collection("services").doc(String(input.id)).set(values, { merge: true }); return input.id; } return writeNew("services", { ...values, createdAt: now }); }
export async function removeService(id: number) { await collection("services").doc(String(id)).delete(); }
export async function saveBranch(input: { id?: number; name: string; address: string; phone: string; mapUrl?: string; isActive: boolean; sortOrder: number }) { const now = new Date(); const values = { ...input, mapUrl: input.mapUrl ?? null, updatedAt: now }; if (input.id) { await collection("branches").doc(String(input.id)).set(values, { merge: true }); return input.id; } return writeNew("branches", { ...values, createdAt: now }); }
export async function removeBranch(id: number) { await collection("branches").doc(String(id)).delete(); }
export async function saveFaq(input: { id?: number; category: string; question: string; answer: string; isVisible: boolean; sortOrder: number }) { const now = new Date(); const values = { ...input, updatedAt: now }; if (input.id) { await collection("faqs").doc(String(input.id)).set(values, { merge: true }); return input.id; } return writeNew("faqs", { ...values, createdAt: now }); }
export async function removeFaq(id: number) { await collection("faqs").doc(String(id)).delete(); }
export async function saveContent(input: { contentKey: string; value: unknown; isVisible: boolean; updatedByUserId: number }) { const match = (await all<ContentEntry>("contentEntries")).find(item => item.contentKey === input.contentKey); const values = { ...input, updatedAt: new Date() }; if (match) { await collection("contentEntries").doc(String(match.id)).set(values, { merge: true }); return; } await writeNew("contentEntries", { ...values, createdAt: new Date() }); }
export async function removeContent(contentKey: string) { const match = (await all<ContentEntry>("contentEntries")).find(item => item.contentKey === contentKey); if (match) await collection("contentEntries").doc(String(match.id)).delete(); }
export async function updatePatientProfile(input: { id: number; name?: string; email?: string; phone?: string }) { await collection("users").doc(String(input.id)).set({ ...Object.fromEntries(Object.entries(input).filter(([key, value]) => key !== "id" && value !== undefined)), updatedAt: new Date() }, { merge: true }); }
export async function listUsers() { return byCreatedDescending((await all<FirebaseUser>("users")).map(normalizeUser)).map(({ id, name, email, phone, role, createdAt, lastSignedIn }) => ({ id, name, email, phone, role, createdAt, lastSignedIn })); }
export async function updateUserRole(id: number, role: Role) { await collection("users").doc(String(id)).set({ role, updatedAt: new Date() }, { merge: true }); }
export async function listSchedules(branchId?: number) { return (await all<Schedule>("workingSchedules")).filter(item => !branchId || item.branchId === branchId).map(item => ({ ...item, createdAt: asDate(item.createdAt), updatedAt: asDate(item.updatedAt) })).sort((a, b) => a.weekday - b.weekday); }
export async function listScheduleExceptions(branchId?: number) { return (await all<ScheduleException>("scheduleExceptions")).filter(item => !branchId || item.branchId === branchId).map(item => ({ ...item, startsAtMinute: item.startsAtMinute ?? null, endsAtMinute: item.endsAtMinute ?? null, reason: item.reason ?? null, createdAt: asDate(item.createdAt) })).sort((a, b) => a.date.localeCompare(b.date)); }
export async function saveSchedule(input: { id?: number; branchId: number; weekday: number; startsAtMinute: number; endsAtMinute: number; slotMinutes: number; isActive: boolean }) { const now = new Date(); const values = { ...input, updatedAt: now }; if (input.id) { await collection("workingSchedules").doc(String(input.id)).set(values, { merge: true }); return input.id; } return writeNew("workingSchedules", { ...values, createdAt: now }); }
export async function saveScheduleException(input: { branchId: number; date: string; type: "closed" | "custom_hours"; startsAtMinute?: number; endsAtMinute?: number; reason?: string }) { const match = (await all<ScheduleException>("scheduleExceptions")).find(item => item.branchId === input.branchId && item.date === input.date); const values = { ...input, startsAtMinute: input.startsAtMinute ?? null, endsAtMinute: input.endsAtMinute ?? null, reason: input.reason ?? null }; if (match) { await collection("scheduleExceptions").doc(String(match.id)).set(values, { merge: true }); return; } await writeNew("scheduleExceptions", { ...values, createdAt: new Date() }); }
