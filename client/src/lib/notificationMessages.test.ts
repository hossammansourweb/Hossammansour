import { describe, expect, it } from "vitest";
import { failureNotificationForMutation, mutationPath, successNotificationForMutation } from "./notificationMessages";

describe("notification messages", () => {
  it("creates a stable dotted name for a mutation key", () => {
    expect(mutationPath(["clinic", "patient", "book"])).toBe("clinic.patient.book");
  });

  it("uses a specific confirmation for bookings", () => {
    expect(successNotificationForMutation(["clinic", "patient", "book"])).toMatchObject({ title: "تم إرسال طلب الحجز" });
  });

  it("uses a safe error that confirms no booking was saved", () => {
    expect(failureNotificationForMutation(["clinic", "patient", "book"])).toMatchObject({ title: "تعذر إرسال الحجز", description: expect.stringContaining("لم يُسجل") });
  });

  it("keeps unknown backend failures generic", () => {
    expect(failureNotificationForMutation(["clinic", "admin", "unknownAction"])).toEqual({ title: "تعذر إتمام العملية", description: "لم تُطبّق التغييرات. حاول مرة أخرى." });
  });
});
