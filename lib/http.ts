import { NextResponse } from 'next/server';

export const dynamicRoute = {
  dynamic: 'force-dynamic' as const,
  runtime: 'nodejs' as const,
};

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export function noContent() {
  return new NextResponse(null, {
    status: 204,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function readJson(
  req: Request,
): Promise<{ ok: true; value: Record<string, unknown> } | { ok: false; response: NextResponse }> {
  const ct = req.headers.get('content-type') || '';
  if (!ct.toLowerCase().includes('application/json')) {
    return {
      ok: false,
      response: json(
        { error: 'هدر Content-Type باید application/json باشد.' },
        400,
      ),
    };
  }
  let value: unknown;
  try {
    value = await req.json();
  } catch {
    return { ok: false, response: json({ error: 'بدنه JSON نامعتبر است.' }, 400) };
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return {
      ok: false,
      response: json({ error: 'بدنه باید یک شیء JSON باشد، نه آرایه یا مقدار ساده.' }, 400),
    };
  }
  return { ok: true, value: value as Record<string, unknown> };
}

export function isInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value);
}

export function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  if (!Number.isSafeInteger(n)) return null;
  return n;
}
