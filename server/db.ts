import { and, asc, desc, eq, gte, lt } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  appointments,
  auditLogs,
  branches,
  contentEntries,
  faqs,
  notificationTemplates,
  scheduleExceptions,
  services,
  users,
  workingSchedules,
  type InsertUser,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

/** تصميم «عيادة الأفق الهادئ»: هذه الطبقة تخزن بيانات الحجز التشغيلية فقط، ولا تتعامل مع سجلات طبية. */
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) _db = drizzle(process.env.DATABASE_URL);
  return _db;
}

function databaseRequired<T>(db: T | null): T {
  if (!db) throw new Error("قاعدة البيانات غير متاحة حاليًا.");
  return db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  const db = databaseRequired(await getDb());
  const values: InsertUser = { ...user, lastSignedIn: new Date() };
  if (!values.role && values.openId === ENV.ownerOpenId) values.role = "admin";
  await db.insert(users).values(values).onDuplicateKeyUpdate({
    set: {
      name: values.name ?? null,
      email: values.email ?? null,
      phone: values.phone ?? null,
      loginMethod: values.loginMethod ?? null,
      lastSignedIn: new Date(),
    },
  });
}

export async function getUserByOpenId(openId: string) {
  const db = databaseRequired(await getDb());
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function listPublicServices() {
  const db = databaseRequired(await getDb());
  return db.select().from(services).where(eq(services.isVisible, true)).orderBy(asc(services.sortOrder));
}

export async function listPublicFaqs() {
  const db = databaseRequired(await getDb());
  return db.select().from(faqs).where(eq(faqs.isVisible, true)).orderBy(asc(faqs.sortOrder));
}

export async function listActiveBranches() {
  const db = databaseRequired(await getDb());
  return db.select().from(branches).where(eq(branches.isActive, true)).orderBy(asc(branches.sortOrder));
}

export async function getPublicContent(contentKey: string) {
  const db = databaseRequired(await getDb());
  const result = await db.select().from(contentEntries).where(and(eq(contentEntries.contentKey, contentKey), eq(contentEntries.isVisible, true))).limit(1);
  return result[0];
}

export async function listAvailableSlots(input: { branchId: number; serviceId: number; date: string }) {
  const db = databaseRequired(await getDb());
  const branch = await db.select().from(branches).where(and(eq(branches.id, input.branchId), eq(branches.isActive, true))).limit(1);
  const service = await db.select().from(services).where(and(eq(services.id, input.serviceId), eq(services.isVisible, true))).limit(1);
  if (!branch[0] || !service[0]) return [];

  const dateStart = new Date(`${input.date}T00:00:00.000Z`);
  const dateEnd = new Date(dateStart.getTime() + 86_400_000);
  if (Number.isNaN(dateStart.getTime()) || dateEnd <= new Date()) return [];

  const exception = await db.select().from(scheduleExceptions).where(and(eq(scheduleExceptions.branchId, input.branchId), eq(scheduleExceptions.date, input.date))).limit(1);
  if (exception[0]?.type === "closed") return [];

  const weekday = dateStart.getUTCDay();
  const windows = exception[0]?.type === "custom_hours" && exception[0].startsAtMinute !== null && exception[0].endsAtMinute !== null
    ? [{ startsAtMinute: exception[0].startsAtMinute, endsAtMinute: exception[0].endsAtMinute, slotMinutes: service[0].durationMinutes }]
    : await db.select().from(workingSchedules).where(and(eq(workingSchedules.branchId, input.branchId), eq(workingSchedules.weekday, weekday), eq(workingSchedules.isActive, true)));
  if (!windows.length) return [];

  const booked = await db.select({ startsAt: appointments.startsAt }).from(appointments).where(and(eq(appointments.branchId, input.branchId), gte(appointments.startsAt, dateStart), lt(appointments.startsAt, dateEnd)));
  const reserved = new Set(booked.map(row => row.startsAt.getTime()));
  const now = new Date();
  const slots: Date[] = [];
  for (const window of windows) {
    const increment = Math.max(window.slotMinutes, service[0].durationMinutes);
    for (let minute = window.startsAtMinute; minute + service[0].durationMinutes <= window.endsAtMinute; minute += increment) {
      const slot = new Date(dateStart.getTime() + minute * 60_000);
      if (slot > now && !reserved.has(slot.getTime())) slots.push(slot);
    }
  }
  return slots;
}

export async function createAppointment(input: {
  patientUserId: number;
  serviceId: number;
  branchId: number;
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
  confirmationMethod: "phone" | "email" | "whatsapp";
  startsAt: Date;
  patientNote?: string;
}) {
  const db = databaseRequired(await getDb());
  if (input.startsAt <= new Date()) throw new Error("لا يمكن حجز موعد في وقت مضى.");
  const slots = await listAvailableSlots({
    branchId: input.branchId,
    serviceId: input.serviceId,
    date: input.startsAt.toISOString().slice(0, 10),
  });
  if (!slots.some(slot => slot.getTime() === input.startsAt.getTime())) throw new Error("هذا الموعد لم يعد متاحًا. يرجى اختيار وقت آخر.");

  const service = await db.select().from(services).where(eq(services.id, input.serviceId)).limit(1);
  if (!service[0]) throw new Error("الخدمة المختارة غير متاحة.");
  const bookingCode = `HSM-${input.startsAt.getUTCFullYear()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const endsAt = new Date(input.startsAt.getTime() + service[0].durationMinutes * 60_000);
  await db.insert(appointments).values({
    bookingCode,
    patientUserId: input.patientUserId,
    serviceId: input.serviceId,
    branchId: input.branchId,
    patientName: input.patientName,
    patientPhone: input.patientPhone,
    patientEmail: input.patientEmail || null,
    confirmationMethod: input.confirmationMethod,
    startsAt: input.startsAt,
    endsAt,
    patientNote: input.patientNote || null,
  });
  const result = await db.select().from(appointments).where(eq(appointments.bookingCode, bookingCode)).limit(1);
  return result[0];
}

export async function listPatientAppointments(patientUserId: number) {
  const db = databaseRequired(await getDb());
  return db.select({ appointment: appointments, service: services, branch: branches })
    .from(appointments)
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .innerJoin(branches, eq(appointments.branchId, branches.id))
    .where(eq(appointments.patientUserId, patientUserId))
    .orderBy(desc(appointments.startsAt));
}

export async function cancelPatientAppointment(input: { id: number; patientUserId: number; reason?: string }) {
  const db = databaseRequired(await getDb());
  const existing = await db.select().from(appointments).where(and(eq(appointments.id, input.id), eq(appointments.patientUserId, input.patientUserId))).limit(1);
  if (!existing[0]) throw new Error("الموعد غير موجود أو ليس ضمن حسابك.");
  if (existing[0].startsAt <= new Date()) throw new Error("لا يمكن إلغاء موعد بدأ بالفعل.");
  await db.update(appointments).set({ status: "cancelled", cancellationReason: input.reason || null }).where(eq(appointments.id, input.id));
}

export async function reschedulePatientAppointment(input: { previousAppointmentId: number; patientUserId: number; serviceId: number; branchId: number; patientName: string; patientPhone: string; patientEmail?: string; confirmationMethod: "phone" | "email" | "whatsapp"; startsAt: Date; patientNote?: string }) {
  const db = databaseRequired(await getDb());
  const previous = await db.select().from(appointments).where(and(eq(appointments.id, input.previousAppointmentId), eq(appointments.patientUserId, input.patientUserId))).limit(1);
  if (!previous[0]) throw new Error("الموعد المطلوب تعديله غير موجود ضمن حسابك.");
  if (!["new", "confirmed"].includes(previous[0].status) || previous[0].startsAt <= new Date()) throw new Error("لا يمكن إعادة جدولة هذا الموعد.");
  const replacement = await createAppointment({ ...input, patientUserId: input.patientUserId });
  await db.update(appointments).set({ status: "cancelled", cancellationReason: `تمت إعادة الجدولة إلى ${replacement.bookingCode}` }).where(eq(appointments.id, input.previousAppointmentId));
  return replacement;
}

export async function listAdminAppointments(filters?: { status?: "new" | "confirmed" | "completed" | "cancelled" | "no_show"; branchId?: number; serviceId?: number; date?: string }) {
  const db = databaseRequired(await getDb());
  const conditions = [];
  if (filters?.status) conditions.push(eq(appointments.status, filters.status));
  if (filters?.branchId) conditions.push(eq(appointments.branchId, filters.branchId));
  if (filters?.serviceId) conditions.push(eq(appointments.serviceId, filters.serviceId));
  if (filters?.date) {
    const start = new Date(`${filters.date}T00:00:00.000Z`);
    conditions.push(gte(appointments.startsAt, start), lt(appointments.startsAt, new Date(start.getTime() + 86_400_000)));
  }
  return db.select({ appointment: appointments, service: services, branch: branches })
    .from(appointments)
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .innerJoin(branches, eq(appointments.branchId, branches.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(appointments.startsAt));
}

export async function updateAppointmentStatus(input: { id: number; status: "new" | "confirmed" | "completed" | "cancelled" | "no_show"; internalNote?: string }) {
  const db = databaseRequired(await getDb());
  await db.update(appointments).set({ status: input.status, internalNote: input.internalNote }).where(eq(appointments.id, input.id));
}

export async function listAllServices() { const db = databaseRequired(await getDb()); return db.select().from(services).orderBy(asc(services.sortOrder)); }
export async function listAllBranches() { const db = databaseRequired(await getDb()); return db.select().from(branches).orderBy(asc(branches.sortOrder)); }
export async function listAllFaqs() { const db = databaseRequired(await getDb()); return db.select().from(faqs).orderBy(asc(faqs.sortOrder)); }
export async function listAllAuditLogs() { const db = databaseRequired(await getDb()); return db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100); }
export async function listNotificationTemplates() { const db = databaseRequired(await getDb()); return db.select().from(notificationTemplates); }
export async function listAllContent() { const db = databaseRequired(await getDb()); return db.select().from(contentEntries).orderBy(asc(contentEntries.contentKey)); }

export async function createAuditLog(input: { actorUserId: number; action: string; targetType: string; targetId?: string; summary: string }) {
  const db = databaseRequired(await getDb());
  await db.insert(auditLogs).values(input);
}

export async function saveService(input: { id?: number; name: string; shortDescription: string; details?: string; imageUrl?: string; durationMinutes: number; priceCents?: number | null; isVisible: boolean; sortOrder: number }) {
  const db = databaseRequired(await getDb());
  const values = { name: input.name, shortDescription: input.shortDescription, details: input.details || null, imageUrl: input.imageUrl || null, durationMinutes: input.durationMinutes, priceCents: input.priceCents ?? null, isVisible: input.isVisible, sortOrder: input.sortOrder };
  if (input.id) { await db.update(services).set(values).where(eq(services.id, input.id)); return input.id; }
  const result = await db.insert(services).values(values);
  return Number(result[0].insertId);
}

export async function removeService(id: number) { const db = databaseRequired(await getDb()); await db.delete(services).where(eq(services.id, id)); }

export async function saveBranch(input: { id?: number; name: string; address: string; phone: string; mapUrl?: string; isActive: boolean; sortOrder: number }) {
  const db = databaseRequired(await getDb());
  const values = { name: input.name, address: input.address, phone: input.phone, mapUrl: input.mapUrl || null, isActive: input.isActive, sortOrder: input.sortOrder };
  if (input.id) { await db.update(branches).set(values).where(eq(branches.id, input.id)); return input.id; }
  const result = await db.insert(branches).values(values);
  return Number(result[0].insertId);
}

export async function removeBranch(id: number) { const db = databaseRequired(await getDb()); await db.delete(branches).where(eq(branches.id, id)); }

export async function saveFaq(input: { id?: number; category: string; question: string; answer: string; isVisible: boolean; sortOrder: number }) {
  const db = databaseRequired(await getDb());
  const values = { category: input.category, question: input.question, answer: input.answer, isVisible: input.isVisible, sortOrder: input.sortOrder };
  if (input.id) { await db.update(faqs).set(values).where(eq(faqs.id, input.id)); return input.id; }
  const result = await db.insert(faqs).values(values);
  return Number(result[0].insertId);
}

export async function removeFaq(id: number) { const db = databaseRequired(await getDb()); await db.delete(faqs).where(eq(faqs.id, id)); }

export async function saveContent(input: { contentKey: string; value: unknown; isVisible: boolean; updatedByUserId: number }) {
  const db = databaseRequired(await getDb());
  await db.insert(contentEntries).values(input).onDuplicateKeyUpdate({ set: { value: input.value, isVisible: input.isVisible, updatedByUserId: input.updatedByUserId } });
}

export async function removeContent(contentKey: string) {
  const db = databaseRequired(await getDb());
  await db.delete(contentEntries).where(eq(contentEntries.contentKey, contentKey));
}

export async function updatePatientProfile(input: { id: number; name?: string; email?: string; phone?: string }) {
  const db = databaseRequired(await getDb());
  await db.update(users).set({ name: input.name, email: input.email, phone: input.phone }).where(eq(users.id, input.id));
}

export async function listUsers() { const db = databaseRequired(await getDb()); return db.select({ id: users.id, name: users.name, email: users.email, phone: users.phone, role: users.role, createdAt: users.createdAt, lastSignedIn: users.lastSignedIn }).from(users).orderBy(desc(users.createdAt)); }
export async function updateUserRole(id: number, role: "user" | "admin" | "receptionist" | "content_editor") { const db = databaseRequired(await getDb()); await db.update(users).set({ role }).where(eq(users.id, id)); }
export async function listSchedules(branchId?: number) { const db = databaseRequired(await getDb()); return db.select().from(workingSchedules).where(branchId ? eq(workingSchedules.branchId, branchId) : undefined).orderBy(asc(workingSchedules.weekday)); }
export async function listScheduleExceptions(branchId?: number) { const db = databaseRequired(await getDb()); return db.select().from(scheduleExceptions).where(branchId ? eq(scheduleExceptions.branchId, branchId) : undefined).orderBy(asc(scheduleExceptions.date)); }
export async function saveSchedule(input: { id?: number; branchId: number; weekday: number; startsAtMinute: number; endsAtMinute: number; slotMinutes: number; isActive: boolean }) {
  const db = databaseRequired(await getDb()); const values = { branchId: input.branchId, weekday: input.weekday, startsAtMinute: input.startsAtMinute, endsAtMinute: input.endsAtMinute, slotMinutes: input.slotMinutes, isActive: input.isActive };
  if (input.id) { await db.update(workingSchedules).set(values).where(eq(workingSchedules.id, input.id)); return input.id; }
  const result = await db.insert(workingSchedules).values(values); return Number(result[0].insertId);
}
export async function saveScheduleException(input: { branchId: number; date: string; type: "closed" | "custom_hours"; startsAtMinute?: number; endsAtMinute?: number; reason?: string }) {
  const db = databaseRequired(await getDb());
  await db.insert(scheduleExceptions).values({ ...input, startsAtMinute: input.startsAtMinute ?? null, endsAtMinute: input.endsAtMinute ?? null, reason: input.reason || null }).onDuplicateKeyUpdate({ set: { type: input.type, startsAtMinute: input.startsAtMinute ?? null, endsAtMinute: input.endsAtMinute ?? null, reason: input.reason || null } });
}
