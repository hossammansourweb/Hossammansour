import { describe, expect, it, vi } from "vitest";

const { updatePatientProfile } = vi.hoisted(() => ({ updatePatientProfile: vi.fn() }));
vi.mock("./firebaseDb", () => ({ updatePatientProfile }));

import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function contextFor(user: TrpcContext["user"]): TrpcContext {
  return { user, req: { protocol: "https", headers: {} } as TrpcContext["req"], res: { clearCookie: () => undefined } as TrpcContext["res"] };
}

describe("clinic.patient.updateProfile", () => {
  it("updates only the authenticated patient's name and phone", async () => {
    updatePatientProfile.mockResolvedValue(undefined);
    const caller = appRouter.createCaller(contextFor({ id: 31, openId: "firebase:password:test", name: "الاسم السابق", email: "patient@example.test", phone: "01000000000", loginMethod: "email_password", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() }));
    await expect(caller.clinic.patient.updateProfile({ name: "الاسم الجديد", phone: "01012345678" })).resolves.toEqual({ success: true });
    expect(updatePatientProfile).toHaveBeenCalledWith({ id: 31, name: "الاسم الجديد", phone: "01012345678" });
  });

  it("rejects profile updates from unauthenticated visitors", async () => {
    const caller = appRouter.createCaller(contextFor(null));
    await expect(caller.clinic.patient.updateProfile({ name: "اسم مريض", phone: "01012345678" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("validates short phone numbers before attempting to save", async () => {
    const caller = appRouter.createCaller(contextFor({ id: 32, openId: "firebase:password:validation", name: "مستخدم اختبار", email: "validation@example.test", phone: "01000000000", loginMethod: "email_password", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() }));
    await expect(caller.clinic.patient.updateProfile({ name: "مستخدم اختبار", phone: "123" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
