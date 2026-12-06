import { resetDb } from '@/lib/db';
import { json } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST() {
  await resetDb();
  return json({ ok: true, message: 'دادهٔ نمونه از نو ساخته شد.' });
}
