import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MedicalHomeSchema } from '@/lib/emr-record';

/**
 * dot-2385 partial-fix337 (verify382): MedicalHomeSchema còn
 * z.record tự do — {} / sai kiểu lọt thành trang bìa "ok" giả
 * (detailEntries rỗng) thay vì lỗi tường minh BFF 502.
 * Spec .NET trực tiếp:
 * - MedicalHomeController.cs:34-52 BusResult<MedicalHomeVO>,
 *   SUCCESS Data=data; MedicalHomeRDmnService.cs:28-49
 *   MedicalHomeQuery select * mr_basy where zyh=@zyh and
 *   organizeid=@orgId and zt='1', 0 dòng ném FailedException
 *   (40004 phía BFF -> null trung thực, không đổi), nên Data
 *   SUCCESS luôn là 1 object VO thật, không bao giờ {}.
 * - MedicalHomeVO.cs: Id/OrganizeId/ZYH + ~40 field string,
 *   CSRQ/RYSJ DateTime, NL decimal (không nullable -> luôn
 *   serialize chuỗi/số), BZYZSNL/XSECSTZ/XSERYTZ/ZFY/ZFJE
 *   decimal?, ZKRQ DateTime?.
 * - DiagList/OperationList List<MedicalHomeDiag/Operation
 *   Entity> chỉ gán khi Count>0 (service cs:42-48) -> rỗng
 *   thật là null, khóa luôn hiện diện (Newtonsoft Include,
 *   dot-2271). Dòng nested query ZYH/OrganizeId/zt='1' +
 *   Id PK + ZDOrder/SSOrder int + CreateTime DateTime.
 * Nay typed fail-closed: reqStr Id/OrganizeId/ZYH/CSRQ/RYSJ,
 * NL số hữu hạn bắt buộc, field còn lại strictNullable
 * (null/thiếu/trắng giữ, sai kiểu fail), nested nullable
 * typed rows; passthrough giữ field lạ nguyên văn hiển thị.
 */
const valid = {
  Id: 'basy-1',
  OrganizeId: 'org-1',
  ZYH: '01000',
  XM: 'Bệnh nhân mẫu',
  CSRQ: '1990-01-01T00:00:00',
  NL: 34,
  RYSJ: '2024-01-01T08:00:00',
  BZYZSNL: null,
  ZFY: 123456.78,
  ZKRQ: null,
  DiagList: null,
  OperationList: null,
};
const diag = {
  Id: 'zd-1', ZYH: '01000', OrganizeId: 'org-1', zt: '1',
  ZDOrder: 1, JBDM: 'J18', JBMC: null, CreateTime: '2024-01-02T00:00:00',
};
const oper = {
  Id: 'ss-1', ZYH: '01000', OrganizeId: 'org-1', zt: '1',
  SSOrder: 1, SSJCZBM: '47.01', SSJCZRQ: null, CreateTime: '2024-01-03T00:00:00',
};

describe('dot-2385 MedicalHome typed fail-closed (partial-fix337)', () => {
  it('trang bìa thật + nested null rỗng thật qua nguyên', () => {
    expect(MedicalHomeSchema.parse(valid)).toEqual(expect.objectContaining(valid));
    const withNested = { ...valid, DiagList: [diag], OperationList: [oper], ExtraField: 'giữ' };
    const parsed = MedicalHomeSchema.parse(withNested) as Record<string, unknown>;
    expect(parsed.DiagList).toEqual([expect.objectContaining(diag)]);
    expect(parsed.OperationList).toEqual([expect.objectContaining(oper)]);
    expect(parsed.ExtraField).toBe('giữ');
    // Field string/decimal? nullable thật: thiếu/null/trắng giữ.
    const noXm: Record<string, unknown> = { ...valid };
    delete noXm.XM;
    expect(MedicalHomeSchema.safeParse({ ...noXm, DH: '  ', ZFJE: null }).success).toBe(true);
  });

  it('{} / thiếu field bắt buộc / trắng là lệch spec fail-closed', () => {
    expect(MedicalHomeSchema.safeParse({}).success).toBe(false);
    for (const k of ['Id', 'OrganizeId', 'ZYH', 'CSRQ', 'NL', 'RYSJ', 'DiagList', 'OperationList'] as const) {
      const bad: Record<string, unknown> = { ...valid };
      delete bad[k];
      expect(MedicalHomeSchema.safeParse(bad).success, k).toBe(false);
    }
    for (const k of ['Id', 'OrganizeId', 'ZYH', 'CSRQ', 'RYSJ'] as const) {
      expect(MedicalHomeSchema.safeParse({ ...valid, [k]: '  ' }).success, k).toBe(false);
      expect(MedicalHomeSchema.safeParse({ ...valid, [k]: null }).success, k).toBe(false);
    }
    for (const bad of [null, [], 'x', 5, true]) {
      expect(MedicalHomeSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });

  it('sai kiểu field/nested fail, không hiện trang bìa giả', () => {
    for (const patch of [
      { NL: '34' }, { NL: Number.NaN }, { NL: Number.POSITIVE_INFINITY },
      { XM: 5 }, { XM: true }, { ZFY: '1' }, { ZKRQ: 5 },
      { DiagList: {} }, { DiagList: [null] }, { DiagList: [{ ...diag, ZDOrder: '1' }] },
      { DiagList: [{ ...diag, Id: '' }] }, { DiagList: [{ ...diag, JBMC: 5 }] },
      { OperationList: 'x' }, { OperationList: [{ ...oper, SSOrder: 1.5 }] },
      { OperationList: [{ ...oper, zt: null }] },
    ]) {
      expect(MedicalHomeSchema.safeParse({ ...valid, ...patch }).success, JSON.stringify(patch)).toBe(false);
    }
  });

  it('emr-record không còn MedicalHome record tự do', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/emr-record.ts'), 'utf8');
    expect(src).not.toContain('export const MedicalHomeSchema = z.record(z.string(), z.unknown());');
  });
});
