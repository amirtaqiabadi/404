import { findProduct, toRenamed } from '@/lib/catalog';
import { getDb } from '@/lib/db';
import { json, parseId } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  const id = parseId((await context.params).id);
  if (id === null) return json({ error: 'شناسه باید عدد صحیح باشد.' }, 400);
  const db = await getDb();
  const product = findProduct(db, id);
  if (!product) return json({ error: 'کالایی با این شناسه نیست.' }, 404);
  return json({
    note: 'این پاسخ عمداً فیلد name را برنمی‌گرداند تا کلاینت قدیمی دیده شود.',
    product: toRenamed(product),
  });
}
