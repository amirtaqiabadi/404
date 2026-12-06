'use client';

import { useState } from 'react';
import { api } from '@/lib/browser';
import { announceSession, authHeaders, loginDemo } from '../session';
import { Bench, Credentials, Dump, StatusPill, requestText } from '../ui';

type Exchange = { request: string; status: number; text: string };

export function RacePlay() {
  const [sara, setSara] = useState<string | null>(null);
  const [reza, setReza] = useState<string | null>(null);
  const [key, setKey] = useState('sara-last-notebook');
  const [hidden, setHidden] = useState('');
  const [exchange, setExchange] = useState<Exchange | null>(null);
  const [picture, setPicture] = useState('');

  async function enter() {
    const a = await loginDemo('09121234567');
    const b = await loginDemo('09359876543');
    setSara(a.session?.token ?? null);
    if (b.session) {
      setReza(b.session.token);
      sessionStorage.setItem('lab-api-token', a.session?.token ?? b.session.token);
      sessionStorage.setItem('lab-api-user', JSON.stringify(a.session?.user ?? b.session.user));
      announceSession();
    }
  }

  async function pictureOf() {
    const product = await api('/api/products/10');
    const orders = await api('/api/lab/table?name=orders');
    const items = await api('/api/lab/table?name=order_items');
    const keys = await api('/api/lab/table?name=idempotency_keys');
    setPicture(
      ['کالا:', product.text, 'orders:', orders.text, 'order_items:', items.text, 'idempotency_keys:', keys.text].join('\n'),
    );
  }

  async function race(mode: 'unsafe' | 'safe') {
    const res = await api('/api/demo/race', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode }),
    });
    setExchange({
      request: requestText({
        method: 'POST',
        url: '/api/demo/race',
        headers: { 'Content-Type': 'application/json' },
        body: { mode },
      }),
      status: res.status,
      text: res.text,
    });
    setHidden('');
    await pictureOf();
  }

  async function prepare() {
    const res = await api('/api/demo/last-notebook', { method: 'POST' });
    setExchange({
      request: requestText({ method: 'POST', url: '/api/demo/last-notebook' }),
      status: res.status,
      text: res.text,
    });
    setHidden('سناریو چیده شد: موجودی دفتر ۸۰ برگ برابر ۱ است.');
    await pictureOf();
  }

  async function buy(token: string | null, who: string, hide: boolean) {
    if (!token) return;
    const body = { product_id: 10, qty: 1 };
    const headers = authHeaders(token, {
      'Content-Type': 'application/json',
      'Idempotency-Key': who === 'سارا' ? key : `${key}-reza`,
    });
    const res = await api('/api/me/orders', { method: 'POST', headers, body: JSON.stringify(body) });
    if (hide) {
      setHidden('پاسخ به مرورگر نرسید. پایین، جدول را بخوانید: اگر سفارش هست، سرور کار را تمام کرده است.');
      setExchange({
        request: requestText({ method: 'POST', url: '/api/me/orders', headers, body }),
        status: 0,
        text: 'بدنهٔ پاسخ عمداً نشان داده نمی‌شود.',
      });
    } else {
      setHidden('');
      setExchange({
        request: requestText({ method: 'POST', url: '/api/me/orders', headers, body }),
        status: res.status,
        text: res.text,
      });
    }
    await pictureOf();
  }

  return (
    <Bench
      title="میز آزمایش · آخرین دفتر"
      hint="مسابقه ترتیب را عمداً خراب می‌چیند. خرید با کلید، سفارش واقعی همین API است."
    >
      <Credentials />
      <div className="row">
        <button className="btn secondary" type="button" onClick={() => void enter()}>ورود سارا و رضا</button>
        <button className="btn ghost" type="button" onClick={() => void race('unsafe')}>مسابقهٔ ناامن</button>
        <button className="btn ghost" type="button" onClick={() => void race('safe')}>خرید شرطی</button>
        <button className="btn" type="button" onClick={() => void prepare()}>چیدن موجودی ۱</button>
      </div>
      <label className="field">
        Idempotency-Key سارا
        <input value={key} onChange={(event) => setKey(event.target.value)} />
      </label>
      <div className="row">
        <button className="btn" type="button" disabled={!sara} onClick={() => void buy(sara, 'سارا', true)}>
          خرید سارا، پاسخ گم شود
        </button>
        <button className="btn" type="button" disabled={!sara} onClick={() => void buy(sara, 'سارا', false)}>
          تلاش دوباره با همان کلید
        </button>
        <button className="btn danger" type="button" disabled={!reza} onClick={() => void buy(reza, 'رضا', false)}>
          خرید جداگانهٔ رضا
        </button>
      </div>
      {sara ? <p className="note ok">هر دو توکن گرفته شد.</p> : <p className="note">اول هر دو نفر را وارد کنید.</p>}
      {hidden ? <p className="note warn">{hidden}</p> : null}
      {exchange ? (
        <>
          <Dump text={exchange.request} />
          {exchange.status > 0 ? (
            <p>
              وضعیت <StatusPill status={exchange.status} />
            </p>
          ) : null}
          <Dump text={exchange.text || '∅'} />
        </>
      ) : null}
      {picture ? <Dump text={picture} /> : null}
    </Bench>
  );
}
