import { authenticate } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { isInt, json, readJson } from '@/lib/http';
import { placeOrder } from '@/lib/orders';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body.ok) return body.response;
  const key = (req.headers.get('idempotency-key') ?? '').trim();
  if (!key) {
    return json(
      { error: 'هدر Idempotency-Key لازم است تا تکرار درخواست، سفارش دوم نسازد.' },
      400,
    );
  }
  if (key.length > 80) return json({ error: 'Idempotency-Key بیش از حد بلند است.' }, 400);
  if (!isInt(body.value.product_id) || !isInt(body.value.qty)) {
    return json({ error: 'product_id و qty باید عدد صحیح باشند.' }, 400);
  }
  if (body.value.qty < 1) {
    return json({ error: 'تعداد سفارش باید دست‌کم ۱ باشد.' }, 422);
  }
  const db = await getDb();
  const auth = authenticate(req, db);
  if (!auth.ok) return auth.response;
  return placeOrder(db, auth.user.id, body.value.product_id, body.value.qty, key);
}
