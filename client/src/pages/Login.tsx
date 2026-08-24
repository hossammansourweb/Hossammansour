/** تصميم «عيادة الأفق الهادئ»: شاشة دخول هادئة وشفافة توضح أن المسار الحالي واجهة عرض فقط. */
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { FormEvent, useState } from "react";
import { useLocation } from "wouter";

const clinicMark = "/manus-storage/hossam-clinic-mark_29ffb774.png";

export default function Login() {
  const [, navigate] = useLocation();
  const [access, setAccess] = useState<"patient" | "admin">("patient");
  const [notice, setNotice] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (access === "admin") {
      navigate("/admin");
      return;
    }
    setNotice("تم استلام طلب الدخول في واجهة العرض. في النسخة الفعلية سيتطلب هذا المسار حسابًا مؤمنًا.");
  };

  return (
    <main className="auth-page">
      <div className="auth-page__orb" />
      <button className="auth-back" onClick={() => navigate("/")}><ArrowRight size={18} /> العودة للموقع</button>
      <section className="auth-panel">
        <div className="auth-brand"><img src={clinicMark} alt="رمز عيادة الدكتور حسام" /><span><b>عيادة د. حسام منصور أبوكل</b><small>مساحة دخول منظمة</small></span></div>
        <div className="auth-heading"><span>مرحبًا بك</span><h1>الوصول إلى<br />موعدك أو لوحتك.</h1><p>اختر نوع الدخول لتشاهد تدفق الواجهة المناسب. لا يتم حفظ بيانات في هذه النسخة.</p></div>
        <div className="access-toggle" role="tablist" aria-label="نوع الدخول">
          <button className={access === "patient" ? "is-active" : ""} onClick={() => setAccess("patient")} role="tab" aria-selected={access === "patient"}><CalendarDays size={17} /> مريض</button>
          <button className={access === "admin" ? "is-active" : ""} onClick={() => setAccess("admin")} role="tab" aria-selected={access === "admin"}><ShieldCheck size={17} /> إدارة العيادة</button>
        </div>
        <form className="auth-form" onSubmit={submit}>
          <label>البريد الإلكتروني أو رقم الهاتف<input required type="text" placeholder="example@email.com أو 01X XXX XXXX" /></label>
          <label>كلمة المرور<div className="password-wrap"><input required type="password" placeholder="أدخل كلمة المرور" /><LockKeyhole size={17} /></div></label>
          <button className="primary-button primary-button--wide" type="submit">{access === "admin" ? "الدخول إلى لوحة الإدارة" : "تسجيل الدخول"} <ArrowLeft size={18} /></button>
        </form>
        {notice && <p className="auth-notice"><CheckCircle2 size={16} /> {notice}</p>}
        <div className="auth-help"><Mail size={16} /><span><b>هل نسيت كلمة المرور؟</b><small>سيتم توفير استعادة آمنة عبر البريد أو الهاتف عند ربط نظام الحسابات.</small></span></div>
      </section>
      <aside className="auth-aside">
        <div className="auth-aside__line" />
        <span className="section-label">مسار المريض</span>
        <h2>كل ما تحتاجه<br />قبل الوصول.</h2>
        <div className="auth-benefits"><div><span>01</span><p><b>مواعيدك القادمة</b><small>تفاصيل اليوم والساعة وحالة الموعد.</small></p></div><div><span>02</span><p><b>بيانات زيارة واضحة</b><small>العنوان ووسيلة الاتصال قبل الحضور.</small></p></div><div><span>03</span><p><b>إعادة ترتيب أسهل</b><small>طلب تعديل الموعد وفق سياسة العيادة.</small></p></div></div>
      </aside>
    </main>
  );
}
