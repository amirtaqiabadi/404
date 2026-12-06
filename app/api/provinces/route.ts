import { all, getDb } from '@/lib/db';
import { json } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const db = await getDb();
  const data = all(db, 'SELECT id, name FROM provinces ORDER BY id').map((row) => ({
    id: Number(row.id),
    name: String(row.name),
  }));
  return json({ data });
}
