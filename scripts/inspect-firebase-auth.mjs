import { GoogleAuth } from "google-auth-library";

const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

if (!rawServiceAccount) {
  throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is required.");
}

const serviceAccount = JSON.parse(rawServiceAccount);
const projectId = serviceAccount.project_id;
const auth = new GoogleAuth({
  credentials: serviceAccount,
  scopes: ["https://www.googleapis.com/auth/cloud-platform"],
});
const client = await auth.getClient();
const response = await client.request({
  url: `https://identitytoolkit.googleapis.com/v2/projects/${projectId}/defaultSupportedIdpConfigs`,
  method: "GET",
});
const configResponse = await client.request({
  url: `https://identitytoolkit.googleapis.com/v2/projects/${projectId}/config`,
  method: "GET",
});

const providers = Array.isArray(response.data?.defaultSupportedIdpConfigs)
  ? response.data.defaultSupportedIdpConfigs
  : [];
const google = providers.find((provider) => provider.name?.endsWith("/google.com"));

console.log(JSON.stringify({
  projectId,
  google: google
    ? {
        enabled: Boolean(google.enabled),
        clientId: google.clientId ?? null,
        name: google.name,
      }
    : null,
  authorizedDomains: configResponse.data?.authorizedDomains ?? [],
  emailPassword: {
    enabled: Boolean(configResponse.data?.signIn?.email?.enabled),
    passwordRequired: Boolean(configResponse.data?.signIn?.email?.passwordRequired),
  },
  providerCount: providers.length,
}, null, 2));
