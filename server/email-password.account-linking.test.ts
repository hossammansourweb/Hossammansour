import { afterEach, describe, expect, it } from "vitest";
import { getFirebaseDb, getOrCreateEmailPasswordUser, listPatientAppointments } from "./firebaseDb";

describe("Email/password account linking", () => {
  const refs: Array<{ delete: () => Promise<unknown> }> = [];
  afterEach(async () => { await Promise.all(refs.splice(0).map(ref => ref.delete())); });

  it("refuses to link an unverified email to an existing account", async () => {
    const db = getFirebaseDb(); const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const email = `unverified-link-${nonce}@example.test`; const id = 9_100_000 + Math.floor(Math.random() * 100_000);
    const userRef = db.collection("users").doc(String(id)); const identityRef = db.collection("authIdentities").doc(`password_unverified-${nonce}`); refs.push(userRef, identityRef);
    const now = new Date();
    await userRef.set({ id, openId: `existing-${nonce}`, name: "Existing Patient", email, phone: null, loginMethod: "google", role: "admin", createdAt: now, updatedAt: now, lastSignedIn: now });

    await expect(getOrCreateEmailPasswordUser({ uid: `unverified-${nonce}`, name: "Unverified", email, emailVerified: false })).rejects.toThrow("تأكيد البريد الإلكتروني");
    expect((await identityRef.get()).exists).toBe(false);
  }, 30_000);

  it("keeps an existing verified-email patient role and appointments after password sign-in", async () => {
    const db = getFirebaseDb(); const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const userId = 9_200_000 + Math.floor(Math.random() * 100_000); const serviceId = 9_300_000 + Math.floor(Math.random() * 100_000); const branchId = 9_400_000 + Math.floor(Math.random() * 100_000); const appointmentId = 9_500_000 + Math.floor(Math.random() * 100_000);
    const email = `verified-link-${nonce}@example.test`; const userRef = db.collection("users").doc(String(userId)); const serviceRef = db.collection("services").doc(String(serviceId)); const branchRef = db.collection("branches").doc(String(branchId)); const appointmentRef = db.collection("appointments").doc(String(appointmentId)); const identityRef = db.collection("authIdentities").doc(`password_verified-${nonce}`); refs.push(userRef, serviceRef, branchRef, appointmentRef, identityRef);
    const now = new Date(); const startsAt = new Date(Date.now() + 86_400_000);
    await Promise.all([
      userRef.set({ id: userId, openId: `legacy-password-${nonce}`, name: "Existing Patient", email, phone: "01000000000", loginMethod: "google", role: "admin", createdAt: now, updatedAt: now, lastSignedIn: now }),
      serviceRef.set({ id: serviceId, name: "Test Service", shortDescription: "Test", details: null, imageUrl: null, durationMinutes: 30, priceCents: null, isVisible: true, sortOrder: 99_999, createdAt: now, updatedAt: now }),
      branchRef.set({ id: branchId, name: "Test Branch", address: "Test", phone: "01000000000", mapUrl: null, isActive: true, sortOrder: 99_999, createdAt: now, updatedAt: now }),
      appointmentRef.set({ id: appointmentId, bookingCode: `PASSWORD-${nonce}`, patientUserId: userId, serviceId, branchId, patientName: "Existing Patient", patientPhone: "01000000000", patientEmail: email, confirmationMethod: "email", startsAt, endsAt: new Date(startsAt.getTime() + 1_800_000), status: "confirmed", patientNote: null, internalNote: null, cancellationReason: null, createdAt: now, updatedAt: now }),
    ]);
    const linked = await getOrCreateEmailPasswordUser({ uid: `verified-${nonce}`, name: "Password Patient", email, emailVerified: true });
    const appointments = await listPatientAppointments(linked.id);

    expect(linked).toMatchObject({ id: userId, openId: `legacy-password-${nonce}`, role: "admin", email });
    expect(appointments.map(item => item.appointment.id)).toContain(appointmentId);
  }, 45_000);
});
