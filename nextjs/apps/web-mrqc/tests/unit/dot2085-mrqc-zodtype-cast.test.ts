import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { OperatorModelSchema } from '@his-next/shared-types';
/**
 * dot-2085 (verify80 partial): cast ZodType cuối cùng web-mrqc nằm
 * trong wrapper postParsed (dot-2079). ApiClient.post đã output-type
 * ZodType<T, Def, unknown> từ dot-2081 nên truyền thẳng schema S,
 * T suy là z.output<S>; runtime safeParse không đổi.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2085 web-mrqc bỏ cast ZodType còn lại', () => {
  it('khóa nguồn: postParsed không cast, call site vẫn qua wrapper', () => {
    const baseapi = src('src/lib/baseapi.ts');
    expect(baseapi).toContain('return baseApi().post(path, body, schema, opts);');
    expect(baseapi).not.toContain('as z.ZodType');
    expect(baseapi.match(/baseApi\(\)\.post\(/g)).toHaveLength(1);
    // sso-admin z.unknown() cast khớp chữ ký post là chủ đích (dot-2083).
    expect(src('src/lib/sso-admin.ts')).toContain('z.unknown() as z.ZodType<T, z.ZodTypeDef, unknown>');
  });

  it('runtime: schema guard transform output không đổi', () => {
    expect(OperatorModelSchema.parse({ userId: 'u1', isRoot: 1 }).isRoot).toBe(true);
    expect(OperatorModelSchema.parse({ userId: 'u1', isRoot: 'rác' }).isRoot).toBe(false);
  });
});
