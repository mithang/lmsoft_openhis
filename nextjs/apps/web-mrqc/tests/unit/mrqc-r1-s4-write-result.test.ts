import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MrqcWriteResultSchema, SysConfigSubmitResultSchema } from '@/lib/mrqc-api';
import { NoticeGroupIdSchema, NoticeIdsSchema } from '@/lib/manage-api';

/**
 * mrqc vòng 1 S4 (typed/API): kết quả GHI lệch spec thành thành công giả.
 * Đối chiếu gốc:
 * - QcController.cs (MRQC.API): UpdateApplyStatus/SubmitForm/ZkDetailDel/
 *   SaveScoreDate đều resp.data=true + SUCCESS sau domain call (domain
 *   throw khi lỗi, vd SubmitForm không tìm thấy Id); web gốc
 *   SysItemController.SubmitForm/ZkDetailDel + MedicalCenterController
 *   .SaveScoreDate trả Success() vô điều kiện sau domain. SUCCESS+false
 *   không có thật, nhưng schema z.boolean() cũ cho qua và route
 *   hang-muc/cham-diem bỏ qua giá trị trả về -> báo "Đã lưu/Đã xóa" giả.
 * - DefaultController.SysConfigSubmit: n<=0 throw FAIL, SUCCESS chỉ khi
 *   updated>=1 và code=req.code.Trim(); schema cũ updated nonnegative +
 *   code chuỗi trần cho updated=0/code trắng qua -> route cai-dat báo
 *   "Đã cập nhật cấu hình" giả.
 * - MsgQueueController.NewNotice: data.Count==0 -> FAIL, SUCCESS chỉ khi
 *   có >=1 id (AddNotice sinh Guid); NewNoticeGroup: IsNullOrWhiteSpace
 *   -> FAIL. Schema cũ z.array(z.string())/z.string().min(1) cho []
 *   /id trắng qua -> route tin-nhan/gui báo gửi thành công count 0,
 *   groupId trắng bị dùng tiếp cho NewNotice.
 */
describe('mrqc r1 s4 write-result typed fail-closed', () => {
  it('MrqcWriteResult: chỉ true thật, false/chuỗi/số/null fail', () => {
    expect(MrqcWriteResultSchema.parse(true)).toBe(true);
    for (const bad of [false, 'true', 1, 0, null, undefined, {}, []]) {
      expect(MrqcWriteResultSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });

  it('SysConfigSubmitResult: updated>=1 safe-int + code không trắng', () => {
    expect(SysConfigSubmitResultSchema.parse({ code: 'CFG_A', updated: 1 })).toMatchObject({
      code: 'CFG_A',
      updated: 1,
    });
    expect(SysConfigSubmitResultSchema.parse({ code: 'CFG_A', updated: 3 }).updated).toBe(3);
    for (const bad of [
      { code: 'CFG_A', updated: 0 },
      { code: 'CFG_A', updated: -1 },
      { code: 'CFG_A', updated: 1.5 },
      { code: 'CFG_A', updated: 1e21 },
      { code: '', updated: 1 },
      { code: '   ', updated: 1 },
      { updated: 1 },
      { code: 'CFG_A' },
      null,
    ]) {
      expect(SysConfigSubmitResultSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('NoticeIds: >=1 id không trắng; []/id trắng/null fail', () => {
    expect(NoticeIdsSchema.parse(['notice-id-1'])).toEqual(['notice-id-1']);
    for (const bad of [[], [''], ['   '], [null], ['ok', ''], 'notice-id-1', null]) {
      expect(NoticeIdsSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('NoticeGroupId: chuỗi không trắng; trắng/rỗng fail', () => {
    expect(NoticeGroupIdSchema.parse('group-guid')).toBe('group-guid');
    for (const bad of ['', '   ', null, 1, {}]) {
      expect(NoticeGroupIdSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });

  it('caller ghi dùng schema chốt, không còn z.boolean() trần ở mrqc-api', () => {
    const mrqc = readFileSync('src/lib/mrqc-api.ts', 'utf8');
    expect(mrqc).not.toContain('z.boolean()');
    expect(mrqc.match(/MrqcWriteResultSchema/g)?.length).toBeGreaterThanOrEqual(5);
    expect(mrqc).toContain('SysConfigSubmitResultSchema');
    const manage = readFileSync('src/lib/manage-api.ts', 'utf8');
    expect(manage).toContain('NoticeIdsSchema');
    expect(manage).toContain('NoticeGroupIdSchema');
    expect(manage.match(/NoticeIdsSchema/g)?.length).toBeGreaterThanOrEqual(2);
    expect(manage.match(/NoticeGroupIdSchema/g)?.length).toBeGreaterThanOrEqual(2);
  });
});
