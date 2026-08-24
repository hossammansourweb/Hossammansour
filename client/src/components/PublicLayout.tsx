import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link, useLocation } from "wouter";
import { CalendarDays, Home, Menu, Moon, Phone, Stethoscope, Sun, UserRound, X } from "lucide-react";
import { useEffect, useState } from "react";

const mark = "/manus-storage/hossam-clinic-mark_29ffb774.png";
const mainLinks = [
  ["/", "الرئيسية"], ["/about", "عن الدكتور"], ["/services", "الخدمات"], ["/book-appointment", "حجز موعد"], ["/contact", "تواصل"],
] as const;

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation(); const { user, loading } = useAuth(); const [menu, setMenu] = useState(false); const [dark, setDark] = useState(false);
  useEffect(() => { const enabled = localStorage.getItem("clinic-theme") === "dark"; setDark(enabled); document.documentElement.classList.toggle("clinic-dark", enabled); }, []);
  const toggle = () => { const next = !dark; setDark(next); document.documentElement.classList.toggle("clinic-dark", next); localStorage.setItem("clinic-theme", next ? "dark" : "light"); };
  return <div className="clinic-site platform-shell" dir="rtl">
    <div className="care-strip"><div className="shell care-strip__inner"><span><span className="care-strip__dot" /> الاستقبال: السبت إلى الخميس، 03:00 م — 09:00 م</span><a href="tel:01113244403"><Phone size={14} /> للطوارئ: 01113244403</a></div></div>
    <header className="site-header"><div className="shell header__inner">
      <Link href="/" className="brand"><img src={mark} alt="رمز عيادة الدكتور حسام" className="brand__mark" /><span className="brand__copy"><b>د. حسام منصور أبوكل</b><small>استشاري جراحة العظام</small></span></Link>
      <nav className="desktop-nav" aria-label="التنقل الرئيسي">{mainLinks.map(([href,label]) => <Link key={href} className={location === href ? "nav-active" : ""} href={href}>{label}</Link>)}</nav>
      <div className="header__actions"><button className="icon-button" onClick={toggle} aria-label={dark ? "تفعيل الوضع النهاري" : "تفعيل الوضع الليلي"}>{dark ? <Sun size={19} /> : <Moon size={19} />}</button>
        {!loading && (user ? <Link className="account-button" href={user.role === "admin" ? "/admin" : "/dashboard"}><UserRound size={18} /><span>حسابي</span></Link> : <button className="account-button" onClick={startLogin}><UserRound size={18} /><span>دخول</span></button>)}
        <Link className="primary-button header-book" href="/book-appointment">احجز الآن <CalendarDays size={17} /></Link><button className="menu-toggle" onClick={() => setMenu(true)} aria-label="فتح القائمة"><Menu size={23} /></button></div>
    </div></header>
    {menu && <><button className="scrim" aria-label="إغلاق القائمة" onClick={() => setMenu(false)} /><aside className="mobile-panel mobile-panel--open"><div className="mobile-panel__header"><div className="brand brand--small"><img src={mark} alt="" className="brand__mark" /><b>عيادة د. حسام</b></div><button className="icon-button" onClick={() => setMenu(false)} aria-label="إغلاق القائمة"><X size={21}/></button></div>{mainLinks.map(([href,label]) => <Link key={href} href={href} onClick={() => setMenu(false)}>{label}</Link>)}<Link className="primary-button" href="/book-appointment" onClick={() => setMenu(false)}>احجز موعدك</Link></aside></>}
    <main className="patient-mobile-main">{children}</main>
    <footer className="site-footer"><div className="shell footer__top"><div className="footer-brand"><img src={mark} alt="رمز العيادة" /><div><b>د. حسام منصور أبوكل</b><span>عيادة جراحة العظام</span></div></div><div className="footer__links"><Link href="/privacy-policy">الخصوصية</Link><Link href="/terms">الشروط</Link><Link href="/cancellation-policy">الإلغاء</Link><Link href="/medical-disclaimer">تنبيه طبي</Link></div><a className="footer-phone" href="tel:01113244403"><Phone size={18}/> للطوارئ 01113244403</a></div><div className="shell footer__bottom"><span>© 2026 عيادة الدكتور حسام منصور أبوكل</span><span>منصة حجز عربية مهيأة للهواتف</span></div></footer>
    {(!user || user.role === "user") && <nav className="patient-bottom-nav" aria-label="تنقل المريض السريع">
      <Link href="/" className={location === "/" ? "patient-bottom-nav__item active" : "patient-bottom-nav__item"} aria-current={location === "/" ? "page" : undefined}><Home size={19}/><span>الرئيسية</span></Link>
      <Link href="/services" className={location === "/services" ? "patient-bottom-nav__item active" : "patient-bottom-nav__item"} aria-current={location === "/services" ? "page" : undefined}><Stethoscope size={19}/><span>الخدمات</span></Link>
      <Link href="/book-appointment" className={location === "/book-appointment" ? "patient-bottom-nav__book active" : "patient-bottom-nav__book"} aria-current={location === "/book-appointment" ? "page" : undefined}><CalendarDays size={21}/><span>احجز</span></Link>
      <Link href={user ? "/dashboard" : "/login"} className={location === "/dashboard" || location === "/profile" || location === "/login" ? "patient-bottom-nav__item active" : "patient-bottom-nav__item"} aria-current={location === "/dashboard" || location === "/profile" ? "page" : undefined}><UserRound size={19}/><span>{user ? "حسابي" : "دخول"}</span></Link>
    </nav>}
  </div>;
}
