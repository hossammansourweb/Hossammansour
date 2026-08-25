import { beforeEach, describe, expect, it, vi } from "vitest";

const toastSpies = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("./notifications", () => ({
  notify: { success: toastSpies.success, error: toastSpies.error },
}));

import { notifyForMutationEvent } from "./mutationNotifications";

describe("notifyForMutationEvent", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows one specific success toast for a completed booking", () => {
    notifyForMutationEvent({ type: "updated", action: { type: "success" }, mutation: { mutationId: 41, options: { mutationKey: ["clinic", "patient", "book"] } } });
    expect(toastSpies.success).toHaveBeenCalledTimes(1);
    expect(toastSpies.success).toHaveBeenCalledWith(expect.objectContaining({ title: "تم إرسال طلب الحجز" }), { id: "mutation-success-41" });
    expect(toastSpies.error).not.toHaveBeenCalled();
  });

  it("shows one booking-safe error toast when the mutation fails", () => {
    notifyForMutationEvent({ type: "updated", action: { type: "error" }, mutation: { mutationId: 42, options: { mutationKey: ["clinic", "patient", "book"] } } });
    expect(toastSpies.error).toHaveBeenCalledTimes(1);
    expect(toastSpies.error).toHaveBeenCalledWith(expect.objectContaining({ title: "تعذر إرسال الحجز" }), { id: "mutation-error-42" });
  });

  it("does not notify for unrelated cache events", () => {
    notifyForMutationEvent({ type: "observerAdded", action: { type: "success" }, mutation: { mutationId: 43, options: {} } });
    expect(toastSpies.success).not.toHaveBeenCalled();
    expect(toastSpies.error).not.toHaveBeenCalled();
  });
});
