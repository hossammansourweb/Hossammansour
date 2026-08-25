import { firebaseAuth, googleClientId } from "@/lib/firebaseClient";
import { GoogleAuthProvider, signInWithCredential } from "firebase/auth";
import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";
import { notify } from "@/lib/notifications";

type GoogleCredentialResponse = { credential?: string };
type GoogleAccounts = {
  id: {
    initialize: (config: { client_id: string; callback: (response: GoogleCredentialResponse) => void; auto_select?: boolean; cancel_on_tap_outside?: boolean; context?: "signin" | "signup" | "use" }) => void;
    renderButton: (element: HTMLElement, options: { theme: "outline"; size: "large"; width?: number; text: "signin_with"; shape: "rectangular" }) => void;
    prompt: (callback?: (notification: { isNotDisplayed: () => boolean; isSkippedMoment: () => boolean }) => void) => void;
    cancel: () => void;
  };
};

type GoogleIdentityWindow = Window & { google?: { accounts: GoogleAccounts } };

function googleIdentity() {
  return (window as unknown as GoogleIdentityWindow).google;
}

let gisLoader: Promise<void> | null = null;

function loadGoogleIdentityServices() {
  if (googleIdentity()?.accounts.id) return Promise.resolve();
  if (gisLoader) return gisLoader;
  gisLoader = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("تعذر تحميل خدمة Google."));
    document.head.appendChild(script);
  });
  return gisLoader;
}

export function GoogleSignIn({ showOneTap = true, onSignedIn }: { showOneTap?: boolean; onSignedIn?: () => void }) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);
  const [message, setMessage] = useState<string | null>(null);
  const utils = trpc.useUtils();
  const signIn = trpc.auth.signInWithGoogle.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      onSignedIn?.();
    },
  });

  useEffect(() => {
    let active = true;
    if (!googleClientId) {
      setMessage("إعداد تسجيل Google غير مكتمل.");
      return;
    }

    const completeGoogleSignIn = async (response: GoogleCredentialResponse) => {
      if (!response.credential || !active) {
        setMessage("لم يصل رمز تسجيل Google. حاول مرة أخرى.");
        notify.warning({ title: "لم يكتمل تسجيل Google", description: "لم يصل رمز الدخول. حاول مرة أخرى من زر Google." });
        return;
      }
      setMessage(null);
      try {
        const credential = GoogleAuthProvider.credential(response.credential);
        const result = await signInWithCredential(firebaseAuth, credential);
        const firebaseIdToken = await result.user.getIdToken(true);
        await signIn.mutateAsync({ idToken: firebaseIdToken });
      } catch (error) {
        console.warn("[GoogleAuth] Client sign-in failed", error);
        setMessage("تعذر إكمال تسجيل الدخول عبر Google. يرجى المحاولة مجددًا.");
        notify.error({ title: "تعذر تسجيل الدخول عبر Google", description: "لم يتم فتح جلسة جديدة. حاول مرة أخرى." });
      }
    };

    void loadGoogleIdentityServices().then(() => {
      const google = googleIdentity();
      if (!active || !google?.accounts.id || initialized.current) return;
      initialized.current = true;
      google.accounts.id.initialize({
        client_id: googleClientId,
        callback: response => void completeGoogleSignIn(response),
        auto_select: false,
        cancel_on_tap_outside: true,
        context: "signin",
      });
      if (buttonRef.current) {
        google.accounts.id.renderButton(buttonRef.current, { theme: "outline", size: "large", width: buttonRef.current.clientWidth || 320, text: "signin_with", shape: "rectangular" });
      }
      if (showOneTap) {
        google.accounts.id.prompt(notification => {
          if (notification.isNotDisplayed() || notification.isSkippedMoment()) return;
        });
      }
    }).catch(() => {
      setMessage("تعذر تحميل خدمة Google. تحقق من اتصال الإنترنت ثم أعد المحاولة.");
      notify.error({ title: "تعذر تحميل خدمة Google", description: "تحقق من اتصال الإنترنت ثم أعد المحاولة." });
    });

    return () => {
      active = false;
      if (showOneTap) googleIdentity()?.accounts.id.cancel();
    };
  }, [showOneTap]);

  return <div className="google-signin" aria-live="polite">
    <div ref={buttonRef} className="google-signin__button" aria-label="تسجيل الدخول باستخدام Google" />
    {signIn.isPending && <p className="google-signin__status"><Loader2 size={16} /> جارِ تأمين جلسة الدخول…</p>}
    {(message || signIn.error) && <p className="google-signin__error">{message ?? "تعذر إكمال تسجيل الدخول عبر Google."}</p>}
  </div>;
}
