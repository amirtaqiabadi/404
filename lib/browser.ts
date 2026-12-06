export type ApiResult = {
  status: number;
  text: string;
  json: unknown;
  contentType: string | null;
};

export async function api(path: string, init: RequestInit = {}): Promise<ApiResult> {
  const res = await fetch(path, { ...init, cache: 'no-store' });
  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }
  return {
    status: res.status,
    text,
    json: parsed,
    contentType: res.headers.get('content-type'),
  };
}

export function pretty(value: unknown) {
  if (typeof value === 'string') return value;
  return JSON.stringify(value, null, 2);
}
