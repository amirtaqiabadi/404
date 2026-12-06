import { authenticate } from '@/lib/auth';
import { get, getDb, num, run } from '@/lib/db';
import { json, parseId } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const select = `SELECT f.id, f.user_id, f.product_id, p.name AS product_name, f.priority, f.deleted_at
  FROM favorites f JOIN products p ON p.id = f.product_id`;

export async function DELETE(
  req: Request,
  context: { params: Promise<{ productId: string }> },
) {
  const productId = parseId((await context.params).productId);
  if (productId === null) return json({ error: 'شناسهٔ کالا باید عدد صحیح باشد.' }, 400);
  const db = await getDb();
  const auth = authenticate(req, db);
  if (!auth.ok) return auth.response;
  const existing = get(
    db,
    `${select} WHERE f.user_id = ? AND f.product_id = ?`,
    [auth.user.id, productId],
  );
  if (!existing) return json({ error: 'علاقه‌مندی‌ای برای این کالا نیست.' }, 404);
  if (existing.deleted_at === null) {
    run(
      db,
      `UPDATE favorites SET deleted_at = ? WHERE user_id = ? AND product_id = ?`,
      [new Date().toISOString(), auth.user.id, productId],
    );
  }
  const row = get(db, `${select} WHERE f.user_id = ? AND f.product_id = ?`, [
    auth.user.id,
    productId,
  ]);
  return json({
    soft_deleted: true,
    row: row
      ? {
          id: num(row.id),
          user_id: num(row.user_id),
          product_id: num(row.product_id),
          product_name: String(row.product_name),
          priority: num(row.priority),
          deleted_at: row.deleted_at === null ? null : String(row.deleted_at),
        }
      : null,
    active_list_rule: 'deleted_at IS NULL',
  });
}
