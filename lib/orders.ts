import { createHash } from 'node:crypto';
import type { Database } from 'sql.js';
import { all, get, lastId, num, run } from './db';
import { json } from './http';

export function requestHash(productId: number, qty: number) {
  return createHash('sha256').update(`${productId}:${qty}`).digest('hex');
}

export function readOrder(db: Database, orderId: number) {
  const order = get(
    db,
    'SELECT id, user_id, status, total_toman, created_at FROM orders WHERE id = ?',
    [orderId],
  );
  if (!order) return null;
  const items = all(
    db,
    `SELECT oi.product_id, p.name, oi.qty, oi.unit_price_toman
     FROM order_items oi JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = ? ORDER BY oi.id`,
    [orderId],
  );
  return {
    id: num(order.id),
    user_id: num(order.user_id),
    status: String(order.status),
    total_toman: num(order.total_toman),
    created_at: String(order.created_at),
    items: items.map((item) => ({
      product_id: num(item.product_id),
      name: String(item.name),
      qty: num(item.qty),
      unit_price_toman: num(item.unit_price_toman),
    })),
  };
}

export function placeOrder(
  db: Database,
  userId: number,
  productId: number,
  qty: number,
  key: string,
) {
  const hash = requestHash(productId, qty);
  const prior = get(
    db,
    'SELECT request_hash, status_code, response_json FROM idempotency_keys WHERE user_id = ? AND key = ?',
    [userId, key],
  );
  if (prior) {
    if (String(prior.request_hash) !== hash) {
      return json(
        {
          error:
            'این Idempotency-Key قبلاً برای یک بدنهٔ دیگر استفاده شده است. برای خرید جدید کلید تازه بگذارید.',
        },
        409,
      );
    }
    const stored = JSON.parse(String(prior.response_json)) as Record<string, unknown>;
    return json({ ...stored, idempotent_replay: true }, num(prior.status_code));
  }

  const product = get(db, 'SELECT id, name, price_toman, stock FROM products WHERE id = ?', [
    productId,
  ]);
  if (!product) return json({ error: 'این کالا در فروشگاه نیست.' }, 404);

  db.run('BEGIN');
  try {
    const changed = run(
      db,
      'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?',
      [qty, productId, qty],
    );
    if (changed === 0) {
      db.run('ROLLBACK');
      const latest = get(db, 'SELECT stock FROM products WHERE id = ?', [productId]);
      return json(
        {
          error: 'موجودی کافی نیست. سفارش ثبت نشد و موجودی تغییر نکرد.',
          stock: latest ? num(latest.stock) : 0,
        },
        409,
      );
    }
    const unit = num(product.price_toman);
    const total = unit * qty;
    const createdAt = new Date().toISOString();
    run(
      db,
      'INSERT INTO orders (user_id, status, total_toman, created_at) VALUES (?, ?, ?, ?)',
      [userId, 'registered', total, createdAt],
    );
    const orderId = lastId(db);
    run(
      db,
      'INSERT INTO order_items (order_id, product_id, qty, unit_price_toman) VALUES (?, ?, ?, ?)',
      [orderId, productId, qty, unit],
    );
    db.run('COMMIT');
    const stockAfter = num(get(db, 'SELECT stock FROM products WHERE id = ?', [productId])?.stock);
    const payload = {
      order: readOrder(db, orderId),
      stock_after: stockAfter,
      idempotent_replay: false,
    };
    run(
      db,
      `INSERT INTO idempotency_keys (user_id, key, request_hash, status_code, response_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, key, hash, 201, JSON.stringify({ order: payload.order, stock_after: stockAfter }), createdAt],
    );
    return json(payload, 201);
  } catch (error) {
    try {
      db.run('ROLLBACK');
    } catch {
      /* already closed */
    }
    throw error;
  }
}

export function productOrders(db: Database, productId: number) {
  return all(
    db,
    `SELECT o.id, o.user_id, u.name AS user_name, o.status, oi.qty, o.total_toman, o.created_at
     FROM orders o
     JOIN order_items oi ON oi.order_id = o.id
     JOIN users u ON u.id = o.user_id
     WHERE oi.product_id = ?
     ORDER BY o.id`,
    [productId],
  ).map((row) => ({
    id: num(row.id),
    user_id: num(row.user_id),
    user_name: String(row.user_name),
    status: String(row.status),
    qty: num(row.qty),
    total_toman: num(row.total_toman),
    created_at: String(row.created_at),
  }));
}
