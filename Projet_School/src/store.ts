import { reactive } from 'vue';
import type { Toast, User } from '@/types';
import { seedData } from '@/data/seed';

const data = seedData();

const state = reactive({
  utilisateurs: data.utilisateurs as User[],
  toasts: [] as Toast[],
});

let toastSeq = 0;
export function toast(kind: Toast['kind'], message: string) {
  const id = ++toastSeq;
  state.toasts.push({ id, kind, message });
  setTimeout(() => {
    const i = state.toasts.findIndex((t) => t.id === id);
    if (i !== -1) state.toasts.splice(i, 1);
  }, 3600);
}
export const toastList = state.toasts;

export function login(email: string, password: string): User | null {
  const u = state.utilisateurs.find((x) => x.email === email.trim().toLowerCase());
  if (!u || u.password !== password) return null;
  return u;
}
