import { useAuth } from "@/_core/hooks/useAuth";
import "@/account-settings.css";
import { firebaseAuth } from "@/lib/firebaseClient";
import { readablePasswordError, readableProfileSaveError } from "@/lib/accountPasswordErrors";
import { notify } from "@/lib/notifications";
import { trpc } from "@/lib/trpc";
import { EmailAuthProvider, onAuthStateChanged, reauthenticateWithCredential, updatePassword, updateProfile as updateFirebaseProfile } from "firebase/auth";
import { CheckCircle2, CircleAlert, Edit3, KeyRound, Loader2, LockKeyhole, LogOut, ShieldCheck, UserRound } from "lucide-react";
import React, { FormEvent, useEffect, useState } from "react";
import { Link } from "wouter";

export function AccountSettingsPage() {
  const { user, loading, refresh } = useAuth({ redirectOnUnauthenticated: true, redirectPath: "/login" });
  const [form, setForm] = useState({ name: "", phone: "" });
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordForm, setPasswordForm] = useState({ current: "", next: "", confirm: "" });
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [hasPasswordProvider, setHasPasswordProvider] = useState(false);
  const update = trpc.clinic.patient.updateProfile.useMutation({
    onSuccess: async () => {
      await refresh();
      setProfileNotice("تم حفظ بياناتك الشخصية بنجاح.");
    },
  });

  useEffect(() => { if (user) setForm({ name: user.name || "", phone: user.phone || "" }); }, [user]);
  useEffect(() => onAuthStateChanged(firebaseAuth, current => setHasPasswordProvider(Boolean(current?.providerData.some(provider => provider.providerId === "password")))), []);

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileNotice(null);
    setProfileError(null);
    const name = form.name.trim();
    const phone = form.phone.trim();
    try {
      if (firebaseAuth.currentUser && firebaseAuth.currentUser.displayName !== name) {
        await updateFirebaseProfile(firebaseAuth.currentUser, { displayName: name });
      }
      await update.mutateAsync({ name, phone });
    } catch (caught) {
      setProfileError(readableProfileSaveError(caught));
    }
  };

  const changePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError(null);
    setPasswordNotice(null);
    if (passwordForm.next.length < 8) { setPasswordError("اختر كلمة مرور جديدة لا تقل عن 8 أحرف."); return; }
    if (passwordForm.next !== passwordForm.confirm) { setPasswordError("تأكيد كلمة المرور الجديدة غير مطابق."); return; }
    const currentUser = firebaseAuth.currentUser;
    if (!currentUser?.email) { setPasswordError("تعذر التحقق من حساب البريد. سجّل الدخول مجددًا ثم أعد المحاولة."); return; }
    setPasswordSaving(true);
    try {
      await reauthenticateWithCredential(currentUser, EmailAuthProvider.credential(currentUser.email, passwordForm.current));
      await updatePassword(currentUser, passwordForm.next);
      setPasswordForm({ current: "", next: "", confirm: "" });
      setPasswordNotice("تم تغيير كلمة المرور بنجاح. ستبقى جلستك الحالية آمنة ونشطة.");
      notify.success({ title: "تم تغيير كلمة المرور", description: "تم تأمين كلمة المرور الجديدة، وستبقى جلستك الحالية نشطة." });
    } catch (caught) {
      const message = readablePasswordError(caught);
      setPasswordError(message);
      notify.error({ title: "تعذر تغيير كلمة المرور", description: message });
    } finally {
      setPasswordSaving(false);
    }
  };

  return <section className="section-space"><div className="shell narrow account-settings">
    <div className="account-settings__intro"><UserRound size={20} /><span>أدر بياناتك الشخصية وإعدادات الدخول من مكان واحد.</span></div>
    {loading ? <div className="platform-state">جارِ تحميل الحساب…</div> : <div className="account-settings__grid">
      <form className="profile-form account-settings__card" onSubmit={saveProfile}>
        <div className="account-settings__heading"><span><UserRound size={19} /></span><div><b>البيانات الشخصية</b><small>تظهر في حسابك وعند متابعة مواعيدك.</small></div></div>
        <label>الاسم الكامل<input required minLength={2} autoComplete="name" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></label>
        <label>البريد الإلكتروني<input value={user?.email || ""} type="email" dir="ltr" readOnly aria-readonly="true" /><small className="account-settings__hint">البريد مرتبط بطريقة الدخول ولا يمكن تعديله من هذه الصفحة.</small></label>
        <label>رقم الهاتف<input required minLength={8} inputMode="tel" autoComplete="tel" value={form.phone} onChange={event => setForm({ ...form, phone: event.target.value })} placeholder="01X XXX XXXX" /></label>
        <button className="primary-button" disabled={update.isPending}>{update.isPending ? <><Loader2 size={17} /> جارِ الحفظ…</> : <><Edit3 size={17} />حفظ التغييرات</>}</button>
        {profileNotice && <p className="account-settings__success"><CheckCircle2 size={17} />{profileNotice}</p>}
        {(profileError || update.error) && <p className="form-error"><CircleAlert size={17} />{profileError ?? readableProfileSaveError(update.error)}</p>}
      </form>
      <section className="account-settings__card account-settings__security" aria-labelledby="password-heading">
        <div className="account-settings__heading"><span><KeyRound size={19} /></span><div><b id="password-heading">أمان الحساب</b><small>غيّر كلمة المرور بعد التحقق من كلمة المرور الحالية.</small></div></div>
        {hasPasswordProvider ? <form className="profile-form" onSubmit={changePassword}>
          <label>كلمة المرور الحالية<input required type="password" autoComplete="current-password" value={passwordForm.current} onChange={event => setPasswordForm({ ...passwordForm, current: event.target.value })} /></label>
          <label>كلمة المرور الجديدة<input required minLength={8} type="password" autoComplete="new-password" value={passwordForm.next} onChange={event => setPasswordForm({ ...passwordForm, next: event.target.value })} /><small className="account-settings__hint">استخدم 8 أحرف على الأقل وتجنب إعادة استخدام كلمة مرور قديمة.</small></label>
          <label>تأكيد كلمة المرور الجديدة<input required type="password" autoComplete="new-password" value={passwordForm.confirm} onChange={event => setPasswordForm({ ...passwordForm, confirm: event.target.value })} /></label>
          <button className="outline-button account-settings__password-button" disabled={passwordSaving}>{passwordSaving ? <><Loader2 size={17} /> جارِ التغيير…</> : <><LockKeyhole size={17} />تغيير كلمة المرور</>}</button>
          {passwordNotice && <p className="account-settings__success"><CheckCircle2 size={17} />{passwordNotice}</p>}
          {passwordError && <p className="form-error"><CircleAlert size={17} />{passwordError}</p>}
        </form> : <div className="account-settings__provider-note"><ShieldCheck size={20} /><div><b>حسابك محمي عبر Google</b><span>يتم تغيير كلمة المرور من إعدادات حساب Google، ولا نخزن أي كلمة مرور داخل المنصة.</span></div></div>}
      </section>
    </div>}
    <div className="account-settings__logout"><LogOut size={18} /><span>تريد إنهاء الجلسة على هذا الجهاز؟</span><Link href="/dashboard">العودة إلى حسابي</Link></div>
  </div></section>;
}
