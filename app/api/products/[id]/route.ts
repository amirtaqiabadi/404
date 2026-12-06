import { get, getDb, num } from '@/lib/db';
import { json, parseId } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const id = parseId((await context.params).id);
  if (id === null) return json({ error: 'شناسهٔ کالا باید عدد صحیح باشد.' }, 400);
  const db = await getDb();
  const row = get(db, 'SELECT id, name, price_toman, stock, sku FROM products WHERE id = ?', [id]);
  if (!row) return json({ error: 'کالایی با این شناسه نیست.' }, 404);
  return json({
    id: num(row.id),
    name: String(row.name),
    price_toman: num(row.price_toman),
    stock: num(row.stock),
    sku: String(row.sku),
  });
}
