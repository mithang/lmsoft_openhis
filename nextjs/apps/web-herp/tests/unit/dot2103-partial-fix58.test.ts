import { describe, expect, it } from 'vitest';
import { isKiemKeEditChanged } from '@/lib/kiem-ke-save';

/**
 * dot-2103 (verify98 partial-fix58): changedCount KiemKeClient cũ so
 * Number() trần trong khi buildSaveInventoryPayload strict thập phân
 * (dot-2091) — gõ '0x10' khi bản nạp 16 bị coi chưa sửa (bỏ trang
 * không cảnh báo), bản nạp '0x10' (loadedInt=0 khi lưu) so gõ '16'
 * cũng coi chưa sửa dù lưu gửi delta. Helper dùng đúng luật lưu.
 */
describe('dot2103 kiem-ke changed theo luật lưu (web-herp)', () => {
  const row = { deptSjsl: 16, minSjsl: 2 };

  it('không sửa / gõ lại đệm 0 = chưa sửa', () => {
    expect(isKiemKeEditChanged(row, { deptSjsl: '16', minSjsl: '2' })).toBe(false);
    expect(isKiemKeEditChanged(row, { deptSjsl: '016', minSjsl: '02' })).toBe(false);
  });

  it("hex/khoa học/rỗng/sai định dạng luôn tính đã sửa", () => {
    expect(isKiemKeEditChanged(row, { deptSjsl: '0x10', minSjsl: '2' })).toBe(true);
    expect(isKiemKeEditChanged(row, { deptSjsl: '16', minSjsl: '2e0' })).toBe(true);
    expect(isKiemKeEditChanged(row, { deptSjsl: '', minSjsl: '2' })).toBe(true);
    expect(isKiemKeEditChanged(row, { deptSjsl: '16.0', minSjsl: '2' })).toBe(true);
  });

  it('bản nạp rác hex baseline 0 như khi lưu: gõ 16 là đã sửa, gõ 0 là chưa', () => {
    const garbageRow = { deptSjsl: '0x10', minSjsl: true };
    expect(isKiemKeEditChanged(garbageRow, { deptSjsl: '16', minSjsl: '0' })).toBe(true);
    expect(isKiemKeEditChanged(garbageRow, { deptSjsl: '0', minSjsl: '0' })).toBe(false);
  });

  it('sửa giá trị thật = đã sửa', () => {
    expect(isKiemKeEditChanged(row, { deptSjsl: '17', minSjsl: '2' })).toBe(true);
  });
});
