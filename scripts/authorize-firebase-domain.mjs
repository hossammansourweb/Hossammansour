import { GoogleAuth } from "google-auth-library";

const domain = process.argv[2];
const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

if (!domain || !/^[a-z0-9.-]+$/i.test(domain)) {
  throw new Error("Usage: node scripts/authorize-firebase-domain.mjs <domain>");
}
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
const configUrl = `https://identitytoolkit.googleapis.com/v2/projects/${projectId}/config`;
const current = await client.request({ url: configUrl, method: "GET" });
const authorizedDomains = Array.from(new Set([...(current.data?.authorizedDomains ?? []), domain]));

await client.request({
  url: `https://identitytoolkit.googleapis.com/admin/v2/projects/${projectId}/config?updateMask=authorizedDomains`,
  method: "PATCH",
  data: {
    name: `projects/${projectId}/config`,
    authorizedDomains,
  },
});

console.log(JSON.stringify({ projectId, addedDomain: domain, authorizedDomains }, null, 2));
