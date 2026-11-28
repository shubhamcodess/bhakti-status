// In-app notifications: small glass messages at the top of the screen.
export type ToastKind = 'info' | 'success' | 'error';
export interface Toast { id: number; kind: ToastKind; text: string }

export const toasts = $state<{ list: Toast[] }>({ list: [] });
let nextId = 1;

export function toast(kind: ToastKind, text: string, ms = 3200): void {
  const id = nextId++;
  toasts.list = [...toasts.list.slice(-2), { id, kind, text }];
  setTimeout(() => dismiss(id), ms);
}
export function dismiss(id: number): void { toasts.list = toasts.list.filter((t) => t.id !== id); }
