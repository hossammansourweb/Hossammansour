import { createSign } from "node:crypto";
import { describe, expect, it } from "vitest";

type ServiceAccount = {
  project_id: string;
  client_email: string;
  private_key: string;
  token_uri: string;
};

const encode = (value: string) => Buffer.from(value).toString("base64url");

function createAssertion(serviceAccount: ServiceAccount) {
  const issuedAt = Math.floor(Date.now() / 1000);
  const header = encode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = encode(JSON.stringify({
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/datastore",
    aud: serviceAccount.token_uri,
    iat: issuedAt,
    exp: issuedAt + 600,
  }));
  const unsigned = `${header}.${payload}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  return `${unsigned}.${signer.sign(serviceAccount.private_key).toString("base64url")}`;
}

describe("Firebase service account", () => {
  it("obtains an access token and reaches the default Firestore database", async () => {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    expect(raw).toBeTruthy();
    const serviceAccount = JSON.parse(raw!) as ServiceAccount;
    expect(serviceAccount.project_id).toBe(process.env.VITE_FIREBASE_PROJECT_ID);

    const tokenResponse = await fetch(serviceAccount.token_uri, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: createAssertion(serviceAccount),
      }),
    });
    expect(tokenResponse.ok).toBe(true);
    const tokenPayload = (await tokenResponse.json()) as { access_token?: string };
    expect(tokenPayload.access_token).toBeTruthy();

    const firestoreResponse = await fetch(
      `https://firestore.googleapis.com/v1/projects/${serviceAccount.project_id}/databases/(default)`,
      { headers: { Authorization: `Bearer ${tokenPayload.access_token}` } }
    );
    expect(firestoreResponse.status).toBe(200);
  }, 20_000);
});
