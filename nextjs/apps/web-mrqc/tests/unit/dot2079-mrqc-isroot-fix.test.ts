import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { OperatorModelSchema } from '@his-next/shared-types';

/**
 * dot-2079: build MRQC vỡ vì ApiClient.post<T>(schema: z.ZodType<T>)
 * suy T từ INPUT của schema guard dot-2077/2078 (transform
 * unknown -> boolean/string) nên SvcOperatorContext.isRoot nhận
 * unknown, org name/departmentCode thành {}. Runtime vẫn đúng vì
 * ApiClient safeParse rồi trả parsed data (OUTPUT). Fix cục bộ
 * web-mrqc: wrapper postParsed khôi phục z.output<S> cho mọi call
 * BaseAPI trong lib/baseapi.ts, cast duy nhất trong wrapper, không
 * sửa shared-types/api-client.
 */
const baseapi = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
const nextConfig = readFileSync(join(process.cwd(), 'next.config.ts'), 'utf8');

describe('dot-2079: baseapi MRQC dùng kiểu output của schema', () => {
  it('postParsed trả z.output<S>, không cast (dot-2085)', () => {
    expect(baseapi).toContain('async function postParsed<S extends z.ZodTypeAny>(');
    expect(baseapi).toContain('): Promise<z.output<S>> {');
    // dot-2085: post output-type (dot-2081) nên wrapper không còn cast.
    expect(baseapi).toContain('return baseApi().post(path, body, schema, opts);');
    expect(baseapi).not.toContain('schema as z.ZodType');
    // baseApi().post chỉ còn trong wrapper; mọi call site qua postParsed.
    expect(baseapi.match(/baseApi\(\)\.post\(/g)).toHaveLength(1);
    expect(baseapi.match(/postParsed\(/g)?.length).toBeGreaterThanOrEqual(13);
  });

  it('getMenuList enrich operator qua postParsed (isRoot boolean)', () => {
    const seg = baseapi.slice(baseapi.indexOf('export async function getMenuList('));
    expect(seg).toContain("postParsed('/api/login/BuildLoginStatusOpr'");
    expect(seg).toContain('IsRoot: full.isRoot ?? false');
  });

  it('next.config map .js -> .ts/.tsx cho package source (tsconfig paths dot-1993)', () => {
    expect(nextConfig).toContain("'.js': ['.ts', '.tsx', '.js']");
  });

  it('runtime: OperatorModelSchema output isRoot là boolean fail-closed', () => {
    expect(OperatorModelSchema.parse({ userId: 'u1', isRoot: 1 }).isRoot).toBe(true);
    expect(OperatorModelSchema.parse({ userId: 'u1', isRoot: 'rác' }).isRoot).toBe(false);
    expect(OperatorModelSchema.parse({ userId: 'u1' }).isRoot).toBeUndefined();
  });
});
