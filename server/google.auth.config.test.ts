import { GoogleAuth } from "google-auth-library";
import { describe, expect, it } from "vitest";

describe("Google Authentication configuration", () => {
  it("matches the configured Firebase Google provider client ID", async () => {
    const configuredClientId = process.env.VITE_GOOGLE_CLIENT_ID;
    const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

    expect(configuredClientId).toMatch(/\.apps\.googleusercontent\.com$/);
    expect(rawServiceAccount).toBeTruthy();

    const serviceAccount = JSON.parse(rawServiceAccount!);
    const auth = new GoogleAuth({
      credentials: serviceAccount,
      scopes: ["https://www.googleapis.com/auth/cloud-platform"],
    });
    const client = await auth.getClient();
    const response = await client.request<{ defaultSupportedIdpConfigs?: Array<{ name?: string; enabled?: boolean; clientId?: string }> }>({
      url: `https://identitytoolkit.googleapis.com/v2/projects/${serviceAccount.project_id}/defaultSupportedIdpConfigs`,
      method: "GET",
    });
    const configResponse = await client.request<{ authorizedDomains?: string[]; signIn?: { email?: { enabled?: boolean; passwordRequired?: boolean } } }>({
      url: `https://identitytoolkit.googleapis.com/v2/projects/${serviceAccount.project_id}/config`,
      method: "GET",
    });
    const provider = response.data.defaultSupportedIdpConfigs?.find(item => item.name?.endsWith("/google.com"));

    expect(provider).toMatchObject({ enabled: true, clientId: configuredClientId });
    expect(configResponse.data.authorizedDomains).toContain("hossamclinic-czh5xenx.manus.space");
    expect(configResponse.data.signIn?.email).toMatchObject({ enabled: true, passwordRequired: true });
  }, 30_000);
});
