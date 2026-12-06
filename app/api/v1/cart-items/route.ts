import { authenticate } from '@/lib/auth';
import { addToCart, parseProductQty } from '@/lib/cart';
import { getDb } from '@/lib/db';
import { json, readJson } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body.ok) return body.response;
  const parsed = parseProductQty(body.value, { product: true, qty: true });
  if (!parsed.ok) return parsed.response;
  const db = await getDb();
  const auth = authenticate(req, db);
  if (!auth.ok) return auth.response;
  const result = addToCart(db, auth.user, parsed.productId, parsed.qty, null, null);
  return json({ version: 'v1', ...result.body }, result.status);
}
