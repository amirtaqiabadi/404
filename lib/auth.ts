import { randomBytes } from 'node:crypto';
import type { Database } from 'sql.js';
import { get, run } from './db';
import { json } from './http';

export type AuthUser = { id: number; name: string; mobile: string };

export function authenticate(
  req: Request,
  db: Database,
): { ok: true; user: AuthUser; token: string } | { ok: false; response: ReturnType<typeof json> } {
  const header = req.headers.get('authorization');
  if (!header) {
    return {
      ok: false,
      response: json(
        { error: 'هویت مشخص نیست. هدر Authorization با مقدار Bearer و توکن لازم است.' },
        401,
      ),
    };
  }
  const match = header.match(/^Bearer\s+(\S+)$/i);
  if (!match) {
    return {
      ok: false,
      response: json({ error: 'شکل هدر باید Bearer و بعد یک توکن باشد.' }, 401),
    };
  }
  const token = match[1];
  const session = get(db, 'SELECT user_id, expires_at FROM sessions WHERE token = ?', [token]);
  if (!session) {
    return { ok: false, response: json({ error: 'توکن شناخته نشد.' }, 401) };
  }
  if (new Date(String(session.expires_at)).getTime() <= Date.now()) {
    return { ok: false, response: json({ error: 'توکن منقضی شده است.' }, 401) };
  }
  const user = get(db, 'SELECT id, name, mobile FROM users WHERE id = ?', [session.user_id]);
  if (!user) {
    return { ok: false, response: json({ error: 'کاربر این توکن پیدا نشد.' }, 401) };
  }
  return {
    ok: true,
    token,
    user: { id: Number(user.id), name: String(user.name), mobile: String(user.mobile) },
  };
}

export function issueSession(db: Database, userId: number) {
  const token = randomBytes(16).toString('hex');
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  run(db, 'INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)', [
    token,
    userId,
    expires,
  ]);
  return { token, expires_at: expires };
}
