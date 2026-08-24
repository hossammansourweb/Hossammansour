import { getAuth } from "firebase-admin/auth";
import { getFirebaseApp, getFirebaseDb } from "../server/firebaseDb.ts";

const email = process.argv[2];
if (!email?.startsWith("browser-check-") || !email.endsWith("@example.test")) {
  throw new Error("Only a browser-check-*@example.test account can be deleted.");
}

const auth = getAuth(getFirebaseApp());
const authUser = await auth.getUserByEmail(email);
const db = getFirebaseDb();
const users = await db.collection("users").where("email", "==", email).get();
await Promise.all([
  db.collection("authIdentities").doc(`password_${authUser.uid}`).delete(),
  ...users.docs.map(document => document.ref.delete()),
]);
await auth.deleteUser(authUser.uid);
console.log(JSON.stringify({ deletedEmail: email, deletedUserDocuments: users.size }, null, 2));
