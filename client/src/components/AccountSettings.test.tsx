// @vitest-environment jsdom
import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const testState = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  refresh: vi.fn(),
  user: { name: "الاسم السابق", phone: "01000000000", email: "patient@example.test" },
}));

vi.mock("@/_core/hooks/useAuth", () => ({
  useAuth: () => ({
    user: testState.user,
    loading: false,
    refresh: testState.refresh,
  }),
}));

vi.mock("@/lib/firebaseClient", () => ({ firebaseAuth: { currentUser: null } }));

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
  onAuthStateChanged: vi.fn((_auth, listener: (user: null) => void) => {
    listener(null);
    return vi.fn();
  }),
  reauthenticateWithCredential: vi.fn(),
  updatePassword: vi.fn(),
  updateProfile: vi.fn(),
}));

import { AccountSettingsPage } from "./AccountSettings";

describe("AccountSettingsPage", () => {
  beforeEach(() => {
    testState.mutateAsync.mockReset();
    testState.refresh.mockReset();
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
});
