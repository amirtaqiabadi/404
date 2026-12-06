'use client';

import { useState } from 'react';
import { api } from '@/lib/browser';
import { announceSession, authHeaders, loginDemo, useSession } from '../session';
import { Bench, Dump, StatusPill, attachResponse, requestText, useTable } from '../ui';

type Product = { id?: number; name?: string; title?: string; price?: number; price_unit?: string; subtitle?: string };

function unitWord(code: string | undefined) {
  if (code === 'rial') return 'ریال';
  if (code === 'toman') return 'تومان';
  return 'واحد نامشخص';
}

export function oldClient(product: Product | undefined) {
  if (!product) return 'پاسخی نبود';
  const name = product.name ?? 'بدون نام';
  return `${name} — ${product.price ?? '؟'} تومان`;
}

/** v1 puts `price_unit` on the envelope. v2 puts it on the product. Read whichever this response actually has. */
export function newClient(product: Product | undefined, envelopeUnit?: string) {
  if (!product) return 'پاسخی نبود';
  const title = product.title || product.name || 'بدون نام';
  const unit = unitWord(product.price_unit || envelopeUnit);
  const extra = product.subtitle ? ` (${product.subtitle})` : '';
  return `${title}${extra} — ${product.price ?? '؟'} ${unit}`;
}

export function VersionPlay() {
  const { session, refresh } = useSession();
  const table = useTable('cart_items');
  const [lines, setLines] = useState<string[]>([]);
  const [raw, setRaw] = useState('');
  const [status, setStatus] = useState<number | null>(null);

  function showExchange(request: string, res: { status: number; text: string }) {
    const exchange = attachResponse(request, res.status, res.text);
    setStatus(exchange.status);
    setRaw(exchange.text);
  }

  async function enter() {
    await loginDemo('09121234567');
    announceSession();
    refresh();
  }

  async function read(url: string) {
    const res = await api(url);
    const body = res.json as { product?: Product; price_unit?: string } | null;
    const product = body?.product;
    showExchange(requestText({ method: 'GET', url }), res);
    setLines([
      `کلاینت قدیمی: ${oldClient(product)}`,
      `کلاینت جدید: ${newClient(product, body?.price_unit)}`,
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
    showExchange(
      requestText({
        method: 'POST',
        url,
        headers: authHeaders(session.token, { 'Content-Type': 'application/json' }),
        body,
      }),
      res,
    );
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
          {status !== null ? (
            <p>
              وضعیت <StatusPill status={status} />
            </p>
          ) : null}
          <Dump text={raw} />
        </>
      ) : null}
    </Bench>
  );
}
