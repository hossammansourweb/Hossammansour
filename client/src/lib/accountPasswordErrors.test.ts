import { describe, expect, it } from "vitest";
import { readablePasswordError, readableProfileSaveError } from "./accountPasswordErrors";

describe("readablePasswordError", () => {
  it.each([
    ["auth/invalid-credential", "كلمة المرور الحالية غير صحيحة."],
    ["auth/wrong-password", "كلمة المرور الحالية غير صحيحة."],
    ["auth/weak-password", "اختر كلمة مرور أقوى لا تقل عن 8 أحرف."],
    ["auth/requires-recent-login", "لأمان حسابك، سجّل الدخول مجددًا ثم أعد المحاولة."],
    ["auth/too-many-requests", "تمت محاولات كثيرة. انتظر قليلًا ثم أعد المحاولة."],
  ])("maps %s to a safe Arabic message", (code, expected) => {
    expect(readablePasswordError({ code })).toBe(expected);
  });

  it("uses a neutral fallback for unknown failures", () => {
    expect(readablePasswordError(new Error("internal failure"))).toBe("تعذر تغيير كلمة المرور الآن. حاول مرة أخرى.");
  });
});

describe("readableProfileSaveError", () => {
  it.each([
    ["auth/requires-recent-login", "لأمان حسابك، سجّل الدخول مجددًا ثم أعد حفظ البيانات."],
    ["auth/network-request-failed", "تعذر الاتصال لحفظ بياناتك. تحقق من الإنترنت ثم أعد المحاولة."],
  ])("maps %s to a clear profile-save message", (code, expected) => {
    expect(readableProfileSaveError({ code })).toBe(expected);
  });

  it("does not expose unknown errors when a profile save fails", () => {
    expect(readableProfileSaveError(new Error("internal failure"))).toBe("تعذر حفظ بياناتك الشخصية الآن. لم تُطبّق التغييرات، حاول مرة أخرى.");
  });
});
