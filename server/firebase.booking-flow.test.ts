import { describe, expect, it } from "vitest";
import * as firebase from "./firebaseDb";

describe("Firebase booking and administration flow", () => {
  it("creates, exposes, updates, and cleans up an appointment through Firestore", async () => {
    const [services, branches, users] = await Promise.all([
      firebase.listPublicServices(),
      firebase.listActiveBranches(),
      firebase.listUsers(),
    ]);
    expect(services[0]).toBeTruthy();
    expect(branches[0]).toBeTruthy();
    expect(users[0]).toBeTruthy();

    let selectedSlot: Date | undefined;
    for (let offset = 0; offset < 35 && !selectedSlot; offset += 1) {
      const date = new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
      const slots = await firebase.listAvailableSlots({ branchId: branches[0].id, serviceId: services[0].id, date });
      selectedSlot = slots[0];
    }
    expect(selectedSlot).toBeTruthy();

    const created = await firebase.createAppointment({
      patientUserId: users[0].id,
      serviceId: services[0].id,
      branchId: branches[0].id,
      patientName: "Firebase Integration Check",
      patientPhone: "0000000000",
      patientEmail: undefined,
      confirmationMethod: "phone",
      startsAt: selectedSlot!,
      patientNote: "Temporary integration verification record",
    });

    try {
      const patientAppointments = await firebase.listPatientAppointments(users[0].id);
      expect(patientAppointments.some(item => item.appointment.id === created.id)).toBe(true);

      await firebase.updateAppointmentStatus({ id: created.id, status: "confirmed", internalNote: "Verified Firebase write path" });
      const adminAppointments = await firebase.listAdminAppointments({ status: "confirmed" });
      expect(adminAppointments.some(item => item.appointment.id === created.id)).toBe(true);
    } finally {
      const firestore = firebase.getFirebaseDb();
      await firestore.collection("appointments").doc(String(created.id)).delete();
      await firestore.collection("appointmentLocks").doc(`${created.branchId}_${created.startsAt.getTime()}`).delete();
    }
  }, 45_000);
});
