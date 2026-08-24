import mysql from "mysql2/promise";
import { afterAll, describe, expect, it } from "vitest";
import { getFirebaseDb } from "./firebaseDb";

const collections = [
  "users", "branches", "services", "faqs", "workingSchedules",
  "scheduleExceptions", "appointments", "contentEntries",
  "notificationTemplates", "auditLogs",
] as const;

let connection: mysql.Connection | undefined;

afterAll(async () => {
  await connection?.end();
});

describe("Firebase data migration", () => {
  it("preserves every current legacy record in the corresponding Firestore collection", async () => {
    expect(process.env.DATABASE_URL).toBeTruthy();
    connection = await mysql.createConnection(process.env.DATABASE_URL!);
    const firestore = getFirebaseDb();

    for (const name of collections) {
      const [rows] = await connection.query(`SELECT COUNT(*) AS count FROM \`${name}\``) as unknown as [{ count: number }[]];
      const legacyCount = Number(rows[0]?.count ?? 0);
      const firebaseCount = (await firestore.collection(name).get()).size;
      expect(firebaseCount, `${name} should contain all migrated rows`).toBeGreaterThanOrEqual(legacyCount);
    }
  }, 30_000);
});
