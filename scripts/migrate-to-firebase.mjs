import mysql from "mysql2/promise";
import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const collectionNames = [
  "users", "branches", "services", "faqs", "workingSchedules",
  "scheduleExceptions", "appointments", "contentEntries",
  "notificationTemplates", "auditLogs",
];

const databaseUrl = process.env.DATABASE_URL;
const serviceAccountRaw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

if (!databaseUrl) throw new Error("DATABASE_URL is required for migration.");
if (!serviceAccountRaw) throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is required for migration.");

const serviceAccount = JSON.parse(serviceAccountRaw);
const app = getApps().some(appInstance => appInstance.name === "clinic-firebase")
  ? getApp("clinic-firebase")
  : initializeApp({ credential: cert(serviceAccount) }, "clinic-firebase");
const firestore = getFirestore(app);
const connection = await mysql.createConnection(databaseUrl);

function normalize(value) {
  if (value === undefined) return null;
  if (value instanceof Date) return value;
  if (Buffer.isBuffer(value)) return value.toString("utf8");
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, normalize(item)]));
  }
  return value;
}

function normalizeJsonField(value) {
  if (typeof value !== "string") return normalize(value);
  try { return JSON.parse(value); } catch { return value; }
}

try {
  const data = {};
  for (const name of collectionNames) {
    const [rows] = await connection.query(`SELECT * FROM \`${name}\``);
    data[name] = rows.map(row => {
      const normalized = normalize(row);
      if (name === "contentEntries" && normalized.value !== null) normalized.value = normalizeJsonField(normalized.value);
      if (name === "auditLogs") {
        if (normalized.previousValue !== null) normalized.previousValue = normalizeJsonField(normalized.previousValue);
        if (normalized.nextValue !== null) normalized.nextValue = normalizeJsonField(normalized.nextValue);
      }
      return normalized;
    });
  }

  const backupId = `legacy_${new Date().toISOString().replace(/[:.]/g, "-")}`;
  const batch = firestore.batch();
  const counts = {};

  for (const name of collectionNames) {
    const rows = data[name];
    counts[name] = rows.length;
    for (const row of rows) {
      batch.set(firestore.collection(name).doc(String(row.id)), row, { merge: true });
    }
    const nextId = rows.reduce((maximum, row) => Math.max(maximum, Number(row.id) || 0), 0) + 1;
    batch.set(firestore.collection("_meta").doc(`counter_${name}`), { nextId }, { merge: true });
  }

  for (const appointment of data.appointments) {
    batch.set(
      firestore.collection("appointmentLocks").doc(`${appointment.branchId}_${new Date(appointment.startsAt).getTime()}`),
      { appointmentId: appointment.id, branchId: appointment.branchId, startsAt: new Date(appointment.startsAt) },
      { merge: true }
    );
  }

  batch.set(firestore.collection("migrationBackups").doc(backupId), {
    source: "legacy-mysql",
    createdAt: new Date(),
    counts,
    snapshot: data,
    status: "completed",
  });

  await batch.commit();
  console.log(JSON.stringify({ backupId, counts, projectId: serviceAccount.project_id }));
} finally {
  await connection.end();
}
