import { authenticate } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { json } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: Request) {
  const db = await getDb();
  const auth = authenticate(req, db);
  if (!auth.ok) return auth.response;
  return json({ user: auth.user });
}
