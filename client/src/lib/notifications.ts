import { toast } from "sonner";
import type { NotificationContent } from "./notificationMessages";

type ToastOptions = { id?: string };

function idFor(kind: string, title: string, fallback?: string) {
  return fallback ?? `clinic-${kind}-${title}`;
}

export const notify = {
  success(content: NotificationContent, options?: ToastOptions) {
    toast.success(content.title, { id: idFor("success", content.title, options?.id), description: content.description, duration: 4200 });
  },
  error(content: NotificationContent, options?: ToastOptions) {
    toast.error(content.title, { id: idFor("error", content.title, options?.id), description: content.description, duration: 5200 });
  },
  warning(content: NotificationContent, options?: ToastOptions) {
    toast.warning(content.title, { id: idFor("warning", content.title, options?.id), description: content.description, duration: 4600 });
  },
  info(content: NotificationContent, options?: ToastOptions) {
    toast.info(content.title, { id: idFor("info", content.title, options?.id), description: content.description, duration: 4200 });
  },
};
