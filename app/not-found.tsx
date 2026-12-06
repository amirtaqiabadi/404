import Link from 'next/link';

export default function NotFound() {
  return (
    <>
      <h1>این صفحه در دوره نیست</h1>
      <p>فهرست درس‌ها از خانه شروع می‌شود.</p>
      <Link className="btn" href="/">
        بازگشت به خانه
      </Link>
    </>
  );
}
