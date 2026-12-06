import { getDb } from '@/lib/db';
import { json } from '@/lib/http';
import { prepareLastNotebook } from '@/lib/race';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST() {
  const db = await getDb();
  return json(prepareLastNotebook(db));
}
