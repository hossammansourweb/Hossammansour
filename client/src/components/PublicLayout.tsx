import { useAuth } from "@/_core/hooks/useAuth";
import { Link, useLocation } from "wouter";
import { CalendarCheck, CalendarDays, ChevronLeft, CircleHelp, HeartPulse, Home, Menu, Moon, Phone, ShieldCheck, Stethoscope, Sun, UserRound, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const mark = "/manus-storage/hossam-clinic-mark_29ffb774.png";
const mainLinks = [
  ["/", "الرئيسية"], ["/about", "عن الدكتور"], ["/services", "الخدمات"], ["/book-appointment", "حجز موعد"], ["/contact", "تواصل"],
] as const;
const mobileLinks = [
  { href: "/", label: "الرئيسية", detail: "نظرة عامة", icon: Home },
  { href: "/about", label: "عن الدكتور", detail: "نبذة وخبرة", icon: HeartPulse },
  { href: "/services", label: "الخدمات", detail: "الخدمات المتاحة", icon: Stethoscope },
  { href: "/book-appointment", label: "حجز موعد", detail: "اختر الوقت المناسب", icon: CalendarDays },
  { href: "/contact", label: "تواصل معنا", detail: "العنوان وأرقام التواصل", icon: CircleHelp },
] as const;

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation(); const { user, loading } = useAuth(); const [menu, setMenu] = useState(false); const [menuMounted, setMenuMounted] = useState(false); const [dark, setDark] = useState(false); const menuButtonRef = useRef<HTMLButtonElement>(null); const drawerRef = useRef<HTMLElement>(null);
  useEffect(() => { const enabled = localStorage.getItem("clinic-theme") === "dark"; setDark(enabled); document.documentElement.classList.toggle("clinic-dark", enabled); }, []);
  useEffect(() => { if (!menuMounted) return; const focusable = () => Array.from(drawerRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []); const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") { event.preventDefault(); closeMenu(); return; } if (event.key !== "Tab" || !menu) return; const items = focusable(); if (!items.length) return; const first = items[0]; const last = items[items.length - 1]; if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); } }; const originalOverflow = document.body.style.overflow; document.addEventListener("keydown", onKeyDown); document.body.style.overflow = menu ? "hidden" : originalOverflow; if (menu) window.requestAnimationFrame(() => focusable()[0]?.focus()); return () => { document.removeEventListener("keydown", onKeyDown); document.body.style.overflow = originalOverflow; }; }, [menu, menuMounted]);
  const toggle = () => { const next = !dark; setDark(next); document.documentElement.classList.toggle("clinic-dark", next); localStorage.setItem("clinic-theme", next ? "dark" : "light"); };
  const openMenu = () => { setMenuMounted(true); window.requestAnimationFrame(() => setMenu(true)); };
  const closeMenu = () => { setMenu(false); window.setTimeout(() => { setMenuMounted(false); menuButtonRef.current?.focus(); }, 260); };
  return <div className={`clinic-site platform-shell ${menu ? "mobile-menu-is-open" : ""}`} dir="rtl">
    <div className="care-strip"><div className="shell care-strip__inner"><span><span className="care-strip__dot" /> الاستقبال: السبت إلى الخميس، 03:00 م — 09:00 م</span><a href="tel:01113244403"><Phone size={14} /> للطوارئ: 01113244403</a></div></div>
    <header className="site-header"><div className="shell header__inner">
      <Link href="/" className="brand"><img src={mark} alt="رمز عيادة الدكتور حسام" className="brand__mark" /><span className="brand__copy"><b>د. حسام منصور أبوكل</b><small>استشاري جراحة العظام</small></span></Link>
      <nav className="desktop-nav" aria-label="التنقل الرئيسي">{mainLinks.map(([href,label]) => <Link key={href} className={location === href ? "nav-active" : ""} href={href}>{label}</Link>)}</nav>
      <div className="header__actions"><button className="icon-button" onClick={toggle} aria-label={dark ? "تفعيل الوضع النهاري" : "تفعيل الوضع الليلي"}>{dark ? <Sun size={19} /> : <Moon size={19} />}</button>
        {!loading && (user ? <Link className="account-button" href={user.role === "admin" ? "/admin" : "/dashboard"}><UserRound size={18} /><span>حسابي</span></Link> : <Link className="account-button" href="/login"><UserRound size={18} /><span>دخول</span></Link>)}
        <Link className="primary-button header-book" href="/book-appointment">احجز الآن <CalendarDays size={17} /></Link><button ref={menuButtonRef} className={`menu-toggle ${menu ? "is-open" : ""}`} onClick={openMenu} aria-label="فتح القائمة الرئيسية" aria-expanded={menu} aria-controls="mobile-navigation"><Menu size={22} /><span>القائمة</span></button></div>
    </div></header>
    {menuMounted && <div className={`mobile-drawer ${menu ? "mobile-drawer--open" : ""}`}><button className="mobile-drawer__scrim" aria-label="إغلاق القائمة" tabIndex={menu ? 0 : -1} onClick={closeMenu} /><aside ref={drawerRef} id="mobile-navigation" className="mobile-panel" role="dialog" aria-modal="true" aria-label="القائمة الرئيسية للهاتف" aria-hidden={!menu}><div className="mobile-panel__header"><div className="brand brand--small"><img src={mark} alt="" className="brand__mark" /><span><b>عيادة د. حسام</b><small>دليلك للحجز والمتابعة</small></span></div><button className="mobile-panel__close" onClick={closeMenu} aria-label="إغلاق القائمة"><X size={21}/></button></div><div className="mobile-panel__notice"><ShieldCheck size={18}/><span>اختر القسم الذي تحتاجه، ثم تابع الحجز بخطوات واضحة.</span></div><nav className="mobile-panel__nav">{mobileLinks.map(({href,label,detail,icon: Icon}) => <Link key={href} href={href} onClick={closeMenu} className={location === href ? "is-active" : ""} aria-current={location === href ? "page" : undefined}><span className="mobile-panel__icon"><Icon size={19}/></span><span><b>{label}</b><small>{detail}</small></span><ChevronLeft size={18}/></Link>)}</nav><div className="mobile-panel__footer">{!loading && <Link className="mobile-panel__account" href={user ? (user.role === "admin" ? "/admin" : "/dashboard") : "/login"} onClick={closeMenu}><UserRound size={18}/><span>{user ? "الذهاب إلى حسابي" : "دخول إلى حساب المريض"}</span><ChevronLeft size={17}/></Link>}<Link className="primary-button" href="/book-appointment" onClick={closeMenu}>احجز موعدك الآن <CalendarCheck size={18}/></Link></div></aside></div>}
    <main className="patient-mobile-main">{children}</main>
    <footer className="site-footer"><div className="shell footer__top"><div className="footer-brand"><img src={mark} alt="رمز العيادة" /><div><b>د. حسام منصور أبوكل</b><span>عيادة جراحة العظام</span></div></div><div className="footer__links"><Link href="/privacy-policy">الخصوصية</Link><Link href="/terms">الشروط</Link><Link href="/cancellation-policy">الإلغاء</Link><Link href="/medical-disclaimer">تنبيه طبي</Link></div><a className="footer-phone" href="tel:01113244403"><Phone size={18}/> للطوارئ 01113244403</a></div><div className="shell footer__bottom"><span>© 2026 عيادة الدكتور حسام منصور أبوكل</span><span>منصة حجز عربية مهيأة للهواتف</span></div></footer>
    <nav className="patient-bottom-nav" aria-label="تنقل المريض السريع">
      <Link href="/" className={location === "/" ? "patient-bottom-nav__item active" : "patient-bottom-nav__item"} aria-current={location === "/" ? "page" : undefined}><Home size={20}/><span>الرئيسية</span></Link>
      <Link href="/services" className={location === "/services" ? "patient-bottom-nav__item active" : "patient-bottom-nav__item"} aria-current={location === "/services" ? "page" : undefined}><Stethoscope size={20}/><span>الخدمات</span></Link>
      <Link href="/book-appointment" className={location === "/book-appointment" ? "patient-bottom-nav__book active" : "patient-bottom-nav__book"} aria-current={location === "/book-appointment" ? "page" : undefined}><CalendarCheck size={22}/><span>حجز موعد</span></Link>
      <Link href={user ? "/dashboard" : "/login"} className={location === "/dashboard" || location === "/profile" || location === "/login" ? "patient-bottom-nav__item active" : "patient-bottom-nav__item"} aria-current={location === "/dashboard" || location === "/profile" ? "page" : undefined}><UserRound size={20}/><span>{user ? "حسابي" : "دخول"}</span></Link>
    </nav>
  </div>;
}
