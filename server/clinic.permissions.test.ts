import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function contextFor(user: TrpcContext["user"]): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as TrpcContext["res"],
  };
}

describe("clinic permissions", () => {
  it("blocks patient appointment access without an authenticated user", async () => {
    const caller = appRouter.createCaller(contextFor(null));
    await expect(caller.clinic.patient.appointments()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("blocks a patient role from using administration procedures", async () => {
    const caller = appRouter.createCaller(contextFor({
      id: 8,
      openId: "patient-test",
      name: "Patient Test",
      email: "patient@example.test",
      phone: null,
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    }));
    await expect(caller.clinic.admin.dashboard()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
