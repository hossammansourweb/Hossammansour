import {
  boolean,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

/** بيانات الهوية الأساسية؛ لا تخزن هذه المنصة ملفات أو سجلات طبية حساسة. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 32 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin", "receptionist", "content_editor"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const branches = mysqlTable("branches", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 180 }).notNull(),
  address: text("address").notNull(),
  phone: varchar("phone", { length: 32 }).notNull(),
  mapUrl: varchar("mapUrl", { length: 500 }),
  isActive: boolean("isActive").default(true).notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const services = mysqlTable("services", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 180 }).notNull(),
  shortDescription: text("shortDescription").notNull(),
  details: text("details"),
  imageUrl: varchar("imageUrl", { length: 500 }),
  durationMinutes: int("durationMinutes").default(30).notNull(),
  priceCents: int("priceCents"),
  isVisible: boolean("isVisible").default(false).notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const faqs = mysqlTable("faqs", {
  id: int("id").autoincrement().primaryKey(),
  category: varchar("category", { length: 100 }).default("عام").notNull(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  isVisible: boolean("isVisible").default(false).notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const workingSchedules = mysqlTable("workingSchedules", {
  id: int("id").autoincrement().primaryKey(),
  branchId: int("branchId").notNull(),
  weekday: int("weekday").notNull(),
  startsAtMinute: int("startsAtMinute").notNull(),
  endsAtMinute: int("endsAtMinute").notNull(),
  slotMinutes: int("slotMinutes").default(30).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => [index("workingSchedule_branch_weekday_idx").on(table.branchId, table.weekday)]);

export const scheduleExceptions = mysqlTable("scheduleExceptions", {
  id: int("id").autoincrement().primaryKey(),
  branchId: int("branchId").notNull(),
  date: varchar("date", { length: 10 }).notNull(),
  type: mysqlEnum("type", ["closed", "custom_hours"]).notNull(),
  startsAtMinute: int("startsAtMinute"),
  endsAtMinute: int("endsAtMinute"),
  reason: varchar("reason", { length: 240 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => [uniqueIndex("scheduleException_branch_date_idx").on(table.branchId, table.date)]);

export const appointments = mysqlTable("appointments", {
  id: int("id").autoincrement().primaryKey(),
  bookingCode: varchar("bookingCode", { length: 32 }).notNull(),
  patientUserId: int("patientUserId").notNull(),
  serviceId: int("serviceId").notNull(),
  branchId: int("branchId").notNull(),
  patientName: varchar("patientName", { length: 180 }).notNull(),
  patientPhone: varchar("patientPhone", { length: 32 }).notNull(),
  patientEmail: varchar("patientEmail", { length: 320 }),
  confirmationMethod: mysqlEnum("confirmationMethod", ["phone", "email", "whatsapp"]).default("phone").notNull(),
  startsAt: timestamp("startsAt").notNull(),
  endsAt: timestamp("endsAt").notNull(),
  status: mysqlEnum("status", ["new", "confirmed", "completed", "cancelled", "no_show"]).default("new").notNull(),
  patientNote: varchar("patientNote", { length: 500 }),
  internalNote: text("internalNote"),
  cancellationReason: varchar("cancellationReason", { length: 500 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => [
  uniqueIndex("appointments_booking_code_idx").on(table.bookingCode),
  uniqueIndex("appointments_branch_start_idx").on(table.branchId, table.startsAt),
  index("appointments_patient_start_idx").on(table.patientUserId, table.startsAt),
  index("appointments_status_start_idx").on(table.status, table.startsAt),
]);

export const contentEntries = mysqlTable("contentEntries", {
  id: int("id").autoincrement().primaryKey(),
  contentKey: varchar("contentKey", { length: 120 }).notNull(),
  value: json("value").notNull(),
  isVisible: boolean("isVisible").default(true).notNull(),
  updatedByUserId: int("updatedByUserId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => [uniqueIndex("contentEntries_key_idx").on(table.contentKey)]);

export const notificationTemplates = mysqlTable("notificationTemplates", {
  id: int("id").autoincrement().primaryKey(),
  channel: mysqlEnum("channel", ["email", "sms", "whatsapp"]).notNull(),
  event: mysqlEnum("event", ["booking_confirmation", "reminder", "cancellation", "reschedule"]).notNull(),
  isEnabled: boolean("isEnabled").default(false).notNull(),
  template: text("template").notNull(),
  updatedByUserId: int("updatedByUserId"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => [uniqueIndex("notification_template_channel_event_idx").on(table.channel, table.event)]);

export const auditLogs = mysqlTable("auditLogs", {
  id: int("id").autoincrement().primaryKey(),
  actorUserId: int("actorUserId").notNull(),
  action: varchar("action", { length: 120 }).notNull(),
  targetType: varchar("targetType", { length: 100 }).notNull(),
  targetId: varchar("targetId", { length: 120 }),
  summary: text("summary").notNull(),
  previousValue: json("previousValue"),
  nextValue: json("nextValue"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => [index("auditLogs_actor_created_idx").on(table.actorUserId, table.createdAt)]);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Branch = typeof branches.$inferSelect;
export type Service = typeof services.$inferSelect;
export type Appointment = typeof appointments.$inferSelect;
