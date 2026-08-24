export function readablePasswordError(error: unknown) {
  const code = typeof error === "object" && error && "code" in error ? String((error as { code?: unknown }).code) : "";
  if (code.includes("wrong-password") || code.includes("invalid-credential")) return "كلمة المرور الحالية غير صحيحة.";
  if (code.includes("weak-password")) return "اختر كلمة مرور أقوى لا تقل عن 8 أحرف.";
  if (code.includes("requires-recent-login")) return "لأمان حسابك، سجّل الدخول مجددًا ثم أعد المحاولة.";
  if (code.includes("too-many-requests")) return "تمت محاولات كثيرة. انتظر قليلًا ثم أعد المحاولة.";
  return "تعذر تغيير كلمة المرور الآن. حاول مرة أخرى.";
}

export function readableProfileSaveError(error: unknown) {
  const code = typeof error === "object" && error && "code" in error ? String((error as { code?: unknown }).code) : "";
  if (code.includes("requires-recent-login")) return "لأمان حسابك، سجّل الدخول مجددًا ثم أعد حفظ البيانات.";
  if (code.includes("network-request-failed")) return "تعذر الاتصال لحفظ بياناتك. تحقق من الإنترنت ثم أعد المحاولة.";
  return "تعذر حفظ بياناتك الشخصية الآن. لم تُطبّق التغييرات، حاول مرة أخرى.";
}
