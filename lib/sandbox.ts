const WRITE_HEADS = new Set([
  'insert',
  'update',
  'delete',
  'drop',
  'alter',
  'create',
  'replace',
]);

const BLOCKED_HEADS = new Set([
  'begin',
  'commit',
  'rollback',
  'savepoint',
  'release',
  'attach',
  'detach',
  'end',
  'vacuum',
  'reindex',
]);

function stripCommentsAndStrings(sql: string) {
  const noBlock = sql.replace(/\/\*[\s\S]*?\*\//g, ' ');
  const noLine = noBlock.replace(/--[^\n]*/g, ' ');
  return noLine.replace(/'(?:[^']|'')*'/g, "''").replace(/"(?:[^"]|"")*"/g, '""');
}

export function validateStudentSql(
  raw: string,
): { ok: true; sql: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: 'دستوری نوشته نشده است.' };
  if (trimmed.length > 4000) {
    return { ok: false, error: 'دستور از حد این آزمایشگاه طولانی‌تر است.' };
  }

  let sql = trimmed.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ').trim();
  sql = sql.replace(/;+\s*$/g, '').trim();
  if (!sql) return { ok: false, error: 'دستوری نوشته نشده است.' };

  const visible = stripCommentsAndStrings(sql);
  if (visible.includes(';')) {
    return { ok: false, error: 'فقط یک دستور مجاز است. چند دستور را پشت سر هم نفرستید.' };
  }

  if (/\b(attach|detach|load_extension)\b/i.test(visible)) {
    return {
      ok: false,
      error: 'دستورهای ATTACH و load_extension در این آزمایشگاه بسته است.',
    };
  }

  if (/writable_schema/i.test(visible)) {
    return { ok: false, error: 'نوشتن روی sqlite_master مجاز نیست.' };
  }

  const head = visible.trim().match(/^([a-zA-Z]+)/)?.[1]?.toLowerCase() ?? '';
  if (BLOCKED_HEADS.has(head)) {
    return {
      ok: false,
      error:
        'کنترل تراکنش (BEGIN و COMMIT) و چند دستور سیستمی در آزمایشگاه SQL بسته است تا پایگاه مشترک کلاس قفل نشود. تراکنش را در درس هم‌زمانی، روی مسیر سفارش، می‌بینید.',
    };
  }

  const mentionsMaster = /\b(sqlite_master|sqlite_schema|sqlite_temp_master)\b/i.test(visible);
  const writes =
    WRITE_HEADS.has(head) ||
    /\b(insert|update|delete|drop|alter|create|replace)\b/i.test(visible);
  if (mentionsMaster && writes) {
    return { ok: false, error: 'نوشتن روی sqlite_master مجاز نیست.' };
  }

  return { ok: true, sql };
}
