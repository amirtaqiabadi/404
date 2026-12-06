import { authenticate } from '@/lib/auth';
import { cartLines } from '@/lib/cart';
import { get, getDb, num } from '@/lib/db';
import { json, parseId } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(
  req: Request,
  context: { params: Promise<{ userId: string }> },
) {
  const userId = parseId((await context.params).userId);
  if (userId === null) return json({ error: 'شناسهٔ کاربر باید عدد صحیح باشد.' }, 400);
  const db = await getDb();
  const auth = authenticate(req, db);
  if (!auth.ok) return auth.response;
  const owner = get(db, 'SELECT id, name FROM users WHERE id = ?', [userId]);
  if (!owner) return json({ error: 'چنین کاربری در دادهٔ نمونه نیست.' }, 404);
  if (auth.user.id !== userId) {
    return json(
      {
        error: 'این سبد مال شما نیست. توکن معتبر است، ولی اجازهٔ دیدن سبد این کاربر را ندارید.',
        authenticated_user_id: auth.user.id,
        requested_user_id: userId,
      },
      403,
    );
  }
  return json({
    user: { id: num(owner.id), name: String(owner.name) },
    ...cartLines(db, userId),
  });
}
