import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { applyEntityEdits, formatSegments, parseSegments } from '@/lib/emr-ui-helpers';

/**
 * dot-1407 — rà write/rowAction params web-emr đối chiếu EMR.API
 * (EmrRequests.cs + EmrController*.cs) và gốc .NET. Lỗi chắc chắn đã sửa:
 * 1. SaveSrlScl segments object[] -> List<string[]> [mc,ml,dw,tj|ysxz]
 *    (Newtonsoft không bind object vào string[]); GetSrlScl trả
 *    {srl,scl} chứ không phải mảng.
 * 2. LockRecord isLock boolean -> int 1=khóa/2=mở (DTO int, gốc isToLock).
 * 3. SubmitHomeDiag thiếu zyh + code='DiagnosticSave' (gốc SubmitZdList).
 * 4. CreateRecord Require ngược: mbbh bắt buộc, blmc tùy chọn.
 * 5. SubmitRule rulesDay/px ép int/int? tại BFF ('' bind int là lỗi).
 * 6. applyEntityEdits bỏ trường trống không có trong entity gốc
 *    ('' bind int/DateTime/decimal không-nullable là lỗi deserialize).
 */
const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

describe('dot-1407 — EMR write params', () => {
  it('segments là string[][] đúng thứ tự mc|ml|dw|tj|ysxz', () => {
    expect(parseSegments('Dịch truyền|500|ml|truyền tĩnh mạch\n\nNước tiểu|300|ml|vàng')).toEqual([
      ['Dịch truyền', '500', 'ml', 'truyền tĩnh mạch'],
      ['Nước tiểu', '300', 'ml', 'vàng'],
    ]);
    expect(formatSegments([{ mc: 'A', ml: '1', dw: 'ml', tj: 'uống', ysxz: 'x' }])).toBe('A|1|ml|uống');
    expect(formatSegments([{ mc: 'B', ml: '2', dw: 'ml', ysxz: 'vàng' }])).toBe('B|2|ml|vàng');
  });

  it('applyEntityEdits: trường mới để trống bị bỏ, xóa trắng trường có giá trị vẫn giữ', () => {
    // Thêm mới cấu trúc: Zt/CreateTime trống không gửi '' vào int/DateTime.
    expect(applyEntityEdits({}, { Table_Name: 'T', Zt: '', CreateTime: '', Px: '2' }))
      .toEqual({ Table_Name: 'T', Px: '2' });
    // Gốc null + trống -> bỏ; gốc có giá trị + xóa trắng -> giữ ''.
    expect(applyEntityEdits({ a: null, b: 'cũ' }, { a: '', b: '' })).toEqual({ b: '' });
    expect(applyEntityEdits({ px: 1 }, { px: '' })).toEqual({}); // dot-1446: xóa trắng số gốc -> bỏ field, không gửi ''
  });

  it('BFF/lib/client: isLock int 1/2, không còn boolean', () => {
    const records = read('src/app/api/emr/records/route.ts');
    expect(records).toContain('isLock: z.union([z.literal(1), z.literal(2)])');
    expect(records).not.toContain('isLock: z.boolean()');
    const view = read('src/components/EmrRecordViews145.tsx');
    expect(view).toContain('isLock: 1');
    expect(view).toContain('isLock: 2');
    expect(view).not.toContain('isLock: true');
    expect(view).not.toContain('isLock: false');
    expect(read('src/lib/emr-api.ts')).toContain('isLock: 1 | 2');
  });

  it('CreateRecord: mbbh bắt buộc, blmc tùy chọn như Require backend', () => {
    const records = read('src/app/api/emr/records/route.ts');
    expect(records).toContain('zyh: emrReqStr, mbbh: emrReqStr, blmc: emrStr');
  });

  it('SubmitHomeDiag kèm zyh + code DiagnosticSave, list không rỗng', () => {
    const home = read('src/app/api/emr/home/route.ts');
    expect(home).toContain("z.object({ list: emrEntityList.min(1), zyh: emrReqStr })");
    expect(home).toContain('submitHomeDiag(q.list, q.zyh, ctx)');
    expect(read('src/lib/emr-api.ts')).toContain("code: 'DiagnosticSave'");
    expect(read('src/components/EmrRecordViews145.tsx'))
      .toContain("{ action: 'submit-diag', list, zyh: applied }");
  });

  it('SaveSrlScl BFF: segments mảng chuỗi >=4 phần, Require zyh/rq/sj/bllx', () => {
    const nursing = read('src/app/api/emr/nursing/route.ts');
    expect(nursing).toContain('segments: z.array(');
    expect(nursing).not.toContain('segments: z.array(emrEntity)');
    expect(nursing).toContain('sj: emrReqStr, bllx: emrReqStr');
    const api = read('src/lib/emr-api.ts');
    expect(api).toContain('segments: string[][]');
    // GetSrlScl object {srl,scl}: schema object, panel lấy đúng nhánh kind.
    // dot-2204: schema riêng fail-closed + panel parse qua helper.
    expect(api).toContain("callEmr('GetSrlScl', { zyh, rq, sj, bllx }, ctx, EmrSrlSclSchema)");
    const panel = read('src/components/EmrNursingViews145.tsx');
    expect(panel).toContain('parseSrlSclResp(j, kind)');
    expect(panel).not.toContain('?? []');
  });

  it('SubmitRule BFF ép rulesDay int / px int-or-null', () => {
    const rules = read('src/app/api/emr/rules/route.ts');
    expect(rules).toContain('rulesDay: emrInt');
    expect(rules).toContain('px: emrIntOrNull');
    expect(read('src/lib/emr-api.ts')).toContain('rulesDay?: number');
  });
});
