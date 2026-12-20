import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2082 (verify77 residual): parseHerpEnvelope/postHerpJson ZodType<T>
 * cũ suy T thành input -> ZodType<T, Def, unknown> để T là OUTPUT
 * (mẫu ApiClient.post dot-2081). Runtime không đổi.
 */
describe('dot-2082 web-herp wrapper output-type', () => {
  it('parseHerpEnvelope/postHerpJson output-type', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/herp-api.ts'), 'utf8');
    expect(src).toContain('parseHerpEnvelope<T>(json: unknown, dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>)');
    expect(src).toContain('postHerpJson<T>(path: string, body: Record<string, unknown>, dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>)');
    expect(src).not.toContain('dataSchema: z.ZodType<T>)');
  });
});
