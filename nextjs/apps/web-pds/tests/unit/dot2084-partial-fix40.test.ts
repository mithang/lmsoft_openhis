import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
/**
 * dot-2084 (verify79 partial-fix40): bỏ cast `as z.ZodType<Output>` thừa
 * ở caller pds-api/catalog (post input-unknown dot-2081, T là OUTPUT);
 * sso-admin cast khớp chữ ký post. Runtime safeParse không đổi.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2084 web-pds residual ZodType cast', () => {
  it('khóa nguồn: không còn cast ZodType ở pds-api/catalog, sso-admin input-unknown', () => {
    for (const f of ['pds-api.ts', 'catalog.ts']) {
      expect(src(`src/lib/${f}`)).not.toMatch(/as (unknown as )?z\.ZodType</);
    }
    expect(src('src/lib/sso-admin.ts')).toContain('z.unknown() as z.ZodType<T, z.ZodTypeDef, unknown>');
  });
});
