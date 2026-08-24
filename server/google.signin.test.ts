import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  verifyGoogleFirebaseIdToken: vi.fn(),
  getOrCreateGoogleUser: vi.fn(),
  createSessionToken: vi.fn(),
}));

vi.mock("./firebaseDb", () => ({
  verifyGoogleFirebaseIdToken: mocks.verifyGoogleFirebaseIdToken,
  getOrCreateGoogleUser: mocks.getOrCreateGoogleUser,
}));
vi.mock("./_core/sdk", () => ({ sdk: { createSessionToken: mocks.createSessionToken } }));

import { createGoogleSession } from "./googleAuth";

describe("Google sign-in session", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.verifyGoogleFirebaseIdToken.mockResolvedValue({ uid: "google-uid-123", name: "Patient Test", email: "patient@example.com" });
    mocks.getOrCreateGoogleUser.mockResolvedValue({ id: 7, openId: "legacy-open-id", name: "Patient Test", email: "patient@example.com", role: "admin" });
    mocks.createSessionToken.mockResolvedValue("signed-clinic-session");
  });

  it("preserves an existing account identity and role when Google signs in", async () => {
    const result = await createGoogleSession("firebase-id-token");

    expect(mocks.verifyGoogleFirebaseIdToken).toHaveBeenCalledWith("firebase-id-token");
    expect(mocks.getOrCreateGoogleUser).toHaveBeenCalledWith({ uid: "google-uid-123", name: "Patient Test", email: "patient@example.com" });
    expect(mocks.createSessionToken).toHaveBeenCalledWith("legacy-open-id", expect.objectContaining({ name: "Patient Test" }));
    expect(result).toEqual({ sessionToken: "signed-clinic-session", user: { id: 7, openId: "legacy-open-id", name: "Patient Test", email: "patient@example.com", role: "admin" } });
  });
});
