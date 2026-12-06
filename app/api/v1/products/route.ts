import { allProducts, toV1 } from '@/lib/catalog';
import { getDb } from '@/lib/db';
import { json } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const db = await getDb();
  return json({ version: 'v1', price_unit: 'toman', data: allProducts(db).map(toV1) });
}
