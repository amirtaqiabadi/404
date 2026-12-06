'use client';

import { useState } from 'react';
import { api } from '@/lib/browser';
import { clearSession } from '../session';
import { Bench, DataTable, Dump, StatusPill } from '../ui';

const EXERCISES = [
  { title: 'SELECT', sql: 'SELECT id, name FROM provinces ORDER BY id' },
  { title: 'WHERE', sql: "SELECT id, name, stock, price_toman FROM products WHERE name LIKE '%دفتر%' AND stock > 0" },
  { title: 'ORDER BY', sql: 'SELECT id, name, price_toman FROM products ORDER BY price_toman ASC, id ASC' },
  { title: 'LIMIT', sql: 'SELECT id, name, is_capital FROM cities WHERE province_id = 8 ORDER BY is_capital DESC, id ASC LIMIT 4' },
  { title: 'OFFSET', sql: 'SELECT id, name, is_capital FROM cities WHERE province_id = 8 ORDER BY is_capital DESC, id ASC LIMIT 4 OFFSET 4' },
  { title: 'INNER JOIN', sql: 'SELECT p.name, ci.qty FROM products p INNER JOIN cart_items ci ON ci.product_id = p.id ORDER BY p.id' },
  { title: 'LEFT JOIN', sql: 'SELECT p.name, ci.qty FROM products p LEFT JOIN cart_items ci ON ci.product_id = p.id ORDER BY p.id' },
  { title: 'INSERT', sql: "INSERT INTO cities (province_id, name, is_capital) VALUES (32, 'شهر آزمایشی', 0)" },
  { title: 'UPDATE', sql: 'UPDATE products SET stock = stock - 1 WHERE id = 1 AND stock > 0' },
  { title: 'DELETE', sql: "DELETE FROM cities WHERE province_id = 32 AND name = 'شهر آزمایشی'" },
  {
    title: 'ON CONFLICT',
    sql: `INSERT INTO favorites (user_id, product_id, priority, deleted_at)
VALUES (1, 1, 5, NULL)
ON CONFLICT(user_id, product_id) DO UPDATE SET priority = excluded.priority, deleted_at = NULL`,
  },
  {
    title: 'حذف نرم',
    sql: "UPDATE favorites SET deleted_at = '2026-12-06T12:00:00.000Z' WHERE user_id = 1 AND product_id = 1",
  },
  { title: 'بازگردانی', sql: 'UPDATE favorites SET deleted_at = NULL WHERE user_id = 1 AND product_id = 1' },
];

const WATCH = ['provinces', 'cities', 'products', 'cart_items', 'favorites', 'orders', 'order_items'];

export function SqlLab() {
  const [sql, setSql] = useState(EXERCISES[0].sql);
  const [status, setStatus] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [columns, setColumns] = useState<string[]>([]);
  const [rows, setRows] = useState<(string | number | null)[][]>([]);
  const [before, setBefore] = useState('');
  const [after, setAfter] = useState('');
  const [pair, setPair] = useState('');

  function watched(statement: string) {
    const found = WATCH.filter((name) => new RegExp(`\\b${name}\\b`, 'i').test(statement));
    return found.slice(0, 2);
  }

  async function tableText(name: string) {
    const res = await api(`/api/lab/table?name=${name}`);
    return `${name}\n${res.text}`;
  }

  async function run(statement = sql) {
    const names = watched(statement);
    const previous = names.length ? (await Promise.all(names.map((name) => tableText(name)))).join('\n\n') : '';
    setBefore(previous);
    const res = await api('/api/lab/sql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sql: statement }),
    });
    const body = res.json as { columns?: string[]; rows?: (string | number | null)[][] } | null;
    setStatus(res.status);
    setText(res.text);
    setColumns(body?.columns ?? []);
    setRows(body?.rows ?? []);
    const next = names.length ? (await Promise.all(names.map((name) => tableText(name)))).join('\n\n') : '';
    setAfter(next);
  }

  async function reset() {
    const res = await api('/api/lab/reset', { method: 'POST' });
    clearSession();
    window.dispatchEvent(new Event('lab-reset'));
    setStatus(res.status);
    setText(res.text);
    setColumns([]);
    setRows([]);
    setBefore('');
    setAfter('');
  }

  async function pairApi() {
    const url = '/api/provinces/8/cities?q=%D8%B4%D9%87%D8%B1&page=1&page_size=1';
    const res = await api(url);
    const body = res.json as { equivalent_sql?: { data: string; count: string }; total?: number } | null;
    setPair(`GET ${url}\nوضعیت ${res.status} · total = ${body?.total ?? '?'}\n\n${res.text}`);
    if (body?.equivalent_sql?.data) setSql(body.equivalent_sql.data);
  }

  return (
    <Bench title="میز آزمایش · SQL" hint="یک دستور در هر اجرا. بازنشانی، دادهٔ اولیه را برمی‌گرداند.">
      <div className="row">
        <button className="btn" type="button" onClick={() => void pairApi()}>
          درخواست فیلترشدهٔ شهرها
        </button>
        <button className="btn secondary" type="button" onClick={() => void run()}>
          اجرای SQL ویرایشگر
        </button>
        <button className="btn ghost" type="button" onClick={() => void reset()}>
          بازنشانی داده
        </button>
      </div>
      <div className="row">
        {EXERCISES.map((exercise) => (
          <button key={exercise.title} className="btn ghost" type="button" onClick={() => setSql(exercise.sql)}>
            {exercise.title}
          </button>
        ))}
      </div>
      <textarea className="editor" value={sql} onChange={(event) => setSql(event.target.value)} spellCheck={false} />
      {pair ? <Dump text={pair} /> : null}
      {status !== null ? (
        <p>
          وضعیت <StatusPill status={status} />
        </p>
      ) : null}
      {columns.length ? <DataTable columns={columns} rows={rows} /> : null}
      {text && !columns.length ? <Dump text={text} /> : null}
      <div className="grid-2">
        <div>
          <strong>جدول قبل</strong>
          {before ? <Dump text={before} /> : <p className="note">بعد از اجرا، اگر دستور به جدول شناخته‌شده‌ای اشاره کند، این‌جا پر می‌شود.</p>}
        </div>
        <div>
          <strong>جدول بعد</strong>
          {after ? <Dump text={after} /> : null}
        </div>
      </div>
    </Bench>
  );
}
