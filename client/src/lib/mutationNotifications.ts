import { failureNotificationForMutation, successNotificationForMutation } from "./notificationMessages";
import { notify } from "./notifications";

type MutationEvent = {
  type: string;
  action?: { type: string };
  mutation?: {
    mutationId: number;
    options: { mutationKey?: readonly unknown[] };
  };
};

export function notifyForMutationEvent(event: MutationEvent) {
  if (event.type !== "updated" || !event.action || !event.mutation) return;
  if (event.action.type === "error") {
    notify.error(failureNotificationForMutation(event.mutation.options.mutationKey), { id: `mutation-error-${event.mutation.mutationId}` });
  }
  if (event.action.type === "success") {
    notify.success(successNotificationForMutation(event.mutation.options.mutationKey), { id: `mutation-success-${event.mutation.mutationId}` });
  }
}
