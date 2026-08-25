import { firebaseAuth } from "@/lib/firebaseClient";
import { trpc } from "@/lib/trpc";
import { notify } from "@/lib/notifications";
import { createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, updateProfile } from "firebase/auth";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { FormEvent, useState } from "react";

type AuthMode = "login" | "register" | "forgot" | "reset";

function readableAuthError(error: unknown) {
  const code = typeof error === "object" && error && "code" in error ? String((error as { code?: unknown }).code) : "";
  if (code.includes("email-already-in-use")) return "يوجد حساب مسجل بهذا البريد الإلكتروني بالفعل.";
  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  if (code.includes("weak-password")) return "اختر كلمة مرور أقوى لا تقل عن 8 أحرف.";
  if (code.includes("invalid-email")) return "أدخل بريدًا إلكترونيًا صحيحًا.";
  if (code.includes("too-many-requests")) return "تمت محاولات كثيرة. انتظر قليلًا ثم أعد المحاولة.";
  return "تعذر إكمال العملية الآن. يرجى المحاولة مجددًا.";
}

export function EmailPasswordAuth({ mode, onSignedIn }: { mode: AuthMode; onSignedIn: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const utils = trpc.useUtils();
  const session = trpc.auth.signInWithEmailPassword.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      onSignedIn();
    },
  });

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null); setNotice(null);
    try {
      if (mode === "forgot" || mode === "reset") {
        await sendPasswordResetEmail(firebaseAuth, email.trim());
        setNotice("أرسلنا رابطًا آمنًا لإعادة تعيين كلمة المرور إلى بريدك الإلكتروني.");
        notify.success({ title: "تم إرسال رابط الاستعادة", description: "تحقق من بريدك الإلكتروني واتبع الرابط الآمن لإعادة تعيين كلمة المرور." });
        return;
      }
      const result = mode === "register"
        ? await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password)
        : await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
      if (mode === "register") {
        await updateProfile(result.user, { displayName: name.trim() });
        await sendEmailVerification(result.user);
      }
      const idToken = await result.user.getIdToken(true);
      await session.mutateAsync({ idToken, phone: mode === "register" ? phone.trim() : undefined });
    } catch (caught) {
      const message = readableAuthError(caught);
      setError(message);
      notify.error({ title: "تعذر إكمال تسجيل الدخول", description: message });
    }
  };

  const isRecovery = mode === "forgot" || mode === "reset";
  return <form className="email-auth-form" onSubmit={submit} noValidate>
    {mode === "register" && <><label>الاسم الكامل<input required minLength={3} autoComplete="name" value={name} onChange={event => setName(event.target.value)} placeholder="الاسم كما سيظهر في حسابك" /></label><label>رقم الهاتف<input required minLength={8} inputMode="tel" autoComplete="tel" value={phone} onChange={event => setPhone(event.target.value)} placeholder="01X XXX XXXX" /></label></>}
    <label>البريد الإلكتروني<input required type="email" autoComplete="email" dir="ltr" value={email} onChange={event => setEmail(event.target.value)} placeholder="name@example.com" /></label>
    {!isRecovery && <label>كلمة المرور<input required minLength={8} type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} value={password} onChange={event => setPassword(event.target.value)} placeholder="8 أحرف على الأقل" /></label>}
    <button className="primary-button primary-button--wide" disabled={session.isPending}>{session.isPending ? <><Loader2 size={17} /> جارِ تأمين الجلسة…</> : <>{isRecovery ? "إرسال رابط الاستعادة" : mode === "register" ? "إنشاء الحساب" : "تسجيل الدخول"}<ArrowLeft size={17} /></>}</button>
    {notice && <p className="email-auth-form__notice"><CheckCircle2 size={16} />{notice}</p>}
    {(error || session.error) && <p className="email-auth-form__error">{error ?? "تعذر بدء الجلسة. يرجى المحاولة مجددًا."}</p>}
  </form>;
}
