import { describe, expect, it } from 'vitest';
import {
  DoctorAdviceSchema,
  DOCTOR_ADVICE_TABS,
  DOCTOR_ADVICE_YZLX,
  filterByYzzt,
  normalizeDoctorAdviceYzlb,
  yzztLabel,
} from '@/lib/manage-api';

/**
 * Unit dot-101 #96 — y lệnh nội trú qua WebAPI.Manage 8016.
 * Dữ liệu thật: 4 dòng tab Dài hạn (yzlx=cq, zyh 01000) từ probe dot-101
 * (hidden_files/dot-101-probe/101a-cq.json) — tên thuốc tiếng Trung giữ
 * nguyên văn, không dịch. Tab ls/dr/zx probe trả [].
 */
const REAL_CQ_ROWS = [
  {
    Yzlb: 'Dài h?n',
    Yzlx: 2,
    Kssj: '2024-10-18 10:54:08.000',
    Ysmc: 'Quan tri vien',
    Yzmc: '藿香正气软胶囊',
    Yzjl: '1粒',
    Yfmc: 'Uong',
    Yzpcmc: 'QD',
    Zh: null,
    Tzsj: '2024-10-18 14:44:58.000',
    Tzr: null,
    Zxr: 'Quan tri vien',
    Yzzt: 4,
    Shsj: '2024-10-18 14:45:11.597',
    Zxsj: '2024-10-18 14:39:46.000',
    DeptName: null,
    Yztag: null,
    YztagName: null,
    Xmdm: '00001897',
    Sl: 1,
    Zycldw: '1vien',
  },
  {
    Yzlb: 'Dài h?n',
    Yzlx: 2,
    Kssj: '2024-10-24 17:02:30.000',
    Ysmc: 'Quan tri vien',
    Yzmc: '健胃消食片/成人',
    Yzjl: '3片',
    Yfmc: 'Uong',
    Yzpcmc: 'QD',
    Zh: null,
    Tzsj: '2024-10-24 17:05:44.000',
    Tzr: null,
    Zxr: 'Quan tri vien',
    Yzzt: 4,
    Shsj: '2024-10-24 17:05:59.663',
    Zxsj: '2024-10-24 17:04:17.000',
    DeptName: null,
    Yztag: null,
    YztagName: null,
    Xmdm: '00001902',
    Sl: 1,
    Zycldw: '1vien',
  },
  {
    Yzlb: 'Dài h?n',
    Yzlx: 2,
    Kssj: '2024-10-24 17:20:54.000',
    Ysmc: 'Quan tri vien',
    Yzmc: '健胃消食片/成人',
    Yzjl: '2片',
    Yfmc: 'Uong',
    Yzpcmc: 'QD',
    Zh: null,
    Tzsj: '2024-10-24 17:25:26.000',
    Tzr: null,
    Zxr: 'Quan tri vien',
    Yzzt: 4,
    Shsj: '2024-10-24 17:25:40.740',
    Zxsj: '2024-10-24 17:06:04.000',
    DeptName: null,
    Yztag: null,
    YztagName: null,
    Xmdm: '00001902',
    Sl: 32,
    Zycldw: '32vien',
  },
  {
    Yzlb: 'Dài h?n',
    Yzlx: 2,
    Kssj: '2024-10-16 16:52:27.000',
    Ysmc: 'Quan tri vien',
    Yzmc: '0.9%氯化钠注射液（150ml塑',
    Yzjl: '150ml',
    Yfmc: 'Truyen tinh mach',
    Yzpcmc: 'QD',
    Zh: null,
    Tzsj: '2024-10-18 10:53:46.000',
    Tzr: null,
    Zxr: 'Quan tri vien',
    Yzzt: 4,
    Shsj: '2024-10-18 14:44:17.727',
    Zxsj: '2024-10-16 16:54:06.000',
    DeptName: null,
    Yztag: null,
    YztagName: null,
    Xmdm: '00001915',
    Sl: 1,
    Zycldw: '1lo',
  },
];

describe('dot-101 #96 — DoctorAdviceSchema (dữ liệu probe thật)', () => {
  it('parse đúng cả 4 dòng dài hạn zyh 01000', () => {
    const rows = DoctorAdviceSchema.array().parse(REAL_CQ_ROWS);
    expect(rows).toHaveLength(4);
    expect(rows.every((r) => r.Yzlb === 'Dài h?n')).toBe(true); // raw probe: mojibake, BFF chuẩn hóa sau (xem test normalize bên dưới)
    expect(rows.every((r) => r.Yzlx === 2)).toBe(true);
    expect(rows.every((r) => r.Yzzt === 4)).toBe(true);
    expect(rows[0]?.Yzmc).toBe('藿香正气软胶囊');
    expect(rows[0]?.Yzjl).toBe('1粒');
    expect(rows[0]?.Yfmc).toBe('Uong');
    expect(rows[0]?.Yzpcmc).toBe('QD');
    expect(rows[0]?.Ysmc).toBe('Quan tri vien');
    expect(rows[3]?.Yzmc).toBe('0.9%氯化钠注射液（150ml塑');
    expect(rows[3]?.Zycldw).toBe('1lo');
    // DeptName null thật ở demo — schema chấp nhận, UI hiện '—'.
    expect(rows.every((r) => r.DeptName === null)).toBe(true);
  });

  it('parse mảng rỗng (tab ls/dr/zx demo)', () => {
    expect(DoctorAdviceSchema.array().parse([])).toEqual([]);
  });
});

describe('dot-101 #96 — nhãn trạng thái Yzzt (EnumYzzt vendor)', () => {
  it('map đủ 5 trạng thái 0..4', () => {
    expect(yzztLabel(0)).toBe('Chờ duyệt');
    expect(yzztLabel(1)).toBe('Duyệt');
    expect(yzztLabel(2)).toBe('Thực hiện');
    expect(yzztLabel(3)).toBe('Đã lệnh dừng/hủy');
    expect(yzztLabel(4)).toBe('Dừng');
  });

  it('null/unknown → Không rõ', () => {
    expect(yzztLabel(null)).toBe('Không rõ');
    expect(yzztLabel(undefined)).toBe('Không rõ');
    expect(yzztLabel(9)).toBe('Không rõ (9)');
  });
});

describe('dot-101 #96 — 4 tab yzlx + lọc trạng thái', () => {
  it('đúng 4 giá trị yzlx service chấp nhận, đúng thứ tự tab', () => {
    expect([...DOCTOR_ADVICE_YZLX]).toEqual(['cq', 'ls', 'dr', 'zx']);
    expect(DOCTOR_ADVICE_TABS.map((t) => t.label)).toEqual([
      'Dài hạn',
      'Tạm thời',
      'Hôm nay',
      'Đã thực hiện',
    ]);
  });

  it('filterByYzzt: Dừng → 4 dòng; Chờ duyệt → 0 dòng (demo toàn Dừng)', () => {
    const rows = DoctorAdviceSchema.array().parse(REAL_CQ_ROWS);
    expect(filterByYzzt(rows, 4)).toHaveLength(4);
    expect(filterByYzzt(rows, 0)).toHaveLength(0);
    expect(filterByYzzt(rows, null)).toHaveLength(4);
  });

  it('normalizeDoctorAdviceYzlb: sửa mojibake service (Dài h?n → Dài hạn)', () => {
    const rows = DoctorAdviceSchema.array().parse(REAL_CQ_ROWS);
    // Probe thật trả Yzlb 'Dài h?n' (ạ → ?); sau chuẩn hóa phải là 'Dài hạn'.
    expect(rows[0]?.Yzlb).toBe('Dài h?n');
    const fixed = normalizeDoctorAdviceYzlb(rows, 'cq');
    expect(fixed.every((r) => r.Yzlb === 'Dài hạn')).toBe(true);
    expect(fixed[0]?.Yzmc).toBe('藿香正气软胶囊');
  });
});
