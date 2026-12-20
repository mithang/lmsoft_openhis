import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { buildLoginStatusOpr } from '../../src/lib/baseapi';

/**
 * dot-2082 (verify77 residual): web-sample total z.number() trần ->
 * int().nonnegative() fail-closed (mẫu dot-2080/2081). OperatorModel
 * post cũ đã hết đỏ nhờ ApiClient.post output-type dot-2081 — khóa
 * compile-time: userId phải là output string|null|undefined, không
 * phải input unknown của guard shared-types.
 */
type OperatorOut = Awaited<ReturnType<typeof buildLoginStatusOpr>>;
const userIdOf = (op: OperatorOut): string | null | undefined => op.userId;
void userIdOf;

describe('dot-2082 web-sample total + OperatorModel output', () => {
  it('khóa nguồn: không còn total z.number() trần', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('total: z.number().int().nonnegative()');
    expect(src).not.toMatch(/total: z\.number\(\)[,}]/);
  });
});
