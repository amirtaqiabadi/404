import type { Database } from 'sql.js';

const provinces: [number, string][] = [
  [1, 'آذربایجان شرقی'],
  [2, 'آذربایجان غربی'],
  [3, 'اردبیل'],
  [4, 'اصفهان'],
  [5, 'البرز'],
  [6, 'ایلام'],
  [7, 'بوشهر'],
  [8, 'تهران'],
  [9, 'چهارمحال و بختیاری'],
  [10, 'خراسان جنوبی'],
  [11, 'خراسان رضوی'],
  [12, 'خراسان شمالی'],
  [13, 'خوزستان'],
  [14, 'زنجان'],
  [15, 'سمنان'],
  [16, 'سیستان و بلوچستان'],
  [17, 'فارس'],
  [18, 'قزوین'],
  [19, 'قم'],
  [20, 'کردستان'],
  [21, 'کرمان'],
  [22, 'کرمانشاه'],
  [23, 'کهگیلویه و بویراحمد'],
  [24, 'گلستان'],
  [25, 'گیلان'],
  [26, 'لرستان'],
  [27, 'مازندران'],
  [28, 'مرکزی'],
  [29, 'هرمزگان'],
  [30, 'همدان'],
  [31, 'یزد'],
  [32, 'منطقه آموزشی'],
];

/** [province_id, name, is_capital] */
const cities: [number, string, number][] = [
  [1, 'تبریز', 1],
  [1, 'مراغه', 0],
  [1, 'مرند', 0],
  [2, 'ارومیه', 1],
  [2, 'خوی', 0],
  [3, 'اردبیل', 1],
  [3, 'مشگین‌شهر', 0],
  [4, 'اصفهان', 1],
  [4, 'کاشان', 0],
  [4, 'نجف‌آباد', 0],
  [4, 'خمینی‌شهر', 0],
  [5, 'کرج', 1],
  [5, 'نظرآباد', 0],
  [5, 'فردیس', 0],
  [6, 'ایلام', 1],
  [7, 'بوشهر', 1],
  [8, 'تهران', 1],
  [8, 'ری', 0],
  [8, 'شمیرانات', 0],
  [8, 'اسلامشهر', 0],
  [8, 'شهریار', 0],
  [8, 'قدس', 0],
  [8, 'ورامین', 0],
  [8, 'دماوند', 0],
  [8, 'پاکدشت', 0],
  [8, 'رباط‌کریم', 0],
  [8, 'پیشوا', 0],
  [8, 'پردیس', 0],
  [9, 'شهرکرد', 1],
  [10, 'بیرجند', 1],
  [11, 'مشهد', 1],
  [11, 'نیشابور', 0],
  [11, 'سبزوار', 0],
  [11, 'تربت‌حیدریه', 0],
  [12, 'بجنورد', 1],
  [13, 'اهواز', 1],
  [13, 'آبادان', 0],
  [13, 'دزفول', 0],
  [13, 'ماهشهر', 0],
  [14, 'زنجان', 1],
  [15, 'سمنان', 1],
  [15, 'شاهرود', 0],
  [16, 'زاهدان', 1],
  [16, 'زابل', 0],
  [16, 'چابهار', 0],
  [17, 'شیراز', 1],
  [17, 'مرودشت', 0],
  [17, 'جهرم', 0],
  [17, 'کازرون', 0],
  [18, 'قزوین', 1],
  [19, 'قم', 1],
  [20, 'سنندج', 1],
  [20, 'سقز', 0],
  [21, 'کرمان', 1],
  [21, 'رفسنجان', 0],
  [21, 'سیرجان', 0],
  [21, 'بم', 0],
  [22, 'کرمانشاه', 1],
  [23, 'یاسوج', 1],
  [24, 'گرگان', 1],
  [24, 'گنبدکاووس', 0],
  [25, 'رشت', 1],
  [25, 'بندرانزلی', 0],
  [25, 'لاهیجان', 0],
  [25, 'رودسر', 0],
  [26, 'خرم‌آباد', 1],
  [26, 'بروجرد', 0],
  [26, 'دورود', 0],
  [27, 'ساری', 1],
  [27, 'بابل', 0],
  [27, 'آمل', 0],
  [27, 'قائم‌شهر', 0],
  [27, 'چالوس', 0],
  [28, 'اراک', 1],
  [28, 'ساوه', 0],
  [29, 'بندرعباس', 1],
  [29, 'قشم', 0],
  [29, 'میناب', 0],
  [30, 'همدان', 1],
  [30, 'ملایر', 0],
  [31, 'یزد', 1],
  [31, 'میبد', 0],
  [31, 'اردکان', 0],
];

const products: [number, string, number, number, string][] = [
  [1, 'دفتر ۱۰۰ برگ جلد سخت', 85000, 18, 'NB-100'],
  [2, 'دفتر ۴۰ برگ', 28000, 40, 'NB-40'],
  [3, 'دفتر نقاشی A4', 54000, 22, 'DR-A4'],
  [4, 'خودکار آبی', 15000, 80, 'PN-BL'],
  [5, 'مداد مشکی', 8000, 120, 'PC-HB'],
  [6, 'پاک‌کن', 7000, 60, 'ER-01'],
  [7, 'تراش', 18000, 30, 'SH-01'],
  [8, 'خط‌کش ۲۰ سانتی', 22000, 25, 'RL-20'],
  [9, 'جامدادی', 96000, 14, 'CS-01'],
  [10, 'دفتر ۸۰ برگ', 64000, 6, 'NB-80'],
  [11, 'ماژیک هایلایت', 27000, 33, 'HL-01'],
  [12, 'کاغذ A4 بسته صدبرگی', 125000, 16, 'PP-A4'],
  [13, 'چسب ماتیکی', 24000, 28, 'GL-01'],
  [14, 'پوشه دکمه‌دار', 19000, 40, 'FL-01'],
  [15, 'دفترچه یادداشت جیبی', 36000, 0, 'NT-PK'],
];

export const RACE_PRODUCT_ID = 10;
export const DEMO_OTP = '123456';
export const EXPIRED_TOKEN = 'demo-expired-token';

export const subtitles: Record<number, string> = {
  1: 'جلد سخت، مناسب کلاس',
  9: 'برزنتی، یک زیپ',
  12: 'هشتاد گرم',
};

export function seed(db: Database) {
  db.exec(`
    CREATE TABLE provinces (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL
    );

    CREATE TABLE cities (
      id INTEGER PRIMARY KEY,
      province_id INTEGER NOT NULL REFERENCES provinces(id),
      name TEXT NOT NULL,
      is_capital INTEGER NOT NULL DEFAULT 0 CHECK (is_capital IN (0, 1))
    );

    CREATE TABLE users (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      mobile TEXT NOT NULL UNIQUE
    );

    CREATE TABLE sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      expires_at TEXT NOT NULL
    );

    CREATE TABLE products (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      price_toman INTEGER NOT NULL,
      stock INTEGER NOT NULL,
      sku TEXT NOT NULL UNIQUE
    );

    CREATE TABLE carts (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id)
    );

    CREATE TABLE cart_items (
      id INTEGER PRIMARY KEY,
      cart_id INTEGER NOT NULL REFERENCES carts(id),
      product_id INTEGER NOT NULL REFERENCES products(id),
      qty INTEGER NOT NULL CHECK (qty > 0),
      note TEXT,
      UNIQUE (cart_id, product_id)
    );

    CREATE TABLE orders (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      status TEXT NOT NULL,
      total_toman INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE order_items (
      id INTEGER PRIMARY KEY,
      order_id INTEGER NOT NULL REFERENCES orders(id),
      product_id INTEGER NOT NULL REFERENCES products(id),
      qty INTEGER NOT NULL,
      unit_price_toman INTEGER NOT NULL
    );

    CREATE TABLE idempotency_keys (
      user_id INTEGER NOT NULL REFERENCES users(id),
      key TEXT NOT NULL,
      request_hash TEXT NOT NULL,
      status_code INTEGER NOT NULL,
      response_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, key)
    );

    CREATE TABLE favorites (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      product_id INTEGER NOT NULL REFERENCES products(id),
      priority INTEGER NOT NULL,
      deleted_at TEXT,
      UNIQUE (user_id, product_id)
    );
  `);

  const insertProvince = db.prepare('INSERT INTO provinces (id, name) VALUES (?, ?)');
  for (const [id, name] of provinces) {
    insertProvince.run([id, name]);
  }
  insertProvince.free();

  const insertCity = db.prepare(
    'INSERT INTO cities (province_id, name, is_capital) VALUES (?, ?, ?)',
  );
  for (const [provinceId, name, isCapital] of cities) {
    insertCity.run([provinceId, name, isCapital]);
  }
  insertCity.free();

  db.run(
    `INSERT INTO users (id, name, mobile) VALUES
      (1, 'سارا محمدی', '09121234567'),
      (2, 'رضا کاظمی', '09359876543')`,
  );

  db.run(
    `INSERT INTO sessions (token, user_id, expires_at) VALUES (?, 1, '2020-01-01T00:00:00.000Z')`,
    [EXPIRED_TOKEN],
  );

  const insertProduct = db.prepare(
    'INSERT INTO products (id, name, price_toman, stock, sku) VALUES (?, ?, ?, ?, ?)',
  );
  for (const row of products) insertProduct.run(row);
  insertProduct.free();

  db.exec(
    `INSERT INTO carts (id, user_id) VALUES (1, 1), (2, 2);
     INSERT INTO cart_items (id, cart_id, product_id, qty, note) VALUES
       (1, 1, 5, 2, NULL),
       (2, 2, 4, 1, NULL);
     INSERT INTO orders (id, user_id, status, total_toman, created_at) VALUES
       (1, 1, 'delivered', 28000, '2026-02-10T09:30:00.000Z');
     INSERT INTO order_items (id, order_id, product_id, qty, unit_price_toman) VALUES
       (1, 1, 2, 1, 28000);
     INSERT INTO favorites (id, user_id, product_id, priority, deleted_at) VALUES
       (1, 1, 1, 2, NULL),
       (2, 1, 6, 4, '2024-11-01T08:00:00.000Z'),
       (3, 2, 3, 1, NULL);`,
  );
}
