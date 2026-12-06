import { authenticate } from '@/lib/auth';
import { get, getDb, num, run } from '@/lib/db';
import { json, parseId } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(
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
    `SELECT f.id, f.user_id, f.product_id, p.name AS product_name, f.priority, f.deleted_at
     FROM favorites f JOIN products p ON p.id = f.product_id
     WHERE f.user_id = ? AND f.product_id = ?`,
    [auth.user.id, productId],
  );
  if (!existing) return json({ error: 'ردیفی برای برگرداندن نیست. حذف سخت ردیف را پاک می‌کند؛ این‌جا حذف نرم بوده است.' }, 404);
  run(db, 'UPDATE favorites SET deleted_at = NULL WHERE user_id = ? AND product_id = ?', [
    auth.user.id,
    productId,
  ]);
  return json({
    restored: true,
    row: {
      id: num(existing.id),
      user_id: num(existing.user_id),
      product_id: num(existing.product_id),
      product_name: String(existing.product_name),
      priority: num(existing.priority),
      deleted_at: null,
    },
  });
}
