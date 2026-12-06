import { authenticate } from '@/lib/auth';
import { addToCart, parseProductQty } from '@/lib/cart';
import { getDb } from '@/lib/db';
import { json, readJson } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body.ok) return body.response;
  if (!('note' in body.value)) {
    return json(
      { error: 'نسخهٔ ۲ فیلد note را اجباری کرده است. کلاینت قدیمی که این فیلد را نمی‌فرستد رد می‌شود.' },
      400,
    );
  }
  if (typeof body.value.note !== 'string') {
    return json({ error: 'note باید رشته باشد.' }, 400);
  }
  const note = body.value.note.trim();
  if (!note || note.length > 80) {
    return json({ error: 'یادداشت باید بین ۱ تا ۸۰ نویسه باشد.' }, 422);
  }
  const parsed = parseProductQty(body.value, { product: true, qty: true });
  if (!parsed.ok) return parsed.response;
  const db = await getDb();
  const auth = authenticate(req, db);
  if (!auth.ok) return auth.response;
  const result = addToCart(db, auth.user, parsed.productId, parsed.qty, note, null);
  return json({ version: 'v2', ...result.body }, result.status);
}
