import { ONE_YEAR_MS } from "@shared/const";
import * as firebaseDb from "./firebaseDb";
import { sdk } from "./_core/sdk";

export async function createGoogleSession(idToken: string) {
  const identity = await firebaseDb.verifyGoogleFirebaseIdToken(idToken);
  const user = await firebaseDb.getOrCreateGoogleUser(identity);
  const displayName = user.name ?? identity.name ?? identity.email;

  const sessionToken = await sdk.createSessionToken(user.openId, {
    name: displayName,
    expiresInMs: ONE_YEAR_MS,
  });

  return { sessionToken, user };
}
