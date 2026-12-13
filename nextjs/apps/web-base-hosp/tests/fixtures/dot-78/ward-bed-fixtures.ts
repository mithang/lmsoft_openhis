import type { InHosPatientRow, PatiArea, WardDeptRelation } from '@/lib/ward-bed';

/**
 * Fixture dot-78 — dòng THẬT từ probe-gate (`tmp-dot78-probe/probe-results.json`
 * + `probe-rows.json`, 2026-12-13). Tên BN giữ nguyên giá trị gốc chưa dịch.
 * Chỉ ghi dòng probe đã thấy: quan hệ khoa–khu chỉ có 2 dòng mẫu trong
 * probe-results.json (2 dòng còn lại của 4 dòng live không ghi mẫu — không bịa).
 */

/** 3 khu bệnh — GetsysPatiAreaList (dòng 1–2 mẫu probe; dòng 3 từ DB cross-check xt_bq). */
export const AREAS_FIXTURE: PatiArea[] = [
  { bqId: 1, bqCode: '00000012', bqmc: 'Khu 1 Khoa Noi', organizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f', py: 'NKyiBQ', zt: '1' },
  { bqId: 2, bqCode: '00000014', bqmc: 'Khu 1 Khoa Ngoai', organizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f', py: 'WKyiBQ', zt: '1' },
  { bqId: 3, bqCode: '00000015', bqmc: 'Khu 1 Khoa Y hoc co truyen', organizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f', py: null, zt: '1' },
];

/** 2 quan hệ khoa–khu mẫu probe — GetsysWardDeptRelation. */
export const RELATIONS_FIXTURE: WardDeptRelation[] = [
  { ks: 'KS09', ksmc: 'Khoa Noi tru tong hop', kspy: null, bq: '00000012', bqmc: 'Khu 1 Khoa Noi', bqpy: null },
  { ks: 'KS01', ksmc: 'Khoa Noi', kspy: null, bq: '00000012', bqmc: 'Khu 1 Khoa Noi', bqpy: null },
];

/** 1 BN nội trú duy nhất trên demo — InHosPatientQuery (probe-rows.json, đầy đủ). */
export const PATIENTS_FIXTURE: InHosPatientRow[] = [
  {
    zyh: '01000',
    xm: '阿炳',
    xb: '1',
    zybz: '3',
    brxzmc: 'Tu chi tra',
    kh: '10000',
    nl: '25岁',
    cw: '01',
    ryrq: '2024-10-16 16:28:56',
    cyrq: '2024-10-24 00:00:00',
    bqmc: 'Khu 1 Khoa Noi',
    zyts: 8,
  },
];
