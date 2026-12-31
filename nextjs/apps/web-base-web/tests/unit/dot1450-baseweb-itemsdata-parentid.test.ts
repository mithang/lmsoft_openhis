import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

/**
 * dot-1450 — ParentId ItemsData parity (residual dot-1444).
 * Bằng chứng gốc Base Web: ItemsData/Form.cshtml chỉ có Name/Code/px/zt/
 * Description, submitForm() chèn thêm ItemId của node cây đang chọn —
 * không có ParentId (không gửi). ItemsData/Index.cshtml lưới chỉ hiện
 * Id ẩn/Name/Code/px/Description/zt/CreateTime/LastModifyTime — không
 * cột ParentId. Backend API ItemsData_SubmitForm dùng Ent(entity, old):
 * field vắng mặt giữ giá trị cũ khi sửa, tạo mới thì null; gửi tay GUID
 * ParentId sẽ ghi đè dữ liệu cha thật. Quyết định: bỏ hẳn ParentId khỏi
 * 4 config ItemsData (không form, không cột GUID, không payload bịa) —
 * mạnh hơn hideInForm đơn thuần vì gốc cũng không hiện cột.
 */
const PAGES = [
  'src/app/du-lieu-co-ban/ma-loi/page.tsx',
  'src/app/du-lieu-co-ban/phuong-thuc-tra-tien-mat/page.tsx',
  'src/app/du-lieu-co-ban/tinh-chat-benh-nhan/page.tsx',
  'src/app/tu-dien/page.tsx',
] as const;

describe('dot-1450 BaseWeb ItemsData không còn ParentId nhập tay', () => {
  it('gốc .NET: Form/Index không có ParentId, Form chỉ gửi thêm ItemId', () => {
    const form = readRepo(
      'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/ItemsData/Form.cshtml',
    );
    const index = readRepo(
      'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/ItemsData/Index.cshtml',
    );
    expect(form).not.toContain('ParentId');
    expect(index).not.toContain('ParentId');
    for (const name of ['Name', 'Code', 'px', 'zt', 'Description']) {
      expect(form).toContain(`name="${name}"`);
    }
    expect(form).toContain('postData["ItemId"] = itemId;');
    // Backend API: Ent overlay — vắng field giữ cũ khi sửa.
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys2.cs',
    );
    expect(api).toContain('var entity = Ent<SysItemsDetailEntity>(r, old);');
  });

  it('4 config ItemsData: fields đúng gốc, không ParentId/Mục cha (mã)', () => {
    for (const rel of PAGES) {
      const src = readApp(rel);
      const line = src
        .split('\n')
        .find((l) => l.includes("listAction: 'ItemsData_GetGridJson'"));
      expect(line, rel).toBeTruthy();
      const names = [...line!.matchAll(/\{ name: '(\w+)'/g)].map((m) => m[1]);
      // dot-1995: audit Creator/LastModifier dot-1581/1669.
      // Vòng 20 S1: bỏ AllowEdit dot-1815 (semantics HOSP, không
      // thuộc Base Web gốc) — xem docs/round20-s1-dict-edit.md.
      expect(names, rel).toEqual([
        'Name',
        'Code',
        'ItemId',
        'Description',
        'px',
        'zt',
        'CreatorCode',
        'CreateTime',
        'LastModifierCode',
        'LastModifyTime',
      ]);
      expect(src, rel).not.toContain('ParentId');
      expect(src, rel).not.toContain('Mục cha');
      // Phần còn lại của config dot-1444 giữ nguyên.
      expect(line, rel).toContain(
        "{ name: 'ItemId', label: 'Loại từ điển', type: 'select', required: true }",
      );
      expect(line, rel).toContain("formAction: 'ItemsData_GetFormJson'");
      expect(line, rel).toContain("submitAction: 'ItemsData_SubmitForm'");
      expect(line, rel).toContain('itemsTypeFilter: true');
    }
  });

  it('ParentId của các khối khác (có gốc cây cha) không bị đụng — dot-1485 chuyển select cây', () => {
    for (const rel of [
      'src/app/co-so/page.tsx',
      'src/app/co-so/chi-tiet/page.tsx',
      'src/app/du-lieu-co-ban/khoa/page.tsx',
      'src/app/du-lieu-co-ban/nhom-thu-phi/page.tsx',
      'src/app/du-lieu-co-ban/sys-items/page.tsx',
    ]) {
      // dot-1485: 5 khối này vẫn giữ ParentId nhưng chọn từ cây gốc,
      // không còn nhập tay '(mã)' như lúc dot-1450.
      expect(readApp(rel), rel).toMatch(
        /\{ name: 'ParentId', label: '[^']+', type: 'select', (required: true, )?parentTree: \{ action: '[A-Za-z]+_Get(Child)?TreeSelectJson'/,
      );
    }
  });
});
