/** تصميم «عيادة الأفق الهادئ»: لوحة إدارة سريرية هادئة تعرض بنية العمل من دون بيانات مرضى أو تخزين حقيقي. */
import { useState } from "react";
import { useLocation } from "wouter";
import { Bell, CalendarDays, CheckCircle2, ChevronLeft, ClipboardList, Clock3, FileText, LayoutDashboard, LogOut, Menu, MoreHorizontal, Phone, Plus, Search, Settings2, ShieldCheck, UsersRound, X } from "lucide-react";

const clinicMark = "/manus-storage/hossam-clinic-mark_29ffb774.png";

const navItems = [
  { label: "نظرة عامة", icon: LayoutDashboard },
  { label: "المواعيد", icon: CalendarDays },
  { label: "جدول العمل", icon: Clock3 },
  { label: "المحتوى", icon: FileText },
  { label: "الصلاحيات", icon: ShieldCheck },
  { label: "الإعدادات", icon: Settings2 },
];

const schedule = [
  { time: "03:00 م", title: "فترة استقبال", kind: "muted" },
  { time: "04:00 م", title: "موعد مؤكد", kind: "confirmed" },
  { time: "04:30 م", title: "طلب حجز جديد", kind: "new" },
  { time: "05:00 م", title: "موعد مؤكد", kind: "confirmed" },
  { time: "05:30 م", title: "فاصل زمني", kind: "muted" },
  { time: "06:00 م", title: "موعد مؤكد", kind: "confirmed" },
];

export default function Admin() {
  const [, navigate] = useLocation();
  const [active, setActive] = useState("نظرة عامة");
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="admin-page">
      <aside className={`admin-sidebar ${mobileOpen ? "admin-sidebar--open" : ""}`}>
        <div className="admin-sidebar__brand"><img src={clinicMark} alt="رمز العيادة" /><span><b>د. حسام منصور</b><small>لوحة العيادة</small></span><button className="admin-close" onClick={() => setMobileOpen(false)}><X size={19} /></button></div>
        <div className="admin-sidebar__profile"><span className="profile-avatar">ح</span><div><b>مدير العيادة</b><small>صلاحية كاملة</small></div><span className="profile-online" /></div>
        <nav className="admin-nav" aria-label="تنقل لوحة الإدارة">
          <small>الإدارة</small>
          {navItems.map((item) => { const Icon = item.icon; return <button className={active === item.label ? "is-active" : ""} key={item.label} onClick={() => { setActive(item.label); setMobileOpen(false); }}><Icon size={18} /><span>{item.label}</span>{item.label === "المواعيد" && <i>3</i>}</button>; })}
        </nav>
        <div className="admin-sidebar__bottom"><button onClick={() => navigate("/")}><LogOut size={17} /> العودة للموقع</button><p><ShieldCheck size={14} /> واجهة عرض محلية — لا توجد بيانات مرضى فعلية.</p></div>
      </aside>
      {mobileOpen && <button className="admin-scrim" onClick={() => setMobileOpen(false)} aria-label="إغلاق القائمة" />}

      <main className="admin-main">
        <header className="admin-header"><div className="admin-header__title"><button className="admin-menu" onClick={() => setMobileOpen(true)}><Menu size={21} /></button><div><span>إدارة العيادة / {active}</span><h1>{active}</h1></div></div><div className="admin-header__actions"><button className="admin-icon"><Bell size={19} /><i /></button><button className="admin-user"><span>ح</span><b>مدير العيادة</b><ChevronLeft size={15} /></button></div></header>
        <section className="admin-banner"><div><span><CheckCircle2 size={16} /> حالة النظام</span><b>واجهة العمل جاهزة للمراجعة</b><p>هذه لوحة عرض أمامية توضح آلية إدارة المواعيد. يلزم ربط قاعدة بيانات وصلاحيات حقيقية عند الإطلاق.</p></div><button onClick={() => setActive("الإعدادات")}>راجع الإعدادات <ChevronLeft size={16} /></button></section>
        <section className="admin-content">
          <div className="admin-content__heading"><div><span className="admin-eyebrow">نظرة يومية</span><h2>يوم منظم، بخطوة واضحة.</h2></div><div className="admin-date"><CalendarDays size={17} /><span><b>السبت، 24 يونيو</b><small>عرض اليوم</small></span></div></div>
          <div className="stat-grid"><article><div className="stat-icon stat-icon--teal"><CalendarDays size={20} /></div><p><span>مواعيد اليوم</span><b>03</b><small>+1 طلب جديد</small></p></article><article><div className="stat-icon stat-icon--mint"><CheckCircle2 size={20} /></div><p><span>مواعيد مؤكدة</span><b>02</b><small>من المواعيد المعروضة</small></p></article><article><div className="stat-icon stat-icon--coral"><Clock3 size={20} /></div><p><span>وقت الاستقبال</span><b>03:00</b><small>م حتى 09:00 م</small></p></article><article><div className="stat-icon stat-icon--blue"><UsersRound size={20} /></div><p><span>طلب جديد</span><b>01</b><small>ينتظر مراجعة</small></p></article></div>
          <div className="admin-workspace"><section className="schedule-card"><div className="card-title"><div><span className="admin-eyebrow">التقويم</span><h3>مواعيد اليوم</h3></div><button><MoreHorizontal size={21} /></button></div><div className="schedule-list">{schedule.map((item) => <div className="schedule-row" key={`${item.time}-${item.title}`}><time>{item.time}</time><span className={`schedule-pill schedule-pill--${item.kind}`}><i /> {item.title}</span><button aria-label="خيارات الموعد"><MoreHorizontal size={17} /></button></div>)}</div><button className="card-link" onClick={() => setActive("المواعيد")}>فتح جدول المواعيد <ChevronLeft size={16} /></button></section>
            <aside className="admin-side-stack"><section className="requests-card"><div className="card-title"><div><span className="admin-eyebrow">المراجعة</span><h3>طلبات تحتاج إجراء</h3></div><span className="request-count">01</span></div><div className="request-item"><span className="request-icon"><ClipboardList size={18} /></span><p><b>طلب حجز جديد</b><small>الخدمة المختارة: آلام المفاصل</small></p><button className="request-action">مراجعة</button></div><button className="card-link" onClick={() => setActive("المواعيد")}>إدارة جميع الطلبات <ChevronLeft size={16} /></button></section><section className="quick-card"><div><span className="admin-eyebrow">إجراء سريع</span><h3>أضف وقتًا متاحًا</h3><p>أظهر موعدًا جديدًا ضمن جدول الاستقبال.</p></div><button className="quick-add"><Plus size={18} /> إضافة موعد</button></section></aside></div>
          <section className="admin-operations"><div className="operations-header"><div><span className="admin-eyebrow">تشغيل العيادة</span><h3>الوظائف الأساسية</h3></div><div className="admin-search"><Search size={16} /><input placeholder="ابحث في الأدوات" /></div></div><div className="operation-grid"><button onClick={() => setActive("جدول العمل")}><Clock3 /><span><b>جدول العمل</b><small>الأيام والفواصل والإجازات</small></span><ChevronLeft /></button><button onClick={() => setActive("المحتوى")}><FileText /><span><b>محتوى الموقع</b><small>الخدمات والنصوص والمعلومات</small></span><ChevronLeft /></button><button onClick={() => setActive("الإعدادات")}><Phone /><span><b>الإشعارات</b><small>قوالب التأكيد والتذكير</small></span><ChevronLeft /></button></div></section>
        </section>
      </main>
    </div>
  );
}
