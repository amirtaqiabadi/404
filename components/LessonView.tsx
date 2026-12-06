'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Lesson } from '@/lib/lessons';
import { lessonNeighbors, sections } from '@/lib/lessons';
import { Playground } from './play';
import { useProgress } from './Shell';
import { Rich } from './ui';

export function LessonView({ lesson }: { lesson: Lesson }) {
  const section = sections.find((item) => item.id === lesson.section);
  const { prev, next } = lessonNeighbors(lesson.n);
  const { done, mark } = useProgress();
  const storageKey = `lab-predict-${lesson.n}`;
  const [choice, setChoice] = useState('');
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as { choice?: string; revealed?: boolean };
      if (saved.choice) setChoice(saved.choice);
      if (saved.revealed) setRevealed(true);
    } catch {
      /* ignore broken storage */
    }
  }, [storageKey]);

  function reveal() {
    if (!choice) return;
    setRevealed(true);
    localStorage.setItem(storageKey, JSON.stringify({ choice, revealed: true }));
  }

  return (
    <article>
      <p className="kicker">
        بخش {lesson.section}. {section?.title} · درس {lesson.n} از ۱۷
      </p>
      <h1>{lesson.title}</h1>
      <p className="opening">{lesson.opening}</p>
      {lesson.paragraphs.map((paragraph) => (
        <p key={paragraph.slice(0, 24)}>
          <Rich text={paragraph} />
        </p>
      ))}
      <ul className="terms">
        {lesson.terms.map((term) => (
          <li key={term.en}>
            <em>{term.en}</em> — {term.fa}
          </li>
        ))}
      </ul>
      <h2>مثال</h2>
      <p>{lesson.exampleIntro}</p>
      <Playground n={lesson.n} />
      <section className="callout exercise">
        <h2>تمرین</h2>
        <p>{lesson.exercise}</p>
      </section>
      <section className="callout predict">
        <h2>پیش‌بینی</h2>
        <p>{lesson.predict.prompt}</p>
        <div className="choices">
          {lesson.predict.options.map((option) => (
            <label key={option.id}>
              <input
                type="radio"
                name={`predict-${lesson.n}`}
                checked={choice === option.id}
                onChange={() => {
                  setChoice(option.id);
                  setRevealed(false);
                }}
              />
              <span>{option.text}</span>
            </label>
          ))}
        </div>
        <button className="btn" type="button" disabled={!choice} onClick={reveal}>
          ثبت پیش‌بینی و دیدن نتیجه
        </button>
        {revealed ? (
          <div className="answer" style={{ marginTop: '0.7rem' }}>
            <p>
              انتخاب شما {choice === lesson.predict.correct ? 'با رفتار این آزمایشگاه یکی است.' : 'با رفتار این آزمایشگاه فرق دارد.'}{' '}
              گزینهٔ هم‌خوان: {lesson.predict.correct}
            </p>
            <p>{lesson.predict.explanation}</p>
          </div>
        ) : null}
      </section>
      <section className="callout discuss">
        <h2>کلاس</h2>
        <p>{lesson.discussion}</p>
      </section>
      <details className="callout teacher">
        <summary>یادداشت مدرس</summary>
        <p>{lesson.teacher}</p>
      </details>
      <p>
        <button className="btn secondary" type="button" onClick={() => mark(lesson.slug)}>
          {done.includes(lesson.slug) ? 'این درس تمام شده است' : 'این درس را تمام کردم'}
        </button>
      </p>
      <nav className="pager">
        {prev ? <Link href={`/lessons/${prev.slug}`}>درس {prev.n}: {prev.title}</Link> : <span />}
        {next ? <Link href={`/lessons/${next.slug}`}>درس {next.n}: {next.title}</Link> : <Link href="/review">مرور</Link>}
      </nav>
    </article>
  );
}
