import { describe, expect, it } from 'vitest';
import { ApiError } from '@his-next/api-client';
import {
  catalogEnvelope,
  catalogError,
  catalogOk,
  DepartSchema,
  filterByOrg,
} from '@/lib/catalog';
import {
  DEMO_ORG,
  DEMO_TOP_ORG,
  DEPART_OTHER_ORG,
  DEPART_SAMPLES,
} from '../fixtures/dot-112/catalog-fixtures';

/**
 * dot-112 — unit test tầng BFF danh mục dùng chung (#124, CIS).
 * Fixture là dòng THẬT từ probe sống 2026-12-13 (probe112-samples.json,
 * app-token His.NextJS → HIS.BaseAPI). CIS vòng này chỉ dùng
 * GetsysDepartList: probe thô 18 dòng (17 org demo + 1 org khác).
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

  it('dot-2316: zt số lệch spec fail-closed, field lạ vẫn passthrough', () => {
    // zt cột char NOT NULL + entity String: số là lệch spec, không
    // còn schema lỏng nuốt thành zt số (dot-2316 partial-fix268).
    expect(DepartSchema.safeParse({ ...DEPART_SAMPLES[0], zt: 1 }).success).toBe(false);
    const parsed = DepartSchema.parse({ ...DEPART_SAMPLES[0], cotLaVendorThem: 'x' });
    expect(parsed.zt).toBe('1');
    expect((parsed as Record<string, unknown>)['cotLaVendorThem']).toBe('x');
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
});

describe('response chuẩn — hợp đồng với dot-55', () => {
  it('catalogOk khoa: orgFiltered=true kèm total', async () => {
    const res = catalogOk(DEPART_SAMPLES, 'GetsysDepartList', { orgFiltered: true });
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body['ok']).toBe(true);
    expect(body['total']).toBe(2);
    expect(body['source']).toEqual({ endpoint: 'GetsysDepartList' });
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
