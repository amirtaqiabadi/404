import assert from 'node:assert/strict';
import { get, getDb, run } from '../lib/db';
import { validateStudentSql } from '../lib/sandbox';

async function main() {
  const [first, second] = await Promise.all([getDb(), getDb()]);
  assert.equal(first, second, 'concurrent cold requests must share one seeded database');
  const later = await getDb();
  assert.equal(later, first, 'a later request must see the database the first caller mutated');

  run(
    first,
    "INSERT INTO cities (province_id, name, is_capital) VALUES (32, 'concurrency-probe', 0)",
  );
  const seen = get(later, 'SELECT name FROM cities WHERE name = ?', ['concurrency-probe']);
  assert.equal(String(seen?.name), 'concurrency-probe');

  const literals = [
    { sql: "SELECT 'a--b' AS value", expected: 'a--b' },
    { sql: "SELECT 'a/*b*/c' AS value", expected: 'a/*b*/c' },
  ];
  for (const item of literals) {
    const validated = validateStudentSql(item.sql);
    assert.equal(validated.ok, true, item.sql);
    if (!validated.ok) continue;
    assert.equal(validated.sql, item.sql);
    const result = first.exec(validated.sql);
    assert.equal(String(result[0]?.values[0]?.[0]), item.expected);
  }

  for (const sql of [
    'SELECT 1; SELECT 2',
    "ATTACH DATABASE 'x.db' AS other",
    "INSERT INTO sqlite_master (type, name, tbl_name, rootpage, sql) VALUES ('table','x','x',0,'')",
    'BEGIN',
    "SELECT 'a--b' AS value; DROP TABLE products",
  ]) {
    assert.equal(validateStudentSql(sql).ok, false, sql);
  }

  const embeddedSemicolon = validateStudentSql("SELECT 'a;b' AS value");
  assert.equal(embeddedSemicolon.ok, true);
  if (embeddedSemicolon.ok) {
    assert.equal(embeddedSemicolon.sql, "SELECT 'a;b' AS value");
    const result = first.exec(embeddedSemicolon.sql);
    assert.equal(String(result[0]?.values[0]?.[0]), 'a;b');
  }

  console.log('review checks passed');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
