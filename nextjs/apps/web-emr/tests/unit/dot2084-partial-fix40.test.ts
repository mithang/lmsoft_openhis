import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { emrAction, emrDocData, type EmrActionHandler } from '@/lib/emr-bff';
import { z } from 'zod';
/**
 * dot-2084 (verify79 partial-fix40): residual cast ZodType ngoài mrqc/cis.
 * ApiClient.post đã input-unknown từ dot-2081 nên cast caller
 * `as z.ZodType<Output>` thừa và che lệch kiểu thật; bỏ toàn bộ ở
 * base-hosp/base-web/emr/herp/mrms/or/pds/sett/sso. Riêng emr-bff:
 * EmrActionHandler.schema ZodType<T> (input=T) -> ZodType<T,Def,unknown>
 * để T là OUTPUT sau transform/default (emrDocData/emrDate/emrStr);
 * sso-admin z.unknown() cast khớp chữ ký post. Runtime safeParse không đổi.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// Khóa compile-time: schema transform+default gán thẳng vào handler output-type.
const _docDataHandler: EmrActionHandler<z.output<typeof emrDocData>> = {
  schema: emrDocData,
  run: async () => null,
};
void _docDataHandler;

describe('dot-2084 web-emr residual ZodType cast', () => {
  it('khóa nguồn: emr-bff input-unknown, không còn cast ZodType ở lib emr', () => {
    expect(src('src/lib/emr-bff.ts')).toContain('schema: z.ZodType<T, z.ZodTypeDef, unknown>;');
    for (const f of ['emr-bff.ts', 'emr-api.ts', 'catalog.ts', 'manage-api.ts']) {
      expect(src(`src/lib/${f}`)).not.toMatch(/as (unknown as )?z\.ZodType</);
    }
    expect(src('src/lib/sso-admin.ts')).toContain('z.unknown() as z.ZodType<T, z.ZodTypeDef, unknown>');
  });

  it('runtime: emrAction parse transform/default trả OUTPUT, strip identity lồng', async () => {
    const handler = emrAction(z.object({ docData: emrDocData }), async (input) => input.docData);
    const parsed = handler.schema.parse({}) as { docData: unknown[] };
    expect(parsed.docData).toEqual([]);
    const withIdentity = handler.schema.parse({
      docData: [{ OrganizeId: 'gia', text: 'ok' }],
    }) as { docData: Array<Record<string, unknown>> };
    expect(withIdentity.docData[0]).toEqual({ text: 'ok' });
  });
});
