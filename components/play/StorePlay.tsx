'use client';

import { useState } from 'react';
import { api, pretty } from '@/lib/browser';
import { announceSession, authHeaders, loginDemo, useSession } from '../session';
import { Bench, Credentials, DataTable, Dump, StatusPill, requestText, useTable } from '../ui';

type Exchange = { request: string; status: number; text: string };

async function snap(name: string) {
  const res = await api(`/api/lab/table?name=${name}`);
  return res.json as { columns: string[]; rows: (string | number | null)[][] };
}

function Show({ exchange }: { exchange: Exchange | null }) {
  if (!exchange) return null;
  return (
    <>
      <Dump text={exchange.request} />
      <p>
        وضعیت <StatusPill status={exchange.status} /> · طول بدنه: {exchange.text.length} نویسه
      </p>
      <Dump text={exchange.text || '∅ بدنه خالی است'} />
    </>
  );
}

export function CartPathPlay() {
  const { session, refresh } = useSession();
  const table = useTable('cart_items');
  const [before, setBefore] = useState<Awaited<ReturnType<typeof snap>> | null>(null);
  const [after, setAfter] = useState<Awaited<ReturnType<typeof snap>> | null>(null);
  const [exchange, setExchange] = useState<Exchange | null>(null);
  const [trace, setTrace] = useState<{ stage: string; input: unknown; output: unknown }[]>([]);
  const [click, setClick] = useState<string>('');

  async function enter() {
    const { res } = await loginDemo('09121234567');
    announceSession();
    refresh();
    setExchange({
      request: requestText({
        method: 'POST',
        url: '/api/auth/login',
        headers: { 'Content-Type': 'application/json' },
        body: { mobile: '09121234567', otp: '123456' },
      }),
      status: res.status,
      text: res.text,
    });
  }

  async function add(withToken: boolean) {
    const token = session?.token;
    setClick('کلیک: افزودن دفتر ۱۰۰ برگ، تعداد ۱. خروجی این ایستگاه هنوز روی شبکه نیست.');
    const previous = await snap('cart_items');
    setBefore(previous);
    const headers: Record<string, string> = { 'Content-Type': 'application/json', 'X-Explain': '1' };
    if (withToken && token) headers.Authorization = `Bearer ${token}`;
    const body = { product_id: 1, qty: 1, user_id: 2 };
    const res = await api('/api/me/cart/items', { method: 'POST', headers, body: JSON.stringify(body) });
    setAfter(await snap('cart_items'));
    table.load();
    const parsed = res.json as { trace?: { stage: string; input: unknown; output: unknown }[] } | null;
    setTrace(parsed?.trace ?? []);
    setExchange({
      request: requestText({ method: 'POST', url: '/api/me/cart/items', headers, body }),
      status: res.status,
      text: res.text,
    });
  }

  return (
    <Bench title="میز آزمایش · مسیر کلیک تا جدول" hint="افزودن به سبد موجودی انبار را کم نمی‌کند.">
      <Credentials />
      <div className="row">
        <button className="btn secondary" type="button" onClick={() => void enter()}>
          ورود سارا
        </button>
        <button className="btn" type="button" disabled={!session} onClick={() => void add(true)}>
          افزودن دفتر با توکن
        </button>
        <button className="btn ghost" type="button" onClick={() => void add(false)}>
          همان کلیک بدون توکن
        </button>
      </div>
      {session ? <p className="note ok">وارد شده: {session.user.name}</p> : <p className="note">هنوز توکنی در این زبانه نیست.</p>}
      {click ? <p className="note">{click}</p> : null}
      <Show exchange={exchange} />
      {trace.length ? (
        <div className="trace">
          {trace.map((step) => (
            <article key={step.stage}>
              <h4>{step.stage}</h4>
              <p>ورودی</p>
              <Dump text={pretty(step.input)} />
              <p>خروجی</p>
              <Dump text={pretty(step.output)} />
            </article>
          ))}
        </div>
      ) : null}
      <div className="grid-2">
        <div>
          <strong>cart_items قبل</strong>
          {before ? <DataTable columns={before.columns} rows={before.rows} /> : <p className="note">هنوز کلیکی نزده‌اید.</p>}
        </div>
        <div>
          <strong>cart_items بعد</strong>
          {after ? <DataTable columns={after.columns} rows={after.rows} /> : null}
        </div>
      </div>
    </Bench>
  );
}

export function MethodsPlay() {
  const { session, refresh } = useSession();
  const [itemId, setItemId] = useState<number | null>(null);
  const [exchange, setExchange] = useState<Exchange | null>(null);
  const [before, setBefore] = useState<Awaited<ReturnType<typeof snap>> | null>(null);
  const [after, setAfter] = useState<Awaited<ReturnType<typeof snap>> | null>(null);

  async function enter() {
    await loginDemo('09121234567');
    announceSession();
    refresh();
  }

  async function call(
    method: string,
    url: string,
    body?: unknown,
    headersExtra?: Record<string, string>,
  ) {
    if (!session) return;
    const previous = await snap('cart_items');
    setBefore(previous);
    const headers = authHeaders(session.token, {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headersExtra,
    });
    const res = await api(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    setAfter(await snap('cart_items'));
    const parsed = res.json as { item?: { id?: number }; cart?: { items?: { id: number; product_id: number }[] } } | null;
    const id = parsed?.item?.id ?? parsed?.cart?.items?.find((item) => item.product_id === 1)?.id;
    if (id) setItemId(id);
    setExchange({
      request: requestText({ method, url, headers, body }),
      status: res.status,
      text: res.text,
    });
  }

  return (
    <Bench title="میز آزمایش · روش‌های HTTP روی یک ردیف سبد" hint="کالا دفتر ۱۰۰ برگ است. حذف این‌جا سخت است و ۲۰۴ بدنه ندارد.">
      <div className="row">
        <button className="btn secondary" type="button" onClick={() => void enter()}>ورود سارا</button>
        <button className="btn secondary" type="button" disabled={!session} onClick={() => void call('GET', '/api/products/1')}>GET کالا</button>
        <button className="btn" type="button" disabled={!session} onClick={() => void call('POST', '/api/me/cart/items', { product_id: 1, qty: 1 })}>POST افزودن</button>
        <button className="btn" type="button" disabled={!session || !itemId} onClick={() => void call('PUT', `/api/me/cart/items/${itemId}`, { product_id: 1, qty: 1 })}>PUT کامل</button>
        <button className="btn ghost" type="button" disabled={!session || !itemId} onClick={() => void call('PUT', `/api/me/cart/items/${itemId}`, { product_id: 1 })}>PUT بدون qty</button>
        <button className="btn" type="button" disabled={!session || !itemId} onClick={() => void call('PATCH', `/api/me/cart/items/${itemId}`, { qty: 3 })}>PATCH فقط تعداد</button>
        <button className="btn danger" type="button" disabled={!session || !itemId} onClick={() => void call('DELETE', `/api/me/cart/items/${itemId}`)}>DELETE</button>
        <button className="btn danger" type="button" disabled={!session || !itemId} onClick={() => void call('DELETE', `/api/me/cart/items/${itemId}`)}>DELETE دوباره</button>
      </div>
      {itemId ? <p className="note">شناسهٔ ردیف فعلی: {itemId}</p> : <p className="note">بعد از POST، شناسهٔ ردیف این‌جا می‌ماند.</p>}
      <Show exchange={exchange} />
      <div className="grid-2">
        <div><strong>قبل</strong>{before ? <DataTable columns={before.columns} rows={before.rows} /> : null}</div>
        <div><strong>بعد</strong>{after ? <DataTable columns={after.columns} rows={after.rows} /> : null}</div>
      </div>
    </Bench>
  );
}

export function StatusPlay() {
  const { session, refresh } = useSession();
  const [exchange, setExchange] = useState<Exchange | null>(null);
  const [note, setNote] = useState('');

  async function enter() {
    await loginDemo('09121234567');
    announceSession();
    refresh();
  }

  async function show(method: string, url: string, headers: Record<string, string>, body?: unknown) {
    const res = await api(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    setExchange({ request: requestText({ method, url, headers, body }), status: res.status, text: res.text });
  }

  async function create201() {
    if (!session) return;
    const headers = authHeaders(session.token, { 'Content-Type': 'application/json' });
    const cart = await api('/api/me/cart', { headers: authHeaders(session.token) });
    const items = (cart.json as { items?: { id: number; product_id: number }[] } | null)?.items ?? [];
    const existing = items.find((item) => item.product_id === 9);
    if (existing) {
      await api(`/api/me/cart/items/${existing.id}`, { method: 'DELETE', headers: authHeaders(session.token) });
      setNote('ردیف قبلی جامدادی پاک شد تا POST بعدی واقعاً ۲۰۱ باشد.');
    } else setNote('');
    await show('POST', '/api/me/cart/items', headers, { product_id: 9, qty: 1 });
  }

  async function delete204() {
    if (!session) return;
    const headers = authHeaders(session.token, { 'Content-Type': 'application/json' });
    let cart = await api('/api/me/cart', { headers: authHeaders(session.token) });
    let items = (cart.json as { items?: { id: number; product_id: number }[] } | null)?.items ?? [];
    let existing = items.find((item) => item.product_id === 9);
    if (!existing) {
      await api('/api/me/cart/items', { method: 'POST', headers, body: JSON.stringify({ product_id: 9, qty: 1 }) });
      cart = await api('/api/me/cart', { headers: authHeaders(session.token) });
      items = (cart.json as { items?: { id: number; product_id: number }[] } | null)?.items ?? [];
      existing = items.find((item) => item.product_id === 9);
      setNote('برای این‌که حذف چیزی برای پاک کردن داشته باشد، اول یک ردیف ساخته شد.');
    } else setNote('');
    if (!existing) return;
    await show('DELETE', `/api/me/cart/items/${existing.id}`, authHeaders(session.token));
  }

  const token = session?.token;

  return (
    <Bench title="میز آزمایش · کد وضعیت" hint="۲۰۴ را با طول بدنه بسنجید، نه فقط با عدد.">
      <div className="row">
        <button className="btn secondary" type="button" onClick={() => void enter()}>ورود سارا</button>
        <button className="btn" type="button" onClick={() => void show('GET', '/api/products/1', {})}>۲۰۰</button>
        <button className="btn" type="button" disabled={!token} onClick={() => void create201()}>۲۰۱</button>
        <button className="btn" type="button" disabled={!token} onClick={() => void delete204()}>۲۰۴</button>
        <button className="btn ghost" type="button" disabled={!token} onClick={() => void show('POST', '/api/me/cart/items', authHeaders(token!, { 'Content-Type': 'application/json' }), { product_id: 1, qty: 'دو' })}>۴۰۰</button>
        <button className="btn ghost" type="button" disabled={!token} onClick={() => void show('POST', '/api/me/cart/items', authHeaders(token!, { 'Content-Type': 'application/json' }), { product_id: 1, qty: -2 })}>۴۲۲</button>
        <button className="btn ghost" type="button" onClick={() => void show('GET', '/api/me/cart', {})}>۴۰۱ بدون توکن</button>
        <button className="btn ghost" type="button" onClick={() => void show('GET', '/api/me/cart', { Authorization: 'Bearer demo-expired-token' })}>۴۰۱ منقضی</button>
        <button className="btn ghost" type="button" disabled={!token} onClick={() => void show('GET', '/api/carts/2', authHeaders(token!))}>۴۰۳</button>
        <button className="btn ghost" type="button" onClick={() => void show('GET', '/api/products/999', {})}>۴۰۴</button>
        <button className="btn ghost" type="button" disabled={!token} onClick={() => void show('POST', '/api/me/orders', authHeaders(token!, { 'Content-Type': 'application/json', 'Idempotency-Key': `status-${Date.now()}` }), { product_id: 1, qty: 100 })}>۴۰۹</button>
        <button className="btn danger" type="button" onClick={() => void show('GET', '/api/demo/error', {})}>۵۰۰</button>
      </div>
      {note ? <p className="note">{note}</p> : null}
      <Show exchange={exchange} />
    </Bench>
  );
}

export function IdentityPlay() {
  const { session, refresh } = useSession();
  const [exchange, setExchange] = useState<Exchange | null>(null);
  const [tables, setTables] = useState<string>('');

  async function enter(mobile: string) {
    const { res } = await loginDemo(mobile);
    announceSession();
    refresh();
    setExchange({
      request: requestText({
        method: 'POST',
        url: '/api/auth/login',
        headers: { 'Content-Type': 'application/json' },
        body: { mobile, otp: '123456' },
      }),
      status: res.status,
      text: res.text,
    });
  }

  async function call(method: string, url: string, headers: Record<string, string>, body?: unknown) {
    const before = await snap('cart_items');
    const res = await api(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const after = await snap('cart_items');
    setTables(`قبل:\n${JSON.stringify(before.rows)}\nبعد:\n${JSON.stringify(after.rows)}`);
    setExchange({ request: requestText({ method, url, headers, body }), status: res.status, text: res.text });
  }

  const token = session?.token;

  return (
    <Bench title="میز آزمایش · توکن و سبد شخصی" hint="رمز نمونه ثابت است تا کلاس معطل پیامک نشود.">
      <Credentials />
      <div className="row">
        <button className="btn" type="button" onClick={() => void enter('09121234567')}>ورود سارا</button>
        <button className="btn secondary" type="button" onClick={() => void enter('09359876543')}>ورود رضا</button>
        <button className="btn secondary" type="button" disabled={!token} onClick={() => void call('GET', '/api/me', authHeaders(token!))}>من کیستم</button>
        <button className="btn secondary" type="button" disabled={!token} onClick={() => void call('GET', '/api/me/cart', authHeaders(token!))}>سبد خودم</button>
        <button className="btn ghost" type="button" disabled={!token} onClick={() => void call('GET', '/api/carts/2', authHeaders(token!))}>سبد رضا با توکن فعلی</button>
        <button className="btn ghost" type="button" onClick={() => void call('GET', '/api/me/cart', { Authorization: 'Bearer demo-expired-token' })}>توکن منقضی</button>
        <button className="btn" type="button" disabled={!token} onClick={() => void call('POST', '/api/me/cart/items', authHeaders(token!, { 'Content-Type': 'application/json' }), { product_id: 1, qty: 1, user_id: 2 })}>
          افزودن با user_id جعلی
        </button>
      </div>
      {session ? <p className="note ok">توکن این زبانه برای {session.user.name}: <code>{session.token}</code></p> : null}
      <Show exchange={exchange} />
      {tables ? <Dump text={tables} /> : null}
    </Bench>
  );
}

export function SearchPlay() {
  const [q, setQ] = useState('دفتر');
  const [maxPrice, setMaxPrice] = useState(70000);
  const [exchange, setExchange] = useState<Exchange | null>(null);
  const [logView, setLogView] = useState('');

  async function simple() {
    const url = `/api/products?q=${encodeURIComponent(q)}`;
    const res = await api(url);
    setExchange({ request: requestText({ method: 'GET', url }), status: res.status, text: res.text });
    setLogView(`نوار آدرس و لاگ دسترسی:\nGET ${url}\nکلمهٔ جستجو این‌جا دیده می‌شود.`);
  }

  async function complex() {
    const url = '/api/products/search';
    const body = { q, max_price_toman: maxPrice, min_stock: 1, exclude_ids: [] as number[], sort: 'price_asc' };
    const res = await api(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    setExchange({
      request: requestText({ method: 'POST', url, headers: { 'Content-Type': 'application/json' }, body }),
      status: res.status,
      text: res.text,
    });
    setLogView(
      `نوار آدرس و لاگ دسترسی پیش‌فرض:\nPOST ${url}\nشرطها در بدنه هستند و در این خط دیده نمی‌شوند.\nاگر برنامه بدنه را هم لاگ کند، همان شرطها آن‌جا هستند.\nHTTPS برای هر دو روش لازم است؛ این کادر جای رمزنگاری مسیر نیست.`,
    );
  }

  return (
    <Bench title="میز آزمایش · جستجوی ساده و جستجوی ساخت‌یافته" hint="هیچ‌کدام سبد یا موجودی را عوض نمی‌کنند.">
      <div className="row">
        <label className="field">
          کلمه
          <input value={q} onChange={(event) => setQ(event.target.value)} />
        </label>
        <label className="field">
          سقف قیمت تومان
          <input type="number" value={maxPrice} onChange={(event) => setMaxPrice(Number(event.target.value))} />
        </label>
        <button className="btn" type="button" onClick={() => void simple()}>GET ساده</button>
        <button className="btn" type="button" onClick={() => void complex()}>POST با چند شرط</button>
      </div>
      <Show exchange={exchange} />
      {logView ? <p className="note">{logView}</p> : null}
    </Bench>
  );
}
