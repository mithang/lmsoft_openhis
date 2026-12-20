import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { parseBaseEnvelope } from '@/lib/base-api';

/**
 * dot-2082 (verify77 residual): wrapper cục bộ ZodType<T> cũ suy T thành
 * input của guard shared-types -> ZodType<T, Def, unknown> để T là
 * OUTPUT (mẫu ApiClient.post dot-2081, catalog web-cis). Runtime không
 * đổi: vẫn safeParse rồi trả parsed data.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2082 web-base-hosp wrapper output-type', () => {
  it('catalog rowSchema output-type', () => {
    expect(src('src/lib/catalog.ts')).toContain('rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>');
    expect(src('src/lib/catalog.ts')).not.toContain('rowSchema: z.ZodType<T>,');
  });
  it('parseBaseEnvelope/postBase output-type', () => {
    expect(src('src/lib/base-api.ts')).toContain(
      'parseBaseEnvelope<T>(json: unknown, dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>)',
    );
    expect(src('src/lib/base-api.ts')).toContain(
      'postBase<T>(path: string, body: unknown, dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>)',
    );
  });
  it('runtime: schema transform trả OUTPUT đã parse', () => {
    const schema = z.object({ n: z.unknown().transform((v) => (typeof v === 'number' ? v : null)) });
    const out = parseBaseEnvelope({ code: 10000, data: { n: 'rác' } }, schema);
    const n: number | null = out.n;
    expect(n).toBeNull();
  });
});
