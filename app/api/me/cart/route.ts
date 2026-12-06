import { authenticate } from '@/lib/auth';
import { cartLines } from '@/lib/cart';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: Request) {
  const db = await getDb();
  const auth = authenticate(req, db);
  if (!auth.ok) return auth.response;
  return Response.json(
    { user: auth.user, ...cartLines(db, auth.user.id) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
