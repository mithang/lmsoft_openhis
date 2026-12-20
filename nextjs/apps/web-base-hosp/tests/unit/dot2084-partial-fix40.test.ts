import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
/**
 * dot-2084 (verify79 partial-fix40): bỏ cast `as (unknown as) z.ZodType<...>`
 * thừa ở base-hosp (post/postBase input-unknown dot-2081/2082, T là OUTPUT);
 * callBase schema chọn theo kind khai rõ ZodType<unknown,Def,unknown>.
 * Runtime safeParse không đổi.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2084 web-base-hosp residual ZodType cast', () => {
  it('khóa nguồn: không còn cast ZodType ở lib base-hosp đã chạm', () => {
    for (const f of ['base-api.ts', 'catalog.ts', 'hosp-api.ts', 'manage-api.ts', 'notice.ts', 'ward-bed.ts']) {
      expect(src(`src/lib/${f}`)).not.toMatch(/as (unknown as )?z\.ZodType</);
    }
    expect(src('src/lib/base-api.ts')).toContain(
      'const schema: z.ZodType<unknown, z.ZodTypeDef, unknown> =',
    );
  });
});
