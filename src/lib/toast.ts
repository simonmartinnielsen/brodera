// Fire-and-forget notifications, shown by <toast-host> in the app shell.
export interface ToastOptions {
  message: string;
  action?: { label: string; run: () => void | Promise<void> };
  durationMs?: number;
}

export const TOAST_EVENT = 'app-toast';

export function showToast(options: ToastOptions) {
  window.dispatchEvent(new CustomEvent<ToastOptions>(TOAST_EVENT, { detail: options }));
}
