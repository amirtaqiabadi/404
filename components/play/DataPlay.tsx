'use client';

import { useState } from 'react';
import { api } from '@/lib/browser';
import { announceSession, authHeaders, loginDemo, useSession } from '../session';
import { Bench, DataTable, Dump, StatusPill, requestText, useTable } from '../ui';

const QUERIES: { title: string; sql: string }[] = [
  {
    title: 'شهرهای تهران',
    sql: `SELECT c.id, c.name, c.is_capital
FROM cities c
WHERE c.province_id = 8
ORDER BY c.is_capital DESC, c.id`,
  },
  {
    title: 'NULL با رشتهٔ خالی یکی نیست',
    sql: `SELECT NULL = '' AS null_equals_empty`,
  },
  {
    title: 'INSERT تکراری سبد',
    sql: `INSERT INTO cart_items (cart_id, product_id, qty) VALUES (1, 5, 1)`,
  },
  {
    title: 'INNER JOIN کالا و سبد',
    sql: `SELECT p.id, p.name, ci.qty
FROM products p
INNER JOIN cart_items ci ON ci.product_id = p.id
ORDER BY p.id`,
  },
  {
    title: 'LEFT JOIN کالا و سبد',
    sql: `SELECT p.id, p.name, ci.qty
FROM products p
LEFT JOIN cart_items ci ON ci.product_id = p.id
ORDER BY p.id`,
  },
];

export function RelationsPlay() {
  const [result, setResult] = useState<{ status: number; text: string; columns: string[]; rows: (string | number | null)[][] } | null>(null);

  async function run(sql: string) {
    const res = await api('/api/lab/sql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sql }),
    });
    const body = res.json as { columns?: string[]; rows?: (string | number | null)[][] } | null;
    setResult({
      status: res.status,
      text: res.text,
      columns: body?.columns ?? [],
      rows: body?.rows ?? [],
    });
  }

  return (
    <Bench title="میز آزمایش · جدول‌ها" hint="دکمه‌ها همان پایگاه نمونه را پرس‌وجو می‌کنند.">
      <div className="row">
        {QUERIES.map((query) => (
          <button key={query.title} className="btn secondary" type="button" onClick={() => void run(query.sql)}>
            {query.title}
          </button>
        ))}
      </div>
      {result ? (
        <>
          <p>
            وضعیت <StatusPill status={result.status} />
          </p>
          {result.columns.length ? <DataTable columns={result.columns} rows={result.rows} /> : <Dump text={result.text} />}
        </>
      ) : null}
    </Bench>
  );
}

export function FavoritesPlay({ mode }: { mode: 'upsert' | 'soft' }) {
  const { session, refresh } = useSession();
  const table = useTable('favorites');
  const [priority, setPriority] = useState(5);
  const [exchange, setExchange] = useState<{ request: string; status: number; text: string } | null>(null);

  async function enter() {
    await loginDemo('09121234567');
    announceSession();
    refresh();
  }

  async function call(method: string, url: string, body?: unknown) {
    if (!session) return;
    const headers = authHeaders(session.token, body !== undefined ? { 'Content-Type': 'application/json' } : {});
    const res = await api(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    setExchange({ request: requestText({ method, url, headers, body }), status: res.status, text: res.text });
    await table.load();
  }

  return (
    <Bench
      title={mode === 'upsert' ? 'میز آزمایش · علاقه‌مندی' : 'میز آزمایش · حذف نرم'}
      hint="فهرست فعال فقط ردیف‌هایی است که deleted_at آن‌ها NULL است. جدول خام همه را نشان می‌دهد."
    >
      <div className="row">
        <button className="btn secondary" type="button" onClick={() => void enter()}>ورود سارا</button>
        {mode === 'upsert' ? (
          <>
            <label className="field">
              اولویت ۱ تا ۵
              <input type="number" value={priority} onChange={(event) => setPriority(Number(event.target.value))} />
            </label>
            <button className="btn" type="button" disabled={!session} onClick={() => void call('PUT', '/api/me/favorites', { product_id: 1, priority })}>
              به‌روزرسانی دفتر موجود
            </button>
            <button className="btn" type="button" disabled={!session} onClick={() => void call('PUT', '/api/me/favorites', { product_id: 7, priority })}>
              علاقه‌مندی تازه: تراش
            </button>
            <button className="btn ghost" type="button" disabled={!session} onClick={() => void call('PUT', '/api/me/favorites', { product_id: 1, priority: 9 })}>
              اولویت نامعتبر
            </button>
          </>
        ) : (
          <>
            <button className="btn danger" type="button" disabled={!session} onClick={() => void call('DELETE', '/api/me/favorites/1')}>
              DELETE نرم دفتر
            </button>
            <button className="btn" type="button" disabled={!session} onClick={() => void call('POST', '/api/me/favorites/1/restore')}>
              برگرداندن
            </button>
            <button className="btn secondary" type="button" disabled={!session} onClick={() => void call('GET', '/api/me/favorites')}>
              فهرست فعال
            </button>
            <button className="btn ghost" type="button" disabled={!session} onClick={() => void call('GET', '/api/me/favorites?include_deleted=1')}>
              با حذف‌شده‌ها
            </button>
          </>
        )}
      </div>
      {exchange ? (
        <>
          <Dump text={exchange.request} />
          <p>
            وضعیت <StatusPill status={exchange.status} />
          </p>
          <Dump text={exchange.text || '∅'} />
        </>
      ) : null}
      <strong>favorites همین حالا</strong>
      {table.snap ? <DataTable columns={table.snap.columns} rows={table.snap.rows} /> : <p>در حال خواندن…</p>}
    </Bench>
  );
}
