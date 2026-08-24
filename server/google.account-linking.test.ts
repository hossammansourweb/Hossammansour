import { afterEach, describe, expect, it } from "vitest";
import { getFirebaseDb, getOrCreateGoogleUser, listPatientAppointments } from "./firebaseDb";

describe("Google account linking", () => {
  const createdRefs: Array<{ delete: () => Promise<unknown> }> = [];

  afterEach(async () => {
    await Promise.all(createdRefs.splice(0).map(ref => ref.delete()));
  });

  it("reuses a matching verified-email account and preserves its role", async () => {
    const db = getFirebaseDb();
    const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const userId = 8_000_000 + Math.floor(Math.random() * 100_000);
    const openId = `legacy-google-${nonce}`;
    const email = `google-link-${nonce}@example.test`;
    const userRef = db.collection("users").doc(String(userId));
    const identityRef = db.collection("authIdentities").doc(`google_google-uid-${nonce}`);
    createdRefs.push(userRef, identityRef);

    await userRef.set({
      id: userId,
      openId,
      name: "Existing Admin",
      email,
      phone: null,
      loginMethod: "manus",
      role: "admin",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    });

    const linked = await getOrCreateGoogleUser({
      uid: `google-uid-${nonce}`,
      name: "Google Admin",
      email,
    });

    expect(linked).toMatchObject({ id: userId, openId, role: "admin", email });
    expect((await identityRef.get()).data()).toMatchObject({ provider: "google.com", providerUid: `google-uid-${nonce}`, openId, userId, email });
  }, 30_000);

  it("rejects an automatic link when more than one account shares the verified email", async () => {
    const db = getFirebaseDb();
    const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const email = `google-duplicate-${nonce}@example.test`;
    const firstRef = db.collection("users").doc(String(8_200_000 + Math.floor(Math.random() * 100_000)));
    const secondRef = db.collection("users").doc(String(8_400_000 + Math.floor(Math.random() * 100_000)));
    createdRefs.push(firstRef, secondRef);
    const now = new Date();

    await Promise.all([firstRef.set({ id: Number(firstRef.id), openId: `duplicate-a-${nonce}`, name: "Duplicate A", email, phone: null, loginMethod: "manus", role: "user", createdAt: now, updatedAt: now, lastSignedIn: now }), secondRef.set({ id: Number(secondRef.id), openId: `duplicate-b-${nonce}`, name: "Duplicate B", email, phone: null, loginMethod: "manus", role: "user", createdAt: now, updatedAt: now, lastSignedIn: now })]);

    await expect(getOrCreateGoogleUser({ uid: `google-duplicate-${nonce}`, name: "Duplicate", email })).rejects.toThrow("أكثر من حساب");
  }, 30_000);

  it("keeps existing patient appointments visible after Google reuses the patient account", async () => {
    const db = getFirebaseDb();
    const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const userId = 8_600_000 + Math.floor(Math.random() * 100_000);
    const serviceId = 8_700_000 + Math.floor(Math.random() * 100_000);
    const branchId = 8_800_000 + Math.floor(Math.random() * 100_000);
    const appointmentId = 8_900_000 + Math.floor(Math.random() * 100_000);
    const email = `google-appointments-${nonce}@example.test`;
    const userRef = db.collection("users").doc(String(userId));
    const serviceRef = db.collection("services").doc(String(serviceId));
    const branchRef = db.collection("branches").doc(String(branchId));
    const appointmentRef = db.collection("appointments").doc(String(appointmentId));
    const identityRef = db.collection("authIdentities").doc(`google_google-patient-${nonce}`);
    createdRefs.push(userRef, serviceRef, branchRef, appointmentRef, identityRef);
    const now = new Date();
    const startsAt = new Date(Date.now() + 86_400_000);

    await Promise.all([
      userRef.set({ id: userId, openId: `patient-${nonce}`, name: "Existing Patient", email, phone: null, loginMethod: "manus", role: "user", createdAt: now, updatedAt: now, lastSignedIn: now }),
      serviceRef.set({ id: serviceId, name: "Test Service", shortDescription: "Test", details: null, imageUrl: null, durationMinutes: 30, priceCents: null, isVisible: true, sortOrder: 99_999, createdAt: now, updatedAt: now }),
      branchRef.set({ id: branchId, name: "Test Branch", address: "Test address", phone: "01000000000", mapUrl: null, isActive: true, sortOrder: 99_999, createdAt: now, updatedAt: now }),
      appointmentRef.set({ id: appointmentId, bookingCode: `GOOGLE-${nonce}`, patientUserId: userId, serviceId, branchId, patientName: "Existing Patient", patientPhone: "01000000000", patientEmail: email, confirmationMethod: "email", startsAt, endsAt: new Date(startsAt.getTime() + 1_800_000), status: "confirmed", patientNote: null, internalNote: null, cancellationReason: null, createdAt: now, updatedAt: now }),
    ]);

    const linked = await getOrCreateGoogleUser({ uid: `google-patient-${nonce}`, name: "Google Patient", email });
    const appointments = await listPatientAppointments(linked.id);

    expect(linked).toMatchObject({ id: userId, openId: `patient-${nonce}`, role: "user" });
    expect(appointments.map(item => item.appointment.id)).toContain(appointmentId);
  }, 45_000);
});
