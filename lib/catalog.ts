import type { Database } from 'sql.js';
import { all, get, num } from './db';
import { subtitles } from './seed';

export type ProductRow = {
  id: number;
  name: string;
  price_toman: number;
  stock: number;
  sku: string;
};

function mapProduct(row: Record<string, unknown>): ProductRow {
  return {
    id: num(row.id as number),
    name: String(row.name),
    price_toman: num(row.price_toman as number),
    stock: num(row.stock as number),
    sku: String(row.sku),
  };
}

export function allProducts(db: Database): ProductRow[] {
  return all(db, 'SELECT id, name, price_toman, stock, sku FROM products ORDER BY id').map((row) =>
    mapProduct(row),
  );
}

export function findProduct(db: Database, id: number): ProductRow | null {
  const row = get(db, 'SELECT id, name, price_toman, stock, sku FROM products WHERE id = ?', [id]);
  return row ? mapProduct(row) : null;
}

export function toV1(product: ProductRow) {
  return { id: product.id, name: product.name, price: product.price_toman };
}

export function toV2(product: ProductRow) {
  const body: {
    id: number;
    name: string;
    title: string;
    price: number;
    price_unit: 'rial';
    subtitle?: string;
  } = {
    id: product.id,
    name: product.name,
    title: product.name,
    price: product.price_toman * 10,
    price_unit: 'rial',
  };
  const subtitle = subtitles[product.id];
  if (subtitle) body.subtitle = subtitle;
  return body;
}

export function toRenamed(product: ProductRow) {
  return {
    id: product.id,
    title: product.name,
    price: product.price_toman * 10,
    price_unit: 'rial' as const,
  };
}
