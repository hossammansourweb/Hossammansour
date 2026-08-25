// @vitest-environment jsdom
import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const testState = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  refresh: vi.fn(),
  user: { name: "الاسم السابق", phone: "01000000000", email: "patient@example.test" },
}));

const firebaseState = vi.hoisted(() => ({
  currentUser: null as null | { email: string; providerData: Array<{ providerId: string }> },
  reauthenticate: vi.fn(),
  updatePassword: vi.fn(),
}));

const toastSpies = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@/_core/hooks/useAuth", () => ({
  useAuth: () => ({
    user: testState.user,
    loading: false,
    refresh: testState.refresh,
  }),
}));

vi.mock("@/lib/firebaseClient", () => ({ firebaseAuth: firebaseState }));

vi.mock("@/lib/notifications", () => ({
  notify: { success: toastSpies.success, error: toastSpies.error, warning: vi.fn(), info: vi.fn() },
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    clinic: {
      patient: {
        updateProfile: {
          useMutation: () => ({ mutateAsync: testState.mutateAsync, isPending: false, error: null }),
        },
      },
    },
  },
}));

vi.mock("firebase/auth", () => ({
  EmailAuthProvider: { credential: vi.fn() },
  onAuthStateChanged: vi.fn((_auth, listener: (user: typeof firebaseState.currentUser) => void) => {
    listener(firebaseState.currentUser);
    return vi.fn();
  }),
  reauthenticateWithCredential: firebaseState.reauthenticate,
  updatePassword: firebaseState.updatePassword,
  updateProfile: vi.fn(),
}));

import { AccountSettingsPage } from "./AccountSettings";

describe("AccountSettingsPage", () => {
  beforeEach(() => {
    testState.mutateAsync.mockReset();
    testState.refresh.mockReset();
    firebaseState.currentUser = null;
    firebaseState.reauthenticate.mockReset();
    firebaseState.updatePassword.mockReset();
    toastSpies.success.mockReset();
    toastSpies.error.mockReset();
  });

  afterEach(() => cleanup());

  it("keeps entered profile data and shows a safe error when saving fails", async () => {
    testState.mutateAsync.mockRejectedValueOnce(new Error("server details must not be exposed"));
    const { unmount } = render(<AccountSettingsPage />);

    const name = screen.getByLabelText("الاسم الكامل") as HTMLInputElement;
    const phone = screen.getByLabelText("رقم الهاتف") as HTMLInputElement;
    fireEvent.change(name, { target: { value: "الاسم الجديد" } });
    fireEvent.change(phone, { target: { value: "01012345678" } });
    await act(async () => {
      fireEvent.submit(name.closest("form")!);
      await Promise.resolve();
    });

    expect(testState.mutateAsync).toHaveBeenCalledWith({ name: "الاسم الجديد", phone: "01012345678" });
    expect(screen.getByText("تعذر حفظ بياناتك الشخصية الآن. لم تُطبّق التغييرات، حاول مرة أخرى.")).toBeTruthy();
    expect(screen.queryByText("تم حفظ بياناتك الشخصية بنجاح.")).toBeNull();
    expect(name.value).toBe("الاسم الجديد");
    expect(phone.value).toBe("01012345678");
    unmount();
  });

  it("shows one success toast after Firebase verifies and changes a password", async () => {
    firebaseState.currentUser = { email: "patient@example.test", providerData: [{ providerId: "password" }] };
    firebaseState.reauthenticate.mockResolvedValueOnce(undefined);
    firebaseState.updatePassword.mockResolvedValueOnce(undefined);
    render(<AccountSettingsPage />);

    fireEvent.change(screen.getByLabelText("كلمة المرور الحالية"), { target: { value: "Clinic!Old2026" } });
    fireEvent.change(screen.getByLabelText(/^كلمة المرور الجديدة/), { target: { value: "Clinic!New2026" } });
    fireEvent.change(screen.getByLabelText("تأكيد كلمة المرور الجديدة"), { target: { value: "Clinic!New2026" } });
    await act(async () => {
      fireEvent.submit(screen.getByLabelText("كلمة المرور الحالية").closest("form")!);
      await Promise.resolve();
    });

    expect(firebaseState.updatePassword).toHaveBeenCalledTimes(1);
    expect(toastSpies.success).toHaveBeenCalledTimes(1);
    expect(toastSpies.success).toHaveBeenCalledWith(expect.objectContaining({ title: "تم تغيير كلمة المرور" }));
  });

  it("shows one safe error toast and does not change the password when reauthentication fails", async () => {
    firebaseState.currentUser = { email: "patient@example.test", providerData: [{ providerId: "password" }] };
    firebaseState.reauthenticate.mockRejectedValueOnce({ code: "auth/invalid-credential" });
    render(<AccountSettingsPage />);

    fireEvent.change(screen.getByLabelText("كلمة المرور الحالية"), { target: { value: "Wrong!Password2026" } });
    fireEvent.change(screen.getByLabelText(/^كلمة المرور الجديدة/), { target: { value: "Clinic!New2026" } });
    fireEvent.change(screen.getByLabelText("تأكيد كلمة المرور الجديدة"), { target: { value: "Clinic!New2026" } });
    await act(async () => {
      fireEvent.submit(screen.getByLabelText("كلمة المرور الحالية").closest("form")!);
      await Promise.resolve();
    });

    expect(firebaseState.updatePassword).not.toHaveBeenCalled();
    expect(toastSpies.error).toHaveBeenCalledTimes(1);
    expect(toastSpies.error).toHaveBeenCalledWith(expect.objectContaining({ title: "تعذر تغيير كلمة المرور", description: "كلمة المرور الحالية غير صحيحة." }));
  });
});
