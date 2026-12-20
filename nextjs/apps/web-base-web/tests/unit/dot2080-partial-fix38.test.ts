import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ChargeItemPageSchema, MedicinePageSchema } from '@/lib/manage-api';
/**
 * dot-2080 partial-fix38: total bắt buộc còn sót dạng z.number() trần
 * (GetSysUserPage ở baseapi/users + Medicine/ChargeItem page ở manage-api) — Infinity/âm/lẻ qua
 * schema thành tổng giả, JSON.stringify(Infinity) thành null ở BFF.
 * Guard int().nonnegative() theo tiền lệ web-sett dot-1651 + manage-api
 * page schema: total thật (số nguyên >= 0) giữ nguyên, rác fail-closed.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2080 web-base-web total int nonnegative', () => {
  it('khóa nguồn: không còn total z.number() trần', () => {
    expect(src('src/lib/baseapi.ts')).toContain('total: z.number().int().nonnegative()');
    expect(src('src/lib/baseapi.ts')).not.toMatch(/total: z\.number\(\)[,}]/);
    expect(src('src/lib/users.ts')).toContain('total: z.number().int().nonnegative()');
    expect(src('src/lib/users.ts')).not.toMatch(/total: z\.number\(\)[,}]/);
    expect(src('src/lib/manage-api.ts')).toContain('total: z.number().int().nonnegative()');
    expect(src('src/lib/manage-api.ts')).not.toMatch(/total: z\.number\(\)[,}]/);
  });
  it('page schema: total thật giữ, Infinity/âm/lẻ/thiếu bị từ chối', () => {
    expect(MedicinePageSchema.parse({ rows: [], total: 0 }).total).toBe(0);
    expect(ChargeItemPageSchema.parse({ rows: [], total: 23949 }).total).toBe(23949);
    for (const bad of [Infinity, -1, 1.5, NaN, '7', null, undefined]) {
      expect(MedicinePageSchema.safeParse({ rows: [], total: bad }).success).toBe(false);
      expect(ChargeItemPageSchema.safeParse({ rows: [], total: bad }).success).toBe(false);
    }
  });
});
