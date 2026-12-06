import { getDb } from '@/lib/db';
import { json, readJson } from '@/lib/http';
import { runSafeRace, runUnsafeRace } from '@/lib/race';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body.ok) return body.response;
  const mode = body.value.mode;
  if (mode !== 'unsafe' && mode !== 'safe') {
    return json({ error: 'mode باید unsafe یا safe باشد.' }, 400);
  }
  const db = await getDb();
  return json(mode === 'unsafe' ? runUnsafeRace(db) : runSafeRace(db));
}
