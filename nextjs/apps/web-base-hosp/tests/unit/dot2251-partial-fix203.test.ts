import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  HisDiagnoseSchema, HisDoctorSchema, SysOrgSchema, typedRows,
} from '@/lib/manage-api';

// dot-2251 (verify243 partial-fix203): spec .NET truc tiep —
// HisDiagnoseEntity.cs:15-18 / HisDoctorEntity.cs:16-23 `string`
// thuong, chi PK annotation ZDDM/RYDM, khong [Required]/
// Nullable:False (probe RYLXDH toan null) -> khong reqStr;
// SysOrgVo.cs:19-20 SysOrgIndexVo OrganizeId/Name `string?`
// (probe OrganizeId:null). Serializer chi phat chuoi/null; so/
// bool/object/mang = upstream hong -> strict nullable-string
// fail-closed thay optStr ep chuoi gia/nuot null. Null/thieu/
// trang va [] rong that giu nguyen. Medicine/ChargeItem khong
// cham (field [Required] co rong that, probe rieng vong sau).
const SCHEMAS = [
  { schema: HisDiagnoseSchema, fields: ['ZDDM', 'ZDMC', 'ZDDM_ICD10'] },
  { schema: SysOrgSchema, fields: ['OrganizeId', 'Name'] },
  {
    schema: HisDoctorSchema,
    fields: ['RYDM', 'RYXM', 'RYGW', 'RYDM_HIS', 'RYLXDH', 'RYKSJS', 'RYZC'],
  },
] as const;

describe('dot-2251 HisDiagnose/HisDoctor/SysOrg strict nullable-string', () => {
  it('chuoi that (ke ca trang) / null / thieu giu nguyen tung field', () => {
    for (const { schema, fields } of SCHEMAS) {
      for (const f of fields) {
        expect(schema.parse({ [f]: '  A01  ' })).toMatchObject({ [f]: '  A01  ' });
        expect(schema.parse({ [f]: '' })).toMatchObject({ [f]: '' });
        expect(schema.parse({ [f]: '   ' })).toMatchObject({ [f]: '   ' });
        expect(schema.parse({ [f]: null })).toMatchObject({ [f]: null });
        expect(schema.parse({})).not.toHaveProperty(f);
      }
      // Dong day du dung spec + passthrough field la giu nguyen.
      const full = Object.fromEntries(fields.map((f) => [f, `v-${f}`]));
      expect(schema.parse({ ...full, extra: 1 })).toMatchObject({ ...full, extra: 1 });
    }
  });

  it('sai kieu tung field fail-closed, khong ep chuoi gia/nuot null', () => {
    for (const { schema, fields } of SCHEMAS) {
      for (const f of fields) {
        for (const bad of [42, 0, true, false, {}, [], ['A01'], Infinity, NaN]) {
          expect(schema.safeParse({ [f]: bad }).success, `${f}=${String(bad)}`).toBe(false);
        }
      }
    }
  });

  it('typedRows: [] rong that + dong null/thieu giu, dong sai kieu fail', () => {
    for (const { schema, fields } of SCHEMAS) {
      const rows = typedRows(schema);
      expect(rows.parse([])).toEqual([]);
      expect(rows.parse([{}])).toHaveLength(1);
      const nullRow = Object.fromEntries(fields.map((f) => [f, null]));
      expect(rows.parse([nullRow])).toEqual([nullRow]);
      expect(rows.safeParse([{ [fields[0]]: 'A01' }, { [fields[0]]: 42 }]).success)
        .toBe(false);
      expect(rows.safeParse([null]).success).toBe(false);
    }
  });

  it('source-lock: 12 field nullableStr, Medicine/ChargeItem con optStr', () => {
    const src = readFileSync(
      new URL('../../src/lib/manage-api.ts', import.meta.url), 'utf8',
    );
    expect(src).toContain('const nullableStr = z.string().nullable().optional();');
    for (const { fields } of SCHEMAS) {
      for (const f of fields) {
        expect(src).toContain(`    ${f}: nullableStr,`);
        expect(src).not.toContain(`    ${f}: optStr,`);
      }
    }
    // Residual vong sau: khong siet Medicine/ChargeItem o vong nay.
    expect(src).toContain('    ypCode: optStr,');
    expect(src).toContain('    sfxmCode: optStr,');
  });
});
