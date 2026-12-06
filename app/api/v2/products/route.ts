import { allProducts, toV2 } from '@/lib/catalog';
import { getDb } from '@/lib/db';
import { json } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const db = await getDb();
  return json({ version: 'v2', price_unit: 'rial', data: allProducts(db).map(toV2) });
}
