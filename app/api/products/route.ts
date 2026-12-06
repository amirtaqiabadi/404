import { all, getDb, num } from '@/lib/db';
import { json } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim();
  const db = await getDb();
  const params: (string | number)[] = [];
  let where = '';
  if (q) {
    where = `WHERE name LIKE '%' || ? || '%' ESCAPE '\\'`;
    params.push(q.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_'));
  }
  const rows = all(
    db,
    `SELECT id, name, price_toman, stock, sku FROM products ${where} ORDER BY id`,
    params,
  );
  return json({
    data: rows.map((row) => ({
      id: num(row.id),
      name: String(row.name),
      price_toman: num(row.price_toman),
      stock: num(row.stock),
      sku: String(row.sku),
    })),
    q,
  });
}
