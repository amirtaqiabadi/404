'use client';

import Link from 'next/link';
import { lessons, sections } from '@/lib/lessons';
import { useProgress } from './Shell';

export function HomeView() {
  const { done } = useProgress();
  return (
    <>
      <p className="kicker">خودخوان و قابل تدریس در کلاس</p>
      <header className="hero">
        <h1>آزمایشگاه API و دیتابیس</h1>
        <p className="lede">
          برای مدیر محصول، طراح، و هر کسی که می‌خواهد بفهمد یک محصول وب چطور کار می‌کند،
          بدون این‌که لازم باشد برنامه‌نویس باشد. هر درس با یک پرسش واقعی شروع می‌شود،
          اصطلاح انگلیسی را کنار توضیح فارسی می‌گذارد، یک میز آزمایش دارد، یک پیش‌بینی
          می‌خواهد، و یک پرسش برای بحث کلاس دارد.
        </p>
      </header>
      <div className="scenario-row">
        <article className="scenario">
          <strong>سناریوی الف · استان‌ها و شهرهای ایران</strong>
          <p>خواندن، فیلتر، و صفحه‌بندی. تهران چند شهر دارد، یک استان آموزشی عمداً هیچ شهری ندارد، و شناسهٔ ۹۹۹ وجود ندارد.</p>
        </article>
        <article className="scenario">
          <strong>سناریوی ب · فروشگاه لوازم‌تحریر</strong>
          <p>ورود با رمز نمونه، سبد، سفارش، موجودی، و علاقه‌مندی. قیمت‌ها تومان‌اند و همهٔ حساب‌ها ساختگی‌اند.</p>
        </article>
      </div>
      <p>
        پیشرفت در همین مرورگر می‌ماند. دادهٔ نمونه با دکمهٔ نوار کناری از نو ساخته می‌شود و تیک درس‌ها را پاک نمی‌کند.
        سنجش آخر پنج موقعیت است با پاسخ نمونه، بعد از این‌که خودتان نوشتید.
      </p>
      {sections.map((section) => (
        <section className="section-block" key={section.id}>
          <h2>بخش {section.id}. {section.title}</h2>
          <p>{section.lede}</p>
          {lessons
            .filter((lesson) => lesson.section === section.id)
            .map((lesson) => (
              <Link
                key={lesson.slug}
                href={`/lessons/${lesson.slug}`}
                className={done.includes(lesson.slug) ? 'lesson-row done' : 'lesson-row'}
              >
                <span className="done-dot" aria-hidden />
                <span>
                  <b>درس {lesson.n}.</b> {lesson.title}
                </span>
                <span>{done.includes(lesson.slug) ? 'تمام' : 'شروع'}</span>
              </Link>
            ))}
        </section>
      ))}
      <p>
        <Link className="btn" href="/review">رفتن به مرور</Link>
      </p>
    </>
  );
}
