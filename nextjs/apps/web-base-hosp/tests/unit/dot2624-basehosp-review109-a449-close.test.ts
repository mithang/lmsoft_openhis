import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SysChargeClassificationGridRowSchema,
  SysChargeClassificationTreeNodeSchema,
} from '@/lib/base-api';
import { validateSysChargeClassificationRead } from '@/lib/sys-charge-classification-read';
import { validateSysChargeClassificationSubmit } from '@/lib/sys-charge-classification-submit';

/**
 * dot-2624 review109 slice1: đóng trọn A449 SysChargeClassification/Index
 * (Nhóm 1 bucket 2026-12-25: ẩn cột thừa đã sửa dot-2580, chờ live).
 * Planning: audit gốc (Index/Form/Controller/Repo/Entity) vs Next
 * (page config + BaseCrudClient + BFF validator + typed schema) theo
 * cột/lưới/form/placeholder/action; sửa defect còn lại trong phạm vi
 * trang nếu có, không có thì lock test chứng minh.
 * Nghiên cứu app HIS tương tự: LeapHealthOS service catalog categories
 * (cột Category/Code/Parent/Order/Status, form name/code/parent/order,
 * deactivate thay xóa), Craneware Category Manager + Oracle hierarchical
 * categories (cây cha-con, chọn parent khi sửa) — cùng mẫu danh mục
 * phân loại phí: mã/tên/cấp trên/thứ tự/hiệu lực, không xóa cứng.
 * Senior UI/UX tự approve: giữ lưới đúng 6 cột gốc (ParentId/py chỉ
 * form), zt hiện chữ Đang/Ngừng dùng thay icon toggle khó đọc, px ô số
 * nguyên, nút generic Thêm mới/Sửa của BaseCrudClient (tiền lệ A450
 * PASS), OrganizeId = org phiên (ForceIdentity, tiền lệ A450).
 * Kết luận audit: không defect code còn lại trong phạm vi trang/test;
 * residual duy nhất chặn promote là xt_sffl vắng demo DB (vendor DDL)
 * làm lưới live 502 từ r94 — không tự tạo bảng/bịa dữ liệu, chờ live
 * web-checker + quyết định vendor/parent. Test này khóa toàn bộ
 * checklist tĩnh để live PASS là đủ điều kiện xét promote.
 */
const appRoot = process.cwd();
const repoRoot = join(appRoot, '../../..');
const hospWeb = join(repoRoot, 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot');
const read = (p: string) => readFileSync(p, 'utf8');
const view = (p: string) => read(join(hospWeb, p));
const page = read(
  join(appRoot, 'src/app/thanh-toan/danh-muc-phan-loai-phi/page.tsx'),
);

/** Field khai báo trong page config theo thứ tự xuất hiện. */
function pageFields(): { name: string; label: string; chunk: string }[] {
  return [...page.matchAll(/\{ name: '([^']+)', label: '([^']+)'([^}]*)\}/g)].map(
    (m) => ({ name: m[1], label: m[2], chunk: m[3] }),
  );
}

describe('dot-2624 A449 Index gốc vs Next: cột/lưới/action', () => {
  it('cột lưới Next = đúng cột hiện gốc, ParentId/py chỉ form', () => {
    const index = view('Views/SysChargeClassification/Index.cshtml');
    expect(index).toContain('treeGrid: true');
    expect(index).toContain('url: "/SysChargeClassification/GetTreeGridJson"');
    const originCols = [
      ...index.matchAll(/label: ['"]([^'"]+)['"], name: ['"]([^'"]+)['"]([^}]*)/g),
    ].map((m) => ({ label: m[1], name: m[2], hidden: m[3].includes('hidden: true') }));
    expect(originCols.filter((c) => c.hidden).map((c) => c.name)).toEqual(['flId']);
    const visible = originCols.filter((c) => !c.hidden);
    const table = pageFields().filter((f) => !f.chunk.includes('hideInTable: true'));
    expect(table.map((f) => f.name)).toEqual(visible.map((c) => c.name));
    expect(table.map((f) => f.label)).toEqual(visible.map((c) => c.label));
    const formOnly = pageFields().filter((f) => f.chunk.includes('hideInTable: true'));
    expect(formOnly.map((f) => f.name)).toEqual(['ParentId', 'py']);
  });

  it('keyword/action/nút: khớp gốc, không Xóa giả', () => {
    const index = view('Views/SysChargeClassification/Index.cshtml');
    expect(index).toContain('placeholder="Tên phân loại/Mã phân loại"');
    expect(index).toContain('Tạo phân loại mới');
    expect(index).toContain('Sửa phân loại');
    expect(index).not.toContain('btn_delete');
    expect(page).toContain("keywordPlaceholder: 'Tên phân loại/Mã phân loại'");
    expect(page).toContain("listAction: 'SysChargeClassification_GetTreeGridJson'");
    expect(page).toContain("idField: 'flId'");
    expect(page).toContain("formAction: 'SysChargeClassification_GetFormJson'");
    expect(page).toContain("submitAction: 'SysChargeClassification_SubmitForm'");
    expect(page).not.toContain('deleteAction');
    expect(page).not.toContain('hideEdit');
    expect(page).toContain("title: 'Danh mục phân loại phí | Base HOSP'");
  });
});

describe('dot-2624 A449 Form gốc vs Next: field/placeholder/required', () => {
  it('thứ tự form = gốc trừ OrganizeId (org phiên), placeholder/required khớp', () => {
    const form = view('Views/SysChargeClassification/Form.cshtml');
    for (const id of ['OrganizeId', 'flCode', 'flmc', 'ParentId', 'py', 'px', 'zt']) {
      expect(form).toContain(`id="${id}"`);
    }
    expect(form).toMatch(/id="flCode"[^>]*required[^>]*placeholder="Vui lòng nhập mã"/);
    expect(form).toMatch(/id="flmc"[^>]*required[^>]*placeholder="Vui lòng nhập tên"/);
    expect(form).toMatch(/id="zt"[^>]*type="checkbox" checked="checked"/);
    expect(form).toContain('GetTreeSelectJson?treeidFieldName=Id');
    const formFields = pageFields().filter((f) => !f.chunk.includes('hideInForm: true'));
    expect(formFields.map((f) => f.name)).toEqual([
      'flCode',
      'flmc',
      'ParentId',
      'py',
      'px',
      'zt',
    ]);
    expect(page).toContain(
      "name: 'flCode', label: 'Mã phân loại', required: true, placeholder: 'Vui lòng nhập mã'",
    );
    expect(page).toContain(
      "name: 'flmc', label: 'Tên phân loại', required: true, placeholder: 'Vui lòng nhập tên'",
    );
    expect(page).toContain("optionsAction: 'SysChargeClassification_GetTreeSelectJson'");
    expect(page).toContain("optionsParams: { treeidFieldName: 'Id' }");
    expect(page).toContain("name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: ''");
    // Audit cột chỉ lưới, không vào form/payload.
    const audit = pageFields().filter((f) => f.chunk.includes('hideInForm: true'));
    expect(audit.map((f) => f.name)).toEqual(['CreatorCode', 'CreateTime']);
  });
});

describe('dot-2624 A449 BFF validator + typed schema fail-closed', () => {
  it('đọc lưới: giữ keyword, bỏ organizeId client; form/select khóa chặt', () => {
    const grid: Record<string, unknown> = {
      keyword: '  phí  ',
      organizeId: 'org-khac',
      page: 1,
      rows: 20,
    };
    expect(
      validateSysChargeClassificationRead('SysChargeClassification_GetTreeGridJson', grid),
    ).toBeNull();
    expect(grid).toEqual({ keyword: 'phí', page: 1, rows: 20 });
    expect(
      validateSysChargeClassificationRead('SysChargeClassification_GetFormJson', {}),
    ).not.toBeNull();
    const sel: Record<string, unknown> = { treeidFieldName: 'Id', organizeId: 'x' };
    expect(
      validateSysChargeClassificationRead('SysChargeClassification_GetTreeSelectJson', sel),
    ).toBeNull();
    expect(sel).toEqual({ treeidFieldName: 'Id' });
    expect(
      validateSysChargeClassificationRead('SysChargeClassification_GetTreeSelectJson', {
        treeidFieldName: 'code',
      }),
    ).not.toBeNull();
  });

  it('ghi: required mã/tên, chặn tự-làm-cha, px nguyên, zt cờ', () => {
    expect(
      validateSysChargeClassificationSubmit({ entity: { flmc: 'Tên' } }),
    ).toContain('Mã phân loại');
    expect(
      validateSysChargeClassificationSubmit({
        keyValue: 7,
        entity: { flId: 7, flCode: 'A', flmc: 'Tên', ParentId: 7 },
      }),
    ).toContain('chính bản ghi');
    expect(
      validateSysChargeClassificationSubmit({
        entity: { flCode: 'A', flmc: 'Tên', px: '1.5' },
      }),
    ).not.toBeNull();
    expect(
      validateSysChargeClassificationSubmit({
        entity: { flCode: 'A', flmc: 'Tên', px: '2', zt: '1' },
      }),
    ).toBeNull();
  });

  it('schema lưới/select: dòng cây khớp id/cha, lệch bị chặn', () => {
    const row = {
      flId: 7,
      flCode: 'A',
      flmc: 'Tên',
      OrganizeId: 'org',
      py: null,
      ParentId: 3,
      CreatorCode: '000000',
      CreateTime: '2026-12-25T00:00:00',
      LastModifyTime: null,
      LastModifierCode: null,
      zt: '1',
      px: 2,
      id: '7',
      parentId: '3',
      isLeaf: true,
      expanded: false,
      hasChildren: false,
    };
    expect(SysChargeClassificationGridRowSchema.safeParse(row).success).toBe(true);
    expect(
      SysChargeClassificationGridRowSchema.safeParse({ ...row, parentId: '9' }).success,
    ).toBe(false);
    const node = {
      id: '7',
      text: 'Tên',
      value: '7',
      parentId: '3',
      isexpand: true,
      complete: true,
      showcheck: true,
      checkstate: 0,
      hasChildren: false,
      img: null,
      Ex1: null,
      Code: null,
      Ex3: null,
    };
    expect(SysChargeClassificationTreeNodeSchema.safeParse(node).success).toBe(true);
    expect(
      SysChargeClassificationTreeNodeSchema.safeParse({ ...node, value: '8' }).success,
    ).toBe(false);
  });
});

describe('dot-2624 A449 residual khóa bằng chứng', () => {
  it('repo gốc bỏ qua keyword + bảng xt_sffl (vendor DDL chặn live)', () => {
    const repo = read(
      join(
        repoRoot,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/Settlement/SysChargeClassificationRepo.cs',
      ),
    );
    // GetList chỉ lọc OrganizeId, keyword gốc không lọc — Next parity,
    // không tự đổi nghiệp vụ backend trong slice trang.
    expect(repo).toContain('Where(a => a.OrganizeId == orgId)');
    expect(repo).toContain('OrderBy(a => a.px)');
    const entity = read(
      join(
        repoRoot,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/Settlement/SysChargeClassificationEntity.cs',
      ),
    );
    expect(entity).toContain('[SugarTable("xt_sffl")]');
    const controller = view(
      'Controllers/Settlement/SysChargeClassificationController.cs',
    );
    expect(controller).toContain('GetTreeGridJson');
    expect(controller).toContain('Vui lòng chọn tổ chức');
  });
});
