'use client';

import { useEffect, useMemo, useState } from 'react';
import { api, pretty } from '@/lib/browser';
import { Bench, DataTable, Dump, StatusPill, requestText } from '../ui';

type Province = { id: number; name: string };
type CityBody = {
  province?: { id: number; name: string };
  data?: { id: number; name: string; is_capital: number }[];
  page?: number;
  page_size?: number;
  total?: number;
  order?: string;
  equivalent_sql?: { data: string; count: string };
  error?: string;
};

export function GeoPlay({ mode }: { mode: 'list' | 'cities' | 'filter' | 'page' }) {
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [picked, setPicked] = useState<Province | null>(null);
  const [provinceId, setProvinceId] = useState(8);
  const [q, setQ] = useState('');
  const [capitalOnly, setCapitalOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(mode === 'page' ? 4 : 5);
  const [keepPage, setKeepPage] = useState(false);
  const [appliedFilter, setAppliedFilter] = useState('8||0');
  const [resetNote, setResetNote] = useState('');
  const [request, setRequest] = useState('GET /api/provinces');
  const [resultText, setResultText] = useState('');
  const [status, setStatus] = useState<number | null>(null);
  const [body, setBody] = useState<CityBody | null>(null);
  const [sqlResult, setSqlResult] = useState<string>('');

  useEffect(() => {
    void api('/api/provinces').then((res) => {
      const data = (res.json as { data?: Province[] } | null)?.data ?? [];
      setProvinces(data);
    });
  }, []);

  const filterKey = `${provinceId}|${q.trim()}|${capitalOnly ? 1 : 0}`;

  async function loadCities(nextPage: number, id = provinceId) {
    let pageToUse = nextPage;
    if (mode === 'page' && !keepPage && filterKey !== appliedFilter) {
      pageToUse = 1;
      setPage(1);
      setResetNote('فیلتر عوض شد. صفحه به ۱ برگشت، چون سرور صفحهٔ قبلی شما را یادش نمی‌ماند.');
    } else if (mode === 'page' && keepPage && filterKey !== appliedFilter) {
      setResetNote('فیلتر عوض شد ولی صفحه را عمداً نگه داشتیم تا پنجرهٔ خالی را ببینید.');
    } else {
      setResetNote('');
    }
    setAppliedFilter(filterKey);
    const params = new URLSearchParams();
    if (mode === 'filter' || mode === 'page') {
      if (q.trim()) params.set('q', q.trim());
      if (capitalOnly) params.set('capital_only', '1');
    }
    if (mode === 'page') {
      params.set('page', String(pageToUse));
      params.set('page_size', String(pageSize));
    }
    const qs = params.toString();
    const url = `/api/provinces/${id}/cities${qs ? `?${qs}` : ''}`;
    setRequest(requestText({ method: 'GET', url }));
    const res = await api(url);
    setStatus(res.status);
    setResultText(res.text || '∅');
    setBody((res.json as CityBody) ?? null);
  }

  async function loadProvinces() {
    const url = '/api/provinces';
    setRequest(requestText({ method: 'GET', url }));
    const res = await api(url);
    setStatus(res.status);
    setResultText(res.text || '∅');
    const data = (res.json as { data?: Province[] } | null)?.data ?? [];
    setProvinces(data);
  }

  async function runEquivalent(which: 'data' | 'count') {
    const sql = body?.equivalent_sql?.[which];
    if (!sql) return;
    const res = await api('/api/lab/sql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sql }),
    });
    setSqlResult(res.text);
  }

  const columns = useMemo(() => ['id', 'name', 'is_capital'], []);

  return (
    <Bench
      title="میز آزمایش · استان و شهر"
      hint="درخواست‌ها به route handler همین برنامه می‌روند."
    >
      {mode === 'list' ? (
        <>
          <div className="row">
            <button className="btn" type="button" onClick={() => void loadProvinces()}>
              فراخوانی GET /api/provinces
            </button>
          </div>
          {provinces.length > 0 ? (
            <div className="row">
              {provinces.map((province) => (
                <button
                  key={province.id}
                  className={picked?.id === province.id ? 'btn' : 'btn secondary'}
                  type="button"
                  onClick={() => setPicked(province)}
                >
                  {province.name}
                </button>
              ))}
            </div>
          ) : null}
          {picked ? (
            <p className="note ok">
              روی صفحه نام «{picked.name}» می‌ماند. شناسهٔ ذخیره‌شده برای درخواست بعدی: {picked.id}
            </p>
          ) : (
            <p className="note">بعد از گرفتن فهرست، یک استان را انتخاب کنید. نام دیده می‌شود و شناسه نگه داشته می‌شود.</p>
          )}
        </>
      ) : null}

      {mode !== 'list' ? (
        <>
          <div className="row">
            <label className="field">
              استان
              <select
                value={provinceId}
                onChange={(event) => setProvinceId(Number(event.target.value))}
              >
                {provinces.map((province) => (
                  <option key={province.id} value={province.id}>
                    {province.id} — {province.name}
                  </option>
                ))}
              </select>
            </label>
            {mode === 'cities' ? (
              <>
                <button className="btn secondary" type="button" onClick={() => void loadCities(1, 8)}>
                  تهران
                </button>
                <button className="btn secondary" type="button" onClick={() => void loadCities(1, 32)}>
                  منطقهٔ آموزشی، بدون شهر
                </button>
                <button className="btn secondary" type="button" onClick={() => void loadCities(1, 999)}>
                  شناسهٔ ۹۹۹
                </button>
              </>
            ) : null}
          </div>
          {mode === 'filter' || mode === 'page' ? (
            <div className="row">
              <label className="field">
                جستجوی نام (q)
                <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="مثلاً شهر یا شیراز" />
              </label>
              <label className="row">
                <input
                  type="checkbox"
                  checked={capitalOnly}
                  onChange={(event) => setCapitalOnly(event.target.checked)}
                />
                فقط مرکز استان
              </label>
              <button className="btn ghost" type="button" onClick={() => { setQ('شیراز'); setCapitalOnly(false); }}>
                پر کردن جستجوی بی‌نتیجه
              </button>
            </div>
          ) : null}
          {mode === 'page' ? (
            <div className="row">
              <label className="field">
                page
                <input
                  type="number"
                  min={1}
                  value={page}
                  onChange={(event) => setPage(Number(event.target.value))}
                />
              </label>
              <label className="field">
                page_size
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={pageSize}
                  onChange={(event) => setPageSize(Number(event.target.value))}
                />
              </label>
              <label className="row">
                <input
                  type="checkbox"
                  checked={keepPage}
                  onChange={(event) => setKeepPage(event.target.checked)}
                />
                اگر فیلتر عوض شد، صفحه را بازنشانی نکن
              </label>
            </div>
          ) : null}
          <div className="row">
            <button className="btn" type="button" onClick={() => void loadCities(page)}>
              اجرای درخواست شهرها
            </button>
          </div>
          {resetNote ? <p className="note warn">{resetNote}</p> : null}
        </>
      ) : null}

      <Dump text={request} />
      {status !== null ? (
        <>
          <p>
            وضعیت <StatusPill status={status} />
            {body && typeof body.total === 'number' ? ` · total = ${body.total}` : ''}
            {body?.order ? ` · ترتیب: ${body.order}` : ''}
          </p>
          <Dump text={resultText} />
          {body?.data ? (
            <DataTable
              columns={columns}
              rows={body.data.map((city) => [city.id, city.name, city.is_capital])}
            />
          ) : null}
          {mode === 'page' && body?.equivalent_sql ? (
            <div className="row">
              <button className="btn secondary" type="button" onClick={() => void runEquivalent('data')}>
                اجرای SQL همین صفحه
              </button>
              <button className="btn secondary" type="button" onClick={() => void runEquivalent('count')}>
                اجرای SQL شمارش total
              </button>
            </div>
          ) : null}
          {sqlResult ? <Dump text={sqlResult} /> : null}
        </>
      ) : null}
    </Bench>
  );
}
