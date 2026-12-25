/**
 * dot-2554 (review 85, X-36 dữ liệu demo/thật + X-15 in ấn):
 * đối chiếu counts grid/API họ chính. Producer HOSP.API Paged()/
 * EmptyPaged() (lib/pagination.ts, dot-2533) luôn bảo đảm bất biến
 * {rows.length,total=tổng trang,page,records=tổng bản ghi}:
 * ceil(records/500) <= total <= records, trang trong total không
 * rỗng khi records>0, page<total thì records>rows.length, slice
 * <=500. BFF BasePagedSchema đã khóa phía server; 5 parser client
 * dưới đây còn kiểm yếu hơn/bỏ qua counts nên payload lệch producer
 * (total giả > records, trang trong total mà rỗng, thiếu total/page)
 * vẫn hiện thành tổng/trang bịa hoặc danh sách thiếu lặng. Nay cả 5
 * dùng chung isConsistentPagedCounts như user/staff-relations
 * (dot-2533). Rỗng thật 0/0 và trang vượt cuối giữ nguyên.
 * X-15: chạy/thiết kế báo cáo gốc là iframe ReportUrl ngoài, cổng
 * mới chưa có cấu hình -> note BLOCKED explicit, không nút in giả;
 * mã in ấn ChargeCategory (mzprintreportcode/mzprintbillcode/
 * reportdlcode) vẫn là field thật của form phân loại phí.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { organizeGridFromData } from '@/app/to-chuc/OrganizeLookup';
import { buttonRowsFromPaged } from '@/app/to-chuc/nut-chuc-nang/module-button';
import { parseCataloguePage } from '@/app/thanh-toan/co-so-bao-hiem-y-te/gzyb-catalogue';
import { antibioticRowsFromData } from '../../src/lib/antibiotic-type';
import { roleRowsFromData } from '../../src/lib/role-permission';

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const orgRow = {
  Id: 'org-1', Name: 'Bệnh viện A', Code: 'BV01', ShortName: 'BVA',
  CategoryCode: '1', TelePhone: '', WeChat: null, Fax: '', Email: '',
  Address: '', Description: '', px: 1, zt: '1',
  CreateTime: '2026-01-02 03:04:05', LastModifyTime: null,
};
const roleRow = {
  Id: 'r1', Name: 'Điều dưỡng', Code: 'DD', Description: '', zt: '1',
  px: 1, CreatorCode: '000000', CreateTime: '2026-01-02T03:04:05',
  LastModifierCode: null, LastModifyTime: null,
};
const buttonRow = {
  Id: 'btn-1', ModuleId: 'mod-2', Name: 'Thêm mới', Code: 'add',
  UrlAddress: '/add', Description: '', px: 1, zt: '1',
  IsOpenToOrg: true, CreatorCode: '000000',
  CreateTime: '2026-01-01T00:00:00', LastModifierCode: null,
  LastModifyTime: null,
};
const antiRow = {
  Id: 'g1', typeName: 'Beta-lactam', typelevel: '1', qxjb: '1',
  qxjbmc: 'Thuốc dùng hạn chế', parentId: null,
};

// Counts producer không bao giờ sinh: total trang giả > records,
// trang trong total mà slice rỗng, page<total nhưng records hết ở
// trang này, thiếu total/page.
const badCounts = (rows: unknown[]) => [
  { rows, total: 999, page: 1, records: Math.max(rows.length, 5) },
  { rows: [], total: 2, page: 1, records: 15 },
  { rows, total: 2, page: 1, records: rows.length },
  { rows, records: rows.length },
  { rows, total: 1, records: rows.length },
];

describe('dot-2554 X-36 counts họ chính nhất quán producer', () => {
  it('Organize_GetGridJson: counts lệch producer ném, rỗng thật/vượt cuối giữ', () => {
    for (const bad of badCounts([orgRow])) {
      expect(() => organizeGridFromData(bad)).toThrow();
    }
    expect(organizeGridFromData({ rows: [], total: 0, page: 1, records: 0 }).records).toBe(0);
    expect(organizeGridFromData({ rows: [], total: 2, page: 3, records: 15 }).records).toBe(15);
    expect(organizeGridFromData({ rows: [orgRow], total: 3, page: 1, records: 25 }).total).toBe(3);
  });

  it('Role_GetGridJson: total là tổng trang, records là tổng vai trò, lệch ném', () => {
    for (const bad of badCounts([roleRow])) {
      expect(() => roleRowsFromData(bad)).toThrow();
    }
    const ok = roleRowsFromData({ rows: [roleRow], total: 1, page: 1, records: 1 });
    expect(ok.total).toBe(1);
    expect(ok.totalPages).toBe(1);
    expect(roleRowsFromData({ rows: [], total: 0, page: 1, records: 0 }).total).toBe(0);
  });

  it('GzybBaseInfo_CatalogueData: records hiện tổng, counts lệch/thiếu ném', () => {
    for (const bad of badCounts([{ MED_LIST_CODG: 'A' }])) {
      expect(() => parseCataloguePage(bad)).toThrow();
    }
    expect(parseCataloguePage({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], records: 0 });
    expect(parseCataloguePage({ rows: [{ a: 1 }], total: 3, page: 1, records: 25 }).records)
      .toBe(25);
  });

  it('ModuleButton_GetGridJson: counts lệch/thiếu ném, đủ 500 cap giữ', () => {
    for (const bad of badCounts([buttonRow])) {
      expect(() => buttonRowsFromPaged(bad, 'mod-2')).toThrow();
    }
    expect(buttonRowsFromPaged(
      { rows: [buttonRow], total: 1, page: 1, records: 1 }, 'mod-2',
    )).toHaveLength(1);
    expect(buttonRowsFromPaged(
      { rows: [], total: 0, page: 1, records: 0 }, 'mod-2',
    )).toEqual([]);
  });

  it('AntibioticType_SelectGridList: mảng trần BFF chuẩn hóa counts, lệch ném', () => {
    for (const bad of badCounts([antiRow])) {
      expect(() => antibioticRowsFromData(bad, '1')).toThrow();
    }
    expect(antibioticRowsFromData(
      { rows: [antiRow], total: 1, page: 1, records: 1 }, '1',
    )).toHaveLength(1);
    expect(antibioticRowsFromData(
      { rows: [], total: 0, page: 1, records: 0 }, '1',
    )).toEqual([]);
  });

  it('cả 5 parser dùng chung isConsistentPagedCounts, không chép tay bound', () => {
    for (const rel of [
      'src/app/to-chuc/OrganizeLookup.tsx',
      'src/lib/role-permission.ts',
      'src/app/thanh-toan/co-so-bao-hiem-y-te/gzyb-catalogue.ts',
      'src/app/to-chuc/nut-chuc-nang/module-button.ts',
      'src/lib/antibiotic-type.ts',
    ]) {
      expect(read(rel)).toContain('isConsistentPagedCounts');
    }
  });
});

describe('dot-2554 X-15 in ấn/báo cáo trung thực', () => {
  it('báo cáo: BLOCKED explicit ReportUrl, không nút in/chạy giả', () => {
    const page = read('src/app/he-thong/bao-cao/page.tsx');
    const client = read('src/app/he-thong/bao-cao/ReportClient.tsx');
    expect(page).toContain('Chạy/thiết kế báo cáo chưa mở');
    expect(page).toContain('không nút giả');
    for (const src of [page, client]) {
      expect(src).not.toContain('window.print');
      expect(src).not.toContain('>In<');
      expect(src).not.toContain('In báo cáo');
    }
  });

  it('ChargeCategory: mã in ấn/báo cáo là field thật qua options gốc', () => {
    const page = read('src/app/thanh-toan/phan-loai-phi/page.tsx');
    for (const field of ['mzprintreportcode', 'mzprintbillcode', 'reportdlcode']) {
      expect(page).toContain(field);
    }
    expect(page).toContain("optionsAction: 'ChargeCategory_GetTreeSelectJson'");
    expect(page).not.toContain('window.print');
  });
});
