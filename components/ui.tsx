'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/browser';

export function Rich({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith('`') && part.endsWith('`')) {
          return <code key={index}>{part.slice(1, -1)}</code>;
        }
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={index}>{part.slice(2, -2)}</strong>;
        }
        return <span key={index}>{part}</span>;
      })}
    </>
  );
}

export function Bench({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bench">
      <header className="bench-head">
        <h3>{title}</h3>
        {hint ? <p>{hint}</p> : null}
      </header>
      <div className="bench-body">{children}</div>
    </section>
  );
}

export function StatusPill({ status }: { status: number }) {
  const family = Math.floor(status / 100);
  return <span className={`pill s${family}`}>{status}</span>;
}

export function Dump({ text }: { text: string }) {
  return <pre className="dump">{text}</pre>;
}

export function DataTable({
  columns,
  rows,
}: {
  columns: string[];
  rows: (string | number | null)[][];
}) {
  if (!columns.length) return <p className="note">ردیفی برای نشان دادن نیست.</p>;
  return (
    <div className="scroll">
      <table className="data">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length}>بدون ردیف</td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={index}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex}>{cell === null ? 'NULL' : String(cell)}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export type Snap = { columns: string[]; rows: (string | number | null)[][] };

export function useTable(name: string) {
  const [snap, setSnap] = useState<Snap | null>(null);
  const load = useCallback(async () => {
    const res = await api(`/api/lab/table?name=${name}`);
    const body = res.json as Snap | null;
    if (body && Array.isArray(body.columns) && Array.isArray(body.rows)) setSnap(body);
  }, [name]);
  useEffect(() => {
    void load();
    const onReset = () => void load();
    window.addEventListener('lab-reset', onReset);
    return () => window.removeEventListener('lab-reset', onReset);
  }, [load]);
  return { snap, load };
}

export function TablePreview({ name, title }: { name: string; title?: string }) {
  const { snap } = useTable(name);
  return (
    <div>
      <strong>{title ?? name}</strong>
      {snap ? <DataTable columns={snap.columns} rows={snap.rows} /> : <p>در حال خواندن جدول…</p>}
    </div>
  );
}

export function Credentials() {
  return (
    <div className="creds">
      <div>سارا محمدی — موبایل <code>09121234567</code></div>
      <div>رضا کاظمی — موبایل <code>09359876543</code></div>
      <div>رمز یک‌بارمصرف نمونه: <code>123456</code></div>
      <div>توکن منقضی آماده: <code>demo-expired-token</code></div>
    </div>
  );
}

export function requestText(parts: {
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: unknown;
}) {
  const lines = [`${parts.method} ${parts.url}`];
  for (const [key, value] of Object.entries(parts.headers ?? {})) lines.push(`${key}: ${value}`);
  if (parts.body !== undefined) {
    lines.push('');
    lines.push(typeof parts.body === 'string' ? parts.body : JSON.stringify(parts.body, null, 2));
  }
  return lines.join('\n');
}

/** The status is the response's own status. The request text is only for display. */
export function attachResponse(request: string, status: number, responseText: string) {
  return { status, text: `${request}\n\n${status}\n${responseText}` };
}
