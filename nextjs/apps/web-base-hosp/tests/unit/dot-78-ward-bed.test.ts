import { describe, expect, it } from 'vitest';
import { findBlocked } from '@/lib/blocked';
import {
  BED_STATUSES,
  bedCellsForArea,
  countPatientsByArea,
  decodeJwtExp,
  InHosPatientRowSchema,
  PatiAreaSchema,
  patientsInArea,
  wardBedEnvelope,
  WardDeptRelationSchema,
} from '@/lib/ward-bed';
import {
  AREAS_FIXTURE,
  PATIENTS_FIXTURE,
  RELATIONS_FIXTURE,
} from '../fixtures/dot-78/ward-bed-fixtures';

describe('dot-78 ward-bed — schema khớp dòng probe thật', () => {
  it('PatiAreaSchema parse 3 khu probe (bqCode/bqmc/py/zt)', () => {
    expect(AREAS_FIXTURE.length).toBe(3);
    for (const a of AREAS_FIXTURE) expect(PatiAreaSchema.parse(a)).toEqual(a);
    expect(AREAS_FIXTURE.map((a) => a.bqCode)).toEqual(['00000012', '00000014', '00000015']);
  });

  it('WardDeptRelationSchema parse 2 quan hệ mẫu probe (ks/ksmc/bq/bqmc)', () => {
    for (const r of RELATIONS_FIXTURE) expect(WardDeptRelationSchema.parse(r)).toEqual(r);
    expect(RELATIONS_FIXTURE[0]).toMatchObject({ ks: 'KS09', bq: '00000012' });
  });

  it('InHosPatientRowSchema parse đúng 1 BN probe (zyh 01000, giường 01)', () => {
    expect(PATIENTS_FIXTURE.length).toBe(1);
    const row = InHosPatientRowSchema.parse(PATIENTS_FIXTURE[0]);
    expect(row.zyh).toBe('01000');
    expect(row.cw).toBe('01');
    expect(row.bqmc).toBe('Khu 1 Khoa Noi');
    expect(row.ryrq).toBe('2024-10-16 16:28:56');
    expect(row.zyts).toBe(8);
  });

  it('envelope BaseAPI đúng dạng probe (AppId His.NextJS + Timestamp ISO8601 + OrganizeId)', () => {
    const env = wardBedEnvelope('6d5752a7-234a-403e-aa1c-df8b45d3469f');
    expect(env.AppId).toBe('His.NextJS');
    expect(env.OrganizeId).toBe('6d5752a7-234a-403e-aa1c-df8b45d3469f');
    expect(env.Timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  });
});

describe('dot-78 ward-bed — đếm giường đang có BN theo khu (join theo bqmc)', () => {
  it('khu 00000012 có 1 giường đang có BN, 2 khu còn lại 0', () => {
    const counts = countPatientsByArea(PATIENTS_FIXTURE, AREAS_FIXTURE);
    expect(counts).toHaveLength(3);
    expect(counts.find((c) => c.area.bqCode === '00000012')?.count).toBe(1);
    expect(counts.find((c) => c.area.bqCode === '00000014')?.count).toBe(0);
    expect(counts.find((c) => c.area.bqCode === '00000015')?.count).toBe(0);
  });

  it('patientsInArea: khu 00000012 → 1 BN, khu 00000014 → rỗng thật, tất cả → 1 BN', () => {
    expect(patientsInArea(PATIENTS_FIXTURE, AREAS_FIXTURE, '00000012')).toHaveLength(1);
    expect(patientsInArea(PATIENTS_FIXTURE, AREAS_FIXTURE, '00000014')).toHaveLength(0);
    expect(patientsInArea(PATIENTS_FIXTURE, AREAS_FIXTURE, null)).toHaveLength(1);
    expect(patientsInArea(PATIENTS_FIXTURE, AREAS_FIXTURE, 'KHONG-CO')).toHaveLength(0);
  });

  it('bedCellsForArea: chỉ 1 ô giường 01, trạng thái occupied, xếp theo số giường', () => {
    const cells = bedCellsForArea(PATIENTS_FIXTURE, AREAS_FIXTURE, '00000012');
    expect(cells).toHaveLength(1);
    expect(cells[0]).toMatchObject({ zyh: '01000', cw: '01', status: 'occupied' });
    expect(bedCellsForArea(PATIENTS_FIXTURE, AREAS_FIXTURE, '00000014')).toHaveLength(0);
    expect(bedCellsForArea(PATIENTS_FIXTURE, AREAS_FIXTURE, null)).toHaveLength(1);
  });

  it('BN không có số giường / không có zyh thì không tạo ô giường', () => {
    const rows = [
      { ...PATIENTS_FIXTURE[0], cw: '', zyh: '01000' },
      { ...PATIENTS_FIXTURE[0], cw: '02', zyh: '' },
    ];
    expect(bedCellsForArea(rows, AREAS_FIXTURE, null)).toHaveLength(0);
  });
});

describe('dot-78 ward-bed — 5 trạng thái giường chuẩn', () => {
  it('đúng 5 trạng thái, chỉ "Đang có BN" có dữ liệu', () => {
    expect(BED_STATUSES).toHaveLength(5);
    expect(BED_STATUSES.map((s) => s.label)).toEqual([
      'Đang có BN',
      'Trống',
      'Đã gán',
      'Đang dọn',
      'Khóa / Bảo trì',
    ]);
    expect(BED_STATUSES.filter((s) => s.hasData)).toHaveLength(1);
    expect(BED_STATUSES.find((s) => s.hasData)?.key).toBe('occupied');
  });
});

describe('dot-78 ward-bed — blocked.ts ghi rõ phần ghi giường vẫn chặn', () => {
  it('ward-bed-write: ghi giường chờ quyết #1 + UpdateBedOccupy, đọc đã mở dot-78', () => {
    const b = findBlocked('ward-bed-write');
    expect(b?.kind).toBe('BLOCKED-NO-API');
    expect(b?.endpoint.length).toBeGreaterThan(0);
    expect(b?.unlock).toContain('Phần ĐỌC của sơ đồ giường đã mở');
    expect(b?.unlock).toContain('Phần ĐỌC của sơ đồ giường đã mở');
  });
});

describe('dot-78 ward-bed — decodeJwtExp', () => {
  it('đọc exp từ payload JWT probe (2026-12-13T01:28:40Z)', () => {
    // JWT giả: header.payload.signature, payload {"exp":1797125320,"aud":"HIS.BaseAPI"}.
    const payload = Buffer.from(JSON.stringify({ exp: 1797125320, aud: 'HIS.BaseAPI' })).toString('base64url');
    expect(decodeJwtExp(`eyJhbGciOiJIUzI1NiJ9.${payload}.sig`)).toBe(1797125320);
  });

  it('token hỏng → null (không vỡ)', () => {
    expect(decodeJwtExp('khong-phai-jwt')).toBeNull();
    expect(decodeJwtExp('')).toBeNull();
  });
});
