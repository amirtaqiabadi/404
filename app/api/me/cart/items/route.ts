import { authenticate } from '@/lib/auth';
import { addToCart, parseProductQty } from '@/lib/cart';
import { getDb, tableSnapshot } from '@/lib/db';
import { isInt, json, readJson } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  const explain = req.headers.get('x-explain') === '1';
  const body = await readJson(req);
  if (!body.ok) return body.response;
  const db = await getDb();
  const auth = authenticate(req, db);
  if (!auth.ok) return auth.response;

  const parsed = parseProductQty(body.value, { product: true, qty: true });
  if (!parsed.ok) return parsed.response;

  const ignored =
    'user_id' in body.value && isInt(body.value.user_id) ? body.value.user_id : null;
  const before = explain ? tableSnapshot(db, 'cart_items') : null;
  const result = addToCart(db, auth.user, parsed.productId, parsed.qty, null, ignored);
  if (!explain || !('item' in result.body)) return json(result.body, result.status);

  const after = tableSnapshot(db, 'cart_items');
  return json(
    {
      ...result.body,
      trace: [
        {
          stage: 'درخواست فرانت‌اند',
          input: { product_id: parsed.productId, qty: parsed.qty, body_user_id: ignored },
          output: {
            method: 'POST',
            path: '/api/me/cart/items',
            headers: {
              Authorization: 'Bearer <توکن سارا>',
              'Content-Type': 'application/json',
            },
          },
        },
        {
          stage: 'احراز هویت و کنترل دسترسی',
          input: { authorization: 'Bearer <توکن>' },
          output: {
            user_id: auth.user.id,
            name: auth.user.name,
            note: 'هویت از توکن خوانده شد، نه از user_id داخل بدنه.',
          },
        },
        {
          stage: 'اعتبارسنجی ورودی',
          input: { product_id: parsed.productId, qty: parsed.qty },
          output: { accepted: true },
        },
        {
          stage: 'منطق بک‌اند',
          input: { user_id: auth.user.id, product_id: parsed.productId, qty: parsed.qty },
          output: {
            decision: result.status === 201 ? 'ردیف تازه در سبد' : 'افزایش تعداد همان ردیف',
            cart_id: result.cartId,
          },
        },
        {
          stage: 'تغییر پایگاه داده',
          input: { table: 'cart_items' },
          output: { before, after },
        },
        {
          stage: 'پاسخ به رابط',
          input: { status: result.status },
          output: { item: result.body.item, created: result.body.created },
        },
      ],
    },
    result.status,
  );
}
