/**
 * تصميم «عيادة الأفق الهادئ»: واجهة عربية طبية هادئة، أفقية، تعطي أولوية واضحة للحجز.
 * الإصدار الحالي واجهة ثابتة؛ الحجز يعرض تأكيدًا محليًا ولا يحفظ بيانات على خادم.
 */
import { FormEvent, useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  ArrowLeft,
  ArrowUpLeft,
  Bone,
  CalendarDays,
  Check,
  ChevronLeft,
  CircleUserRound,
  Clock3,
  FileText,
  HeartPulse,
  Instagram,
  MapPin,
  Menu,
  Moon,
  Phone,
  Plus,
  ShieldCheck,
  Sun,
  X,
} from "lucide-react";

const heroImage = "/manus-storage/hossam-clinic-hero_4bcdbd07.jpg";
const careImage = "/manus-storage/hossam-clinic-care_bd8088cc.jpg";
const jointArt = "/manus-storage/hossam-clinic-joint-abstract_f60853c9.jpg";
const clinicMark = "/manus-storage/hossam-clinic-mark_29ffb774.png";

const services = [
  { icon: Bone, number: "01", title: "جراحات العظام", text: "مسار منظم للتقييم والحجز والمتابعة وفق احتياج كل حالة." },
  { icon: HeartPulse, number: "02", title: "إصابات الملاعب", text: "فهم الحركة اليومية والعودة التدريجية للنشاط بخطة متابعة واضحة." },
  { icon: CircleUserRound, number: "03", title: "آلام المفاصل", text: "موعد هادئ يتيح شرح الأعراض والخطوة التالية بشكل مبسط." },
  { icon: ShieldCheck, number: "04", title: "الكسور والإصابات", text: "تنظيم سريع للمواعيد والتعليمات الأولية قبل الحضور إلى العيادة." },
];

const appointmentDays = [
  { name: "السبت", date: "24", slots: ["04:30 م", "05:00 م", "06:30 م"] },
  { name: "الأحد", date: "25", slots: ["03:30 م", "04:00 م", "06:00 م"] },
  { name: "الاثنين", date: "26", slots: ["04:30 م", "05:30 م", "07:00 م"] },
  { name: "الثلاثاء", date: "27", slots: ["03:00 م", "04:30 م", "06:00 م"] },
];

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export default function Home() {
  const [, navigate] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [selectedDay, setSelectedDay] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState("04:30 م");
  const [confirmation, setConfirmation] = useState(false);
  const [patientName, setPatientName] = useState("");

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("clinic-theme");
    const dark = savedTheme === "dark";
    setIsDark(dark);
    document.documentElement.classList.toggle("clinic-dark", dark);
  }, []);

  const toggleTheme = () => {
    setIsDark((current) => {
      const next = !current;
      document.documentElement.classList.toggle("clinic-dark", next);
      window.localStorage.setItem("clinic-theme", next ? "dark" : "light");
      return next;
    });
  };

  const submitBooking = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setConfirmation(true);
  };

  const navigateAndClose = (section: string) => {
    setMenuOpen(false);
    window.setTimeout(() => scrollToSection(section), 80);
  };

  return (
    <div className="clinic-site">
      <div className="care-strip">
        <div className="shell care-strip__inner">
          <span><span className="care-strip__dot" /> الاستقبال: السبت إلى الخميس، 03:00 م — 09:00 م</span>
          <a href="tel:01113244403"><Phone size={14} /> للطوارئ: 01113244403</a>
        </div>
      </div>

      <header className="site-header">
        <div className="shell header__inner">
          <button className="brand" onClick={() => scrollToSection("home")} aria-label="الانتقال للصفحة الرئيسية">
            <img src={clinicMark} alt="رمز عيادة الدكتور حسام" className="brand__mark" />
            <span className="brand__copy"><b>د. حسام منصور أبوكل</b><small>استشاري جراحة العظام</small></span>
          </button>

          <nav className="desktop-nav" aria-label="التنقل الرئيسي">
            <button onClick={() => scrollToSection("about")}>عن الدكتور</button>
            <button onClick={() => scrollToSection("services")}>الخدمات</button>
            <button onClick={() => scrollToSection("booking")}>الحجز</button>
            <button onClick={() => scrollToSection("visit")}>الفروع</button>
          </nav>

          <div className="header__actions">
            <button className="icon-button" onClick={toggleTheme} aria-label={isDark ? "تفعيل الوضع النهاري" : "تفعيل الوضع الليلي"}>
              {isDark ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <button className="account-button" onClick={() => navigate("/login")}><CircleUserRound size={18} /> <span>حسابي</span></button>
            <button className="primary-button header-book" onClick={() => scrollToSection("booking")}>احجز الآن <ArrowLeft size={17} /></button>
            <button className="menu-toggle" onClick={() => setMenuOpen(true)} aria-label="فتح القائمة"><Menu size={23} /></button>
          </div>
        </div>
      </header>

      <aside className={`mobile-panel ${menuOpen ? "mobile-panel--open" : ""}`} aria-hidden={!menuOpen}>
        <div className="mobile-panel__header">
          <div className="brand brand--small"><img src={clinicMark} alt="" className="brand__mark" /><b>عيادة د. حسام</b></div>
          <button className="icon-button" onClick={() => setMenuOpen(false)} aria-label="إغلاق القائمة"><X size={21} /></button>
        </div>
        <button onClick={() => navigateAndClose("about")}>عن الدكتور <ChevronLeft size={18} /></button>
        <button onClick={() => navigateAndClose("services")}>الخدمات <ChevronLeft size={18} /></button>
        <button onClick={() => navigateAndClose("booking")}>حجز موعد <ChevronLeft size={18} /></button>
        <button onClick={() => navigateAndClose("visit")}>الفروع والتواصل <ChevronLeft size={18} /></button>
        <div className="mobile-panel__footer"><button className="primary-button" onClick={() => navigateAndClose("booking")}>احجز موعدك <ArrowLeft size={17} /></button></div>
      </aside>
      {menuOpen && <button className="scrim" aria-label="إغلاق القائمة" onClick={() => setMenuOpen(false)} />}

      <main>
        <section id="home" className="hero section-anchor">
          <div className="hero__orb hero__orb--large" />
          <div className="hero__grid" />
          <div className="shell hero__layout">
            <div className="hero__content reveal">
              <div className="eyebrow"><span /> رعاية عظام منظمة وقريبة منك</div>
              <h1>موعد واضح.<br /><em>خطوة مطمئنة.</em></h1>
              <p>تعرّف على خدمات العيادة، واختر الموعد الذي يناسبك بخطوات بسيطة ومدروسة من البداية إلى الزيارة.</p>
              <div className="hero__actions">
                <button className="primary-button primary-button--large" onClick={() => scrollToSection("booking")}>احجز موعدك الآن <ArrowLeft size={18} /></button>
                <button className="text-button" onClick={() => scrollToSection("about")}>تعرّف على العيادة <ArrowUpLeft size={17} /></button>
              </div>
              <div className="hero__proof">
                <div className="proof-mark"><ShieldCheck size={21} /></div>
                <p><b>حجز منظم ومتابعة واضحة</b><span>ستتلقى ملخصًا ببيانات الموعد بعد التأكيد.</span></p>
              </div>
            </div>

            <div className="hero__visual reveal reveal--late">
              <div className="hero__arch" />
              <img className="hero__image" src={heroImage} alt="طبيب عظام في بيئة عيادة هادئة" />
              <div className="hero__stamp"><span>خطوة</span><b>01</b><small>نبدأ بالاستماع</small></div>
              <button className="floating-booking" onClick={() => scrollToSection("booking")}>
                <span className="floating-booking__icon"><CalendarDays size={19} /></span>
                <span><small>أقرب موعد متاح</small><b>اليوم، 04:30 م</b></span>
                <ArrowLeft size={17} />
              </button>
            </div>
          </div>
          <div className="shell hero__footer">
            <div><span>01</span> جراحة العظام</div><div><span>02</span> إصابات الملاعب</div><div><span>03</span> آلام المفاصل</div>
          </div>
        </section>

        <section id="about" className="about section-anchor section-space">
          <div className="shell about__grid">
            <div className="about__art reveal">
              <img src={jointArt} alt="تكوين بصري مجرد يرمز إلى حركة المفصل" />
              <div className="about__line-note"><span /> منهجية عناية واضحة</div>
            </div>
            <div className="about__copy reveal reveal--late">
              <div className="section-label">عن العيادة</div>
              <h2>الاهتمام بالتفاصيل،<br />قبل أن يبدأ الموعد.</h2>
              <p>تقدّم العيادة واجهة مبسطة للوصول إلى خدمات جراحة العظام، وتنظيم الموعد، ومراجعة المعلومات العملية التي تحتاجها قبل الزيارة.</p>
              <p className="about__secondary">البيانات المهنية ومواعيد الاستقبال والعناوين تبقى تحت مراجعة إدارة العيادة لضمان حداثتها ودقتها.</p>
              <div className="about__metrics">
                <div><b>01</b><span>حجز سهل<br />بخطوات واضحة</span></div>
                <div><b>02</b><span>معلومات زيارة<br />قبل الحضور</span></div>
                <div><b>03</b><span>متابعة حالة<br />الموعد</span></div>
              </div>
            </div>
          </div>
        </section>

        <section id="services" className="services section-anchor section-space">
          <div className="shell">
            <div className="section-heading">
              <div><div className="section-label">مجالات العناية</div><h2>الخدمة التي تبحث عنها،<br />في مكان واضح.</h2></div>
              <p>اختر المجال الأقرب لاحتياجك، ثم ابدأ حجز موعدك. تفاصيل الخدمة النهائية يراجعها فريق العيادة قبل النشر.</p>
            </div>
            <div className="service-grid">
              {services.map((service) => {
                const Icon = service.icon;
                return <article className="service-card" key={service.number}>
                  <div className="service-card__top"><span>{service.number}</span><Icon size={28} strokeWidth={1.5} /></div>
                  <h3>{service.title}</h3>
                  <p>{service.text}</p>
                  <button onClick={() => scrollToSection("booking")}>احجز لهذه الخدمة <ArrowLeft size={16} /></button>
                </article>;
              })}
            </div>
          </div>
        </section>

        <section id="booking" className="booking section-anchor section-space">
          <div className="booking__halo" />
          <div className="shell booking__layout">
            <div className="booking__intro reveal">
              <div className="section-label section-label--light">حجز موعد</div>
              <h2>اختر وقتك،<br />واترك الترتيب علينا.</h2>
              <p>اختر اليوم والساعة، ثم أدخل بيانات التواصل الأساسية. سيتم إظهار ملخص الحجز فور الإرسال في هذه النسخة التجريبية.</p>
              <div className="booking__steps">
                <div><span>1</span><p><b>اختر الموعد</b><small>يظهر المتاح فقط</small></p></div>
                <div><span>2</span><p><b>أدخل بياناتك</b><small>بشكل آمن ومختصر</small></p></div>
                <div><span>3</span><p><b>راجع الملخص</b><small>قبل الزيارة</small></p></div>
              </div>
            </div>

            <div className="booking-card reveal reveal--late">
              {!confirmation ? <form onSubmit={submitBooking}>
                <div className="booking-card__header"><span>خطوة 1 من 2</span><b>تحديد الموعد</b><div className="progress-track"><i /></div></div>
                <fieldset>
                  <legend>اختر اليوم</legend>
                  <div className="date-row">
                    {appointmentDays.map((day, index) => <button key={day.name} type="button" className={`date-option ${selectedDay === index ? "date-option--selected" : ""}`} onClick={() => { setSelectedDay(index); setSelectedSlot(day.slots[0]); }}><small>{day.name}</small><b>{day.date}</b><span>يونيو</span></button>)}
                  </div>
                </fieldset>
                <fieldset>
                  <legend>المواعيد المتاحة</legend>
                  <div className="slot-row">
                    {appointmentDays[selectedDay].slots.map((slot) => <button key={slot} type="button" className={`slot-option ${selectedSlot === slot ? "slot-option--selected" : ""}`} onClick={() => setSelectedSlot(slot)}><Clock3 size={15} /> {slot}</button>)}
                  </div>
                </fieldset>
                <div className="form-grid">
                  <label>الاسم الكامل<input required value={patientName} onChange={(event) => setPatientName(event.target.value)} placeholder="اكتب الاسم كما سيظهر في الموعد" /></label>
                  <label>رقم الهاتف<input required inputMode="tel" placeholder="01X XXX XXXX" /></label>
                </div>
                <label className="form-full">سبب الزيارة <select defaultValue=""><option value="" disabled>اختر الخدمة المناسبة</option><option>جراحة العظام</option><option>إصابات الملاعب</option><option>آلام المفاصل</option><option>متابعة حالة سابقة</option></select></label>
                <button type="submit" className="primary-button primary-button--wide">تأكيد بيانات الموعد <ArrowLeft size={18} /></button>
                <p className="form-note"><ShieldCheck size={14} /> هذه تجربة واجهة؛ لا يتم إرسال أو حفظ أي بيانات شخصية.</p>
              </form> : <div className="booking-success">
                <div className="success-icon"><Check size={29} /></div>
                <span className="success-eyebrow">تم إعداد ملخص الموعد</span>
                <h3>شكرًا {patientName || "لك"}.</h3>
                <p>موعدك المقترح هو <b>{appointmentDays[selectedDay].name} {appointmentDays[selectedDay].date} يونيو، {selectedSlot}</b>.</p>
                <div className="confirmation-code"><small>رقم متابعة تجريبي</small><b>HSM–24–{selectedDay + 14}8</b></div>
                <button className="outline-button" onClick={() => { setConfirmation(false); setPatientName(""); }}>حجز موعد آخر <Plus size={16} /></button>
              </div>}
            </div>
          </div>
        </section>

        <section id="portal" className="portal section-anchor section-space">
          <div className="shell portal__layout">
            <div className="portal__copy reveal"><div className="section-label">بوابة المريض</div><h2>تفاصيل موعدك،<br />حيث تحتاجها.</h2><p>واجهة الحساب تضع الحجز القادم، حالة الموعد، وبيانات التواصل في مساحة بسيطة وسهلة الوصول من الهاتف.</p><button className="text-button" onClick={() => scrollToSection("booking")}>ابدأ بحجز موعد <ArrowUpLeft size={17} /></button></div>
            <div className="portal-preview reveal reveal--late" aria-label="معاينة لواجهة حساب المريض">
              <div className="portal-preview__nav"><span className="mini-mark"><img src={clinicMark} alt="" /></span><span /><span /><CircleUserRound size={20} /></div>
              <div className="portal-preview__body"><p>مرحبًا بك</p><h3>حجوزاتك القادمة</h3><div className="mini-appointment"><div><small>الموعد القادم</small><b>الأحد، 25 يونيو</b><span><Clock3 size={13} /> 04:00 م</span></div><i>مؤكد</i></div><div className="mini-rows"><span /><span /><span /></div></div>
              <div className="portal-preview__caption"><span><Check size={14} /> تصميم مهيأ للحسابات</span><b>واجهة عرض</b></div>
            </div>
          </div>
        </section>

        <section id="visit" className="visit section-anchor">
          <div className="shell visit__grid">
            <div className="visit__content"><div className="section-label">معلومات الزيارة</div><h2>نحن أقرب<br />إلى خطوتك القادمة.</h2><p>تواصل مع الاستقبال لتأكيد موقع العيادة الأنسب ووقت الحضور قبل التوجه للزيارة.</p><a href="https://maps.app.goo.gl/qFXEkf7uCqfQcto86" target="_blank" rel="noreferrer" className="map-link"><MapPin size={20} /><span><small>افتح الموقع على الخريطة</small><b>طنطا وزفتى — حسب بيانات الصفحة</b></span><ArrowLeft size={18} /></a></div>
            <div className="visit__details"><div><MapPin size={21} /><p><small>العنوان الظاهر</small><b>طنطا، شارع البحر الرئيسي مع طه الحكيم؛ ويوجد عنوان ظاهر بزفتى أمام مستشفى زفتى العام.</b></p></div><div><Phone size={21} /><p><small>واتساب/استقبال</small><a href="tel:01100171817">01100171817</a></p></div><div><Instagram size={21} /><p><small>إنستجرام</small><a href="https://www.instagram.com/hossam.mansour.35" target="_blank" rel="noreferrer">hossam.mansour.35</a></p></div><div className="visit__notice"><FileText size={18} /> يرجى تأكيد العنوان والموعد وأرقام التواصل من إدارة العيادة قبل الزيارة.</div></div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="shell footer__top"><div className="footer-brand"><img src={clinicMark} alt="رمز العيادة" /><div><b>د. حسام منصور أبوكل</b><span>عيادة جراحة العظام</span></div></div><div className="footer__links"><button onClick={() => scrollToSection("about")}>عن العيادة</button><button onClick={() => scrollToSection("services")}>الخدمات</button><button onClick={() => scrollToSection("booking")}>حجز موعد</button></div><a className="footer-phone" href="tel:01113244403"><Phone size={18} /> للطوارئ 01113244403</a></div>
        <div className="shell footer__bottom"><span>© 2026 عيادة الدكتور حسام منصور أبوكل</span><span>تصميم واجهة مهيأ للّغة العربية والهواتف</span></div>
      </footer>
    </div>
  );
}
