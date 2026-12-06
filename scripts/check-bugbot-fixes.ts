import assert from 'node:assert/strict';
import { GET as getV1 } from '../app/api/v1/products/[id]/route';
import { GET as getV2 } from '../app/api/v2/products/[id]/route';
import { newClient, oldClient } from '../components/play/VersionPlay';
import { clearSession, readSession, writeSession } from '../components/session';
import { attachResponse, requestText } from '../components/ui';

const memory = new Map<string, string>();
const storage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => memory.set(key, value),
  removeItem: (key: string) => memory.delete(key),
};
Object.assign(globalThis, { sessionStorage: storage, window: globalThis });

async function product(get: typeof getV1, id: string) {
  const response = await get(new Request(`http://lab.local/api/products/${id}`), {
    params: Promise.resolve({ id }),
  });
  return response.json() as Promise<{
    price_unit?: string;
    product?: { name?: string; title?: string; price?: number; price_unit?: string };
  }>;
}

async function main() {
  const v1 = await product(getV1, '1');
  assert.equal(v1.price_unit, 'toman');
  assert.equal(v1.product?.price_unit, undefined);
  const v1New = newClient(v1.product, v1.price_unit);
  assert.match(v1New, /تومان/);
  assert.equal(v1New.includes('واحد نامشخص'), false);

  const v2 = await product(getV2, '1');
  assert.equal(v2.product?.price_unit, 'rial');
  assert.equal(v2.price_unit, undefined);
  assert.match(newClient(v2.product, v2.price_unit), /ریال/);
  assert.match(oldClient(v2.product), /تومان/);
  assert.notEqual(v1.product?.price, v2.product?.price);

  writeSession('dead-token', { id: 1, name: 'سارا', mobile: '09121234567' });
  assert.equal(readSession()?.token, 'dead-token');
  clearSession();
  assert.equal(readSession(), null);

  const posted = attachResponse(
    requestText({
      method: 'POST',
      url: '/api/v1/cart-items',
      headers: { Authorization: 'Bearer token', 'Content-Type': 'application/json' },
      body: { product_id: 8, qty: 1 },
    }),
    201,
    '{"id":1}',
  );
  const firstGap = Number(posted.text.split('\n\n')[1]?.split('\n')[0]);
  assert.ok(Number.isNaN(firstGap));
  assert.equal(posted.status, 201);

  const read = attachResponse(requestText({ method: 'GET', url: '/api/v1/products/1' }), 200, '{}');
  assert.equal(read.status, 200);

  console.log('bugbot checks passed');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
