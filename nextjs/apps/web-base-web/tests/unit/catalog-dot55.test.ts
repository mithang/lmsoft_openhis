import { describe, expect, it } from 'vitest';
import { ApiError } from '@his-next/api-client';
import {
  CashPaySchema,
  catalogEnvelope,
  catalogError,
  catalogOk,
  DepartSchema,
  filterByOrg,
  MajorClassSchema,
  NationalitySchema,
  NationSchema,
  PatiAreaSchema,
  PatientNatureSchema,
  StaffDutySchema,
  SysItemSchema,
  WardDeptRelationSchema,
} from '@/lib/catalog';

/**
 * dot-55 — unit test tầng BFF danh mục dùng chung (#60).
 * Sample là dòng THẬT copy verbatim từ /tmp/dot55-probe-results.json
 * (probe sống 2026-12-12, token user 000000). Chỉ dòng "org khác" trong
 * test filterByOrg là fixture tổng hợp (probe chỉ ghi 1 dòng org khác
 * 77b15b1e-… mà không kèm sample đầy đủ) nên dùng GUID rõ ràng là giả.
 */

const DEMO_ORG = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
const DEMO_TOP_ORG = 'd8ee85f8-d8d1-4b5c-bd9e-1761f44242d8';

const departSamples = [
  {
    id: '05c13562-c99c-4a6c-b2eb-0d0c64ef422d',
    organizeId: DEMO_ORG,
    topOrganizeId: DEMO_TOP_ORG,
    parentId: null,
    name: 'Khoa Phu san',
    code: 'KS04',
    py: 'FK',
    mzzybz: 0,
    yjbz: true,
    creatorCode: '000000',
    createTime: '2024-03-28T15:11:22.477',
    lastModifyTime: '2024-08-19T16:07:25.82',
    lastModifierCode: '000000',
    px: null,
    zt: '1',
    zxks: '1',
    ybksbm: 'A05.01',
    iscz: null,
    ybksbm2: null,
    zlks: '1',
  },
  {
    id: '09c8bf31-3bdf-4a4e-9d74-d31b9e6a2c3d',
    organizeId: DEMO_ORG,
    topOrganizeId: DEMO_TOP_ORG,
    parentId: null,
    name: 'Phong Xet nghiem',
    code: 'KS18',
    py: 'HYS',
    mzzybz: 0,
    yjbz: false,
    creatorCode: '000000',
    createTime: '2024-03-28T15:19:45.217',
    lastModifyTime: null,
    lastModifierCode: null,
    px: null,
    zt: '1',
    zxks: '0',
    ybksbm: 'KS18',
    iscz: null,
    ybksbm2: null,
    zlks: '0',
  },
];

describe('catalog.ts — schema parse đúng sample thật từ probe dot-55', () => {
  it('DepartSchema parse 2 dòng khoa thật, kể cả null (px/lastModifyTime/iscz)', () => {
    for (const row of departSamples) {
      const parsed = DepartSchema.parse(row);
      expect(parsed.name).toBe(row.name);
      expect(parsed.zt).toBe('1');
    }
  });

  it('NationSchema parse 2 dòng dân tộc thật (zt null, mzId 0)', () => {
    const rows = [
      { mzId: 0, mzCode: '000000011', mzmc: 'Bo Y', py: 'BYZ', zt: null, createTime: '0001-01-01T00:00:00', creatorCode: null, lastModifyTime: null, lastModifierCode: null },
      { mzId: 0, mzCode: '000000012', mzmc: 'Dao', py: 'YZ', zt: null, createTime: '0001-01-01T00:00:00', creatorCode: null, lastModifyTime: null, lastModifierCode: null },
    ];
    expect(rows.map((r) => NationSchema.parse(r).mzmc)).toEqual(['Bo Y', 'Dao']);
  });

  it('NationalitySchema parse 2 dòng quốc tịch thật', () => {
    const rows = [
      { gjId: 1, gjCode: 'cn', gjmc: 'Trung Quoc', py: 'zg', zt: null, createTime: '0001-01-01T00:00:00', creatorCode: null, lastModifyTime: null, lastModifierCode: null },
      { gjId: 2, gjCode: 'Ann2235', gjmc: 'My', py: 'MG', zt: null, createTime: '0001-01-01T00:00:00', creatorCode: null, lastModifyTime: null, lastModifierCode: null },
    ];
    expect(rows.map((r) => NationalitySchema.parse(r).gjmc)).toEqual(['Trung Quoc', 'My']);
  });

  it('PatientNatureSchema parse 2 dòng tính chất bệnh nhân thật', () => {
    const rows = [
      { brxzbh: 360, organizeId: DEMO_ORG, brxz: '0', brxzmc: 'Tu chi tra', py: 'ZF', brxzlb: '0', ybjylx: null, ybtsdy: null, jyfyfw: null, pzbz: '0', mzzybz: '0', bzs: null, sqjmbz: null, zhxz: null, zt: '1', syybbf: null, brxxpz: null, fpdymb: null, fpdyghmb: null, creatorCode: 'kradmin', createTime: '2020-10-23T16:40:32.44', lastModifyTime: null, lastModifierCode: null, px: null, bz: null, parentId: null, insutype: null },
      { brxzbh: 386, organizeId: DEMO_ORG, brxz: '11', brxzmc: 'Bao hiem y te cong nhan vien', py: 'ZGPTMZ', brxzlb: '1', ybjylx: null, ybtsdy: null, jyfyfw: null, pzbz: '0', mzzybz: '0', bzs: null, sqjmbz: null, zhxz: null, zt: '1', syybbf: null, brxxpz: null, fpdymb: null, fpdyghmb: null, creatorCode: '000000', createTime: '2021-09-29T12:53:18.683', lastModifyTime: '2024-03-29T15:31:02.627', lastModifierCode: '000000', px: null, bz: null, parentId: null, insutype: '310' },
    ];
    expect(rows.map((r) => PatientNatureSchema.parse(r).brxzmc)).toEqual(['Tu chi tra', 'Bao hiem y te cong nhan vien']);
  });

  it('StaffDutySchema parse 2 dòng chức vụ thật (dutyCode gatjys/tollman)', () => {
    const rows = [
      { staffId: '09da1944-9ed8-42ce-9e98-b3a3e56ab20b', staffName: 'Quan tri vien', staffPY: 'GLY', staffGh: '000000', organizeId: DEMO_ORG, dutyCode: 'gatjys', dutyName: 'Bac si kham suc khoe', zt: '1', kflb: null },
      { staffId: '09da1944-9ed8-42ce-9e98-b3a3e56ab20b', staffName: 'Quan tri vien', staffPY: 'GLY', staffGh: '000000', organizeId: DEMO_ORG, dutyCode: 'tollman', dutyName: 'Nhan vien thu phi', zt: '1', kflb: null },
    ];
    expect(rows.map((r) => StaffDutySchema.parse(r).dutyCode)).toEqual(['gatjys', 'tollman']);
  });

  it('PatiAreaSchema parse 2 dòng khu bệnh thật', () => {
    const rows = [
      { bqId: 1, bqCode: '00000012', bqmc: 'Khu 1 Khoa Noi', organizeId: DEMO_ORG, py: 'NKyiBQ', zt: '1' },
      { bqId: 2, bqCode: '00000014', bqmc: 'Khu 1 Khoa Ngoai', organizeId: DEMO_ORG, py: 'WKyiBQ', zt: '1' },
    ];
    expect(rows.map((r) => PatiAreaSchema.parse(r).bqmc)).toEqual(['Khu 1 Khoa Noi', 'Khu 1 Khoa Ngoai']);
  });

  it('WardDeptRelationSchema parse 2 dòng quan hệ khoa–khu thật (kspy null)', () => {
    const rows = [
      { ks: 'KS09', ksmc: 'Khoa Noi tru tong hop', kspy: null, bq: '00000012', bqmc: 'Khu 1 Khoa Noi', bqpy: null },
      { ks: 'KS01', ksmc: 'Khoa Noi', kspy: null, bq: '00000012', bqmc: 'Khu 1 Khoa Noi', bqpy: null },
    ];
    expect(rows.map((r) => WardDeptRelationSchema.parse(r).ks)).toEqual(['KS09', 'KS01']);
  });

  it('MajorClassSchema parse 2 dòng nhóm thu phí thật', () => {
    const rows = [
      { dlId: 2700, dlCode: '104', dlmc: 'Phi xet nghiem', organizeId: DEMO_ORG, py: 'JYF', mzprintreportcode: '104', mzprintbillcode: '104', parentId: null, reportdlcode: null, dllb: 2, zt: '1' },
      { dlId: 2701, dlCode: '99', dlmc: 'Tu chi tra khac', organizeId: DEMO_ORG, py: 'ZFQT', mzprintreportcode: '99', mzprintbillcode: '99', parentId: null, reportdlcode: null, dllb: 2, zt: '1' },
    ];
    expect(rows.map((r) => MajorClassSchema.parse(r).dlmc)).toEqual(['Phi xet nghiem', 'Tu chi tra khac']);
  });

  it('CashPaySchema parse 2 dòng trả tiền mặt thật', () => {
    const rows = [
      { xjzffsbh: 5, xjzffs: '0', xjzffsmc: 'Tien mat', zhxz: 'a', zt: '1', creatorCode: '9f2ec079-7d0f-4fe2-90ab-8b09a8302aba', createTime: '2016-12-08T17:06:52.013', lastModifyTime: null, lastModifierCode: null, px: 2 },
      { xjzffsbh: 13, xjzffs: '13', xjzffsmc: 'Thanh toan', zhxz: 'a', zt: '1', creatorCode: '000000', createTime: '2024-03-29T19:00:00', lastModifyTime: null, lastModifierCode: null, px: 2 },
    ];
    expect(rows.map((r) => CashPaySchema.parse(r).xjzffsmc)).toEqual(['Tien mat', 'Thanh toan']);
  });

  it('SysItemSchema parse dòng từ điển thật (type + items là mảng mục con, dot-1382)', () => {
    const row = SysItemSchema.parse({
      type: 'OrganizeType',
      items: [
        { name: 'Bệnh viện', code: '1', zt: '1' },
        { name: 'Phòng khám', code: '2', zt: '1' },
      ],
    });
    expect(row.type).toBe('OrganizeType');
    expect(row.items?.map((i) => i.code)).toEqual(['1', '2']);
    // Nhóm không có mục con: service trả [] (vòng 28 S5: Items
    // luôn ToList nên null/thiếu là lệch spec, fail-closed).
    expect(SysItemSchema.parse({ type: 'XT_YP_TSSX', items: [] }).items).toEqual([]);
    expect(SysItemSchema.safeParse({ type: 'XT_YP_TSSX', items: null }).success).toBe(false);
  });

  it('schema lỏng: field lạ vẫn passthrough, không vỡ', () => {
    const parsed = DepartSchema.parse({ ...departSamples[0], cotLaVendorThem: 'x' });
    expect((parsed as Record<string, unknown>)['cotLaVendorThem']).toBe('x');
  });
});

describe('filterByOrg — GetsysDepartList trả toàn bộ khoa, BFF phải lọc', () => {
  it('18 khoa probe (17 org demo + 1 org khác) → chỉ còn 17 org demo', () => {
    const foreign = { ...departSamples[0], id: 'ffffffff-ffff-ffff-ffff-ffffffffffff', organizeId: '00000000-0000-0000-0000-000000000001', topOrganizeId: '00000000-0000-0000-0000-000000000002', name: 'Khoa org khac' };
    const rows = [...Array.from({ length: 15 }, (_, i) => ({ ...departSamples[0], id: `demo-${i}` })), ...departSamples, foreign];
    expect(rows).toHaveLength(18);
    const filtered = filterByOrg(rows, DEMO_ORG);
    expect(filtered).toHaveLength(17);
    expect(filtered.every((r) => r.organizeId === DEMO_ORG)).toBe(true);
  });

  it('khớp cả qua topOrganizeId (dòng chỉ có topOrganizeId trùng)', () => {
    const rows = [{ ...departSamples[0], organizeId: 'khac', topOrganizeId: DEMO_TOP_ORG }];
    expect(filterByOrg(rows, DEMO_TOP_ORG)).toHaveLength(1);
    expect(filterByOrg(rows, DEMO_ORG)).toHaveLength(0);
  });

  it('không phân biệt hoa/thường ở GUID org', () => {
    expect(filterByOrg(departSamples, DEMO_ORG.toUpperCase())).toHaveLength(2);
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

describe('response chuẩn — hợp đồng với builder B', () => {
  it('catalogOk: {ok, data, total, source.endpoint} kể cả 0 dòng', async () => {
    const res = catalogOk([], 'GetSysFailedCodeMessageMapList', { note: 'rong' });
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body['ok']).toBe(true);
    expect(body['data']).toEqual([]);
    expect(body['total']).toBe(0);
    expect(body['source']).toEqual({ endpoint: 'GetSysFailedCodeMessageMapList' });
    expect(body['note']).toBe('rong');
  });

  it('catalogError: ApiError 401 → 401 kind AUTH (không lộ detail upstream)', async () => {
    const res = catalogError(new ApiError('Xác thực token thất bại', { code: 40000, status: 401 }), 'danh sách khoa');
    expect(res.status).toBe(401);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body['ok']).toBe(false);
    expect(body['kind']).toBe('AUTH');
  });

  it('catalogError: lỗi upstream → 502 kind UPSTREAM + error tiếng Việt', async () => {
    const res = catalogError(new ApiError('HTTP 500', { code: 'HTTP_500', status: 500 }), 'danh sách khoa');
    expect(res.status).toBe(502);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body['ok']).toBe(false);
    expect(body['kind']).toBe('UPSTREAM');
    expect(body['error']).toBe('Không tải được danh sách khoa');
    expect(body['detail']).toBe('HTTP 500');
  });

  it('catalogError: lỗi thường → 502 UPSTREAM', async () => {
    const res = catalogError(new Error('Lỗi mạng'), 'danh sách khoa');
    expect(res.status).toBe(502);
    expect(((await res.json()) as Record<string, unknown>)['kind']).toBe('UPSTREAM');
  });
});
