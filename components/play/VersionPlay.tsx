'use client';

import { useState } from 'react';
import { api } from '@/lib/browser';
import { announceSession, authHeaders, loginDemo, useSession } from '../session';
import { Bench, Dump, StatusPill, requestText, useTable } from '../ui';

type Product = { id?: number; name?: string; title?: string; price?: number; price_unit?: string; subtitle?: string };

function oldClient(product: Product | undefined) {
  if (!product) return 'پاسخی نبود';
  const name = product.name ?? 'بدون نام';
  return `${name} — ${product.price ?? '؟'} تومان`;
}

function newClient(product: Product | undefined) {
  if (!product) return 'پاسخی نبود';
  const title = product.title || product.name || 'بدون نام';
  const unit = product.price_unit === 'rial' ? 'ریال' : product.price_unit === 'toman' ? 'تومان' : 'واحد نامشخص';
  const extra = product.subtitle ? ` (${product.subtitle})` : '';
  return `${title}${extra} — ${product.price ?? '؟'} ${unit}`;
}

export function VersionPlay() {
  const { session, refresh } = useSession();
  const table = useTable('cart_items');
  const [lines, setLines] = useState<string[]>([]);
  const [raw, setRaw] = useState('');

  async function enter() {
    await loginDemo('09121234567');
    announceSession();
    refresh();
  }

  async function read(url: string) {
    const res = await api(url);
    const product = (res.json as { product?: Product } | null)?.product;
    setRaw(`${requestText({ method: 'GET', url })}\n\n${res.status}\n${res.text}`);
    setLines([
      `کلاینت قدیمی: ${oldClient(product)}`,
      `کلاینت جدید: ${newClient(product)}`,
      product?.subtitle ? 'فیلد اختیاری subtitle هست و کلاینت قدیمی می‌تواند نادیده‌اش بگیرد.' : 'این پاسخ subtitle ندارد؛ نبودنش برای کلاینت قدیمی مشکلی نیست.',
      product?.name ? 'فیلد name هنوز هست.' : 'فیلد name نیست؛ کلاینت قدیمی نام را از دست می‌دهد.',
    ]);
  }

  async function write(version: 'v1' | 'v2') {
    if (!session) return;
    const before = table.snap?.rows.length ?? 0;
    const url = version === 'v1' ? '/api/v1/cart-items' : '/api/v2/cart-items';
    const body = { product_id: 8, qty: 1 };
    const res = await api(url, {
      method: 'POST',
      headers: authHeaders(session.token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(body),
    });
    await table.load();
    setRaw(`${requestText({ method: 'POST', url, headers: authHeaders(session.token, { 'Content-Type': 'application/json' }), body })}\n\n${res.status}\n${res.text}`);
    setLines([
      `وضعیت ${res.status}`,
      `تعداد ردیف‌های دیده‌شدهٔ cart_items قبل از این کلیک: ${before}. جدول را پایین ببینید.`,
      version === 'v2' ? 'بدنهٔ قدیمی فیلد note ندارد، پس نسخهٔ ۲ باید رد کند و ردیف نسازد.' : 'نسخهٔ ۱ همان بدنه را می‌پذیرد.',
    ]);
  }

  return (
    <Bench title="میز آزمایش · نسخهٔ ۱ کنار نسخهٔ ۲" hint="قیمت نسخهٔ ۱ تومان است و قیمت نسخهٔ ۲ ریال. هر تومان ده ریال است.">
      <div className="row">
        <button className="btn secondary" type="button" onClick={() => void enter()}>ورود سارا</button>
        <button className="btn" type="button" onClick={() => void read('/api/v1/products/1')}>خواندن v1</button>
        <button className="btn" type="button" onClick={() => void read('/api/v2/products/1')}>خواندن v2</button>
        <button className="btn ghost" type="button" onClick={() => void read('/api/demo/renamed-product/1')}>حذف نام فیلد</button>
        <button className="btn" type="button" disabled={!session} onClick={() => void write('v1')}>بدنهٔ قدیمی به v1</button>
        <button className="btn danger" type="button" disabled={!session} onClick={() => void write('v2')}>همان بدنه به v2</button>
      </div>
      {lines.map((line) => (
        <p key={line} className="note">{line}</p>
      ))}
      {raw ? (
        <>
          <p>
            {raw.includes('\n\n2') || raw.includes('\n\n4') || raw.includes('\n\n5') ? null : null}
            <StatusPill status={Number(raw.split('\n\n')[1]?.split('\n')[0] || 0)} />
          </p>
          <Dump text={raw} />
        </>
      ) : null}
    </Bench>
  );
}
