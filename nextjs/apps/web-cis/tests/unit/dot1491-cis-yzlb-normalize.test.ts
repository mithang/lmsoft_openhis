import { describe, expect, it } from 'vitest';
import {
  DoctorAdviceSchema,
  normalizeDoctorAdviceYzlb,
  yzztLabel,
  type DoctorAdvice,
  type DoctorAdviceYzlx,
} from '@/lib/manage-api';

/**
 * dot-1491 — normalizeDoctorAdviceYzlb sửa mojibake theo giá trị gốc,
 * không ghi đè nhãn tab (stacked dot-1476).
 * Gốc .NET: SQL MedicalDoctorsAdviceService gộp #yzdata =
 * 'Dài hạn' (zy_cqyz) ∪ 'Tạm thời' (zy_lsyz) rồi lọc cq theo
 * yzlb='Dài hạn', ls theo yzlb='Tạm thời', dr theo CreateTime hôm nay,
 * zx theo Yzzt=2 — dr/zx chứa cả hai loại. Formatter AdviceList.cshtml
 * cột trạng thái: mã 3 (DC) có zxsj → 'Thực hiện', chưa có → 'Duyệt';
 * mã 4 (TZ) yzlb='Dài hạn' → 'Dừng', còn lại → 'Hủy bỏ'. Logic cũ ghi
 * đè Yzlb bằng nhãn tab nên ở dr/zx y lệnh tạm thời mã 4 hiện 'Dừng'
 * và cột loại hiện 'Hôm nay'/'Đã thực hiện' thay loại thật.
 */
const row = (Yzlb: string | null, Yzzt: number, Zxsj: string | null = null): DoctorAdvice =>
  DoctorAdviceSchema.parse({ Yzlb, Yzzt, Zxsj, Yzmc: 'Thuốc mẫu', Yzlx: 2 });

const TABS: DoctorAdviceYzlx[] = ['dr', 'zx', 'cq', 'ls'];

describe('dot-1491 CIS normalizeDoctorAdviceYzlb theo giá trị gốc', () => {
  it('mọi tab dr/zx/cq/ls: mojibake dài hạn/tạm thời về đúng loại, mã 4 Dừng/Hủy bỏ', () => {
    for (const tab of TABS) {
      const fixed = normalizeDoctorAdviceYzlb(
        [row('Dài h?n', 4), row('T?m th?i', 4)],
        tab,
      );
      expect(fixed.map((r) => r.Yzlb), tab).toEqual(['Dài hạn', 'Tạm thời']);
      expect(fixed.map((r) => yzztLabel(r.Yzzt, r)), tab).toEqual(['Dừng', 'Hủy bỏ']);
    }
  });

  it('giá trị sạch giữ nguyên loại ở tab dr/zx, không thành nhãn tab', () => {
    for (const tab of ['dr', 'zx'] as const) {
      const fixed = normalizeDoctorAdviceYzlb(
        [row('Dài hạn', 4), row('Tạm thời', 4)],
        tab,
      );
      expect(fixed.map((r) => r.Yzlb), tab).toEqual(['Dài hạn', 'Tạm thời']);
      expect(fixed.map((r) => r.Yzlb), tab).not.toContain(
        tab === 'dr' ? 'Hôm nay' : 'Đã thực hiện',
      );
    }
  });

  it('biến thể mojibake một phần/mất dấu/� đều về literal gốc', () => {
    const fixed = normalizeDoctorAdviceYzlb(
      [
        row('Dài h�n', 4),
        row('Tạm th?i', 4),
        row('T?m thời', 4),
        row('Dai han', 4),
        row('Tam thoi', 4),
      ],
      'dr',
    );
    expect(fixed.map((r) => r.Yzlb)).toEqual([
      'Dài hạn',
      'Tạm thời',
      'Tạm thời',
      'Dài hạn',
      'Tạm thời',
    ]);
  });

  it('mã 3 đúng Zxsj sau chuẩn hóa ở dr/zx, cả hai loại', () => {
    for (const tab of ['dr', 'zx'] as const) {
      const fixed = normalizeDoctorAdviceYzlb(
        [
          row('Dài h?n', 3, '2026-12-20 08:00:00'),
          row('T?m th?i', 3, '2026-12-20 09:00:00'),
          row('Dài h?n', 3, null),
          row('T?m th?i', 3, ''),
        ],
        tab,
      );
      expect(fixed.map((r) => r.Yzlb), tab).toEqual([
        'Dài hạn',
        'Tạm thời',
        'Dài hạn',
        'Tạm thời',
      ]);
      expect(fixed.map((r) => yzztLabel(r.Yzzt, r)), tab).toEqual([
        'Thực hiện',
        'Thực hiện',
        'Duyệt',
        'Duyệt',
      ]);
    }
  });

  it('giá trị lạ/thiếu: cq/ls theo loại SQL đã lọc, dr/zx giữ nguyên văn không bịa', () => {
    expect(normalizeDoctorAdviceYzlb([row('Khác', 4), row(null, 4)], 'cq').map((r) => r.Yzlb)).toEqual([
      'Dài hạn',
      'Dài hạn',
    ]);
    expect(normalizeDoctorAdviceYzlb([row('Khác', 4), row(null, 4)], 'ls').map((r) => r.Yzlb)).toEqual([
      'Tạm thời',
      'Tạm thời',
    ]);
    for (const tab of ['dr', 'zx'] as const) {
      expect(
        normalizeDoctorAdviceYzlb([row('Khác', 4), row(null, 4)], tab).map((r) => r.Yzlb),
        tab,
      ).toEqual(['Khác', null]);
    }
  });

  it('không đổi field/key khác của dòng (payload giữ nguyên ngoài Yzlb)', () => {
    const input = [row('T?m th?i', 4, '2026-12-20 09:00:00')];
    const fixed = normalizeDoctorAdviceYzlb(input, 'zx');
    expect(Object.keys(fixed[0] ?? {}).sort()).toEqual(Object.keys(input[0] ?? {}).sort());
    expect(fixed[0]).toMatchObject({
      Yzlb: 'Tạm thời',
      Yzzt: 4,
      Zxsj: '2026-12-20 09:00:00',
      Yzmc: 'Thuốc mẫu',
      Yzlx: 2,
    });
    expect(yzztLabel(fixed[0]?.Yzzt, fixed[0])).toBe('Hủy bỏ');
  });
});
