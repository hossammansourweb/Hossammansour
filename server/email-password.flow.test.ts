import { getAuth } from "firebase-admin/auth";
import { afterEach, describe, expect, it } from "vitest";
import { createEmailPasswordSession } from "./emailPasswordAuth";
import { getFirebaseApp, getFirebaseDb } from "./firebaseDb";

describe("Email/password sign-in flow", () => {
  const cleanup: Array<() => Promise<unknown>> = [];

  afterEach(async () => {
    await Promise.all(cleanup.splice(0).map(action => action()));
  });

  it("creates an email account and exchanges its Firebase token for a clinic session", async () => {
    const apiKey = process.env.VITE_FIREBASE_API_KEY;
    expect(apiKey).toBeTruthy();
    const nonce = `${Date.now()}${Math.random().toString(36).slice(2, 8)}`;
    const email = `clinic-auth-${nonce}@example.test`;
    const password = `Clinic!${nonce}Pass`;
    const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    const payload = await response.json() as { idToken?: string; localId?: string; error?: { message?: string } };
    expect(response.ok, payload.error?.message).toBe(true);
    expect(payload.idToken).toBeTruthy();
    expect(payload.localId).toBeTruthy();
    const db = getFirebaseDb();
    const result = await createEmailPasswordSession(payload.idToken!, "01000000000");
    const identityRef = db.collection("authIdentities").doc(`password_${payload.localId}`);
    const userRef = db.collection("users").doc(String(result.user.id));
    cleanup.push(() => identityRef.delete(), () => userRef.delete(), () => getAuth(getFirebaseApp()).deleteUser(payload.localId!));

    expect(result.user).toMatchObject({ email, phone: "01000000000", loginMethod: "email_password", role: "user" });
    expect(result.sessionToken).toEqual(expect.any(String));
  }, 45_000);
});
