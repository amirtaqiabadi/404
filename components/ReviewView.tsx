'use client';

import { useEffect, useState } from 'react';
import { reviewQuestions } from '@/lib/review';

export function ReviewView() {
  return (
    <>
      <p className="kicker">سنجش</p>
      <h1>مرور سناریوها</h1>
      <p>
        پنج موقعیت از همین فروشگاه و همین استان‌ها. اول جواب را با جملهٔ خودتان بنویسید،
        بعد پاسخ نمونه را باز کنید. پاسخ نمونه رفتار همین آزمایشگاه است، نه هر API دنیا.
      </p>
      <div className="review-list">
        {reviewQuestions.map((question) => (
          <Question key={question.id} id={question.id} title={question.title} scenario={question.scenario} answer={question.answer} />
        ))}
      </div>
    </>
  );
}

function Question({
  id,
  title,
  scenario,
  answer,
}: {
  id: string;
  title: string;
  scenario: string;
  answer: string;
}) {
  const key = `lab-review-${id}`;
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem(key);
    if (saved) setText(saved);
  }, [key]);
  return (
    <article className="q-card">
      <h2>{title}</h2>
      <p>{scenario}</p>
      <label className="field">
        جواب شما
        <textarea
          className="editor"
          style={{ direction: 'rtl', textAlign: 'right', fontFamily: 'inherit' }}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            localStorage.setItem(key, event.target.value);
          }}
        />
      </label>
      <button className="btn secondary" type="button" disabled={!text.trim()} onClick={() => setOpen(true)}>
        نشان دادن پاسخ نمونه
      </button>
      {open ? <div className="answer"><p>{answer}</p></div> : null}
    </article>
  );
}
