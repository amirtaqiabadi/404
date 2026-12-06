import { getDb, isTableName, tableSnapshot } from '@/lib/db';
import { json } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: Request) {
  const name = new URL(req.url).searchParams.get('name') ?? '';
  if (!isTableName(name)) {
    return json({ error: 'این جدول در پیش‌نمایش آزمایشگاه نیست.' }, 400);
  }
  const db = await getDb();
  return json(tableSnapshot(db, name));
}
