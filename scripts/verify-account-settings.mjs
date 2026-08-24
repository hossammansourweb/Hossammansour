import { getAuth } from "firebase-admin/auth";
import { COOKIE_NAME } from "../shared/const.ts";
import { sdk } from "../server/_core/sdk.ts";
import { appRouter } from "../server/routers.ts";
import { getFirebaseApp, getFirebaseDb, getOrCreateEmailPasswordUser, getUserByOpenId, updatePatientProfile, verifyEmailPasswordFirebaseIdToken } from "../server/firebaseDb.ts";

const apiKey = process.env.VITE_FIREBASE_API_KEY;
if (!apiKey) throw new Error("VITE_FIREBASE_API_KEY غير متاح لاختبار Firebase Authentication.");

const email = `browser-check-${Date.now()}-account-settings@example.test`;
const initialPassword = "Clinic!Initial2026";
const replacementPassword = "Clinic!Updated2026";
let uid = "";
let clinicUserId = 0;

async function identityCall(path, body, allowFailure = false) {
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/${path}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await response.json();
  if (!response.ok && !allowFailure) throw new Error(payload?.error?.message ?? `فشل ${path}`);
  return { response, payload };
}

try {
  const created = await identityCall("accounts:signUp", { email, password: initialPassword, returnSecureToken: true });
  uid = created.payload.localId;
  const identity = await verifyEmailPasswordFirebaseIdToken(created.payload.idToken);
  const clinicUser = await getOrCreateEmailPasswordUser(identity, "01000000000");
  clinicUserId = clinicUser.id;

  await updatePatientProfile({ id: clinicUser.id, name: "مستخدم إعدادات الاختبار", phone: "01012345678" });
  const updated = await getUserByOpenId(clinicUser.openId);
  if (updated?.name !== "مستخدم إعدادات الاختبار" || updated.phone !== "01012345678") {
    throw new Error("لم تنعكس بيانات الملف الشخصي المحفوظة في Firestore.");
  }
  const sessionToken = await sdk.createSessionToken(clinicUser.openId, { name: updated.name });
  const sessionUser = await sdk.authenticateRequest({ headers: { cookie: `${COOKIE_NAME}=${sessionToken}` } });
  if (sessionUser.name !== updated.name || sessionUser.phone !== updated.phone) {
    throw new Error("لم تنعكس بيانات الملف الشخصي المحفوظة في جلسة المستخدم.");
  }
  const authMeUser = await appRouter.createCaller({ user: sessionUser }).auth.me();
  if (authMeUser?.name !== updated.name || authMeUser.phone !== updated.phone) {
    throw new Error("لم تعكس auth.me بيانات الملف الشخصي بعد تجديد الجلسة.");
  }

  const wrongPassword = await identityCall("accounts:signInWithPassword", { email, password: "Wrong!Password2026", returnSecureToken: true }, true);
  if (wrongPassword.response.ok) throw new Error("قُبلت كلمة مرور حالية خاطئة بشكل غير متوقع.");

  const reauthenticated = await identityCall("accounts:signInWithPassword", { email, password: initialPassword, returnSecureToken: true });
  await identityCall("accounts:update", { idToken: reauthenticated.payload.idToken, password: replacementPassword, returnSecureToken: true });

  const oldPassword = await identityCall("accounts:signInWithPassword", { email, password: initialPassword, returnSecureToken: true }, true);
  if (oldPassword.response.ok) throw new Error("بقيت كلمة المرور السابقة صالحة بعد التغيير.");
  const newPassword = await identityCall("accounts:signInWithPassword", { email, password: replacementPassword, returnSecureToken: true });
  if (!newPassword.response.ok || !newPassword.payload.idToken) throw new Error("تعذر تسجيل الدخول بكلمة المرور الجديدة.");

  console.log(JSON.stringify({ profileUpdated: true, sessionRefreshed: true, authMeRefreshed: true, wrongCurrentPasswordRejected: true, passwordChanged: true, newPasswordAccepted: true }, null, 2));
} finally {
  const db = getFirebaseDb();
  if (uid) await db.collection("authIdentities").doc(`password_${uid}`).delete();
  if (clinicUserId) await db.collection("users").doc(String(clinicUserId)).delete();
  if (uid) await getAuth(getFirebaseApp()).deleteUser(uid).catch(() => undefined);
}
