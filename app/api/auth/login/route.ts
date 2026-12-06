import { issueSession } from '@/lib/auth';
import { get, getDb, num } from '@/lib/db';
import { json, readJson } from '@/lib/http';
import { DEMO_OTP } from '@/lib/seed';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body.ok) return body.response;
  const { value } = body;
  if (!('mobile' in value) || !('otp' in value)) {
    return json({ error: 'فیلدهای mobile و otp هر دو لازم‌اند.' }, 400);
  }
  if (typeof value.mobile !== 'string' || typeof value.otp !== 'string') {
    return json({ error: 'mobile و otp باید رشته باشند.' }, 400);
  }
  if (!/^09\d{9}$/.test(value.mobile)) {
    return json({ error: 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.' }, 422);
  }
  if (!/^\d{6}$/.test(value.otp)) {
    return json({ error: 'رمز یک‌بارمصرف باید دقیقاً ۶ رقم باشد.' }, 422);
  }
  if (value.otp !== DEMO_OTP) {
    return json({ error: 'رمز یک‌بارمصرف نادرست است.' }, 401);
  }
  const db = await getDb();
  const user = get(db, 'SELECT id, name, mobile FROM users WHERE mobile = ?', [value.mobile]);
  if (!user) {
    return json({ error: 'این شماره در دادهٔ نمونه نیست.' }, 401);
  }
  const session = issueSession(db, num(user.id));
  return json({
    token: session.token,
    token_type: 'Bearer',
    expires_at: session.expires_at,
    user: { id: num(user.id), name: String(user.name), mobile: String(user.mobile) },
  });
}
