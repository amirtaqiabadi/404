'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/browser';

export type DemoUser = { id: number; name: string; mobile: string };

const TOKEN = 'lab-api-token';
const USER = 'lab-api-user';

export function readSession(): { token: string; user: DemoUser } | null {
  if (typeof window === 'undefined') return null;
  const token = sessionStorage.getItem(TOKEN);
  const raw = sessionStorage.getItem(USER);
  if (!token || !raw) return null;
  try {
    return { token, user: JSON.parse(raw) as DemoUser };
  } catch {
    return null;
  }
}

export function writeSession(token: string, user: DemoUser) {
  sessionStorage.setItem(TOKEN, token);
  sessionStorage.setItem(USER, JSON.stringify(user));
}

export function clearSession() {
  sessionStorage.removeItem(TOKEN);
  sessionStorage.removeItem(USER);
}

export function authHeaders(token: string, extra?: Record<string, string>) {
  return { Authorization: `Bearer ${token}`, ...extra };
}

export async function loginDemo(mobile: string, otp = '123456') {
  const res = await api('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobile, otp }),
  });
  const body = res.json as { token?: string; user?: DemoUser } | null;
  if (res.status === 200 && body?.token && body.user) {
    writeSession(body.token, body.user);
    return { res, session: { token: body.token, user: body.user } };
  }
  return { res, session: null };
}

export function useSession() {
  const [session, setSession] = useState<{ token: string; user: DemoUser } | null>(null);
  const refresh = () => setSession(readSession());
  useEffect(() => {
    refresh();
    const onSession = () => refresh();
    const onReset = () => {
      clearSession();
      setSession(null);
    };
    window.addEventListener('lab-reset', onReset);
    window.addEventListener('lab-session', onSession);
    return () => {
      window.removeEventListener('lab-reset', onReset);
      window.removeEventListener('lab-session', onSession);
    };
  }, []);
  return { session, refresh };
}

export function announceSession() {
  window.dispatchEvent(new Event('lab-session'));
}
