import { ONE_YEAR_MS } from "@shared/const";
import * as firebaseDb from "./firebaseDb";
import { sdk } from "./_core/sdk";

export async function createEmailPasswordSession(idToken: string, phone?: string) {
  const identity = await firebaseDb.verifyEmailPasswordFirebaseIdToken(idToken);
  const user = await firebaseDb.getOrCreateEmailPasswordUser(identity, phone);
  const sessionToken = await sdk.createSessionToken(user.openId, {
    name: user.name ?? identity.name ?? identity.email,
    expiresInMs: ONE_YEAR_MS,
  });
  return { sessionToken, user };
}
