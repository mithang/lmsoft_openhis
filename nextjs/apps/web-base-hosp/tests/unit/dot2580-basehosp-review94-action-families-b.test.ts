import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2580 review94 slice2: A449 SysChargeClassification/Index +
 * A450 Form, A458 SysGlobalConfig/Index + A459 Form, A468
 * SysMedicineAuthority/Form (view gốc thật; Details A451/A460/A469
 * thuộc 56 route chết r45 — không đụng).
 * Nghiên cứu app tương tự (ngắn): HIS/ERP danh mục (OpenMRS concept
 * dictionary, Odoo product category, Bahmni admin) đều tách cột lưới
 * (mã/tên/trạng thái/audit) khỏi field chỉ-form (cha, mã đầu chữ, giá trị
 * liên hệ ẩn) và placeholder nhập liệu khớp nhãn bắt buộc. Senior
 * UI/UX tự approve: lưới Next chỉ hiện đúng cột grid gốc, form giữ
 * đủ field/placeholder gốc; không thêm nút/field giả.
 * Defect sửa: (1) A459 placeholder Name/Code/Value/Memo/px thiếu so
 * Form gốc; (2) A449 lưới thừa cột Phân loại cấp trên + Mã đầu chữ (grid
 * gốc không có, chỉ form); (3) A468 nhãn rel_lxcode 'Loại liên hệ'
 * lệch Form gốc 'Loại' + lưới thừa cột rel_lxcode/rel_value (grid gốc
 * cột Loại = rel_lxname, rel_value input ẩn không cột).
 * Residual giữ PARTIAL: OrganizeId select gốc thay org phiên
 * (ForceIdentity/sanitize), qxCode tự sinh GetNewFieldUniqueValue
 * khi focus chưa có (nhóm chờ quyết định), tree-grid thụt cấp cha
 * chưa render như gốc, nút/modal title generic BaseCrud, lưới rỗng
 * thật SysGlobalConfig đã biết, write/live chưa chứng (7 API tắt).
 */
const appRoot = process.cwd();
const repoRoot = join(appRoot, '../../..');
const hospWeb = join(
  repoRoot,
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot',
);
const view = (p: string) => readFileSync(join(hospWeb, p), 'utf8');
const page = (p: string) =>
  readFileSync(join(appRoot, 'src/app', p, 'page.tsx'), 'utf8');

/** Nhãn cột grid gốc (label: "..." trong colModel), bỏ khóa ẩn. */
function gridCols(cshtml: string): string[] {
  const block = cshtml.slice(cshtml.indexOf('colModel'));
  return [...block.matchAll(/label:\s*["']([^"']+)["']/g)].map((m) => m[1]);
}

describe('dot-2580 review94 slice2 A449/A450 SysChargeClassification', () => {
  it('Index gốc: tree-grid, keyword, nút, cột đúng; Next khớp + ẩn cột chỉ-form', () => {
    const index = view('Views/SysChargeClassification/Index.cshtml');
    expect(index).toContain('treeGrid: true');
    expect(index).toContain('placeholder="Tên phân loại/Mã phân loại"');
    expect(index).toContain('Tạo phân loại mới');
    expect(index).toContain('Sửa phân loại');
    expect(gridCols(index)).toEqual([
      'Khóa chính',
      'Mã phân loại',
      'Tên phân loại',
      'Thứ tự',
      'Hiệu lực',
      'Sửa người dùng',
      'Thời gian tạo',
    ]);
    const p = page('thanh-toan/danh-muc-phan-loai-phi');
    expect(p).toContain("keywordPlaceholder: 'Tên phân loại/Mã phân loại'");
    expect(p).toContain("listAction: 'SysChargeClassification_GetTreeGridJson'");
    // ParentId/py chỉ ở Form gốc, không cột lưới -> hideInTable.
    expect(p).toContain(
      "name: 'ParentId', label: 'Phân loại cấp trên', type: 'select', hideInTable: true,",
    );
    expect(p).toContain(
      "name: 'py', label: 'Mã đầu chữ', placeholder: '', hideInTable: true",
    );
  });

  it('Form gốc: field/required/placeholder/zt; Next khớp (OrganizeId = org phiên residual)', () => {
    const form = view('Views/SysChargeClassification/Form.cshtml');
    expect(form).toMatch(/id="OrganizeId"[^>]*class="form-control required"/);
    expect(form).toMatch(
      /id="flCode"[^>]*class="form-control required" placeholder="Vui lòng nhập mã"/,
    );
    expect(form).toMatch(
      /id="flmc"[^>]*class="form-control required" placeholder="Vui lòng nhập tên"/,
    );
    expect(form).toContain('==Vui lòng chọn==');
    expect(form).toMatch(/id="zt"[^>]*type="checkbox" checked="checked"/);
    const p = page('thanh-toan/danh-muc-phan-loai-phi');
    expect(p).toContain(
      "name: 'flCode', label: 'Mã phân loại', required: true, placeholder: 'Vui lòng nhập mã'",
    );
    expect(p).toContain(
      "name: 'flmc', label: 'Tên phân loại', required: true, placeholder: 'Vui lòng nhập tên'",
    );
    expect(p).toContain(
      "optionsAction: 'SysChargeClassification_GetTreeSelectJson'",
    );
    expect(p).toContain("name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: ''");
    expect(p).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(p).toContain("formAction: 'SysChargeClassification_GetFormJson'");
    expect(p).toContain("submitAction: 'SysChargeClassification_SubmitForm'");
  });
});

describe('dot-2580 review94 slice2 A458/A459 SysGlobalConfig', () => {
  it('Index gốc: keyword/nút/cột; Next khớp', () => {
    const index = view('Areas/Sys/Views/SysGlobalConfig/Index.cshtml');
    expect(index).toContain('placeholder="Tên/Mã"');
    expect(index).toContain('Tạo mới');
    expect(index).toContain('Vui lòng chọn một bản ghi');
    expect(gridCols(index)).toEqual([
      'Khóa chính',
      'Tên',
      'Mã',
      'Giá trị',
      'Mô tả',
      'Thứ tự',
      'Hiệu lực',
      'Thời gian tạo',
      'Thời gian sửa cuối',
    ]);
    const p = page('he-thong/cau-hinh-toan-cuc');
    expect(p).toContain("keywordPlaceholder: 'Tên/Mã'");
    expect(p).toContain("listAction: 'SysGlobalConfig_GetGridJson'");
    expect(p).toContain("{ name: 'zt', label: 'Hiệu lực' }");
  });

  it('Form gốc: Tên/Mã/Giá trị required + placeholder; Next khớp placeholder', () => {
    const form = view('Areas/Sys/Views/SysGlobalConfig/Form.cshtml');
    expect(form).toMatch(
      /id="Name"[^>]*class="form-control required" placeholder="Vui lòng nhập tên"/,
    );
    expect(form).toMatch(
      /id="Code"[^>]*class="form-control required" placeholder="Vui lòng nhập mã"/,
    );
    expect(form).toMatch(
      /id="Value"[^>]*class="form-control required" placeholder="Vui lòng nhập giá trị"/,
    );
    expect(form).toMatch(/id="Memo"[^>]*placeholder=""/);
    expect(form).toMatch(/id="px"[^>]*placeholder=""/);
    expect(form).toMatch(/id="zt"[^>]*type="checkbox" checked="checked"/);
    const p = page('he-thong/cau-hinh-toan-cuc');
    expect(p).toContain(
      "{ name: 'Name', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }",
    );
    expect(p).toContain(
      "{ name: 'Code', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }",
    );
    expect(p).toContain(
      "{ name: 'Value', label: 'Giá trị', required: true, placeholder: 'Vui lòng nhập giá trị' }",
    );
    expect(p).toContain("{ name: 'Memo', label: 'Mô tả', placeholder: '' }");
    expect(p).toContain(
      "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }",
    );
    expect(p).toContain("formAction: 'SysGlobalConfig_GetFormJson'");
    expect(p).toContain("submitAction: 'SysGlobalConfig_SubmitForm'");
  });
});

describe('dot-2580 review94 slice2 A468 SysMedicineAuthority/Form', () => {
  it('Form gốc: nhãn Loại, enum điều kiện, rel_value ẩn, zt; Next khớp', () => {
    const form = view('Views/SysMedicineAuthority/Form.cshtml');
    expect(form).toContain('<span class="required">*</span>Loại:');
    expect(form).toContain('<option value="1">Thuốc đặc biệt</option>');
    expect(form).toContain('<option value="2">Nhóm thu phí lớn</option>');
    expect(form).toContain('<option value="3">Kháng sinh</option>');
    expect(form).toMatch(/id="rel_value"[^>]*style="display:none;"/);
    expect(form).toMatch(/id="zt"[^>]*type="checkbox" checked="checked"/);
    const p = page('thanh-toan/uy-quyen-thuoc');
    // Nhãn form đúng gốc 'Loại'; cột lưới gốc là rel_lxname nên ẩn cột code.
    expect(p).toContain(
      "{ name: 'rel_lxcode', label: 'Loại', type: 'select', required: true, hideInTable: true, defaultValue: '1',",
    );
    expect(p).not.toContain("label: 'Loại liên hệ'");
    expect(p).toContain("{ name: 'rel_lxname', label: 'Loại', hideInForm: true }");
    expect(p).toContain(
      "{ name: 'rel_value', label: 'Giá trị liên hệ', hideInForm: true, hideInTable: true }",
    );
    expect(p).toContain(
      "name: 'qxCode', label: 'Mã quyền', placeholder: 'Vui lòng nhập mã' , required: true",
    );
    expect(p).toContain(
      "{ name: 'qxmc', label: 'Tên quyền', placeholder: '', required: true }",
    );
    for (const frag of [
      "{ value: '9', label: 'Thuốc gây mê' }",
      "{ value: '4', label: 'Thuốc độc' }",
      "{ value: '5', label: 'Thuốc hướng thần loại 1' }",
      "{ value: '6', label: 'Thuốc hướng thần loại 2' }",
      "{ value: '0', label: 'Thuốc dùng không hạn chế' }",
      "{ value: '1', label: 'Thuốc dùng hạn chế' }",
      "{ value: '2', label: 'Thuốc sử dụng đặc biệt' }",
      "optionsAction: 'ChargeCategory_GetTreeSelectJson'",
      "formAction: 'SysMedicineAuthority_GetFormJson'",
      "submitAction: 'SysMedicineAuthority_SubmitForm'",
    ]) {
      expect(p, frag).toContain(frag);
    }
  });
});
