import { getDb } from '@/lib/db';
import { json, readJson } from '@/lib/http';
import { validateStudentSql } from '@/lib/sandbox';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body.ok) return body.response;
  if (typeof body.value.sql !== 'string') {
    return json({ error: 'فیلد sql باید رشته باشد.' }, 400);
  }
  const validated = validateStudentSql(body.value.sql);
  if (!validated.ok) return json({ error: validated.error }, 400);
  const db = await getDb();
  try {
    const result = db.exec(validated.sql);
    const first = result[0];
    return json({
      columns: first?.columns ?? [],
      rows: first?.values ?? [],
      rows_modified: db.getRowsModified(),
      statement: validated.sql,
    });
  } catch (error) {
    return json(
      { error: error instanceof Error ? error.message : 'اجرای SQL ناموفق بود.' },
      400,
    );
  }
}
