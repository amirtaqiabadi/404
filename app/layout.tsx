import type { Metadata } from 'next';
import { Vazirmatn } from 'next/font/google';
import { Shell } from '@/components/Shell';
import './globals.css';

const vazirmatn = Vazirmatn({
  subsets: ['arabic', 'latin'],
  display: 'swap',
  weight: ['400', '500', '600', '700', '800'],
});

export const metadata: Metadata = {
  title: 'آزمایشگاه API و دیتابیس',
  description: 'دورهٔ تعاملی برای فهمیدن کلاینت، API و SQL، مناسب خودخوانی و کلاس.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body className={vazirmatn.className}>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
