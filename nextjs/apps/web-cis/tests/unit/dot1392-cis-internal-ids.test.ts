import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  cisWorkspaceColumns,
  isCisSensitiveField,
  stripCisSensitive,
} from '@/lib/cis-sensitive';
import { filterByKeyword, paginateRows, LIS_PACS_SEARCH_FIELDS } from '@/lib/manage-api';
import { catalogOk } from '@/lib/catalog';
import { groupMenuByWorkspace, type MenuNode } from '@/lib/menu';

/**
 * dot-1392 — ID nội bộ payload CIS không consumer FE thật (residual
 * dot-1376 verify): BRID/patid/ScheduId + rà toàn payload ra pbId,
 * parentId (trừ menu), staffId, mzId, yfId. Strip qua cùng denylist
 * cis-sensitive (mọi đường response đã strip từ dot-1336/1376 tự phủ);
 * ID có consumer rowKey/edit/link/hiển thị tường minh giữ + khóa dưới.
 * Không đổi payload ghi (cis-write brId/cfId/…) và tìm keyword server-side.
 */
const S = 'SENTINEL-ID-NOI-BO';
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1392 denylist ID nội bộ', () => {
  it('8 ID không consumer thuộc denylist mọi biến thể hoa/thường', () => {
    for (const f of ['BRID', 'brId', 'patid', 'PATID', 'ScheduId', 'pbId',
      'parentId', 'ParentId', 'staffId', 'mzId', 'yfId']) {
      expect(isCisSensitiveField(f), f).toBe(true);
    }
  });

  it('ID có consumer thật + trường đã quyết dot-1376 KHÔNG bị strip', () => {
    // id/Id: rowKey khoa/menu/users + Mã bệnh nhân/người dùng; jzId hiện+key;
    // cfId/yzId/gmxxId/yyId mã nhập form ghi; gjId/bqId/ghnm rowKey/key;
    // userId danh tính phiên; kh/BRKH/birth/account/creatorCode dot-1376.
    for (const f of ['id', 'Id', 'jzId', 'cfId', 'yzId', 'gmxxId', 'yyId',
      'gjId', 'bqId', 'ghnm', 'userId', 'kh', 'BRKH', 'birth', 'account',
      'creatorCode', 'BRBH', 'mzCode', 'staffGh', 'yfCode', 'bqCode']) {
      expect(isCisSensitiveField(f), f).toBe(false);
    }
    const row = { id: '1', jzId: 'j1', cfId: 'c1', gjId: 2, bqId: 3, ghnm: 4, kh: 'the1' };
    expect(stripCisSensitive(row)).toEqual(row);
  });

  it('strip đệ quy lồng nhau, không mutate input', () => {
    const row = { BRBH: 'BN1', BRID: S, nested: [{ patid: S, xm: 'BN A' }] };
    expect(stripCisSensitive(row)).toEqual({ BRBH: 'BN1', nested: [{ xm: 'BN A' }] });
    expect(row.BRID).toBe(S);
  });
});

describe('dot-1392 từng đường payload', () => {
  it('his-patient-info: BRID strip ở paginateRows, tìm BRBH/BRKH server-side còn chạy', () => {
    const patient = { BRBH: 'BN1', BRID: S, BRKH: 'the1', BRXM: 'BN A', BRSFZH: S };
    const filtered = filterByKeyword([patient], 'the1', LIS_PACS_SEARCH_FIELDS['his-patient-info']);
    expect(filtered).toHaveLength(1);
    const page = paginateRows(filtered, 1, 15);
    expect(JSON.stringify(page)).not.toContain(S);
    expect(page.data[0]).toEqual({ BRBH: 'BN1', BRKH: 'the1', BRXM: 'BN A' });
    // Tìm keyword server-side không đổi: BRSFZH/RYDM_HIS vẫn là search-field.
    expect(LIS_PACS_SEARCH_FIELDS['his-patient-info']).toContain('BRSFZH');
    expect(LIS_PACS_SEARCH_FIELDS['his-doctor']).toContain('RYDM_HIS');
  });

  it('dang-ky-kham: patid/ScheduId strip, ghnm rowKey + kh Số thẻ giữ', () => {
    const out = stripCisSensitive([
      { ghnm: 9, mzh: 'M1', kh: 'the1', patid: S, ScheduId: S, xm: 'BN A' },
    ]) as Record<string, unknown>[];
    expect(out).toEqual([{ ghnm: 9, mzh: 'M1', kh: 'the1', xm: 'BN A' }]);
    expect(read('src/components/OutpRegSearch.tsx')).toContain('r.ghnm ?? r.mzh');
  });

  it('catalog: staffId/mzId/parentId strip; gjId rowKey quốc tịch giữ', async () => {
    const rows = [
      { staffId: S, staffGh: 'bs01', dutyCode: 'd1' },
      { mzId: S, mzCode: '01', mzmc: 'Kinh' },
      { id: 'k1', code: 'K01', parentId: S },
      { gjId: 7, gjCode: 'VN', gjmc: 'Viet Nam' },
    ];
    const body = (await catalogOk(rows, 'GetsysNationList').json()) as { data: unknown[] };
    expect(JSON.stringify(body)).not.toContain(S);
    expect(body.data[3]).toEqual({ gjId: 7, gjCode: 'VN', gjmc: 'Viet Nam' });
    expect(body.data[2]).toEqual({ id: 'k1', code: 'K01' }); // id rowKey khoa giữ
    expect(read('src/lib/base-catalog.ts')).toContain("rowKeyFields: ['gjId', 'gjCode']");
    expect(read('src/lib/base-catalog.ts')).toContain("rowKeyFields: ['mzCode']");
  });

  it('menu: parentId giữ qua keep (dựng cây), node appId/organizeId vẫn strip', () => {
    const nodes = [
      { id: 'r1', parentId: null, name: 'Ngoai tru', appId: S, organizeId: S },
      { id: 'c1', parentId: 'r1', name: 'Don thuoc', appId: S, organizeId: S },
    ];
    const stripped = stripCisSensitive(nodes, new Set(['parentid'])) as MenuNode[];
    expect(JSON.stringify(stripped)).not.toContain(S);
    expect(stripped[1]?.parentId).toBe('r1');
    const { groups, orphans } = groupMenuByWorkspace(stripped);
    expect(orphans).toEqual([]);
    expect(groups[0]?.roots[0]?.children.map((c) => c.id)).toEqual(['c1']);
    expect(read('src/app/api/menu/route.ts'))
      .toContain("stripCisSensitive(nodes, new Set(['parentid']))");
  });

  it('drug/quan-ly-giuong: yfId strip giữ yfCode; bqId key khu giữ', () => {
    expect(stripCisSensitive([{ yfId: S, yfCode: '5', yfmc: 'Uong' }]))
      .toEqual([{ yfCode: '5', yfmc: 'Uong' }]);
    expect(stripCisSensitive({ areas: [{ bqId: 3, bqCode: 'BQ1', organizeId: S }] }))
      .toEqual({ areas: [{ bqId: 3, bqCode: 'BQ1' }] });
    expect(read('src/components/WardBedClient.tsx')).toContain('area.bqId ?? areaCodeValue(area.bqCode)');
    // dot-1806: khóa dòng qua drugUsageRowKey (yfCode vẫn là khóa
    // nghiệp vụ, thêm hậu tố vị trí + chuẩn hoá lệch kiểu).
    expect(read('src/components/DrugUsageDictionary.tsx')).toContain('getRowKey={(r, i) => drugUsageRowKey(r, i)}');
  });

  it('workspace generic: patid/ScheduId/pbId/ParentId hết cột, cột nghiệp vụ lấp', () => {
    const queue = {
      Id: '1', OrganizeId: S, ScheduId: S, pbId: S, ywbz: '0', ywlx: '1',
      patid: S, ywlsh: 'LS1', xm: 'BN A', xb: 'Nam', brxz: 'BHYT', brly: 'Ngoai tru',
    };
    expect(cisWorkspaceColumns([queue]))
      .toEqual(['Id', 'ywbz', 'ywlx', 'ywlsh', 'xm', 'xb', 'brxz', 'brly']);
    expect(JSON.stringify(stripCisSensitive(queue))).not.toContain(S);
  });
});

describe('dot-1392 không đổi ghi/consumer hiển thị', () => {
  it('field ghi brId/cfId/jzId/yzId/gmxxId trong cis-write giữ nguyên', () => {
    // dot-1406: yyId bỏ khỏi form SaveYy (gốc luôn '', SaveYY xóa
    // DeleteById(yyId) trước khi thêm) — không còn field ghi yyId.
    const write = read('src/lib/cis-write.ts');
    for (const f of ["name: 'brId'", "name: 'cfId'", "name: 'jzId'",
      "name: 'yzId'", "name: 'gmxxId'", "name: 'Id'"]) {
      expect(write, f).toContain(f);
    }
  });

  it('consumer hiển thị ID giữ: jzId/Id/id khóa tĩnh FE', () => {
    expect(read('src/components/TreatmentInfoSearch.tsx')).toContain("field('Mã lượt khám', normalizeYplxCode(row.jzId))"); // dot-1863 chuẩn hoá ô mã, consumer jzId giữ
    expect(read('src/components/InpatientInfoSearch.tsx')).toContain("field('Mã bệnh nhân', normalizeYplxCode(row.Id))"); // dot-1855 chuẩn hoá ô mã, consumer Id giữ
    expect(read('src/app/khoa-phong/page.tsx')).toContain("rowKeyFields={['id']}");
    expect(read('src/app/nguoi-dung/[account]/UserDetailClient.tsx'))
      .toContain('label="Mã người dùng" value={text(row.id)}');
  });
});
