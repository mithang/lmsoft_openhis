import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  EmrBasyReportSchema, EmrInpatInfoSchema, EmrMainRecordSchema,
  EmrNursingFormSchema, EmrOutpatientPatSchema, EmrSettlementSchema,
} from '@/lib/emr-api';

/**
 * dot-2268 partial-fix220 (verify260): rà spec .NET trực tiếp 6
 * endpoint web-emr còn dùng row() nullable chung:
 * - GetNursingForm EmrController.Clinical.cs:117-133 FindEntity
 *   null -> throw, SUCCESS luôn entity.
 * - GetMainRecord Clinical.cs:281-292 (Next gửi zyh) ->
 *   GetMainRecordbybrjbxx MRHomePageDmnService.cs:158-300 không
 *   thấy -> throw 292, còn lại BasyVO; null SUCCESS không phải
 *   rỗng thiết kế.
 * - GetSettlement Clinical.cs:334-340 -> SettlementQuery
 *   MRHomePageDmnService.cs:1466-1482 IList<PatZDListVO> FindList
 *   = mảng, [] chưa quyết toán (row() record cũ 502 luôn).
 * - GetBasyReportData Clinical.cs:408-423 luôn {main,diag,op,fee}:
 *   main nullable (controller guard 415), diag/op IList
 *   (MRHomePageDmnService.cs:409/429), fee FirstOrDefault
 *   (302-314) null khi chưa quyết toán; serialize mặc định
 *   ApiControllerBase.cs:166 giữ khóa null.
 * - GetOutpatientPat EmrController.Admin.cs:529-535 +
 *   GetInpatInfo Clinical.cs:617-623: FirstOrDefault
 *   (OutpatientDmnService.cs:79-101, CommonDmnService.cs:762-779)
 *   không throw — null rỗng thật, GIỮ nullable.
 */
describe('dot-2268 emr row() nullable theo spec từng endpoint', () => {
  it('GetNursingForm/GetMainRecord: object qua, null/rác fail-closed', () => {
    for (const schema of [EmrNursingFormSchema, EmrMainRecordSchema]) {
      expect(schema.parse({ Id: 'x1', zyh: '01000', xm: null }))
        .toEqual({ Id: 'x1', zyh: '01000', xm: null });
      expect(schema.parse({})).toEqual({});
      for (const bad of [null, [], 'x1', 42, true]) {
        expect(schema.safeParse(bad).success).toBe(false);
      }
    }
  });

  it('GetOutpatientPat/GetInpatInfo: null rỗng thật giữ, rác fail', () => {
    for (const schema of [EmrOutpatientPatSchema, EmrInpatInfoSchema]) {
      expect(schema.parse(null)).toBeNull();
      expect(schema.parse({ zyh: '01000', xm: 'Nguyen Van A' }))
        .toEqual({ zyh: '01000', xm: 'Nguyen Van A' });
      for (const bad of [[], '01000', 42, true]) {
        expect(schema.safeParse(bad).success).toBe(false);
      }
    }
  });

  it('GetSettlement: mảng dòng/[] rỗng thật qua, object/null/dòng rác fail', () => {
    expect(EmrSettlementSchema.parse([])).toEqual([]);
    expect(EmrSettlementSchema.parse([{ ZYH: '01000', CreateTime: '2026-12-01' }]))
      .toEqual([{ ZYH: '01000', CreateTime: '2026-12-01' }]);
    for (const bad of [null, {}, { ZYH: '01000' }, [null], ['01000'], [[{ ZYH: '01000' }]], 'x']) {
      expect(EmrSettlementSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('GetBasyReportData: đủ 4 khóa qua, main/fee null + diag/op [] rỗng thật', () => {
    const full = {
      main: { ZYH: '01000', BAH: '01000' },
      diag: [{ JBDM: 'J18' }],
      op: [],
      fee: { ZFY: 1000 },
    };
    expect(EmrBasyReportSchema.parse(full)).toEqual(full);
    expect(EmrBasyReportSchema.parse({ main: null, diag: [], op: [], fee: null }))
      .toEqual({ main: null, diag: [], op: [], fee: null });
  });

  it('GetBasyReportData: thiếu khóa/nhánh rác fail-closed', () => {
    for (const bad of [
      null, [], {},
      { diag: [], op: [], fee: null },
      { main: null, op: [], fee: null },
      { main: null, diag: [], fee: null },
      { main: null, diag: [], op: [] },
      { main: '01000', diag: [], op: [], fee: null },
      { main: null, diag: null, op: [], fee: null },
      { main: null, diag: [null], op: [], fee: null },
      { main: null, diag: [], op: {}, fee: null },
      { main: null, diag: [], op: [], fee: [] },
    ]) {
      expect(EmrBasyReportSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('wiring: 6 endpoint dùng schema riêng, row() chung đã bỏ', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/emr-api.ts'), 'utf8');
    expect(src).not.toContain('const row =');
    for (const [endpoint, schema] of [
      ['GetNursingForm', 'EmrNursingFormSchema'],
      ['GetOutpatientPat', 'EmrOutpatientPatSchema'],
      ['GetMainRecord', 'EmrMainRecordSchema'],
      ['GetSettlement', 'EmrSettlementSchema'],
      ['GetBasyReportData', 'EmrBasyReportSchema'],
      ['GetInpatInfo', 'EmrInpatInfoSchema'],
    ]) {
      expect(src).toContain(`'${endpoint}'`);
      expect(src).toContain(`ctx, ${schema})`);
    }
  });
});
