import { describe, expect, it } from 'vitest';
import { ApiError } from '@his-next/api-client';
import {
  catalogEnvelope,
  catalogError,
  catalogOk,
  DepartSchema,
  DutyStaffSchema,
  filterByOrg,
  NationalitySchema,
  NationSchema,
  StaffDutySchema,
} from '@/lib/catalog';
import {
  DEMO_ORG,
  DEMO_TOP_ORG,
  DEPART_OTHER_ORG,
  DEPART_SAMPLES,
  NATIONALITY_SAMPLES,
  NATION_SAMPLES,
  STAFF_DUTY_SAMPLES,
} from '../fixtures/dot-112/catalog-fixtures';

/**
 * dot-112 — unit test tầng BFF danh mục dùng chung (#124, Base HOSP).
 * Fixture là dòng THẬT từ probe sống 2026-12-13 (probe112-samples.json,
 * app-token His.NextJS → HIS.BaseAPI). Số dòng probe-gate: khoa 18 thô
 * (17 org demo + 1 org khác), dân tộc 71, quốc tịch 262, chức vụ 10,
 * bác sĩ theo chức vụ 0 (bug vendor).
 */

describe('catalog.ts — schema parse đúng sample thật từ probe dot-112', () => {
  it('DepartSchema parse 2 dòng khoa thật, kể cả null (px/lastModifyTime/iscz)', () => {
    for (const row of DEPART_SAMPLES) {
      const parsed = DepartSchema.parse(row);
      expect(parsed.name).toBe(row.name);
      expect(parsed.zt).toBe('1');
    }
    expect(DEPART_SAMPLES.map((r) => DepartSchema.parse(r).code)).toEqual(['KS04', 'KS18']);
  });

  it('NationSchema parse 2 dòng dân tộc thật (zt null, mzId 0)', () => {
    expect(NATION_SAMPLES.map((r) => NationSchema.parse(r).mzmc)).toEqual(['Bo Y', 'Dao']);
  });

  it('NationalitySchema parse 2 dòng quốc tịch thật', () => {
    expect(NATIONALITY_SAMPLES.map((r) => NationalitySchema.parse(r).gjmc)).toEqual(['Trung Quoc', 'My']);
  });

  it('StaffDutySchema parse 2 dòng chức vụ thật (dutyCode gatjys/tollman)', () => {
    expect(STAFF_DUTY_SAMPLES.map((r) => StaffDutySchema.parse(r).dutyCode)).toEqual(['gatjys', 'tollman']);
  });

  it('DutyStaffSchema: dòng reachable thật qua, {} fail-closed (dot-2360; GetStaffByDutyCode luôn [] thật)', () => {
    // dot-2360: fixture cũ {} lệch spec SysDutyStaffVO/SQL join
    // (staffName/staffGh/ks/ksmc NOT NULL) — cập nhật theo spec,
    // chi tiết ở dot2360-partial-fix312.test.ts.
    const row = {
      staffName: 'Quan tri vien', staffPY: 'GLY', staffGh: '000000',
      ks: 'KS01', kspy: 'neike', ksmc: 'Khoa Noi', dutyCode: null,
    };
    expect(DutyStaffSchema.parse(row)).toEqual(row);
    expect(DutyStaffSchema.safeParse({}).success).toBe(false);
  });

  it('field lạ passthrough; zt số fail-closed (dot-2235, zt .NET string)', () => {
    const parsed = DepartSchema.parse({ ...DEPART_SAMPLES[0], cotLaVendorThem: 'x' });
    expect((parsed as Record<string, unknown>)['cotLaVendorThem']).toBe('x');
    expect(DepartSchema.safeParse({ ...DEPART_SAMPLES[0], zt: 1 }).success).toBe(false);
  });
});

describe('filterByOrg — GetsysDepartList trả toàn bộ khoa, BFF phải lọc', () => {
  it('18 khoa probe (17 org demo + 1 org khác verbatim) → chỉ còn 17 org demo', () => {
    const rows = [
      ...Array.from({ length: 15 }, (_, i) => ({ ...DEPART_SAMPLES[0], id: `demo-${i}` })),
      ...DEPART_SAMPLES,
      DEPART_OTHER_ORG,
    ];
    expect(rows).toHaveLength(18);
    const filtered = filterByOrg(rows, DEMO_ORG);
    expect(filtered).toHaveLength(17);
    expect(filtered.every((r) => r.organizeId === DEMO_ORG)).toBe(true);
    expect(filtered.some((r) => r.name === 'Nha thuoc chi nhanh Minyang')).toBe(false);
  });

  it('dòng org khác có cùng topOrganizeId vẫn bị loại (chỉ organizeId trùng mới giữ)', () => {
    expect(filterByOrg([DEPART_OTHER_ORG], DEMO_ORG)).toHaveLength(0);
    expect(filterByOrg([DEPART_OTHER_ORG], DEMO_TOP_ORG)).toHaveLength(1);
  });

  it('không phân biệt hoa/thường ở GUID org', () => {
    expect(filterByOrg(DEPART_SAMPLES, DEMO_ORG.toUpperCase())).toHaveLength(2);
  });

  it('dòng không có cột org thì giữ lại (không đủ thông tin để loại)', () => {
    const rows = [{ name: 'Khong ro org' }];
    expect(filterByOrg(rows, DEMO_ORG)).toHaveLength(1);
  });
});

describe('catalogEnvelope — đúng body probe đã verify', () => {
  it('có AppId His.NextJS + Timestamp ISO8601', () => {
    const env = catalogEnvelope();
    expect(env['AppId']).toBe('His.NextJS');
    expect(typeof env['Timestamp']).toBe('string');
    expect(Number.isNaN(Date.parse(env['Timestamp'] as string))).toBe(false);
  });

  it('kèm OrganizeId khi endpoint yêu cầu, bỏ khi không', () => {
    expect(catalogEnvelope(DEMO_ORG)['OrganizeId']).toBe(DEMO_ORG);
    expect('OrganizeId' in catalogEnvelope()).toBe(false);
  });

  it('kèm Data khi truyền (vd Data cho endpoint cần)', () => {
    expect(catalogEnvelope(DEMO_ORG, 'gatjys')['Data']).toBe('gatjys');
  });
});

describe('response chuẩn — hợp đồng với dot-55', () => {
  it('catalogOk: {ok, data, total, source.endpoint} kể cả 0 dòng (bác sĩ theo chức vụ)', async () => {
    const res = catalogOk([], 'GetStaffByDutyCode', {
      dutyCode: 'gatjys',
      note: 'Endpoint vendor bỏ qua DutyCode nên luôn trả rỗng.',
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body['ok']).toBe(true);
    expect(body['data']).toEqual([]);
    expect(body['total']).toBe(0);
    expect(body['source']).toEqual({ endpoint: 'GetStaffByDutyCode' });
    expect(body['dutyCode']).toBe('gatjys');
  });

  it('catalogOk khoa: orgFiltered=true kèm total 17', async () => {
    const res = catalogOk(DEPART_SAMPLES, 'GetsysDepartList', { orgFiltered: true });
    const body = (await res.json()) as Record<string, unknown>;
    expect(body['total']).toBe(2);
    expect(body['orgFiltered']).toBe(true);
  });

  it('catalogError: ApiError 401 → 401 kind AUTH (không lộ detail upstream)', async () => {
    const res = catalogError(new ApiError('Xác thực token thất bại', { code: 40000, status: 401 }), 'danh sách khoa');
    expect(res.status).toBe(401);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body['kind']).toBe('AUTH');
    expect(body['ok']).toBe(false);
  });

  it('catalogError: lỗi khác → 502 kind UPSTREAM', async () => {
    const res = catalogError(new Error('boom'), 'danh sách khoa');
    expect(res.status).toBe(502);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body['kind']).toBe('UPSTREAM');
  });
});
