import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { normalizeRows } from '@/components/BaseCrudClient';
import { pageClientRows } from '@/lib/client-paging';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(appRoot, '../../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

/**
 * Vòng 25 S2 — guard hợp đồng phân trang API (quyết định tại
 * docs/round25-s2-pagination-api.md): không sửa backend dùng chung
 * trong slice này. 14 action lưới trả toàn bộ danh sách bỏ qua
 * page/rows đúng gốc .NET Base Web, giao diện clientPaging cắt lát
 * 20 dòng/trang; 10 action còn lại phân trang máy chủ thật. Ai sửa
 * backend phân trang sau này phải sửa guard này cùng lúc với gỡ
 * clientPaging ở cả hai cổng và rà caller cần toàn bộ danh sách
 * (ủy quyền ứng dụng, lưới cây, thư viện dùng chung) — guard đỏ là
 * tín hiệu bắt buộc rà soát liên cổng, không phải rào cản vĩnh viễn.
 */
const hospApiDir =
  'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers';
const hospFiles = [
  'BaseController.Catalog.cs',
  'BaseController.Pharmacy.cs',
  'BaseController.RehabProduct.cs',
  'BaseController.Settlement.cs',
  'BaseController.Sys.cs',
  'BaseController.Sys2.cs',
  'BaseController.UserStaff.cs',
] as const;
const hospSources = hospFiles.map((f) => readRepo(`${hospApiDir}/${f}`));

/** Thân method BaseController theo tên action (HOSP.API). */
function hospMethodBody(action: string): string {
  for (const source of hospSources) {
    const match = source.match(
      new RegExp(
        `public ContentResult ${action}\\b([\\s\\S]*?)(?=\\n        \\[HttpPost|$)`,
      ),
    );
    if (match) return match[1];
  }
  throw new Error(`Không thấy action ${action} trong HOSP.API`);
}

// 14 action trả toàn bộ: lời gọi repo gốc kỳ vọng trong thân method.
const fullListActions: Record<string, string> = {
  Application_GetGridJson: 'ISysApplicationRepo>().GetList()',
  Duty_GetGridJson: 'ISysDutyRepo>().GetList(Keyword(r))',
  ItemsData_GetGridJson: 'GetCommonList(P(r, "itemId"), Keyword(r))',
  ItemsType_GetTreeGridJson: 'ISysItemsRepository>().GetList()',
  Organize_GetTreeGridJson: 'GetListByParentOrg(topOrgId)',
  Department_GetTreeGridJson: 'GetListByOrg(Org(r))',
  ChargeCategory_GetTreeGridJson: 'ISysChargeCategoryBaseRepo>().GetList(',
  SysGlobalConfig_GetGridJson: 'ISysGlobalConfigRepo>().GetList(Keyword(r))',
  SysMedicineStorageIOMode_GetGridJson:
    'ISysMedicineStorageIOModeRepo>().GetList(Keyword(r))',
  SysMedicineUnit_GetGridJson: 'ISysMedicineUnitRepo>().GetList(Keyword(r))',
  SysNation_GetGridJson: 'ISysNationRepo>().GetList(Keyword(r))',
  SysNationality_GetGridJson: 'ISysNationalityRepo>().GetList(Keyword(r))',
  RehabChargeClassification_GetRehabChargeClassificationList:
    'GetRehabChargeClassificationList(Org(r), Keyword(r))',
  RehabChargeItem_GetRehabChargeItemList:
    'GetRehabChargeItemList(Keyword(r), Org(r))',
};

// 10 action phân trang máy chủ thật: thân method phải qua Page/Paged.
const serverPagedActions = [
  'Organize_GetGridJson',
  'SysDiagnosis_GetGridJson',
  'SysTCMSyndrome_GetGridJson',
  'SysMedicineClassification_GetGridJson',
  'SysMedicineFormulation_GetGridJson',
  'SysMedicineUsage_GetGridJson',
  'Ward_GetGridJson',
  'User_GetGridJson',
  'SysMedicine_GetGridJson',
  'SysChargeItem_GetGridJson',
] as const;

// Controller gốc .NET Base Web của các action toàn bộ có bản gốc:
// chữ ký không nhận Pagination (3 lưới cây Organize/Department/
// ChargeCategory là biến thể HOSP.API, không có controller gốc).
const originalControllers: Record<string, { file: string; signature: string }> =
  {
    Application_GetGridJson: {
      file: 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/Sys/ApplicationController.cs',
      signature: 'public IActionResult GetGridJson()',
    },
    Duty_GetGridJson: {
      file: 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/Sys/DutyController.cs',
      signature: 'public IActionResult GetGridJson(string keyword)',
    },
    ItemsData_GetGridJson: {
      file: 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/Sys/ItemsDataController.cs',
      signature:
        'public IActionResult GetGridJson(string itemId, string keyword)',
    },
    ItemsType_GetTreeGridJson: {
      file: 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/Sys/ItemsTypeController.cs',
      signature: 'public IActionResult GetTreeGridJson(string keyword)',
    },
    SysGlobalConfig_GetGridJson: {
      file: 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/Sys/SysGlobalConfigController.cs',
      signature: 'public IActionResult GetGridJson(string keyword)',
    },
    SysMedicineStorageIOMode_GetGridJson: {
      file: 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/PharmacyDrugStorage/SysMedicineStorageIOModeController.cs',
      signature: 'public IActionResult GetGridJson(string keyword)',
    },
    SysMedicineUnit_GetGridJson: {
      file: 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/PharmacyDrugStorage/SysMedicineUnitController.cs',
      signature: 'public IActionResult GetGridJson(string keyword)',
    },
    SysNation_GetGridJson: {
      file: 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/Sys/SysNationController.cs',
      signature: 'public IActionResult GetGridJson(string keyword)',
    },
    SysNationality_GetGridJson: {
      file: 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/Sys/SysNationalityController.cs',
      signature: 'public IActionResult GetGridJson(string keyword)',
    },
    RehabChargeClassification_GetRehabChargeClassificationList: {
      file: 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/Rehabilitation/RehabChargeClassificationController.cs',
      signature:
        'public IActionResult GetRehabChargeClassificationList(string keyword)',
    },
    RehabChargeItem_GetRehabChargeItemList: {
      file: 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/Rehabilitation/RehabChargeItemController.cs',
      signature: 'public IActionResult GetRehabChargeItemList(string keyword)',
    },
  };

// 8 trang đã bật clientPaging (vòng 16/17/21/22) phải giữ cờ.
const clientPagingPages: Record<string, string> = {
  'src/app/cau-hinh-toan-cuc/page.tsx': 'SysGlobalConfig_GetGridJson',
  'src/app/du-lieu-co-ban/dan-toc/page.tsx': 'SysNation_GetGridJson',
  'src/app/du-lieu-co-ban/don-vi-thuoc/page.tsx':
    'SysMedicineUnit_GetGridJson',
  'src/app/du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx':
    'SysMedicineStorageIOMode_GetGridJson',
  'src/app/du-lieu-co-ban/quoc-tich/page.tsx': 'SysNationality_GetGridJson',
  'src/app/du-lieu-co-ban/sys-items/page.tsx': 'ItemsType_GetTreeGridJson',
  'src/app/du-lieu-co-ban/vi-tri/page.tsx': 'Duty_GetGridJson',
  'src/app/tu-dien/page.tsx': 'ItemsData_GetGridJson',
};

describe('vòng 25 S2 — backend: 14 action toàn bộ bỏ qua page/rows như gốc', () => {
  for (const [action, repoCall] of Object.entries(fullListActions)) {
    it(`${action}: HOSP.API gọi repo toàn bộ, không Page/Paged`, () => {
      const body = hospMethodBody(action);
      expect(body).toContain(repoCall);
      expect(body).not.toContain('Paged(');
      expect(body).not.toContain('Page(r');
    });
  }

  for (const [action, { file, signature }] of Object.entries(
    originalControllers,
  )) {
    it(`${action}: controller gốc không nhận Pagination`, () => {
      const controller = readRepo(file);
      expect(controller).toContain(signature);
      expect(controller).not.toContain('Pagination pagination');
    });
  }
});

describe('vòng 25 S2 — backend: 10 action phân trang máy chủ giữ nguyên', () => {
  for (const action of serverPagedActions) {
    it(`${action}: HOSP.API vẫn Paged(Page(...))`, () => {
      const body = hospMethodBody(action);
      expect(body).toContain('Page(r');
      expect(body).toContain('Paged(');
    });
  }
});

describe('vòng 25 S2 — giao diện clientPaging cắt đúng, BFF gói tổng thật', () => {
  for (const [page, action] of Object.entries(clientPagingPages)) {
    it(`${page}: giữ clientPaging: true cạnh ${action}`, () => {
      const source = readApp(page);
      expect(source).toContain(`listAction: '${action}'`);
      expect(source).toContain('clientPaging: true');
    });
  }

  it('BaseCrudClient chỉ cắt lát khi cờ bật (lưới máy chủ không cắt đôi)', () => {
    const crud = readApp('src/components/BaseCrudClient.tsx');
    expect(crud).toContain('config.clientPaging');
    expect(crud).toContain('pageClientRows(norm.rows, p, pageSize)');
    expect(crud).toContain('params.rows = String(pageSize)');
  });

  it('BFF gói mảng trần thành records = số dòng thật, page = 1', () => {
    const baseApi = readApp('src/lib/base-api.ts');
    expect(baseApi).toContain(
      'return { rows: v, total: v.length, page: 1, records: v.length };',
    );
  });

  it('lát trang đúng qua normalizeRows + pageClientRows, trang vượt cuối rỗng', () => {
    // Mô phỏng payload BFF gói từ mảng backend trả nguyên vẹn;
    // số hàng mô phỏng chỉ để khóa lát trang, không phải số liệu thật.
    const simulated = Array.from({ length: 45 }, (_, i) => ({
      Id: `dong-${i + 1}`,
    }));
    const norm = normalizeRows({
      rows: simulated,
      total: simulated.length,
      page: 1,
      records: simulated.length,
    });
    expect(norm?.total).toBe(45);
    const page1 = pageClientRows(norm!.rows, 1, 20);
    const page2 = pageClientRows(norm!.rows, 2, 20);
    const page3 = pageClientRows(norm!.rows, 3, 20);
    const page4 = pageClientRows(norm!.rows, 4, 20);
    expect(page1.rows).toHaveLength(20);
    expect(page2.rows[0]).toEqual({ Id: 'dong-21' });
    expect(page3.rows).toHaveLength(5);
    expect(page4.rows).toEqual([]);
    expect(page4.total).toBe(45);
  });
});

describe('vòng 25 S2 — bằng chứng client khác dựa vào hợp đồng toàn bộ', () => {
  it('parser ủy quyền ứng dụng từ chối metadata khác số dòng (vòng 18)', () => {
    const parser = readApp('src/lib/app-org-auth.ts');
    expect(parser).toContain('total !== rows.length');
    expect(parser).toContain('records !== rows.length');
  });

  it('web-base-hosp xin rows=500 lấy mọi ứng dụng cho ủy quyền', () => {
    const hosp = readRepo(
      'nextjs/apps/web-base-hosp/src/app/to-chuc/ung-dung/ApplicationOrganizeAuth.tsx',
    );
    expect(hosp).toContain(
      '/api/base?action=Application_GetGridJson&page=1&rows=500',
    );
  });

  it('tài liệu quyết định ghi điều kiện mở lại sửa backend', () => {
    const doc = readApp('docs/round25-s2-pagination-api.md');
    expect(doc).toContain('Không sửa backend trong slice này');
    expect(doc).toContain('điều kiện mở lại');
  });
});
