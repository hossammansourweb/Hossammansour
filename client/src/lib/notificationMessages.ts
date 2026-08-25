export type NotificationContent = {
  title: string;
  description: string;
};

const successMessages: Array<{ match: string; content: NotificationContent }> = [
  { match: "auth.signInWithGoogle", content: { title: "تم تسجيل الدخول بنجاح", description: "أهلًا بك، يمكنك الآن متابعة مواعيدك بأمان." } },
  { match: "auth.signInWithEmailPassword", content: { title: "تم تسجيل الدخول بنجاح", description: "أهلًا بك، يمكنك الآن متابعة مواعيدك بأمان." } },
  { match: "auth.logout", content: { title: "تم تسجيل الخروج", description: "تم إنهاء الجلسة على هذا الجهاز بأمان." } },
  { match: "patient.book", content: { title: "تم إرسال طلب الحجز", description: "تم حفظ الموعد في حسابك ويمكنك مراجعته في أي وقت." } },
  { match: "patient.reschedule", content: { title: "تم إرسال تعديل الموعد", description: "تم حفظ التعديل في حسابك." } },
  { match: "patient.updateProfile", content: { title: "تم حفظ بياناتك", description: "تم تحديث بياناتك الشخصية بنجاح." } },
  { match: "delete", content: { title: "تم حذف البيانات", description: "تم تنفيذ الحذف بنجاح." } },
  { match: "save", content: { title: "تم حفظ التغييرات", description: "تمت العملية بنجاح." } },
  { match: "update", content: { title: "تم تحديث البيانات", description: "تمت العملية بنجاح." } },
];

export function mutationPath(mutationKey?: readonly unknown[]) {
  return (mutationKey ?? []).map(String).join(".");
}

export function successNotificationForMutation(mutationKey?: readonly unknown[]): NotificationContent {
  const path = mutationPath(mutationKey);
  return successMessages.find(item => path.includes(item.match))?.content ?? {
    title: "تمت العملية بنجاح",
    description: "تم حفظ التغييرات المطلوبة.",
  };
}

export function failureNotificationForMutation(mutationKey?: readonly unknown[]): NotificationContent {
  const path = mutationPath(mutationKey);
  if (path.includes("patient.book")) return { title: "تعذر إرسال الحجز", description: "لم يُسجل أي موعد. تحقق من البيانات ثم حاول مرة أخرى." };
  if (path.includes("patient.reschedule")) return { title: "تعذر تعديل الموعد", description: "لم تُطبّق أي تغييرات على موعدك. حاول مرة أخرى." };
  if (path.includes("auth.")) return { title: "تعذر تأمين الجلسة", description: "تحقق من بيانات الدخول ثم أعد المحاولة." };
  if (path.includes("delete")) return { title: "تعذر حذف البيانات", description: "لم يتم الحذف. حاول مرة أخرى." };
  return { title: "تعذر إتمام العملية", description: "لم تُطبّق التغييرات. حاول مرة أخرى." };
}
