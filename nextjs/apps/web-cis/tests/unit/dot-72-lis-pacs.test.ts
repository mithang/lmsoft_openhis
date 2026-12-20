import { describe, expect, it } from 'vitest';
import {
  filterByKeyword,
  formatManageTimestamp,
  getCachedFullList,
  HisDeptSchema,
  HisDiagnoseSchema,
  HisDoctorSchema,
  HisOperationSchema,
  HisPatientInfoSchema,
  HisUserDeptSchema,
  LIS_PACS_SEARCH_FIELDS,
  LisDeptSchema,
  LisDoctorSchema,
  LisFeeItemSchema,
  manageEnvelope,
  PacsDeptSchema,
  PacsDocSchema,
  paginateRows,
} from '@/lib/manage-api';
import {
  HIS_DEPT_ROWS,
  HIS_DIAGNOSE_ROWS,
  HIS_DOCTOR_ROWS,
  HIS_OPERATION_ROWS,
  HIS_PATIENT_INFO_ROWS,
  HIS_USER_DEPT_ROWS,
  LIS_DEPT_ROWS,
  LIS_DOCTOR_ROWS,
  LIS_FEE_ITEM_ROWS,
  PACS_DEPT_ROWS,
  PACS_DOC_ROWS,
} from '../fixtures/dot-72/lis-pacs-fixtures';

/**
 * dot-72 #89 — tra cứu LIS / PACS qua WebAPI.Manage 8016 (BFF + lib).
 * Fixture = VÀI DÒNG THẬT copy từ probe 8016 (/tmp/dot72-probe/ep*.json);
 * test KHÔNG đọc /tmp, KHÔNG gọi mạng. Chỉ khóa schema, helper lọc +
 * phân trang, format timestamp và cache full list 60s.
 * Tên chẩn đoán/phẫu thuật tiếng Trung giữ nguyên như API trả.
 */

describe('dot-72 schema — parse đúng fixture thật', () => {
  it('parse đủ 11 bảng', () => {
    expect(HisDeptSchema.array().parse(HIS_DEPT_ROWS)).toHaveLength(2);
    expect(HisDoctorSchema.array().parse(HIS_DOCTOR_ROWS)).toHaveLength(2);
    expect(HisDiagnoseSchema.array().parse(HIS_DIAGNOSE_ROWS)).toHaveLength(6);
    expect(HisOperationSchema.array().parse(HIS_OPERATION_ROWS)).toHaveLength(6);
    expect(HisPatientInfoSchema.array().parse(HIS_PATIENT_INFO_ROWS)).toHaveLength(2);
    expect(HisUserDeptSchema.array().parse(HIS_USER_DEPT_ROWS)).toHaveLength(2);
    expect(LisDeptSchema.array().parse(LIS_DEPT_ROWS)).toHaveLength(2);
    expect(LisDoctorSchema.array().parse(LIS_DOCTOR_ROWS)).toHaveLength(2);
    expect(LisFeeItemSchema.array().parse(LIS_FEE_ITEM_ROWS)).toHaveLength(3);
    expect(PacsDeptSchema.array().parse(PACS_DEPT_ROWS)).toHaveLength(3);
    expect(PacsDocSchema.array().parse(PACS_DOC_ROWS)).toHaveLength(2);
  });

  it('nullable đúng dữ liệu thật: null vẫn parse được', () => {
    // HisDoctor.RYLXDH toàn null (ep02); PacsDoc ks/ksmc null (ep12);
    // HisPatientInfo ZDMC/ZDDM null (ep06 dòng 1); LisDept mobile null (ep08).
    const doctors = HisDoctorSchema.array().parse(HIS_DOCTOR_ROWS);
    expect(doctors[0]?.RYLXDH).toBeNull();
    const docs = PacsDocSchema.array().parse(PACS_DOC_ROWS);
    expect(docs[0]?.ks).toBeNull();
    expect(docs[0]?.ksmc).toBeNull();
    const patients = HisPatientInfoSchema.array().parse(HIS_PATIENT_INFO_ROWS);
    expect(patients[0]?.ZDMC).toBeNull();
    expect(patients[0]?.ZDDM).toBeNull();
    const depts = LisDeptSchema.array().parse(LIS_DEPT_ROWS);
    expect(depts[0]?.mobile).toBeNull();
  });

  it('kiểu lệch kỳ vọng: PacsDept.yjbz boolean, mzzybz number; LisFeeItem.money number; HisPatientInfo toàn string', () => {
    const pacs = PacsDeptSchema.array().parse(PACS_DEPT_ROWS);
    expect(pacs[0]?.yjbz).toBe(true);
    expect(pacs[0]?.mzzybz).toBe(0);
    const fees = LisFeeItemSchema.array().parse(LIS_FEE_ITEM_ROWS);
    expect(fees[0]?.money).toBe(19.44);
    const patients = HisPatientInfoSchema.array().parse(HIS_PATIENT_INFO_ROWS);
    expect(patients[0]?.BRNL).toBe('26'); // string "26", không phải number
    expect(patients[0]?.CHXH).toBe('0');
  });

  it('tên tiếng Trung giữ nguyên, field lạ được giữ lại (.passthrough)', () => {
    const rows = HisDiagnoseSchema.array().parse(HIS_DIAGNOSE_ROWS);
    expect(rows[0]?.ZDMC).toBe('血虚寒凝证');
    const ops = HisOperationSchema.array().parse(HIS_OPERATION_ROWS);
    expect(ops[0]?.SSMC).toBe('颊黏膜活组织检查');
    const extra = HisDeptSchema.parse({ ...HIS_DEPT_ROWS[0], fieldMoiChuaKhai: 'x' });
    expect((extra as Record<string, unknown>).fieldMoiChuaKhai).toBe('x');
  });

  it('đủ 11 action trong bảng field lọc', () => {
    expect(Object.keys(LIS_PACS_SEARCH_FIELDS)).toHaveLength(11);
  });
});

describe('dot-72 filterByKeyword + paginateRows', () => {
  const diagnoses = HisDiagnoseSchema.array().parse(HIS_DIAGNOSE_ROWS);
  const operations = HisOperationSchema.array().parse(HIS_OPERATION_ROWS);
  const depts = HisDeptSchema.array().parse(HIS_DEPT_ROWS);

  it('keyword khớp mã: ZYXJ khớp 5/6 chẩn đoán', () => {
    const rows = filterByKeyword(diagnoses, 'ZYXJ', LIS_PACS_SEARCH_FIELDS['his-diagnose']);
    expect(rows).toHaveLength(5);
    expect(rows.map((r) => r.ZDDM)).toEqual(['ZYXJ10', 'ZYXJ20', 'ZYXJ30', 'ZYXJ31', 'ZYXJ40']);
  });

  it('keyword khớp tên tiếng Trung: 血虚 khớp 2 chẩn đoán', () => {
    const rows = filterByKeyword(diagnoses, '血虚', LIS_PACS_SEARCH_FIELDS['his-diagnose']);
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r.ZDDM)).toEqual(['ZYXH20', 'ZYXJ20']);
  });

  it('không phân biệt hoa/thường: ks04 khớp KSDM KS04; Phu san khớp tên khoa', () => {
    expect(filterByKeyword(depts, 'ks04', LIS_PACS_SEARCH_FIELDS['his-dept'])).toHaveLength(1);
    expect(filterByKeyword(depts, 'Phu san', LIS_PACS_SEARCH_FIELDS['his-dept'])).toHaveLength(1);
    expect(filterByKeyword(operations, '27.2401', LIS_PACS_SEARCH_FIELDS['his-operation'])).toHaveLength(1);
  });

  it('keyword rỗng trả đủ', () => {
    expect(filterByKeyword(diagnoses, '', LIS_PACS_SEARCH_FIELDS['his-diagnose'])).toHaveLength(6);
    expect(filterByKeyword(diagnoses, '   ', LIS_PACS_SEARCH_FIELDS['his-diagnose'])).toHaveLength(6);
  });

  it('page 2 đúng offset, total đúng', () => {
    const p2 = paginateRows(diagnoses, 2, 2);
    expect(p2.total).toBe(6);
    expect(p2.count).toBe(2);
    expect(p2.data.map((r) => r.ZDDM)).toEqual(['ZYXJ20', 'ZYXJ30']);
    const p3 = paginateRows(diagnoses, 3, 2);
    expect(p3.data.map((r) => r.ZDDM)).toEqual(['ZYXJ31', 'ZYXJ40']);
    const beyond = paginateRows(diagnoses, 9, 2);
    expect(beyond.data).toHaveLength(0);
    expect(beyond.total).toBe(6);
    expect(beyond.count).toBe(0);
  });

  it('lọc rồi phân trang: ZYXJ 5 dòng, page 2 size 2 đúng offset', () => {
    const filtered = filterByKeyword(diagnoses, 'ZYXJ', LIS_PACS_SEARCH_FIELDS['his-diagnose']);
    const p2 = paginateRows(filtered, 2, 2);
    expect(p2.total).toBe(5);
    expect(p2.count).toBe(2);
    expect(p2.data.map((r) => r.ZDDM)).toEqual(['ZYXJ30', 'ZYXJ31']);
  });
});

describe('dot-72 envelope + cache', () => {
  it('timestamp đúng yyyy-MM-dd HH:mm:ss', () => {
    expect(formatManageTimestamp(new Date(Date.UTC(2026, 11, 13, -2, 6, 7)) /* dot-2050: instant UTC -> giờ ICT */)).toBe('2026-12-13 05:06:07');
    expect(formatManageTimestamp()).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  it('manageEnvelope: AppId CIS, OrganizeId + Data giữ nguyên', () => {
    const env = manageEnvelope({ keyword: 'Khoa' }, '6d5752a7-234a-403e-aa1c-df8b45d3469f');
    expect(env.AppId).toBe('His.NextJS');
    expect(env.OrganizeId).toBe('6d5752a7-234a-403e-aa1c-df8b45d3469f');
    expect(env.Data).toEqual({ keyword: 'Khoa' });
    expect(env.Timestamp).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  it('getCachedFullList: gọi loader 1 lần cho 2 lần lấy cùng key trong 60s', async () => {
    let calls = 0;
    const loader = async () => {
      calls += 1;
      return [...HIS_DIAGNOSE_ROWS];
    };
    const key = `test-cache-${Date.now()}`;
    const first = await getCachedFullList(key, loader);
    const second = await getCachedFullList(key, loader);
    expect(calls).toBe(1);
    expect(second).toBe(first);
    expect(first).toHaveLength(6);
    const other = await getCachedFullList(`${key}-khac`, loader);
    expect(calls).toBe(2);
    expect(other).toHaveLength(6);
  });
});
