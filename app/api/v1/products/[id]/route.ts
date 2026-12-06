import { findProduct, toV1 } from '@/lib/catalog';
import { getDb } from '@/lib/db';
import { json, parseId } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  const id = parseId((await context.params).id);
  if (id === null) return json({ error: 'شناسه باید عدد صحیح باشد.' }, 400);
  const db = await getDb();
  const product = findProduct(db, id);
  if (!product) return json({ error: 'کالایی با این شناسه نیست.' }, 404);
  return json({ version: 'v1', price_unit: 'toman', product: toV1(product) });
}
