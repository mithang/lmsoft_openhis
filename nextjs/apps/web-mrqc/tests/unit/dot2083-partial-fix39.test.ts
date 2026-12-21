import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ApplyListSchema, type ApplyList } from '@/lib/mrqc-api';
import type { z } from 'zod';
/**
 * dot-2083 (verify78 partial-fix39): mrqc callQc là wrapper ZodType<T>
 * cuối còn sót sau dot-2082 — T suy thành INPUT của transform
 * nullableStr/nullableNum nên 8 caller phải cast `as unknown as`.
 * Nay ZodType<T, Def, unknown> (mẫu ApiClient.post dot-2081) để T là
 * OUTPUT; bỏ cast, runtime safeParse không đổi. Kèm updated (số dòng
 * SysConfigSubmit đã sửa) z.number() trần -> int().nonnegative()
 * fail-closed (Infinity/âm/lẻ thành số dòng giả).
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// Khóa compile-time: schema transform gán thẳng vào output-type wrapper.
const _applyListAsOutput: z.ZodType<ApplyList, z.ZodTypeDef, unknown> = ApplyListSchema;
void _applyListAsOutput;

describe('dot-2083 web-mrqc callQc output-type', () => {
  it('khóa nguồn: callQc output-type, không còn cast caller, updated int nonnegative', () => {
    const api = src('src/lib/mrqc-api.ts');
    expect(api).toContain('schema: z.ZodType<T, z.ZodTypeDef, unknown>');
    expect(api).not.toContain('as unknown as z.ZodType');
    expect(api).toContain('updated: z.number().int().nonnegative()');
    expect(src('src/lib/manage-api.ts')).not.toContain('schema as z.ZodType<T>');
    expect(src('src/lib/sso-admin.ts')).toContain('z.unknown() as z.ZodType<T, z.ZodTypeDef, unknown>');
  });

  it('runtime: transform guard vẫn trả OUTPUT (sai kiểu -> null, không vỡ danh sách)', () => {
    const parsed = ApplyListSchema.parse({
      rows: [{ Id: true, PatName: 123, ApplyType: Number.POSITIVE_INFINITY }],
      total: 'x',
    });
    expect(parsed.rows[0].Id).toBeNull();
    expect(parsed.rows[0].PatName).toBe('123');
    expect(parsed.rows[0].ApplyType).toBeNull();
    expect(parsed.total).toBe(1); // dot-2113: total hỏng lùi số dòng thật
  });
});
