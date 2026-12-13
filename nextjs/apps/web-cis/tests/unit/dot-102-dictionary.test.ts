import { describe, expect, it } from 'vitest';
import {
  filterByKeyword,
  HisDiagnoseSchema,
  HisOperationSchema,
  LIS_PACS_SEARCH_FIELDS,
  LisFeeItemSchema,
  paginateRows,
} from '@/lib/manage-api';

/**
 * Unit dot-102 #98/#99a — từ điển chẩn đoán + thủ thuật + hạng mục LIS có giá
 * qua WebAPI.Manage 8016. Dữ liệu thật copy từ probe-gate dot-102
 * (/tmp/dot102-probe/*.json, 2026-12-13): HisDiagnoseQuery 37.781 dòng,
 * HisOperationQuery 13.470 dòng, LisFeeItemQuery 20 dòng — test KHÔNG đọc
 * /tmp, KHÔNG gọi mạng. Chỉ khóa schema + lọc theo mã/tên + phân trang
 * BFF-side (đường mà 3 trang mới dùng). Tên tiếng Trung giữ nguyên văn.
 */

// Dòng thật từ probe dot-102: dòng đầu danh sách chẩn đoán là mã Đông y.
const REAL_DIAGNOSE_ROWS = [
  { ZDDM: 'ZYXH20', ZDMC: '血虚寒凝证', ZDDM_ICD10: 'ZYXH20' },
  { ZDDM: 'A00.000', ZDMC: '霍乱，由于O1群霍乱弧菌，霍乱生物型所致', ZDDM_ICD10: 'A00.000' },
];

// Dòng thật từ probe dot-102: mã ICD-9-CM 27.2401.
const REAL_OPERATION_ROWS = [
  { SSDM: '27.2401', SSMC: '颊黏膜活组织检查', SSJB: '1', SSDM_HIS: '27.2401' },
  { SSDM: '01.6 001', SSMC: '颅骨病损切除术', SSJB: '1', SSDM_HIS: '01.6 001' },
];

// Toàn bộ 20 dòng thật từ probe dot-102 (LisFeeItemQuery) — danh mục LIS
// có giá đầu tiên lấy được thật; "Hemoglobin glycated" lặp 2 lần với 2 mã
// khác nhau là dữ liệu gốc, không phải lỗi test.
const REAL_FEE_ITEM_ROWS = [
  { areaCode: '1', name: 'Chuc nang than 4 chi tieu', code: '089c9776-e836-4ffc-83a8-976fe75f8514', source: 'HIS', isUse: '1', money: 19.44 },
  { areaCode: '1', name: 'Mo mau 7 chi tieu', code: '093c3bfc-8173-4cc5-8f82-09c0d937f202', source: 'HIS', isUse: '1', money: 46.22 },
  { areaCode: '1', name: 'Hemoglobin glycated', code: '0b6c84bd-5b22-4816-833b-71b489b3e3bc', source: 'HIS', isUse: '1', money: 40.5 },
  { areaCode: '1', name: 'Chuc nang than 6 chi tieu', code: '1bcdaef7-adb2-4f4e-9509-7a9ae24e7421', source: 'HIS', isUse: '1', money: 75.33 },
  { areaCode: '1', name: 'Chuc nang gan 7 chi tieu', code: '1d592b3f-78f5-48b1-a590-74d79b08aa83', source: 'HIS', isUse: '1', money: 24.5 },
  { areaCode: '1', name: 'Kiem tra chuc nang da day', code: '25fd0cf0-5327-4e6b-b5fc-08b395782255', source: 'HIS', isUse: '1', money: 97.2 },
  { areaCode: '1', name: 'Sinh hoa lon', code: '28d30ba8-b906-4849-860b-dcefa78eb29f', source: 'HIS', isUse: '1', money: 115.87 },
  { areaCode: '1', name: 'Tuy Xet nghiem', code: '34671cfb-1f65-4ace-96f4-71f8036de220', source: 'HIS', isUse: '1', money: 20.7 },
  { areaCode: '1', name: 'Dau an ung thu', code: '48916de8-2354-45f1-b342-49e62ced2bcc', source: 'HIS', isUse: '1', money: 72.0 },
  { areaCode: '1', name: 'Xet nghiem nuoc tieu thuong quy', code: '558b4968-6053-4ec6-9c3b-58088467c433', source: 'HIS', isUse: '1', money: 6.48 },
  { areaCode: '1', name: 'Chuc nang than 5 chi tieu', code: '599e3513-b925-4095-be81-9a297728a96d', source: 'HIS', isUse: '1', money: 47.79 },
  { areaCode: '1', name: 'Chuc nang gan 9 chi tieu', code: '667532ba-4f5e-4981-bfad-f465a90b4143', source: 'HIS', isUse: '1', money: 28.0 },
  { areaCode: '1', name: 'Protein phan ung C', code: '6ff1d709-9634-4666-b2b0-36444dbbd6c5', source: 'HIS', isUse: '1', money: 20.7 },
  { areaCode: '1', name: 'Dai thao duong', code: '7ccd1c78-6855-47b9-bdb0-7d4e19af2275', source: 'HIS', isUse: '1', money: 63.45 },
  { areaCode: '1', name: 'Hemoglobin glycated', code: '8791553a-70a7-43ef-8c21-f90820b682ea', source: 'HIS', isUse: '1', money: 40.5 },
  { areaCode: '1', name: 'Huyet khoi va cam mau', code: 'b0a67852-c5c1-4503-af0f-d05cf55db7d0', source: 'HIS', isUse: '1', money: 70.0 },
  { areaCode: '1', name: 'Bo men co tim day du', code: 'b4129505-872f-40b2-914c-e2236bb7d11e', source: 'HIS', isUse: '1', money: 28.87 },
  { areaCode: '1', name: 'Xet nghiem mau thuong quy', code: 'c80545ef-f721-48d6-9927-a20fb7d2b16f', source: 'HIS', isUse: '1', money: 20.7 },
  { areaCode: '1', name: 'Chuc nang gan 5 chi tieu', code: 'ef849721-1827-4833-9dda-86f066a96e1e', source: 'HIS', isUse: '1', money: 17.5 },
  { areaCode: '1', name: 'Thap khop 3 chi tieu', code: 'f77541d4-e191-4059-a37c-eb4fa34de62e', source: 'HIS', isUse: '1', money: 69.3 },
];

describe('dot-102 schema — parse đúng dòng thật probe-gate', () => {
  it('chẩn đoán: A00.000 + mã Đông y ZYXH20 parse được, tên tiếng Trung nguyên văn', () => {
    const rows = HisDiagnoseSchema.array().parse(REAL_DIAGNOSE_ROWS);
    expect(rows).toHaveLength(2);
    expect(rows.find((r) => r.ZDDM === 'A00.000')?.ZDMC).toBe('霍乱，由于O1群霍乱弧菌，霍乱生物型所致');
    expect(rows.find((r) => r.ZDDM === 'ZYXH20')?.ZDMC).toBe('血虚寒凝证');
  });

  it('ZDDM_ICD10 bằng đúng ZDDM ở mọi dòng thật — không phải map ICD-10 chuẩn', () => {
    const rows = HisDiagnoseSchema.array().parse(REAL_DIAGNOSE_ROWS);
    for (const r of rows) expect(r.ZDDM_ICD10).toBe(r.ZDDM);
  });

  it('thủ thuật: mã ICD-9-CM + SSJB=1 (string) parse được', () => {
    const rows = HisOperationSchema.array().parse(REAL_OPERATION_ROWS);
    expect(rows[0]?.SSDM).toBe('27.2401');
    expect(rows[0]?.SSJB).toBe('1');
    expect(rows[1]?.SSDM).toBe('01.6 001');
  });

  it('hạng mục LIS: đủ 20 dòng thật, money là number, tên trùng nhau giữ 2 mã riêng', () => {
    const rows = LisFeeItemSchema.array().parse(REAL_FEE_ITEM_ROWS);
    expect(rows).toHaveLength(20);
    expect(rows.filter((r) => r.name === 'Hemoglobin glycated')).toHaveLength(2);
    expect(rows.find((r) => r.name === 'Chuc nang than 4 chi tieu')?.money).toBe(19.44);
    expect(rows.find((r) => r.name === 'Sinh hoa lon')?.money).toBe(115.87);
    expect(rows.find((r) => r.name === 'Xet nghiem nuoc tieu thuong quy')?.money).toBe(6.48);
  });
});

describe('dot-102 lọc theo mã/tên + phân trang BFF-side', () => {
  it('tìm chẩn đoán theo mã: "A00" chỉ khớp A00.000, không khớp mã Đông y', () => {
    const rows = HisDiagnoseSchema.array().parse(REAL_DIAGNOSE_ROWS);
    const hit = filterByKeyword(rows, 'A00', LIS_PACS_SEARCH_FIELDS['his-diagnose']);
    expect(hit).toHaveLength(1);
    expect(hit[0]?.ZDDM).toBe('A00.000');
  });

  it('tìm chẩn đoán theo tên tiếng Trung: "霍乱" khớp A00.000; "ZYXH" khớp mã Đông y', () => {
    const rows = HisDiagnoseSchema.array().parse(REAL_DIAGNOSE_ROWS);
    expect(filterByKeyword(rows, '霍乱', LIS_PACS_SEARCH_FIELDS['his-diagnose'])).toHaveLength(1);
    const zy = filterByKeyword(rows, 'ZYXH', LIS_PACS_SEARCH_FIELDS['his-diagnose']);
    expect(zy).toHaveLength(1);
    expect(zy[0]?.ZDDM).toBe('ZYXH20');
  });

  it('tìm thủ thuật theo mã: "27.24" khớp 27.2401; theo tên: "颊黏膜" khớp 1 dòng', () => {
    const rows = HisOperationSchema.array().parse(REAL_OPERATION_ROWS);
    expect(filterByKeyword(rows, '27.24', LIS_PACS_SEARCH_FIELDS['his-operation'])).toHaveLength(1);
    expect(filterByKeyword(rows, '颊黏膜', LIS_PACS_SEARCH_FIELDS['his-operation'])).toHaveLength(1);
  });

  it('tìm hạng mục LIS theo tên: "Hemoglobin" trả 2 dòng (2 mã khác nhau); "Chuc nang than" trả 3 dòng', () => {
    const rows = LisFeeItemSchema.array().parse(REAL_FEE_ITEM_ROWS);
    expect(filterByKeyword(rows, 'Hemoglobin', LIS_PACS_SEARCH_FIELDS['lis-fee-item'])).toHaveLength(2);
    expect(filterByKeyword(rows, 'Chuc nang than', LIS_PACS_SEARCH_FIELDS['lis-fee-item'])).toHaveLength(3);
  });

  it('phân trang: 20 hạng mục → trang 1 có 15 dòng, trang 2 có 5 dòng, total 20', () => {
    const rows = LisFeeItemSchema.array().parse(REAL_FEE_ITEM_ROWS);
    const p1 = paginateRows(rows, 1, 15);
    expect(p1.total).toBe(20);
    expect(p1.data).toHaveLength(15);
    const p2 = paginateRows(rows, 2, 15);
    expect(p2.data).toHaveLength(5);
    expect(p2.data[0]?.name).toBe('Huyet khoi va cam mau');
  });

  it('phân trang quy mô từ điển: 37.781 dòng → 2.519 trang (15/trang), trang cuối 11 dòng', () => {
    const rows = Array.from({ length: 37781 }, (_, i) => ({ ZDDM: `X${i}`, ZDMC: 'x', ZDDM_ICD10: `X${i}` }));
    const p1 = paginateRows(rows, 1, 15);
    expect(p1.total).toBe(37781);
    expect(p1.data).toHaveLength(15);
    expect(Math.ceil(37781 / 15)).toBe(2519);
    expect(paginateRows(rows, 2519, 15).data).toHaveLength(11); // 37781 - 2518*15
  });

  it('keyword rỗng trả đủ danh sách (trang đầu hiện 15 dòng đầu)', () => {
    const rows = LisFeeItemSchema.array().parse(REAL_FEE_ITEM_ROWS);
    expect(filterByKeyword(rows, '', LIS_PACS_SEARCH_FIELDS['lis-fee-item'])).toHaveLength(20);
    expect(filterByKeyword(rows, '   ', LIS_PACS_SEARCH_FIELDS['lis-fee-item'])).toHaveLength(20);
  });
});
