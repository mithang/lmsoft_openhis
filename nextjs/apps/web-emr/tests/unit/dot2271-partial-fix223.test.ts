import { describe, expect, it } from 'vitest';
import { BllxDataSchema, BllxTreeDataSchema } from '@/lib/manage-api';
import { BlmbDataSchema } from '@/lib/emr-record';

/**
 * dot-2271 partial-fix223 (verify263): residual bllx/blmb
 * missing-key. Spec serialize trực tiếp WebAPI.Manage:
 * - MedicalBlController.MedicalbllxRecord/MedicalblmbRecord/
 *   MedicalbllxTreeRecord luôn BusResult<VO> với Data = VO mới
 *   (không null); MedicalBlDmnService.cs:29-86 chỉ gán list khi
 *   Count>0 nên 0 dòng thật => property null.
 * - VO MedicalBllxItemVo.cs:14/32/52: List bllxRecord/
 *   blmbRecord/bllxmbRecord, không [JsonIgnore]/[JsonProperty].
 * - Program.cs AddNewtonsoftJson: DefaultContractResolver,
 *   dòng NullValueHandling.Ignore bị comment => mặc định
 *   Include: khóa luôn hiện diện, rỗng thật là "key": null.
 * Kết luận: missing-key không thể xảy ra từ backend đúng spec;
 * nullish->[] cũ che payload lệch spec (proxy/backend lỗi)
 * thành danh sách rỗng giả thành công. Siết .nullable():
 * khóa bắt buộc có mặt, null->[] giữ nguyên, [] giữ nguyên,
 * thiếu khóa/không mảng/dòng rác fail-closed (BFF 502 sẵn có).
 * Không siết field-level (VO không [Required]).
 */
describe('dot-2271 bllx/blmb missing-key fail-closed, null rỗng thật', () => {
  it('null tường minh và [] là rỗng thật hợp lệ', () => {
    expect(BllxDataSchema.parse({ bllxRecord: null }).bllxRecord).toEqual([]);
    expect(BllxTreeDataSchema.parse({ bllxmbRecord: null }).bllxmbRecord).toEqual([]);
    expect(BlmbDataSchema.parse({ blmbRecord: null }).blmbRecord).toEqual([]);
    expect(BllxDataSchema.parse({ bllxRecord: [] }).bllxRecord).toEqual([]);
    expect(BllxTreeDataSchema.parse({ bllxmbRecord: [] }).bllxmbRecord).toEqual([]);
    expect(BlmbDataSchema.parse({ blmbRecord: [] }).blmbRecord).toEqual([]);
  });

  it('thiếu khóa là lệch spec fail-closed, không rỗng giả', () => {
    expect(BllxDataSchema.safeParse({}).success).toBe(false);
    expect(BllxTreeDataSchema.safeParse({}).success).toBe(false);
    expect(BlmbDataSchema.safeParse({}).success).toBe(false);
    // Khóa sai tên / wrapper không phải object cũng fail.
    expect(BllxDataSchema.safeParse({ BllxRecord: null }).success).toBe(false);
    for (const bad of [null, [], 'x', 5, true]) {
      expect(BllxDataSchema.safeParse(bad).success, String(bad)).toBe(false);
      expect(BllxTreeDataSchema.safeParse(bad).success, String(bad)).toBe(false);
      expect(BlmbDataSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });

  it('dòng thật qua nguyên, không mảng/dòng rác vẫn fail-closed', () => {
    expect(
      BllxDataSchema.parse({ bllxRecord: [{ Id: '1', Bllx: 'yzd', ParentId: null }] }).bllxRecord,
    ).toEqual([expect.objectContaining({ Id: '1', Bllx: 'yzd', ParentId: null })]);
    expect(
      BlmbDataSchema.parse({ blmbRecord: [{ Id: '2', Mbbm: '00338' }] }).blmbRecord,
    ).toEqual([expect.objectContaining({ Id: '2', Mbbm: '00338' })]);
    for (const bad of ['x', 5, {}, true, [null], [{ Id: '1' }, 'x']]) {
      expect(BllxDataSchema.safeParse({ bllxRecord: bad }).success, String(bad)).toBe(false);
      expect(BllxTreeDataSchema.safeParse({ bllxmbRecord: bad }).success, String(bad)).toBe(false);
      expect(BlmbDataSchema.safeParse({ blmbRecord: bad }).success, String(bad)).toBe(false);
    }
  });
});
