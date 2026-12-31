import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { rowAllowEdit } from '@/lib/derived-column';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * Vòng 20 S1 — LC-016/LC-023 PARTIAL vì nút Sửa mục từ điển bị
 * khóa "Không được sửa" (AllowEdit false, OrganizeId '*').
 *
 * Kết luận điều tra: lỗi hiển thị/quyền ở frontend do áp
 * semantics bản HOSP theo tổ chức vào portal Base Web.
 * - Base Web gốc ItemsData/Index + ItemsType/Index: không cột
 *   AllowEdit, btn_edit chỉ kiểm đã chọn cây/dòng.
 * - Base Web gốc ItemsDataController.SubmitForm ép
 *   OrganizeId/TopOrganizeId='*': mục dùng chung là đối tượng
 *   quản trị của portal này, sửa/vô hiệu được, không có xóa.
 * - BFF ép orgScope='*' cho ItemsData_*; API nhánh '*' trả
 *   GetCommonList, không set AllowEdit (chỉ nhánh theo tổ chức
 *   mới set AllowEdit = OrganizeId != '*').
 * - Field AllowEdit dot-1815 (lấy từ grid HOSP) vì vậy luôn
 *   false/rỗng ở portal này: cột hiện "Không được sửa" mọi
 *   dòng, rowAllowEdit khóa nút Sửa vĩnh viễn, kể cả hàng
 *   ZZFAKE vừa tạo qua UI (OrganizeId='*') — LC-016 không thể
 *   sửa/vô hiệu hàng giả để kiểm.
 * Sửa tối thiểu: bỏ field AllowEdit khỏi 4 trang ItemsData.
 * Không nới quyền: quyền sửa mục dùng chung vốn là nghiệp vụ
 * Base Web gốc, API SubmitForm đã chấp nhận, BFF/session/
 * allowlist giữ nguyên. AllowEdit của Organize (cơ sở cấp cao
 * nhất) và SysTCMSyndrome (suy từ OrganizeId) giữ nguyên chặn.
 * LC-023 ItemsType vốn không khai AllowEdit nên không bị khóa
 * bởi cơ chế này; đường kiểm ZZFAKE của cả hai mục ghi trong
 * docs/round20-s1-dict-edit.md.
 */
const ITEMS_DATA_PAGES = [
  'src/app/tu-dien/page.tsx',
  'src/app/du-lieu-co-ban/ma-loi/page.tsx',
  'src/app/du-lieu-co-ban/phuong-thuc-tra-tien-mat/page.tsx',
  'src/app/du-lieu-co-ban/tinh-chat-benh-nhan/page.tsx',
];
const ITEMS_TYPE_PAGE = 'src/app/du-lieu-co-ban/sys-items/page.tsx';

describe('vòng 20 S1 — provenance Base Web gốc không chặn AllowEdit từ điển', () => {
  it('ItemsData/Index + ItemsType/Index gốc: không AllowEdit, btn_edit chỉ kiểm chọn', () => {
    const itemsData = readRepo(
      'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/ItemsData/Index.cshtml',
    );
    expect(itemsData).not.toContain('AllowEdit');
    expect(itemsData).toContain('function btn_edit()');
    expect(itemsData).toContain('Vui lòng chọn một bản ghi');
    const itemsType = readRepo(
      'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/ItemsType/Index.cshtml',
    );
    expect(itemsType).not.toContain('AllowEdit');
    expect(itemsType).toContain('function btn_edit()');
  });

  it('controller gốc ép OrganizeId=* khi ghi mục; bản HOSP mới là nơi chặn theo tổ chức', () => {
    const controller = readRepo(
      'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/Sys/ItemsDataController.cs',
    );
    expect(controller).toContain('itemsDetailEntity.OrganizeId = "*";');
    expect(controller).toContain('itemsDetailEntity.TopOrganizeId = "*";');
    const hospGrid = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/ItemsData/Index.cshtml',
    );
    expect(hospGrid).toContain('name: "AllowEdit"');
    expect(hospGrid).toContain("AllowEdit.indexOf('fa-toggle-off')");
  });

  it('BFF ép orgScope=* cho ItemsData, API nhánh * không set AllowEdit', () => {
    const bff = read('src/lib/base-bff.ts');
    // Vòng 22 S2: lưới chẩn đoán là ngoại lệ duy nhất (tổ chức
    // phiên); ItemsData vẫn được BFF ép orgScope='*' như cũ.
    expect(bff).toContain("action !== 'SysDiagnosis_GetGridJson'");
    expect(bff).toContain(
      '/^(SysDiagnosis|SysTCMSyndrome|ItemsData)_/.test(action)',
    );
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys2.cs',
    );
    const gridAt = api.indexOf('ItemsData_GetGridJson');
    const commonAt = api.indexOf('GetCommonList', gridAt);
    const allowAt = api.indexOf('item.AllowEdit = item.OrganizeId != "*";', gridAt);
    expect(gridAt).toBeGreaterThanOrEqual(0);
    expect(commonAt).toBeGreaterThan(gridAt);
    // AllowEdit chỉ được set ở nhánh theo tổ chức, sau nhánh '*'.
    expect(allowAt).toBeGreaterThan(commonAt);
  });
});

describe('vòng 20 S1 — frontend từ điển không còn khóa Sửa sai nghiệp vụ', () => {
  it('4 trang ItemsData + trang ItemsType không khai field AllowEdit', () => {
    for (const page of [...ITEMS_DATA_PAGES, ITEMS_TYPE_PAGE]) {
      expect(read(page), page).not.toContain("name: 'AllowEdit'");
    }
    for (const page of ITEMS_DATA_PAGES) {
      const src = read(page);
      expect(src, page).toContain("listAction: 'ItemsData_GetGridJson'");
      expect(src, page).toContain("submitAction: 'ItemsData_SubmitForm'");
      expect(src, page).not.toContain('deleteAction');
    }
    const sysItems = read(ITEMS_TYPE_PAGE);
    expect(sysItems).toContain("listAction: 'ItemsType_GetTreeGridJson'");
    expect(sysItems).toContain("submitAction: 'ItemsType_SubmitForm'");
    expect(sysItems).not.toContain('deleteAction');
  });

  it('rowAllowEdit: config từ điển (không AllowEdit) không chặn, kể cả dòng OrganizeId=*', () => {
    const dictFields = [
      { name: 'Name' },
      { name: 'Code' },
      { name: 'ItemId' },
      { name: 'zt' },
    ];
    expect(
      rowAllowEdit(dictFields, { OrganizeId: '*', AllowEdit: false }),
    ).toBeUndefined();
    expect(rowAllowEdit(dictFields, { OrganizeId: '*' })).toBeUndefined();
  });

  it('không nới lan: config còn khai AllowEdit vẫn chặn đúng như cũ', () => {
    const organizeFields = [
      { name: 'Name' },
      { name: 'AllowEdit', hideInForm: true },
    ];
    expect(rowAllowEdit(organizeFields, { AllowEdit: false })).toBe(false);
    expect(rowAllowEdit(organizeFields, { AllowEdit: true })).toBe(true);
    const tcmFields = [
      { name: 'zhCode' },
      {
        name: 'AllowEdit',
        hideInForm: true,
        derived: { sourceField: 'OrganizeId', kind: 'allowEditByOrganizeId' as const },
      },
    ];
    expect(rowAllowEdit(tcmFields, { OrganizeId: '*' })).toBe(false);
    expect(rowAllowEdit(tcmFields, { OrganizeId: 'org-1' })).toBe(true);
    // Trang cơ sở giữ AllowEdit thật không bị đụng. Chứng hậu
    // Đông y bỏ AllowEdit ở vòng 23 S1 (LC-090..094, cùng họ
    // defect: gốc Base Web không có cột này).
    expect(read('src/app/co-so/page.tsx')).toContain("name: 'AllowEdit'");
    expect(
      read('src/app/du-lieu-co-ban/chung-hau-dong-y/page.tsx'),
    ).not.toContain("name: 'AllowEdit'");
  });
});
