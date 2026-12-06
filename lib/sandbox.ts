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

/** Comments outside quotes are removed. Quoted text, including `--` and `/*`, is copied unchanged. */
function scanSql(input: string): { executable: string; visible: string } {
  let executable = '';
  let visible = '';
  const length = input.length;
  let i = 0;

  while (i < length) {
    const char = input[i];
    const next = input[i + 1];

    if (char === "'" || char === '"' || char === '`') {
      const quote = char;
      let literal = quote;
      i += 1;
      while (i < length) {
        if (input[i] === quote) {
          if (input[i + 1] === quote) {
            literal += quote + quote;
            i += 2;
            continue;
          }
          literal += quote;
          i += 1;
          break;
        }
        literal += input[i];
        i += 1;
      }
      executable += literal;
      visible += quote === "'" ? "''" : literal;
      continue;
    }

    if (char === '-' && next === '-') {
      i += 2;
      while (i < length && input[i] !== '\n') i += 1;
      executable += ' ';
      visible += ' ';
      continue;
    }

    if (char === '/' && next === '*') {
      i += 2;
      while (i < length && !(input[i] === '*' && input[i + 1] === '/')) i += 1;
      if (i < length) i += 2;
      executable += ' ';
      visible += ' ';
      continue;
    }

    executable += char;
    visible += char;
    i += 1;
  }

  return { executable, visible };
}

export function validateStudentSql(
  raw: string,
): { ok: true; sql: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: 'دستوری نوشته نشده است.' };
  if (trimmed.length > 4000) {
    return { ok: false, error: 'دستور از حد این آزمایشگاه طولانی‌تر است.' };
  }

  const scanned = scanSql(trimmed);
  const sql = scanned.executable.replace(/;+\s*$/g, '').trim();
  const visible = scanned.visible.replace(/;+\s*$/g, '').trim();
  if (!sql) return { ok: false, error: 'دستوری نوشته نشده است.' };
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
