import { authenticate } from '@/lib/auth';
import { cartLines, findCartItem, parseProductQty } from '@/lib/cart';
import { get, getDb, num, run } from '@/lib/db';
import { json, noContent, parseId, readJson } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

async function loadOwned(req: Request, rawId: string) {
  const itemId = parseId(rawId);
  if (itemId === null) return { error: json({ error: 'شناسهٔ ردیف باید عدد صحیح باشد.' }, 400) };
  const db = await getDb();
  const auth = authenticate(req, db);
  if (!auth.ok) return { error: auth.response };
  const row = findCartItem(db, itemId);
  if (!row) return { error: json({ error: 'چنین ردیفی در سبدها نیست.' }, 404) };
  if (num(row.user_id) !== auth.user.id) {
    return {
      error: json(
        { error: 'این ردیف در سبد شما نیست. توکن معتبر است، ولی اجازهٔ تغییر آن را ندارید.' },
        403,
      ),
    };
  }
  return { db, auth, row, itemId };
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ itemId: string }> },
) {
  const loaded = await loadOwned(req, (await context.params).itemId);
  if ('error' in loaded && loaded.error) return loaded.error;
  if (!('db' in loaded)) return json({ error: 'خطای داخلی.' }, 500);
  const body = await readJson(req);
  if (!body.ok) return body.response;
  if (!('product_id' in body.value) || !('qty' in body.value)) {
    return json(
      { error: 'جایگزینی کامل (PUT) هر دو فیلد product_id و qty را لازم دارد. برای تغییر فقط تعداد از PATCH استفاده کنید.' },
      400,
    );
  }
  const parsed = parseProductQty(body.value, { product: true, qty: true });
  if (!parsed.ok) return parsed.response;
  const product = get(loaded.db, 'SELECT id FROM products WHERE id = ?', [parsed.productId]);
  if (!product) return json({ error: 'این کالا در فروشگاه نیست.' }, 404);
  try {
    run(loaded.db, 'UPDATE cart_items SET product_id = ?, qty = ?, note = NULL WHERE id = ?', [
      parsed.productId,
      parsed.qty,
      loaded.itemId,
    ]);
  } catch (error) {
    if (String(error).includes('UNIQUE')) {
      return json(
        { error: 'این کالا از قبل یک ردیف دیگر در همین سبد دارد. قید UNIQUE (cart_id, product_id) ردیف دوم را نمی‌پذیرد.' },
        409,
      );
    }
    throw error;
  }
  const cart = cartLines(loaded.db, loaded.auth.user.id);
  return json({ item: cart.items.find((item) => item.id === loaded.itemId) ?? null, cart });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ itemId: string }> },
) {
  const loaded = await loadOwned(req, (await context.params).itemId);
  if ('error' in loaded && loaded.error) return loaded.error;
  if (!('db' in loaded)) return json({ error: 'خطای داخلی.' }, 500);
  const body = await readJson(req);
  if (!body.ok) return body.response;
  const hasProduct = 'product_id' in body.value;
  const hasQty = 'qty' in body.value;
  if (!hasProduct && !hasQty) {
    return json({ error: 'PATCH باید دست‌کم یکی از فیلدهای qty یا product_id را بفرستد.' }, 400);
  }
  const parsed = parseProductQty(body.value, { product: hasProduct, qty: hasQty });
  if (!parsed.ok) return parsed.response;
  if (hasProduct) {
    const product = get(loaded.db, 'SELECT id FROM products WHERE id = ?', [parsed.productId]);
    if (!product) return json({ error: 'این کالا در فروشگاه نیست.' }, 404);
  }
  try {
    if (hasProduct && hasQty) {
      run(loaded.db, 'UPDATE cart_items SET product_id = ?, qty = ? WHERE id = ?', [
        parsed.productId,
        parsed.qty,
        loaded.itemId,
      ]);
    } else if (hasQty) {
      run(loaded.db, 'UPDATE cart_items SET qty = ? WHERE id = ?', [parsed.qty, loaded.itemId]);
    } else {
      run(loaded.db, 'UPDATE cart_items SET product_id = ? WHERE id = ?', [
        parsed.productId,
        loaded.itemId,
      ]);
    }
  } catch (error) {
    if (String(error).includes('UNIQUE')) {
      return json({ error: 'این کالا از قبل در سبد هست. ردیف تکراری ساخته نمی‌شود.' }, 409);
    }
    throw error;
  }
  const cart = cartLines(loaded.db, loaded.auth.user.id);
  return json({ item: cart.items.find((item) => item.id === loaded.itemId) ?? null, cart });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ itemId: string }> },
) {
  const loaded = await loadOwned(req, (await context.params).itemId);
  if ('error' in loaded && loaded.error) return loaded.error;
  if (!('db' in loaded)) return json({ error: 'خطای داخلی.' }, 500);
  run(loaded.db, 'DELETE FROM cart_items WHERE id = ?', [loaded.itemId]);
  return noContent();
}
