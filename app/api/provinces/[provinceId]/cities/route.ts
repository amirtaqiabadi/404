import { all, get, getDb, num } from '@/lib/db';
import { json, parseId } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function sqlString(value: string) {
  return `'${value.replace(/'/g, "''")}'`;
}

function likeLiteral(q: string) {
  const escaped = q.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
  return sqlString(`%${escaped}%`);
}

export async function GET(
  req: Request,
  context: { params: Promise<{ provinceId: string }> },
) {
  const { provinceId: rawId } = await context.params;
  const provinceId = parseId(rawId);
  if (provinceId === null) {
    return json({ error: 'شناسهٔ استان باید عدد صحیح باشد.' }, 400);
  }

  const url = new URL(req.url);
  const pageRaw = url.searchParams.get('page');
  const sizeRaw = url.searchParams.get('page_size');
  const page = pageRaw === null ? 1 : Number(pageRaw);
  const pageSize = sizeRaw === null ? 5 : Number(sizeRaw);
  if (!Number.isInteger(page) || !Number.isInteger(pageSize) || page < 1 || pageSize < 1 || pageSize > 20) {
    return json(
      { error: 'page باید عدد صحیح از ۱ باشد و page_size عدد صحیح بین ۱ و ۲۰.' },
      400,
    );
  }

  const q = (url.searchParams.get('q') ?? '').trim();
  const capitalOnly = ['1', 'true', 'yes'].includes(
    (url.searchParams.get('capital_only') ?? '').toLowerCase(),
  );

  const db = await getDb();
  const province = get(db, 'SELECT id, name FROM provinces WHERE id = ?', [provinceId]);
  if (!province) {
    return json({ error: 'استانی با این شناسه نیست.' }, 404);
  }

  const where: string[] = ['province_id = ?'];
  const params: (string | number)[] = [provinceId];
  const literalWhere = [`province_id = ${provinceId}`];
  if (q) {
    where.push(`name LIKE '%' || ? || '%' ESCAPE '\\'`);
    params.push(q.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_'));
    literalWhere.push(`name LIKE ${likeLiteral(q)} ESCAPE '\\'`);
  }
  if (capitalOnly) {
    where.push('is_capital = 1');
    literalWhere.push('is_capital = 1');
  }
  const whereSql = where.join(' AND ');
  const literal = literalWhere.join(' AND ');
  const order = 'is_capital DESC, id ASC';
  const total = num(get(db, `SELECT COUNT(*) AS n FROM cities WHERE ${whereSql}`, params)?.n);
  const offset = (page - 1) * pageSize;
  const rows = all(
    db,
    `SELECT id, province_id, name, is_capital
     FROM cities
     WHERE ${whereSql}
     ORDER BY ${order}
     LIMIT ? OFFSET ?`,
    [...params, pageSize, offset],
  );

  const dataSql = `SELECT id, province_id, name, is_capital
FROM cities
WHERE ${literal}
ORDER BY ${order}
LIMIT ${pageSize} OFFSET ${offset}`;
  const countSql = `SELECT COUNT(*) AS total
FROM cities
WHERE ${literal}`;

  return json({
    province: { id: num(province.id), name: String(province.name) },
    data: rows.map((row) => ({
      id: num(row.id),
      province_id: num(row.province_id),
      name: String(row.name),
      is_capital: num(row.is_capital),
    })),
    page,
    page_size: pageSize,
    total,
    order,
    equivalent_sql: { data: dataSql, count: countSql },
  });
}
