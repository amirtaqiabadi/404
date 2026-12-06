import { authenticate } from '@/lib/auth';
import { all, get, getDb, lastId, num, run } from '@/lib/db';
import { isInt, json, readJson } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function mapRow(row: Record<string, string | number | null | Uint8Array>) {
  return {
    id: num(row.id),
    user_id: num(row.user_id),
    product_id: num(row.product_id),
    product_name: String(row.product_name),
    priority: num(row.priority),
    deleted_at: row.deleted_at === null ? null : String(row.deleted_at),
  };
}

const select = `SELECT f.id, f.user_id, f.product_id, p.name AS product_name, f.priority, f.deleted_at
  FROM favorites f JOIN products p ON p.id = f.product_id`;

export async function GET(req: Request) {
  const db = await getDb();
  const auth = authenticate(req, db);
  if (!auth.ok) return auth.response;
  const includeDeleted = new URL(req.url).searchParams.get('include_deleted') === '1';
  const rows = all(
    db,
    `${select} WHERE f.user_id = ? ${includeDeleted ? '' : 'AND f.deleted_at IS NULL'} ORDER BY f.priority, f.id`,
    [auth.user.id],
  );
  return json({ data: rows.map(mapRow), include_deleted: includeDeleted });
}

export async function PUT(req: Request) {
  const body = await readJson(req);
  if (!body.ok) return body.response;
  if (!('product_id' in body.value) || !('priority' in body.value)) {
    return json({ error: 'فیلدهای product_id و priority لازم‌اند.' }, 400);
  }
  if (!isInt(body.value.product_id) || !isInt(body.value.priority)) {
    return json({ error: 'product_id و priority باید عدد صحیح باشند.' }, 400);
  }
  if (body.value.priority < 1 || body.value.priority > 5) {
    return json({ error: 'اولویت باید عددی از ۱ تا ۵ باشد.' }, 422);
  }
  const db = await getDb();
  const auth = authenticate(req, db);
  if (!auth.ok) return auth.response;
  const product = get(db, 'SELECT id FROM products WHERE id = ?', [body.value.product_id]);
  if (!product) return json({ error: 'این کالا در فروشگاه نیست.' }, 404);

  const existing = get(
    db,
    'SELECT id FROM favorites WHERE user_id = ? AND product_id = ?',
    [auth.user.id, body.value.product_id],
  );
  run(
    db,
    `INSERT INTO favorites (user_id, product_id, priority, deleted_at)
     VALUES (?, ?, ?, NULL)
     ON CONFLICT(user_id, product_id) DO UPDATE SET
       priority = excluded.priority,
       deleted_at = NULL`,
    [auth.user.id, body.value.product_id, body.value.priority],
  );
  const id = existing ? num(existing.id) : lastId(db);
  const row = get(db, `${select} WHERE f.id = ?`, [id]);
  return json(
    {
      upsert: existing ? 'updated' : 'created',
      row: row ? mapRow(row) : null,
      constraint: 'UNIQUE (user_id, product_id)',
    },
    existing ? 200 : 201,
  );
}
