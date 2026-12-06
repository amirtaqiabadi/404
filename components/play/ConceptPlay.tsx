'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/browser';
import { Bench, Dump, StatusPill } from '../ui';

const CHAT = [
  'معلم: امروز سبد خرید را با یک دفتر واقعی دنبال می‌کنیم.',
  'سارا: پس هر کلیک یک درخواست تازه است؟',
  'معلم: برای فهرست استان‌ها بله. این گفتگو خودش روی یک اتصال باز مانده.',
  'رضا: یعنی لازم نیست هر بار بپرسم «حرف تازه‌ای هست؟»',
];

export function ConceptPlay({ n }: { n: 1 | 2 }) {
  const [count, setCount] = useState(0);
  const [status, setStatus] = useState<number | null>(null);
  const [names, setNames] = useState<string[]>([]);
  const [shown, setShown] = useState(1);

  useEffect(() => {
    if (n !== 1) return;
    const timer = window.setInterval(() => {
      setShown((value) => (value >= CHAT.length ? value : value + 1));
    }, 1600);
    return () => window.clearInterval(timer);
  }, [n]);

  async function callHttp() {
    const res = await api('/api/provinces');
    const data = (res.json as { data?: { name: string }[] } | null)?.data ?? [];
    setStatus(res.status);
    setNames(data.slice(0, 4).map((item) => item.name));
    setCount((value) => value + 1);
  }

  if (n === 2) {
    return (
      <Bench title="میز آزمایش · چهار سبک" hint="ادامهٔ دوره REST است. عددی از سهم بازار این‌جا نیست.">
        <div className="cards-4">
          <article>
            <h3>REST</h3>
            <p>هر چیز یک آدرس دارد. شهرهای تهران: <code>/api/provinces/8/cities</code>. خواندن با GET. همین را از درس بعد واقعاً صدا می‌زنیم.</p>
          </article>
          <article>
            <h3>GraphQL</h3>
            <p>اغلب یک آدرس، و متنی که می‌گوید فقط نام استان و تعداد شهرها را بده. به درد صفحه‌ای که ترکیب فیلدهایش زیاد عوض می‌شود.</p>
          </article>
          <article>
            <h3>gRPC</h3>
            <p>قرارداد سفت بین سرویس‌های پشتی. مرورگر معمولاً مستقیم با آن حرف نمی‌زند. برای فهرست قابل‌خواندن این درس ابزار دیگری است.</p>
          </article>
          <article>
            <h3>SOAP</h3>
            <p>پیام داخل پاکت XML. هنوز پای سامانه‌های سازمانی قدیمی هست. برای «نام استان‌ها را بده» پیچیده‌تر از نیاز این صفحه است.</p>
          </article>
        </div>
      </Bench>
    );
  }

  return (
    <Bench title="میز آزمایش · یک پاسخ در برابر یک خط باز" hint="سمت HTTP واقعی است. سمت گفتگو فقط سناریو است.">
      <div className="grid-2">
        <div>
          <h3>HTTP · سفارش تلفنی</h3>
          <button className="btn" type="button" onClick={() => void callHttp()}>
            درخواست فهرست استان‌ها
          </button>
          {status !== null ? (
            <>
              <p>
                گفتگوی شماره {count}: وضعیت <StatusPill status={status} />. پاسخ رسید و این گفتگو تمام شد.
                کلیک بعدی گفتگوی تازه‌ای است.
              </p>
              <Dump text={names.join('\n')} />
            </>
          ) : (
            <p className="note">هنوز درخواستی نرفته است.</p>
          )}
        </div>
        <div>
          <h3>WebSocket · گفتگوی کلاس</h3>
          <div className="chat">
            {CHAT.slice(0, shown).map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <p className="note">
            پیام‌ها بدون درخواست تازه ظاهر می‌شوند چون در این سناریو اتصال باز مانده است. این سرور وب‌سوکت ندارد.
          </p>
        </div>
      </div>
    </Bench>
  );
}
