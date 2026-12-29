import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2082 (verify77 residual): wrapper cục bộ ZodType<T> cũ suy T thành
 * input của guard shared-types -> ZodType<T, Def, unknown> để T là
 * OUTPUT (mẫu ApiClient.post dot-2081, catalog web-cis). Runtime không
 * đổi: vẫn safeParse rồi trả parsed data.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2082 web-base-web wrapper output-type', () => {
  it('catalog rowSchema output-type', () => {
    expect(src('src/lib/catalog.ts')).toContain('rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>');
    expect(src('src/lib/catalog.ts')).not.toContain('rowSchema: z.ZodType<T>,');
  });
  it('parseBaseEnvelope/postBase output-type', () => {
    expect(src('src/lib/base-api.ts')).toContain(
      'parseBaseEnvelope<T>(json: unknown, dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>)',
    );
    // dot-3417: dot-3382 body là factory để nonce identitySig dựng mới mỗi attempt.
    expect(src('src/lib/base-api.ts')).toContain('async function postBase<T>(');
    expect(src('src/lib/base-api.ts')).toContain('body: unknown | (() => unknown),');
    expect(src('src/lib/base-api.ts')).toContain(
      'dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>,',
    );
  });
});
