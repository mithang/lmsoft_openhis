import { describe, expect, it } from 'vitest';
import {
  ApplyListSchema,
  DutyStaffSchema,
  MedicalApplySchema,
  QcItemSchema,
  ScoreItemSchema,
} from '@/lib/mrqc-api';

/**
 * dot-2073 (tương tự verify68 hosp-api): nullableStr MRQC từng
 * String(v) mọi bool/số — Id/zt/Code=true thành 'true' (zt hiện
 * 'Hiệu lực true'), Infinity/NaN thành chuỗi thô khớp/hiện giả.
 * Chỉ chuỗi thật (nguyên văn, kể cả 'Infinity'/'1') + số hữu hạn
 * mới thành chuỗi; bool/không hữu hạn/object/mảng thành null.
 * nullableNum cùng file: Infinity/NaN/chuỗi/bool thành null thay
 * lọt JSON null/điểm giả hoặc vỡ cả danh sách vì 1 dòng.
 */
describe('dot-2073 mrqc-api nullable guard', () => {
  it('giá trị thật giữ nguyên: chuỗi nguyên văn, số hữu hạn→chuỗi, zt 1/0', () => {
    expect(MedicalApplySchema.parse({ Id: 123, PatName: 'BN A', ApplyStatus: 1 })).toMatchObject({
      Id: '123',
      PatName: 'BN A',
      ApplyStatus: 1,
    });
    expect(QcItemSchema.parse({ Id: 0, Code: 'Infinity', Name: 'true', zt: '1', Score: 0 })).toMatchObject({
      Id: 0,
      Code: 'Infinity',
      Name: 'true',
      zt: '1',
      Score: 0,
    });
    expect(DutyStaffSchema.parse({ StaffGh: 0, StaffName: 'BS A' })).toMatchObject({
      StaffGh: '0',
      StaffName: 'BS A',
    });
  });

  it('bool/Infinity/NaN ở field chuỗi thành null, không thành mã giả', () => {
    expect(MedicalApplySchema.parse({ Id: true, PatName: Infinity, Bed: NaN })).toMatchObject({
      Id: null,
      PatName: null,
      Bed: null,
    });
    expect(QcItemSchema.parse({ Code: false, zt: true, OrganizeId: -Infinity })).toMatchObject({
      Code: null,
      zt: null,
      OrganizeId: null,
    });
    expect(ScoreItemSchema.parse({ Zyh: ['ZY1'], Code: { toString: () => 'C1' } })).toMatchObject({
      Zyh: null,
      Code: null,
    });
  });

  it('nullableNum: không hữu hạn/sai kiểu thành null, số thật + null/thiếu giữ nguyên', () => {
    expect(QcItemSchema.parse({ Id: Infinity, Score: NaN, Px: '5' })).toMatchObject({
      Id: null,
      Score: null,
      Px: null,
    });
    // dot-2113: total/records hỏng lùi dòng thật (0), không còn null giả.
    const list = ApplyListSchema.parse({ rows: [], total: Infinity, page: 2, records: null });
    expect(list.total).toBe(0);
    expect(list.page).toBe(2);
    expect(list.records).toBe(0);
    expect(MedicalApplySchema.parse({}).ApplyType).toBeUndefined();
    expect(MedicalApplySchema.parse({ ApplyType: null }).ApplyType).toBeNull();
  });
});
