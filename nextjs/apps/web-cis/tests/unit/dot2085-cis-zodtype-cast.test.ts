import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import { InpatientBaseInfoSchema, TreatmentInfoSchema, type InpatientBaseInfo, type TreatmentInfo } from '@/lib/cis-api';
import { filterByOrg } from '@/lib/catalog';
import { PatiAreaSchema, type PatiArea } from '@/lib/ward-bed';
/**
 * dot-2085 (verify80 partial): dọn 5 cast ZodType còn lại web-cis
 * (users x2, baseapi getSysUserPage, cis-api E4/E5) — ApiClient.post
 * đã output-type ZodType<T, Def, unknown> từ dot-2081 nên truyền
 * thẳng schema transform, runtime safeParse không đổi. Kèm
 * filterByOrg constraint 4 cột org + overload Record để route
 * quan-ly-giuong bỏ 2 cast as unknown as với row PatiArea typed.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// Khóa compile-time: schema transform gán thẳng dạng output-type.
const _treatment: z.ZodType<TreatmentInfo[], z.ZodTypeDef, unknown> = TreatmentInfoSchema.array();
const _inpatient: z.ZodType<InpatientBaseInfo | null, z.ZodTypeDef, unknown> =
  InpatientBaseInfoSchema.nullable();
void _treatment;
void _inpatient;

describe('dot-2085 web-cis bỏ cast ZodType còn lại', () => {
  it('khóa nguồn: users/baseapi/cis-api/quan-ly-giuong không còn cast', () => {
    expect(src('src/lib/users.ts')).not.toContain('as z.ZodType');
    expect(src('src/lib/baseapi.ts')).not.toContain('as z.ZodType');
    expect(src('src/lib/cis-api.ts')).not.toContain('as unknown as z.ZodType');
    expect(src('src/app/api/quan-ly-giuong/route.ts')).not.toContain('as unknown as');
    // sso-admin z.unknown() cast khớp chữ ký post là chủ đích (dot-2083).
    expect(src('src/lib/sso-admin.ts')).toContain('z.unknown() as z.ZodType<T, z.ZodTypeDef, unknown>');
  });

  it('runtime: E4/E5 schema transform + nullable không đổi', () => {
    const rows = TreatmentInfoSchema.array().parse([{ mzh: 123, xm: 'A' }]);
    expect(rows[0].mzh).toBe('123');
    expect(InpatientBaseInfoSchema.nullable().parse(null)).toBeNull();
    expect(InpatientBaseInfoSchema.nullable().parse({ zyh: 1000 })?.zyh).toBe('1000');
  });

  it('runtime: filterByOrg nhận row PatiArea typed, lọc org như cũ', () => {
    const areas: PatiArea[] = [
      PatiAreaSchema.parse({ bqmc: 'Khu 1', organizeId: 'ORG1' }),
      PatiAreaSchema.parse({ bqmc: 'Khu 2', organizeId: 'ORG2' }),
      PatiAreaSchema.parse({ bqmc: 'Khu 3' }),
    ];
    expect(filterByOrg(areas, 'org1').map((a) => a.bqmc)).toEqual(['Khu 1', 'Khu 3']);
    // Overload Record: dòng không cột org vẫn giữ (catalog-dot112).
    expect(filterByOrg([{ name: 'x' }], 'org1')).toHaveLength(1);
  });
});
