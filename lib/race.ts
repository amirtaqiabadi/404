import type { Database } from 'sql.js';
import { all, get, lastId, num, run } from './db';
import { productOrders } from './orders';
import { RACE_PRODUCT_ID } from './seed';

export function prepareLastNotebook(db: Database) {
  const orderIds = all(
    db,
    'SELECT DISTINCT order_id AS id FROM order_items WHERE product_id = ?',
    [RACE_PRODUCT_ID],
  );
  run(db, 'DELETE FROM order_items WHERE product_id = ?', [RACE_PRODUCT_ID]);
  for (const row of orderIds) {
    const left = get(db, 'SELECT COUNT(*) AS n FROM order_items WHERE order_id = ?', [row.id]);
    if (num(left?.n) === 0) run(db, 'DELETE FROM orders WHERE id = ?', [row.id]);
  }
  run(db, 'DELETE FROM idempotency_keys');
  run(db, 'UPDATE products SET stock = 1 WHERE id = ?', [RACE_PRODUCT_ID]);
  const product = get(db, 'SELECT id, name, price_toman, stock FROM products WHERE id = ?', [
    RACE_PRODUCT_ID,
  ]);
  return {
    product: {
      id: RACE_PRODUCT_ID,
      name: String(product?.name ?? ''),
      price_toman: num(product?.price_toman),
      stock: num(product?.stock),
    },
    orders: productOrders(db, RACE_PRODUCT_ID),
    note: 'موجودی این دفتر ۱ شد. سفارش‌های قبلی همین کالا و همهٔ کلیدهای Idempotency-Key پاک شدند.',
  };
}

function stockOf(db: Database) {
  return num(get(db, 'SELECT stock FROM products WHERE id = ?', [RACE_PRODUCT_ID])?.stock);
}

function writeOrder(db: Database, userId: number) {
  const product = get(db, 'SELECT price_toman FROM products WHERE id = ?', [RACE_PRODUCT_ID]);
  const unit = num(product?.price_toman);
  const createdAt = new Date().toISOString();
  run(
    db,
    'INSERT INTO orders (user_id, status, total_toman, created_at) VALUES (?, ?, ?, ?)',
    [userId, 'registered', unit, createdAt],
  );
  const orderId = lastId(db);
  run(
    db,
    'INSERT INTO order_items (order_id, product_id, qty, unit_price_toman) VALUES (?, ?, 1, ?)',
    [orderId, RACE_PRODUCT_ID, unit],
  );
  run(db, 'UPDATE products SET stock = stock - 1 WHERE id = ?', [RACE_PRODUCT_ID]);
  return orderId;
}

export function runUnsafeRace(db: Database) {
  const prepared = prepareLastNotebook(db);
  const saraRead = stockOf(db);
  const rezaRead = stockOf(db);
  const saraOrder = writeOrder(db, 1);
  const rezaOrder = writeOrder(db, 2);
  return {
    mode: 'unsafe' as const,
    prepared_stock: prepared.product.stock,
    steps: [
      { actor: 'سارا', action: 'موجودی را خواند و تصمیم به خرید گرفت', stock_seen: saraRead },
      { actor: 'رضا', action: 'همان موجودی قدیمی را خواند و او هم تصمیم به خرید گرفت', stock_seen: rezaRead },
      { actor: 'سارا', action: 'بدون شرط، موجودی را یکی کم کرد و سفارش ساخت', order_id: saraOrder },
      { actor: 'رضا', action: 'با تصمیم کهنه، باز هم موجودی را یکی کم کرد و سفارش ساخت', order_id: rezaOrder },
    ],
    stock_after: stockOf(db),
    orders: productOrders(db, RACE_PRODUCT_ID),
    warning: 'هر دو سفارش ثبت شد و موجودی منفی شد، چون تصمیم روی خواندنِ کهنه بود نه روی یک UPDATE شرطی.',
  };
}

function safeBuy(db: Database, userId: number, actor: string) {
  const seen = stockOf(db);
  db.run('BEGIN');
  try {
    const changed = run(
      db,
      'UPDATE products SET stock = stock - 1 WHERE id = ? AND stock >= 1',
      [RACE_PRODUCT_ID],
    );
    if (changed === 0) {
      db.run('ROLLBACK');
      return {
        actor,
        ok: false,
        status: 409,
        stock_seen_before_statement: seen,
        stock_after: stockOf(db),
        order_id: null as number | null,
      };
    }
    const product = get(db, 'SELECT price_toman FROM products WHERE id = ?', [RACE_PRODUCT_ID]);
    const unit = num(product?.price_toman);
    const createdAt = new Date().toISOString();
    run(
      db,
      'INSERT INTO orders (user_id, status, total_toman, created_at) VALUES (?, ?, ?, ?)',
      [userId, 'registered', unit, createdAt],
    );
    const orderId = lastId(db);
    run(
      db,
      'INSERT INTO order_items (order_id, product_id, qty, unit_price_toman) VALUES (?, ?, 1, ?)',
      [orderId, RACE_PRODUCT_ID, unit],
    );
    db.run('COMMIT');
    return {
      actor,
      ok: true,
      status: 201,
      stock_seen_before_statement: seen,
      stock_after: stockOf(db),
      order_id: orderId,
    };
  } catch (error) {
    try {
      db.run('ROLLBACK');
    } catch {
      /* closed */
    }
    throw error;
  }
}

export function runSafeRace(db: Database) {
  const prepared = prepareLastNotebook(db);
  const sara = safeBuy(db, 1, 'سارا');
  const reza = safeBuy(db, 2, 'رضا');
  return {
    mode: 'safe' as const,
    prepared_stock: prepared.product.stock,
    buyers: [sara, reza],
    stock_after: stockOf(db),
    orders: productOrders(db, RACE_PRODUCT_ID),
    warning:
      'خرید دوم وضعیت ۴۰۹ می‌گیرد. UPDATE فقط وقتی موجودی کافی باشد ردیف را عوض می‌کند وگرنه هیچ سفارشی برای خریدار دوم ساخته نمی‌شود.',
  };
}
