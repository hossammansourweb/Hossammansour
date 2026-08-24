import { describe, expect, it } from "vitest";
import * as firebase from "./firebaseDb";

describe("Firebase clinic read paths", () => {
  it("serves migrated public, patient, and administrative data from Firestore", async () => {
    const [services, branches, users, appointments] = await Promise.all([
      firebase.listPublicServices(),
      firebase.listActiveBranches(),
      firebase.listUsers(),
      firebase.listAdminAppointments(),
    ]);

    expect(services.length).toBeGreaterThan(0);
    expect(branches.length).toBeGreaterThan(0);
    expect(users.length).toBeGreaterThan(0);
    expect(appointments.length).toBeGreaterThan(0);

    const patientAppointments = await firebase.listPatientAppointments(appointments[0].appointment.patientUserId);
    expect(patientAppointments.some(item => item.appointment.id === appointments[0].appointment.id)).toBe(true);
  }, 30_000);
});
