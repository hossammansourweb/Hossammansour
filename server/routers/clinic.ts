import { TRPCError } from "@trpc/server";
import { z } from "zod";
import * as db from "../firebaseDb";
import { adminProcedure, protectedProcedure, publicProcedure, router, staffProcedure } from "../_core/trpc";

const bookingStatus = z.enum(["new", "confirmed", "completed", "cancelled", "no_show"]);
const confirmationMethod = z.enum(["phone", "email", "whatsapp"]);
const roleSchema = z.enum(["user", "admin", "receptionist", "content_editor"]);
const serviceInput = z.object({ id: z.number().int().positive().optional(), name: z.string().trim().min(2).max(180), shortDescription: z.string().trim().min(10).max(1000), details: z.string().trim().max(8000).optional(), imageUrl: z.string().url().optional(), durationMinutes: z.number().int().min(10).max(240), priceCents: z.number().int().min(0).nullable().optional(), isVisible: z.boolean(), sortOrder: z.number().int().min(0).max(999) });
const branchInput = z.object({ id: z.number().int().positive().optional(), name: z.string().trim().min(2).max(180), address: z.string().trim().min(5).max(1000), phone: z.string().trim().min(8).max(32), mapUrl: z.string().url().optional(), isActive: z.boolean(), sortOrder: z.number().int().min(0).max(999) });
const faqInput = z.object({ id: z.number().int().positive().optional(), category: z.string().trim().min(1).max(100), question: z.string().trim().min(5).max(1000), answer: z.string().trim().min(5).max(4000), isVisible: z.boolean(), sortOrder: z.number().int().min(0).max(999) });

function safeMessage(error: unknown) {
  return error instanceof Error ? error.message : "تعذر إتمام العملية. حاول مرة أخرى.";
}

/** عقود الواجهة للخدمات والموعد؛ الإجراءات الإدارية محمية بالكامل في الخادم. */
export const clinicRouter = router({
  public: router({
    services: publicProcedure.query(() => db.listPublicServices()),
    faqs: publicProcedure.query(() => db.listPublicFaqs()),
    branches: publicProcedure.query(() => db.listActiveBranches()),
    content: publicProcedure.input(z.object({ key: z.string().min(1).max(120) })).query(({ input }) => db.getPublicContent(input.key)),
    availableSlots: publicProcedure.input(z.object({ branchId: z.number().int().positive(), serviceId: z.number().int().positive(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) })).query(({ input }) => db.listAvailableSlots(input)),
  }),
  patient: router({
    profile: protectedProcedure.query(({ ctx }) => ctx.user),
    updateProfile: protectedProcedure.input(z.object({ name: z.string().trim().min(2).max(180).optional(), email: z.string().email().optional(), phone: z.string().trim().min(8).max(32).optional() })).mutation(async ({ ctx, input }) => { await db.updatePatientProfile({ id: ctx.user.id, ...input }); return { success: true }; }),
    appointments: protectedProcedure.query(({ ctx }) => db.listPatientAppointments(ctx.user.id)),
    book: protectedProcedure.input(z.object({
      serviceId: z.number().int().positive(),
      branchId: z.number().int().positive(),
      patientName: z.string().trim().min(3).max(180),
      patientPhone: z.string().trim().min(8).max(32),
      patientEmail: z.string().email().optional(),
      confirmationMethod,
      startsAt: z.date(),
      patientNote: z.string().trim().max(500).optional(),
    })).mutation(async ({ ctx, input }) => {
      try { return await db.createAppointment({ ...input, patientUserId: ctx.user.id }); }
      catch (error) { throw new TRPCError({ code: "BAD_REQUEST", message: safeMessage(error) }); }
    }),
    cancel: protectedProcedure.input(z.object({ id: z.number().int().positive(), reason: z.string().trim().max(500).optional() })).mutation(async ({ ctx, input }) => {
      try { await db.cancelPatientAppointment({ ...input, patientUserId: ctx.user.id }); return { success: true }; }
      catch (error) { throw new TRPCError({ code: "BAD_REQUEST", message: safeMessage(error) }); }
    }),
    reschedule: protectedProcedure.input(z.object({
      previousAppointmentId: z.number().int().positive(), serviceId: z.number().int().positive(), branchId: z.number().int().positive(), patientName: z.string().trim().min(3).max(180), patientPhone: z.string().trim().min(8).max(32), patientEmail: z.string().email().optional(), confirmationMethod, startsAt: z.date(), patientNote: z.string().trim().max(500).optional(),
    })).mutation(async ({ ctx, input }) => {
      try { return await db.reschedulePatientAppointment({ ...input, patientUserId: ctx.user.id }); }
      catch (error) { throw new TRPCError({ code: "BAD_REQUEST", message: safeMessage(error) }); }
    }),
  }),
  admin: router({
    dashboard: staffProcedure.query(async ({ ctx }) => {
      const rows = await db.listAdminAppointments();
      const now = new Date(); const weekEnd = new Date(now.getTime() + 7 * 86_400_000);
      const today = rows.filter(row => row.appointment.startsAt.toDateString() === now.toDateString());
      const weekly = rows.filter(row => row.appointment.startsAt >= now && row.appointment.startsAt < weekEnd);
      const completed = rows.filter(row => row.appointment.status === "completed");
      return { totalPatients: new Set(rows.map(row => row.appointment.patientUserId)).size, today: today.length, weekly: weekly.length, newBookings: rows.filter(row => row.appointment.status === "new").length, confirmed: rows.filter(row => row.appointment.status === "confirmed").length, cancelled: rows.filter(row => row.appointment.status === "cancelled").length, attendanceRate: rows.length ? Math.round((completed.length / rows.length) * 100) : null };
    }),
    appointments: adminProcedure.input(z.object({ status: bookingStatus.optional(), branchId: z.number().int().positive().optional(), serviceId: z.number().int().positive().optional(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }).optional()).query(({ input }) => db.listAdminAppointments(input)),
    updateAppointment: adminProcedure.input(z.object({ id: z.number().int().positive(), status: bookingStatus, internalNote: z.string().max(2000).optional() })).mutation(async ({ ctx, input }) => { await db.updateAppointmentStatus(input); await db.createAuditLog({ actorUserId: ctx.user.id, action: "appointment.status_changed", targetType: "appointment", targetId: String(input.id), summary: `تم تحديث حالة الموعد إلى ${input.status}` }); return { success: true }; }),
    services: staffProcedure.query(() => db.listAllServices()),
    saveService: staffProcedure.input(serviceInput).mutation(async ({ ctx, input }) => { if (ctx.user.role === "receptionist") throw new TRPCError({ code: "FORBIDDEN", message: "لا تملك صلاحية تعديل الخدمات." }); const id = await db.saveService(input); await db.createAuditLog({ actorUserId: ctx.user.id, action: input.id ? "service.updated" : "service.created", targetType: "service", targetId: String(id), summary: `تم حفظ خدمة: ${input.name}` }); return { id }; }),
    deleteService: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => { await db.removeService(input.id); await db.createAuditLog({ actorUserId: ctx.user.id, action: "service.deleted", targetType: "service", targetId: String(input.id), summary: "تم حذف خدمة." }); return { success: true }; }),
    branches: staffProcedure.query(() => db.listAllBranches()),
    saveBranch: adminProcedure.input(branchInput).mutation(async ({ ctx, input }) => { const id = await db.saveBranch(input); await db.createAuditLog({ actorUserId: ctx.user.id, action: input.id ? "branch.updated" : "branch.created", targetType: "branch", targetId: String(id), summary: `تم حفظ فرع: ${input.name}` }); return { id }; }),
    deleteBranch: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => { await db.removeBranch(input.id); return { success: true }; }),
    faqs: staffProcedure.query(() => db.listAllFaqs()),
    saveFaq: staffProcedure.input(faqInput).mutation(async ({ ctx, input }) => { if (ctx.user.role === "receptionist") throw new TRPCError({ code: "FORBIDDEN", message: "لا تملك صلاحية تعديل الأسئلة." }); const id = await db.saveFaq(input); return { id }; }),
    deleteFaq: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input }) => { await db.removeFaq(input.id); return { success: true }; }),
    content: staffProcedure.query(() => db.listAllContent()),
    saveContent: staffProcedure.input(z.object({ contentKey: z.string().trim().min(1).max(120), value: z.unknown(), isVisible: z.boolean() })).mutation(async ({ ctx, input }) => { if (ctx.user.role === "receptionist") throw new TRPCError({ code: "FORBIDDEN", message: "لا تملك صلاحية تعديل المحتوى." }); await db.saveContent({ ...input, updatedByUserId: ctx.user.id }); return { success: true }; }),
    deleteContent: adminProcedure.input(z.object({ contentKey: z.string().trim().min(1).max(120) })).mutation(async ({ ctx, input }) => { await db.removeContent(input.contentKey); await db.createAuditLog({ actorUserId: ctx.user.id, action: "content.deleted", targetType: "content", targetId: input.contentKey, summary: "تم حذف عنصر محتوى." }); return { success: true }; }),
    schedules: adminProcedure.input(z.object({ branchId: z.number().int().positive().optional() }).optional()).query(({ input }) => db.listSchedules(input?.branchId)),
    saveSchedule: adminProcedure.input(z.object({ id: z.number().int().positive().optional(), branchId: z.number().int().positive(), weekday: z.number().int().min(0).max(6), startsAtMinute: z.number().int().min(0).max(1439), endsAtMinute: z.number().int().min(1).max(1440), slotMinutes: z.number().int().min(10).max(240), isActive: z.boolean() }).refine(value => value.endsAtMinute > value.startsAtMinute, { message: "وقت الانتهاء يجب أن يكون بعد البداية." })).mutation(({ input }) => db.saveSchedule(input)),
    scheduleExceptions: adminProcedure.input(z.object({ branchId: z.number().int().positive().optional() }).optional()).query(({ input }) => db.listScheduleExceptions(input?.branchId)),
    saveScheduleException: adminProcedure.input(z.object({ branchId: z.number().int().positive(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), type: z.enum(["closed", "custom_hours"]), startsAtMinute: z.number().int().min(0).max(1439).optional(), endsAtMinute: z.number().int().min(1).max(1440).optional(), reason: z.string().max(240).optional() })).mutation(({ input }) => db.saveScheduleException(input)),
    users: adminProcedure.query(() => db.listUsers()),
    updateUserRole: adminProcedure.input(z.object({ id: z.number().int().positive(), role: roleSchema })).mutation(async ({ ctx, input }) => { await db.updateUserRole(input.id, input.role); await db.createAuditLog({ actorUserId: ctx.user.id, action: "user.role_changed", targetType: "user", targetId: String(input.id), summary: `تم تغيير دور المستخدم إلى ${input.role}` }); return { success: true }; }),
    auditLogs: adminProcedure.query(() => db.listAllAuditLogs()),
    notifications: adminProcedure.query(() => db.listNotificationTemplates()),
  }),
});
