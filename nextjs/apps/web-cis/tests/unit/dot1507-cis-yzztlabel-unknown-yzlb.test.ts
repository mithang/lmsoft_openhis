import { describe, expect, it } from 'vitest';
import {
  DoctorAdviceSchema,
  normalizeDoctorAdviceYzlb,
  yzztLabel,
  type DoctorAdvice,
} from '@/lib/manage-api';

/**
 * dot-1507 — residual verify dot-1491: yzztLabel mã 4 (TZ) với Yzlb lạ.
 * Gốc .NET CIS formatter cột "Trạng thái" (AdviceList.cshtml dòng
 * 336-342; ZyyzQueryAdviceList.cshtml 364-370; MedicalorderQuery.cshtml
 * 377-383 — 3 file giống hệt): yzzt == TZ thì `yzlb == "Dài hạn"` →
 * "Dừng", else → "Hủy bỏ". dot-1476 đảo nhánh (chỉ "Tạm thời" →
 * "Hủy bỏ", còn lại → "Dừng") nên Yzlb lạ/thiếu mà dot-1491 giữ
 * nguyên văn ở tab dr/zx hiện "Dừng" trái gốc. dot-1507 sửa đúng
 * nhánh else, giữ nguyên văn Yzlb lạ, không đổi mã 3, mojibake
 * normalize dot-1491 hay payload. Logic cũ FAIL các case lạ/thiếu
 * dưới đây (cho "Dừng"); không test cũ nào khóa hành vi sai đó
 * (dot-101/dot1476 chỉ khóa yzztLabel(4) không ngữ cảnh dòng =
 * nhãn lọc "Dừng", giữ nguyên).
 */
const row = (Yzlb: string | null, Yzzt: number, Zxsj: string | null = null): DoctorAdvice =>
  DoctorAdviceSchema.parse({ Yzlb, Yzzt, Zxsj, Yzmc: 'Thuốc mẫu', Yzlx: 2 });

describe('dot-1507 CIS yzztLabel mã 4 nhánh else theo gốc', () => {
  it('mã 4: Dài hạn → Dừng; Tạm thời/lạ/thiếu → Hủy bỏ (else gốc)', () => {
    expect(yzztLabel(4, { Yzlb: 'Dài hạn', Zxsj: null })).toBe('Dừng');
    expect(yzztLabel(4, { Yzlb: 'Tạm thời', Zxsj: null })).toBe('Hủy bỏ');
    // discriminating: logic cũ dot-1476 cho 'Dừng' ở mọi case dưới
    expect(yzztLabel(4, { Yzlb: 'Khác', Zxsj: null })).toBe('Hủy bỏ');
    expect(yzztLabel(4, { Yzlb: 'Hôm nay', Zxsj: null })).toBe('Hủy bỏ');
    expect(yzztLabel(4, { Yzlb: '', Zxsj: null })).toBe('Hủy bỏ');
    expect(yzztLabel(4, { Yzlb: null, Zxsj: null })).toBe('Hủy bỏ');
    expect(yzztLabel(4, { Zxsj: null })).toBe('Hủy bỏ');
    // không ngữ cảnh dòng: nhãn lọc/chú thích giữ nguyên như dot-1476
    expect(yzztLabel(4)).toBe('Dừng');
  });

  it('dr/zx: Yzlb lạ giữ nguyên văn qua normalize dot-1491, nhãn mã 4 Hủy bỏ', () => {
    for (const tab of ['dr', 'zx'] as const) {
      const fixed = normalizeDoctorAdviceYzlb(
        [row('Khác', 4), row(null, 4), row('Dài h?n', 4), row('T?m th?i', 4)],
        tab,
      );
      // nguyên văn giá trị lạ/thiếu; mojibake vẫn về literal gốc
      expect(fixed.map((r) => r.Yzlb), tab).toEqual(['Khác', null, 'Dài hạn', 'Tạm thời']);
      expect(fixed.map((r) => yzztLabel(r.Yzzt, r)), tab).toEqual([
        'Hủy bỏ',
        'Hủy bỏ',
        'Dừng',
        'Hủy bỏ',
      ]);
      // payload/field khác không đổi
      expect(fixed[0]).toMatchObject({ Yzlb: 'Khác', Yzzt: 4, Yzmc: 'Thuốc mẫu', Yzlx: 2 });
    }
  });

  it('mã 3 nguyên theo Zxsj bất kể Yzlb lạ; mã khác không đổi', () => {
    expect(yzztLabel(3, { Yzlb: 'Khác', Zxsj: '2026-12-20 08:00:00' })).toBe('Thực hiện');
    expect(yzztLabel(3, { Yzlb: 'Khác', Zxsj: null })).toBe('Duyệt');
    expect(yzztLabel(3, { Yzlb: null, Zxsj: '' })).toBe('Duyệt');
    expect(yzztLabel(0, { Yzlb: 'Khác', Zxsj: null })).toBe('Chờ duyệt');
    expect(yzztLabel(9, { Yzlb: 'Khác', Zxsj: null })).toBe('Không rõ (9)');
    expect(yzztLabel(null, { Yzlb: 'Khác', Zxsj: null })).toBe('Không rõ');
  });
});
