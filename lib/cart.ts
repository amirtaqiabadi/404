import type { Database } from 'sql.js';
import type { AuthUser } from './auth';
import { all, get, lastId, num, run } from './db';
import { isInt, json } from './http';

export type CartLine = {
  id: number;
  product_id: number;
  name: string;
  qty: number;
  unit_price_toman: number;
  line_toman: number;
  note: string | null;
};

export function cartLines(db: Database, userId: number) {
  const cart = get(db, 'SELECT id FROM carts WHERE user_id = ?', [userId]);
  if (!cart) return { cart_id: null as number | null, items: [] as CartLine[] };
  const rows = all(
    db,
    `SELECT ci.id, ci.product_id, p.name, ci.qty, p.price_toman, ci.note
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     WHERE ci.cart_id = ?
     ORDER BY ci.id`,
    [cart.id],
  );
  return {
    cart_id: num(cart.id),
    items: rows.map((row) => ({
      id: num(row.id),
      product_id: num(row.product_id),
      name: String(row.name),
      qty: num(row.qty),
      unit_price_toman: num(row.price_toman),
      line_toman: num(row.qty) * num(row.price_toman),
      note: row.note === null ? null : String(row.note),
    })),
  };
}

export function ensureCart(db: Database, userId: number) {
  const existing = get(db, 'SELECT id FROM carts WHERE user_id = ?', [userId]);
  if (existing) return num(existing.id);
  run(db, 'INSERT INTO carts (user_id) VALUES (?)', [userId]);
  return lastId(db);
}

type Parsed =
  | { ok: true; productId: number; qty: number }
  | { ok: false; response: ReturnType<typeof json> };

export function parseProductQty(
  body: Record<string, unknown>,
  fields: { product?: boolean; qty?: boolean },
): Parsed {
  const needProduct = fields.product !== false;
  const needQty = fields.qty !== false;
  if (needProduct && !('product_id' in body)) {
    return { ok: false, response: json({ error: 'فیلد product_id لازم است.' }, 400) };
  }
  if (needQty && !('qty' in body)) {
    return { ok: false, response: json({ error: 'فیلد qty لازم است.' }, 400) };
  }
  if (needProduct && !isInt(body.product_id)) {
    return {
      ok: false,
      response: json({ error: 'product_id باید عدد صحیح باشد، نه رشته یا نوع دیگر.' }, 400),
    };
  }
  if (needQty && !isInt(body.qty)) {
    return {
      ok: false,
      response: json({ error: 'qty باید عدد صحیح باشد، نه رشته یا نوع دیگر.' }, 400),
    };
  }
  if (needQty && isInt(body.qty) && body.qty < 1) {
    return {
      ok: false,
      response: json(
        { error: 'تعداد باید دست‌کم ۱ باشد. شکل JSON درست است، ولی این مقدار برای سبد معنی ندارد.' },
        422,
      ),
    };
  }
  if (needProduct && isInt(body.product_id) && body.product_id < 1) {
    return { ok: false, response: json({ error: 'شناسهٔ کالا باید بزرگ‌تر از صفر باشد.' }, 422) };
  }
  return {
    ok: true,
    productId: needProduct && isInt(body.product_id) ? body.product_id : 0,
    qty: needQty && isInt(body.qty) ? body.qty : 0,
  };
}

export function addToCart(
  db: Database,
  user: AuthUser,
  productId: number,
  qty: number,
  note: string | null,
  ignoredBodyUserId: number | null = null,
) {
  const product = get(db, 'SELECT id, name, price_toman, stock FROM products WHERE id = ?', [
    productId,
  ]);
  if (!product) {
    return { status: 404 as const, body: { error: 'این کالا در فروشگاه نیست.' } };
  }
  const cartId = ensureCart(db, user.id);
  const existing = get(
    db,
    'SELECT id, qty FROM cart_items WHERE cart_id = ? AND product_id = ?',
    [cartId, productId],
  );
  let status = 201;
  let itemId: number;
  if (existing) {
    run(db, 'UPDATE cart_items SET qty = qty + ?, note = COALESCE(?, note) WHERE id = ?', [
      qty,
      note,
      existing.id,
    ]);
    status = 200;
    itemId = num(existing.id);
  } else {
    run(db, 'INSERT INTO cart_items (cart_id, product_id, qty, note) VALUES (?, ?, ?, ?)', [
      cartId,
      productId,
      qty,
      note,
    ]);
    itemId = lastId(db);
  }
  const line = cartLines(db, user.id).items.find((item) => item.id === itemId) ?? null;
  return {
    status,
    body: {
      item: line,
      cart: cartLines(db, user.id),
      applied_user_id: user.id,
      ignored_body_user_id: ignoredBodyUserId,
      created: status === 201,
    },
    itemId,
    cartId,
    productName: String(product.name),
  };
}

export function findCartItem(db: Database, itemId: number) {
  return get(
    db,
    `SELECT ci.id, ci.cart_id, ci.product_id, ci.qty, ci.note, c.user_id
     FROM cart_items ci
     JOIN carts c ON c.id = ci.cart_id
     WHERE ci.id = ?`,
    [itemId],
  );
}
