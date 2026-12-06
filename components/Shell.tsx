'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { lessons, sections } from '@/lib/lessons';
import { api } from '@/lib/browser';
import { clearSession } from './session';

const KEY = 'lab-api-progress-v1';

type Progress = { done: string[]; mark: (slug: string) => void };

const ProgressContext = createContext<Progress>({ done: [], mark: () => {} });

export function useProgress() {
  return useContext(ProgressContext);
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [done, setDone] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [resetMsg, setResetMsg] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) setDone(parsed.filter((item) => typeof item === 'string'));
      }
    } catch {
      /* keep empty */
    }
  }, []);

  const mark = useCallback((slug: string) => {
    setDone((prev) => {
      if (prev.includes(slug)) return prev;
      const next = [...prev, slug];
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  async function resetData() {
    if (!window.confirm('دادهٔ نمونه از نو ساخته شود؟ توکن ورود این زبانه هم پاک می‌شود.')) return;
    await api('/api/lab/reset', { method: 'POST' });
    clearSession();
    window.dispatchEvent(new Event('lab-reset'));
    setResetMsg('دادهٔ نمونه برگشت.');
  }

  return (
    <ProgressContext.Provider value={{ done, mark }}>
      <div className="app-shell">
        <aside className={open ? 'nav open' : 'nav'}>
          <Link href="/" className="brand">
            <span className="brand-mark">آ</span>
            <span>
              <strong>آزمایشگاه API و دیتابیس</strong>
              <span>هفده درس، دو سناریو</span>
            </span>
          </Link>
          <div className="progress-pill">
            {done.length} از {lessons.length} درس تمام شده
          </div>
          <button className="btn secondary nav-toggle" type="button" onClick={() => setOpen((value) => !value)}>
            {open ? 'بستن فهرست' : 'فهرست درس‌ها'}
          </button>
          <div className="nav-scroll">
            {sections.map((section) => (
              <div key={section.id}>
                <div className="section-label">بخش {section.id}. {section.title}</div>
                {lessons
                  .filter((lesson) => lesson.section === section.id)
                  .map((lesson) => {
                    const href = `/lessons/${lesson.slug}`;
                    const cls = [
                      'lesson-link',
                      pathname === href ? 'current' : '',
                      done.includes(lesson.slug) ? 'done' : '',
                    ]
                      .filter(Boolean)
                      .join(' ');
                    return (
                      <Link key={lesson.slug} href={href} className={cls} onClick={() => setOpen(false)}>
                        <small>{done.includes(lesson.slug) ? '✓' : lesson.n}</small>
                        <span>{lesson.title}</span>
                      </Link>
                    );
                  })}
              </div>
            ))}
            <div className="section-label">سنجش</div>
            <Link href="/review" className="review-link" onClick={() => setOpen(false)}>
              مرور و پاسخ‌ها
            </Link>
            <div className="nav-actions">
              <button className="btn ghost" type="button" onClick={() => void resetData()}>
                بازنشانی دادهٔ نمونه
              </button>
              {resetMsg ? <span className="note ok">{resetMsg}</span> : null}
            </div>
          </div>
        </aside>
        <div className="main">
          <div className="page">{children}</div>
        </div>
      </div>
    </ProgressContext.Provider>
  );
}
