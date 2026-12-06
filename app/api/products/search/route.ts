import { all, getDb, num } from '@/lib/db';
import { isInt, json, readJson } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const sorts: Record<string, string> = {
  price_asc: 'price_toman ASC, id ASC',
  price_desc: 'price_toman DESC, id ASC',
  name: 'name ASC, id ASC',
};

export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body.ok) return body.response;
  const { value } = body;

  const where = ['1 = 1'];
  const params: (string | number)[] = [];

  if ('q' in value && value.q !== undefined) {
    if (typeof value.q !== 'string') {
      return json({ error: 'q باید رشته باشد.' }, 400);
    }
    const q = value.q.trim();
    if (q) {
      where.push(`name LIKE '%' || ? || '%' ESCAPE '\\'`);
      params.push(q.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_'));
    }
  }
  if ('max_price_toman' in value && value.max_price_toman !== undefined) {
    if (!isInt(value.max_price_toman) || value.max_price_toman < 0) {
      return json({ error: 'max_price_toman باید عدد صحیح صفر یا بیشتر باشد.' }, 422);
    }
    where.push('price_toman <= ?');
    params.push(value.max_price_toman);
  }
  if ('min_stock' in value && value.min_stock !== undefined) {
    if (!isInt(value.min_stock) || value.min_stock < 0) {
      return json({ error: 'min_stock باید عدد صحیح صفر یا بیشتر باشد.' }, 422);
    }
    where.push('stock >= ?');
    params.push(value.min_stock);
  }
  if ('exclude_ids' in value && value.exclude_ids !== undefined) {
    if (!Array.isArray(value.exclude_ids) || !value.exclude_ids.every((id) => isInt(id))) {
      return json({ error: 'exclude_ids باید آرایه‌ای از عدد صحیح باشد.' }, 400);
    }
    if (value.exclude_ids.length) {
      where.push(`id NOT IN (${value.exclude_ids.map(() => '?').join(', ')})`);
      params.push(...value.exclude_ids);
    }
  }

  const sortKey = value.sort === undefined ? 'price_asc' : value.sort;
  if (typeof sortKey !== 'string' || !sorts[sortKey]) {
    return json({ error: 'sort باید یکی از price_asc، price_desc یا name باشد.' }, 422);
  }

  const db = await getDb();
  const rows = all(
    db,
    `SELECT id, name, price_toman, stock, sku FROM products
     WHERE ${where.join(' AND ')}
     ORDER BY ${sorts[sortKey]}`,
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
    applied: {
      q: typeof value.q === 'string' ? value.q : '',
      max_price_toman: value.max_price_toman ?? null,
      min_stock: value.min_stock ?? null,
      exclude_ids: value.exclude_ids ?? [],
      sort: sortKey,
    },
  });
}
