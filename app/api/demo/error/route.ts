import { json } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  return json(
    { error: 'خطای نمونهٔ سرور. داده عوض نشده است؛ این پاسخ فقط خانوادهٔ ۵۰۰ را نشان می‌دهد.' },
    500,
  );
}
