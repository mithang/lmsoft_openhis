import { describe, expect, it } from 'vitest';
import {
  activeDepartments,
  buildAdminKpis,
  buildDeptWidgets,
  longestWaitingPatient,
  sharedAreas,
  sumRegRecordFees,
} from '@/lib/admin-ops-dashboard';

/**
 * Unit test logic thuần dashboard góc quản trị (lib/admin-ops-dashboard.ts).
 * Dữ liệu mẫu lấy đúng shape + giá trị probe live 2026-12-13 (dot-79):
 * - registration: 1 dòng thật mzh 2410120860003 "A Binh", ksmc "Khoa Noi",
 *   ghsj "2024-10-12 17:08:11", mjzbz "1", queno 3.
 * - in-hos: 1 dòng thật zyh 01000, bqmc "Khu 1 Khoa Noi", cyrq 2024-10-24,
 *   zyts 8, zybz "3" (đã xuất viện theo quy ước #11).
 * - reg-record kh=10000: 4 dòng, ghf 0 + zlf 50 = tổng phí 50.
 * - GetsysDepartList: 18 khoa zt=1 (chỉ liệt kê vài khoa đại diện ở đây;
 *   test đếm tổng 18 bằng danh sách rút gọn + kiểm tra logic lọc zt).
 * - GetsysPatiAreaList: 3 khu (00000012 Khu 1 Khoa Noi, 00000014 Khu 1 Khoa
 *   Ngoai, 00000015 Khu 1 Khoa Y hoc co truyen).
 * - GetsysWardDeptRelation: 4 dòng — khu 00000012 gắn CẢ KS01 lẫn KS09
 *   (khu chung, BN đếm ở 2 widget, KPI tổng vẫn 1 BN).
 * Các dòng phụ thêm (khoa/bệnh nhân khác) chỉ dùng trong test để chứng
 * minh logic join/đếm — không bịa vào production. Không gọi API thật.
 */

const DEMO_OPD = {
  mzh: '2410120860003',
  brxm: 'A Binh',
  ksmc: 'Khoa Noi',
  ysxm: null,
  ghsj: '2024-10-12 17:08:11',
  mjzbz: '1',
  mjzbzValue: '普通门诊',
  queno: 3,
};

const DEMO_INHOS = {
  zyh: '01000',
  xm: '阿炳',
  bqmc: 'Khu 1 Khoa Noi',
  cw: '01',
  ryrq: '2024-10-16 16:28:56',
  cyrq: '2024-10-24 00:00:00',
  zyts: 8,
  zybz: '3',
};

const DEMO_DEPTS = [
  { code: 'KS01', name: 'Khoa Noi', zt: '1' },
  { code: 'KS03', name: 'Khoa Ngoai', zt: '1' },
  { code: 'KS07', name: 'Khoa Y hoc co truyen', zt: '1' },
  { code: 'KS09', name: 'Khoa Noi tru tong hop', zt: '1' },
  { code: 'KS90', name: 'Phong Tai vu', zt: '0' },
  { code: 'KS91', name: 'Phong Thong tin', zt: 1 },
  { code: null, name: 'Khoa khong ma', zt: '1' },
  { code: 'KS99', name: null, zt: '1' },
];

const DEMO_AREAS = [
  { bqCode: '00000012', bqmc: 'Khu 1 Khoa Noi' },
  { bqCode: '00000014', bqmc: 'Khu 1 Khoa Ngoai' },
  { bqCode: '00000015', bqmc: 'Khu 1 Khoa Y hoc co truyen' },
];

const DEMO_RELATIONS = [
  { ks: 'KS09', bq: '00000012' },
  { ks: 'KS01', bq: '00000012' },
  { ks: 'KS03', bq: '00000014' },
  { ks: 'KS07', bq: '00000015' },
];

const DEMO_REG_RECORDS = [
  { ghf: 0, zlf: 15 },
  { ghf: 0, zlf: 15 },
  { ghf: 0, zlf: 10 },
  { ghf: 0, zlf: 10 },
];

describe('activeDepartments', () => {
  it('chỉ lấy zt=1 có mã + tên, bỏ zt=0/thiếu mã/thiếu tên, khử trùng mã', () => {
    const active = activeDepartments(DEMO_DEPTS);
    // Xếp theo TÊN (vi-VN): Khoa Ngoai, Khoa Noi, Khoa Noi tru tong hop, Khoa Y hoc co truyen, Phong Thong tin.
    expect(active.map((d) => d.code)).toEqual(['KS03', 'KS01', 'KS09', 'KS07', 'KS91']);
    expect(active.find((d) => d.code === 'KS90')).toBeUndefined();
    expect(active.find((d) => d.code === 'KS99')).toBeUndefined();
  });

  it('zt số 1 cũng tính là đang hoạt động', () => {
    expect(activeDepartments([{ code: 'KS91', name: 'Phong Thong tin', zt: 1 }])).toHaveLength(1);
  });
});

describe('buildDeptWidgets (join khu → khoa)', () => {
  it('demo thật: KS01 có chờ 1 + ra viện 1, KS09 có ra viện 1 (khu chung), còn lại 0', () => {
    const r = buildDeptWidgets({
      opdRows: [DEMO_OPD],
      inHosRows: [DEMO_INHOS],
      departments: DEMO_DEPTS,
      areas: DEMO_AREAS,
      relations: DEMO_RELATIONS,
    });
    expect(r.widgets).toHaveLength(2);
    const ks01 = r.widgets.find((w) => w.code === 'KS01');
    const ks09 = r.widgets.find((w) => w.code === 'KS09');
    expect(ks01).toMatchObject({ waiting: 1, currentlyIn: 0, discharged: 1, sharedArea: true });
    expect(ks09).toMatchObject({ waiting: 0, currentlyIn: 0, discharged: 1, sharedArea: true });
    // 5 khoa zt=1 trong mẫu (KS01/03/07/09/91) trừ 2 có số = 3 khoa 0.
    expect(r.zeroDeptCount).toBe(3);
    expect(r.sharedAreaDeptCodes).toEqual(['KS01', 'KS09']);
    expect(r.unassignedWaiting).toBe(0);
    expect(r.unassignedInHos).toBe(0);
  });

  it('BN đang nằm (zybz khác 3) đếm vào currentlyIn, không đếm vào discharged', () => {
    const r = buildDeptWidgets({
      opdRows: [],
      inHosRows: [{ ...DEMO_INHOS, zyh: '01001', zybz: '1', cyrq: null, bqmc: 'Khu 1 Khoa Ngoai' }],
      departments: DEMO_DEPTS,
      areas: DEMO_AREAS,
      relations: DEMO_RELATIONS,
    });
    expect(r.widgets).toHaveLength(1);
    expect(r.widgets[0]).toMatchObject({ code: 'KS03', currentlyIn: 1, discharged: 0 });
  });

  it('ksmc/bqmc không khớp danh mục → đếm vào unassigned, không bịa khoa', () => {
    const r = buildDeptWidgets({
      opdRows: [{ ...DEMO_OPD, ksmc: 'Khoa La' }],
      inHosRows: [{ ...DEMO_INHOS, bqmc: 'Khu La' }],
      departments: DEMO_DEPTS,
      areas: DEMO_AREAS,
      relations: DEMO_RELATIONS,
    });
    expect(r.widgets).toHaveLength(0);
    expect(r.unassignedWaiting).toBe(1);
    expect(r.unassignedWaitingLabels).toEqual(['Khoa La']);
    expect(r.unassignedInHos).toBe(1);
  });

  it('không có dữ liệu: toàn 0, không widget nào', () => {
    const r = buildDeptWidgets({
      opdRows: [],
      inHosRows: [],
      departments: DEMO_DEPTS,
      areas: DEMO_AREAS,
      relations: DEMO_RELATIONS,
    });
    expect(r.widgets).toHaveLength(0);
    expect(r.zeroDeptCount).toBe(5);
  });
});

describe('sharedAreas', () => {
  it('khu 00000012 gắn 2 khoa KS01 + KS09', () => {
    const s = sharedAreas({ areas: DEMO_AREAS, relations: DEMO_RELATIONS, departments: DEMO_DEPTS });
    expect(s).toHaveLength(1);
    expect(s[0].areaName).toBe('Khu 1 Khoa Noi');
    expect(s[0].deptNames).toEqual(['Khoa Noi', 'Khoa Noi tru tong hop']);
  });
});

describe('sumRegRecordFees', () => {
  it('4 lần thẻ demo kh=10000: ghf 0 + zlf 50 = tổng phí 50', () => {
    expect(sumRegRecordFees(DEMO_REG_RECORDS)).toEqual({ visits: 4, totalFee: 50 });
  });

  it('ghf/zlf null hoặc không phải số tính 0, không đoán', () => {
    expect(sumRegRecordFees([{ ghf: null, zlf: 10 }, { ghf: 5, zlf: null }, { ghf: null, zlf: null }])).toEqual({
      visits: 3,
      totalFee: 15,
    });
  });
});

describe('longestWaitingPatient', () => {
  it('ca có ghsj sớm nhất là BN chờ lâu nhất; ca không đọc được giờ bị bỏ qua', () => {
    const rows = [
      { ...DEMO_OPD, ghsj: '2024-10-12 17:08:11' },
      { ...DEMO_OPD, mzh: '2410221740001', ghsj: '2024-10-22 17:40:00' },
      { ...DEMO_OPD, mzh: 'no-time', ghsj: 'khong-phai-ngay' },
    ];
    expect(longestWaitingPatient(rows)?.mzh).toBe('2410120860003');
    expect(longestWaitingPatient([])).toBeNull();
    expect(longestWaitingPatient([{ ...DEMO_OPD, ghsj: 'khong-phai-ngay' }])).toBeNull();
  });
});

describe('buildAdminKpis', () => {
  it('demo thật: chờ 1, nội trú 1 (0 nằm / 1 ra viện), 4 lần 50đ, thuốc 43/36, khoa zt=1', () => {
    const k = buildAdminKpis({
      opdRows: [DEMO_OPD],
      inHosRows: [DEMO_INHOS],
      regRecordRows: DEMO_REG_RECORDS,
      drugUsageCount: 43,
      drugFormulationCount: 36,
      departments: DEMO_DEPTS,
    });
    expect(k).toEqual({
      waiting: 1,
      inHosTotal: 1,
      currentlyIn: 0,
      discharged: 1,
      regVisits: 4,
      regTotalFee: 50,
      drugUsageCount: 43,
      drugFormulationCount: 36,
      deptCount: 5,
    });
  });
});
