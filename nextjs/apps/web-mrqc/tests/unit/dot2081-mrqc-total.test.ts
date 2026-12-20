import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
/**
 * dot-2081: mrqc còn sót total z.number() trần (baseapi GetSysUserPage +
 * users SysUserPageDataSchema) — Infinity/âm/lẻ qua schema thành tổng
 * giả, JSON.stringify(Infinity) thành null ở BFF. Guard
 * int().nonnegative() fail-closed theo mẫu dot-2080 (8 portal khác).
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2081 web-mrqc total int nonnegative', () => {
  it('khóa nguồn: không còn total z.number() trần', () => {
    expect(src('src/lib/baseapi.ts')).toContain('total: z.number().int().nonnegative()');
    expect(src('src/lib/baseapi.ts')).not.toMatch(/total: z\.number\(\)[,}]/);
    expect(src('src/lib/users.ts')).toContain('total: z.number().int().nonnegative()');
    expect(src('src/lib/users.ts')).not.toMatch(/total: z\.number\(\)[,}]/);
  });
});
