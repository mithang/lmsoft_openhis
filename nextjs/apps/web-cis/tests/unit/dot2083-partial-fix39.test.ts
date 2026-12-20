import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import { NationSchema } from '@/lib/base-catalog';
/**
 * dot-2083 (verify78 partial-fix39): cis danh-muc SlugConfig.schema
 * ZodType<Record<string, unknown>> cũ ép 4 schema transform
 * (optStr/optNum) phải cast; nay input unknown (mẫu dot-2081/2082),
 * output vẫn Record cho filterByOrg. Kèm bỏ cast nội bộ
 * manage-api/catalog (wrapper đã output-type) + sso-admin cast khớp
 * chữ ký ApiClient.post. Runtime không đổi.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// Khóa compile-time: schema transform gán thẳng, không cast.
const _nationAsRecord: z.ZodType<Record<string, unknown>, z.ZodTypeDef, unknown> = NationSchema;
void _nationAsRecord;

describe('dot-2083 web-cis danh-muc output-type', () => {
  it('khóa nguồn: SlugConfig input unknown, không còn cast ZodType trần', () => {
    const route = src('src/app/api/danh-muc/[slug]/route.ts');
    expect(route).toContain('schema: z.ZodType<Record<string, unknown>, z.ZodTypeDef, unknown>;');
    expect(route).not.toContain('as z.ZodType');
    expect(src('src/lib/manage-api.ts')).not.toContain('schema as z.ZodType<T>');
    expect(src('src/lib/catalog.ts')).not.toContain('rowSchema as z.ZodType<T>');
    expect(src('src/lib/sso-admin.ts')).toContain('z.unknown() as z.ZodType<T, z.ZodTypeDef, unknown>');
  });

  it('runtime: NationSchema transform vẫn trả OUTPUT', () => {
    const parsed = NationSchema.parse({ mzId: 'x', mzmc: 456, zt: true });
    expect(parsed.mzId).toBeNull();
    expect(parsed.mzmc).toBe('456');
  });
});
