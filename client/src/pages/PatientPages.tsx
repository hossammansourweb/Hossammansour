import PublicLayout from "@/components/PublicLayout";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { CalendarClock, CircleAlert, Clock3, LogOut, MapPin, XCircle } from "lucide-react";
import { Link } from "wouter";

export { AccountSettingsPage as ProfilePage } from "@/components/AccountSettings";

export function PatientDashboard() {
  const { user, loading, logout } = useAuth({ redirectOnUnauthenticated: true, redirectPath: "/login" });
  const appts = trpc.clinic.patient.appointments.useQuery(undefined, { enabled: Boolean(user) });
  const cancel = trpc.clinic.patient.cancel.useMutation({ onSuccess: () => appts.refetch() });
  return <PublicLayout>
    <section className="page-hero compact"><div className="shell"><div className="section-label">حسابي</div><h1>مواعيدك،<br />كما تحتاجها.</h1><p>راجع الموعد القادم وسجل المواعيد، أو أرسل طلب إلغاء قبل بدء الموعد.</p></div></section>
    <section className="section-space"><div className="shell patient-layout"><aside><div className="patient-card"><b>{user?.name || "مرحبًا"}</b><span>{user?.email || "حساب المريض"}</span><Link href="/profile">إدارة الملف الشخصي</Link><Link href="/book-appointment">حجز موعد جديد</Link><button className="patient-card__logout" onClick={() => void logout()}><LogOut size={16} />تسجيل الخروج</button></div></aside><div>
      {loading || appts.isLoading ? <div className="platform-state">جارِ تحميل مواعيدك…</div> : appts.data?.length ? <div className="appointment-list">{appts.data.map(({ appointment, service, branch }) => <article key={appointment.id} className="appointment-card"><div className="appointment-status"><span className={`status ${appointment.status}`}>{translateStatus(appointment.status)}</span><b>{appointment.bookingCode}</b></div><h3>{service.name}</h3><div><CalendarClock size={17} />{appointment.startsAt.toLocaleDateString("ar-EG", { weekday: "long", month: "long", day: "numeric" })}<Clock3 size={17} />{appointment.startsAt.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}</div><div><MapPin size={17} />{branch.name} — {branch.address}</div>{["new", "confirmed"].includes(appointment.status) && appointment.startsAt > new Date() && <div className="appointment-actions"><Link className="outline-button" href={`/book-appointment?reschedule=${appointment.id}`}>طلب إعادة جدولة</Link><button className="text-danger" onClick={() => cancel.mutate({ id: appointment.id, reason: "طلب من حساب المريض" })}><XCircle size={16} />إلغاء الموعد</button></div>}</article>)}</div> : <div className="platform-empty"><CalendarClock /><b>لا توجد مواعيد في حسابك بعد.</b><span>ابدأ الحجز، ثم ستظهر تفاصيل الموعد هنا.</span><Link className="primary-button" href="/book-appointment">حجز موعد</Link></div>}
      {appts.error && <div className="form-error"><CircleAlert size={17} />{appts.error.message}</div>}
    </div></div></section>
  </PublicLayout>;
}

function translateStatus(status: string) { return ({ new: "جديد", confirmed: "مؤكد", completed: "مكتمل", cancelled: "ملغي", no_show: "لم يحضر" } as Record<string, string>)[status] || status; }
