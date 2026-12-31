// dot-1399 (W341): phan loai residual W187 "4 config ItemsData thieu
// fixedParams.itemId". Ket luan 3 chieu:
// - Backend: itemId KHONG bat buoc o list. BaseController.Sys2
//   ItemsData_GetGridJson doc P(r,"itemId") roi GetCommonList(itemId,
//   keyword) (BFF ep orgScope='*'); SysItemsDetailRepo.GetCommonList chi
//   loc ItemId khi itemId khac rong, rong = toan bo muc dung chung
//   OrganizeId='*'. GetListByOrgId cung optional (isnull(@itemId,'')='').
// - Goc .NET Base Web ItemsData/Index: itemId KHONG co gia tri co dinh nao;
//   lay tu node cay loai tu dien (ItemsType/GetTreeJson, getCurrentNode().id)
//   khi bam tim/them/sua, Form.cshtml luon postData["ItemId"] = itemId.
//   ItemId la Sys_Items.Id (GUID theo DB) nen hardcode fixedParams.itemId
//   vao FE la bia gia tri, vo tren DB benh vien that. 3 trang catalog
//   (ma-loi/tra-tien-mat/tinh-chat-benh-nhan) con khong co loai Sys_Items
//   tuong ung da chung minh (phan doc la bang/catalog khac).
// - Loi chac chan sua duoc: form Next.js de ItemId trong/tu do -> them moi
//   tao muc mo coi khong loai (repo chi kiem trung Code trong pham vi
//   ItemId, khong chan ItemId rong), va title 3 trang catalog gay hieu
//   list da loc theo chu de trang. Fix: ItemId required + title/note trung
//   thuc pham vi chua loc. Cay chon loai (parity day du) la spec rieng,
//   khong doan trong dot nay. dot-1444 da lam cay do: ItemId thanh select
//   tu ItemsType_GetTreeJson + loc itemId, assertion FE duoi cap nhat theo;
//   phan backend/goc giu nguyen.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

const PAGES = [
  'du-lieu-co-ban/ma-loi',
  'du-lieu-co-ban/phuong-thuc-tra-tien-mat',
  'du-lieu-co-ban/tinh-chat-benh-nhan',
  'tu-dien',
] as const;

describe('dot-1399/1444 ItemsData itemId: khong fixedParams bia, ItemId chon tu cay khi ghi', () => {
  it('ca 4 config: ItemId select required + itemsTypeFilter, khong hardcode fixedParams.itemId', () => {
    for (const rel of PAGES) {
      const src = readApp(`src/app/${rel}/page.tsx`);
      expect(src, rel).toContain("listAction: 'ItemsData_GetGridJson'");
      expect(src, rel).toContain(
        "{ name: 'ItemId', label: 'Loại từ điển', type: 'select', required: true }",
      );
      expect(src, rel).toContain('itemsTypeFilter: true');
      // Khong bia GUID loai tu dien co dinh (gia tri theo DB, goc lay tu cay)
      expect(src, rel).not.toContain('fixedParams');
      expect(src, rel).toContain('Chọn loại từ điển ở cây phía trên');
      expect(src, rel).not.toContain('nhập ItemId');
      // Field/action con lai giu nguyen
      expect(src, rel).toContain("idField: 'Id'");
      expect(src, rel).toContain("formAction: 'ItemsData_GetFormJson'");
      expect(src, rel).toContain("submitAction: 'ItemsData_SubmitForm'");
    }
  });

  it('3 trang catalog khong con title gay hieu da loc theo chu de trang', () => {
    for (const rel of PAGES.slice(0, 3)) {
      const src = readApp(`src/app/${rel}/page.tsx`);
      expect(src, rel).toContain('title: "Quản trị mục từ điển dùng chung"');
      expect(src, rel).toContain('không phải danh mục');
    }
    expect(readApp('src/app/tu-dien/page.tsx')).toContain('title: "Quản trị mục từ điển"');
  });

  it('mo phong submitForm: ItemId rong bi chan, co ItemId thi vao entity', () => {
    // Mirror BaseCrudClient.submitForm: required + trim rong -> loi, dung
    // truoc POST; gia tri khac rong vao entity[f.name].
    const fields = [
      { name: 'Name', label: 'Tên mục', required: true },
      { name: 'Code', label: 'Mã mục', required: true },
      { name: 'ItemId', label: 'Loại từ điển', required: true },
    ];
    const build = (form: Record<string, string>) => {
      const entity: Record<string, unknown> = {};
      for (const f of fields) {
        const v = (form[f.name] ?? '').trim();
        if (f.required && v === '') return { error: `Vui lòng nhập ${f.label}`, entity };
        if (v !== '') entity[f.name] = v;
      }
      return { error: '', entity };
    };
    // Truoc fix ItemId khong required: form nay qua va tao muc mo coi.
    expect(build({ Name: 'Muc A', Code: 'A01', ItemId: '  ' }).error).toBe(
      'Vui lòng nhập Loại từ điển',
    );
    const ok = build({ Name: 'Muc A', Code: 'A01', ItemId: ' type-guid-1 ' });
    expect(ok.error).toBe('');
    expect(ok.entity).toEqual({ Name: 'Muc A', Code: 'A01', ItemId: 'type-guid-1' });
  });

  it('backend list: itemId optional, rong = khong loc (khong phai loi thieu param)', () => {
    const ctrl = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys2.cs',
    );
    expect(ctrl).toContain('GetCommonList(P(r, "itemId"), Keyword(r))');
    const repo = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/SystemManage/SysItemsDetailRepo.cs',
    );
    expect(repo).toContain('GetCommonList(string itemId = null, string keyword = null)');
    expect(repo).toContain('if (!string.IsNullOrEmpty(itemId))');
    expect(repo).toContain("expression.And(t => t.OrganizeId == \"*\")");
    expect(repo).toContain("isnull(@itemId,'') = '' or ItemId = @itemId");
    // Ghi: trung Code kiem trong pham vi ItemId, khong chan ItemId rong
    // -> FE required la lop chan muc mo coi duy nhat hien tai.
    expect(repo).toContain('p.ItemId == entity.ItemId');
  });

  it('goc .NET: itemId tu node cay loai, Form luon gui ItemId (khong co gia tri co dinh)', () => {
    const index = readRepo('nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/ItemsData/Index.cshtml');
    expect(index).toContain('postData: { itemId: $("#itemTree").getCurrentNode().id');
    expect(index).toContain('url: "/ItemsData/Form?itemId=" + itemId');
    const form = readRepo('nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/ItemsData/Form.cshtml');
    expect(form).toContain('postData["ItemId"] = itemId;');
    const ctrl = readRepo(
      'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/Sys/ItemsDataController.cs',
    );
    expect(ctrl).toContain('GetGridJson(string itemId, string keyword)');
    expect(ctrl).toContain('GetCommonList(itemId, keyword)');
  });
});
