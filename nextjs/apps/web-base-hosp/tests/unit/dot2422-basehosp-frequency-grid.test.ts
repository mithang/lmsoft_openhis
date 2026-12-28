import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2422 review vòng 22 (SysMedicalOrderFrequency A254 Form /
 * A257 Index PARTIAL, A461 Details kế thừa): đối chiếu trực tiếp
 * HOSP.Web Views/SysMedicalOrderFrequency/{Index,Form}.cshtml +
 * Controllers/Settlement/SysMedicalOrderFrequencyController.cs +
 * HOSP.API BaseController.Settlement.cs.
 * - Index gốc: chỉ Tạo mới/Sửa; nút Xóa (NF-delete) và btn_delete bị
 *   comment cả hai (@* ... *@ và //function) — DeleteForm action vẫn
 *   tồn tại ở controller/API nhưng UI gốc không mở. Next cũ phơi
 *   deleteAction = nút Xóa phá hủy mà gốc không có.
 * - Lưới gốc: yzpcCode Mã / yzpcmc Tên tần suất / yzpcmcsm Mô tả tên /
 *   zxcs Số lần thực hiện / zxzq Chu kỳ thực hiện / zxzqdw Đơn vị
 *   thời gian chu kỳ thực hiện (formatter 1 ngày/2 giờ/3 Phút) / zbz
 *   Cờ tuần / zxsj Thời gian thực hiện / zt Hiệu lực / audit.
 *   Next cũ: thứ tự Tên trước Mã, nhãn Tên tần suất/Mô tả/Mã tần
 *   suất/Chu kỳ/Đơn vị thời gian chu kỳ/zt Trạng thái lệch gốc
 *   (tab CommonLibrary yzpc đã đúng các nhãn/thứ tự này từ trước).
 * - Form gốc: Tên/Mô tả tên/Mã/Số lần/Chu kỳ/Đơn vị/Cờ tuần/Thời
 *   gian đều required (zbz select required Có/Không), zt checkbox
 *   checked nhãn Hiệu lực; controller SubmitForm zt "true"->"1"
 *   else "0", API ApplyFlag cùng ngữ nghĩa — không sửa backend.
 * Residual: yzpcCode tự sinh mã khi focus (GetNewFieldUniqueValue
 * xt_yzpc.yzpcCode initFieldLength=8, A078 BLOCKED), OrganizeId chọn
 * cơ sở con (X-08) — ngoài lát cắt. A253 DeleteForm: action/API/
 * allowlist giữ nguyên, chỉ bỏ nút UI thừa đúng gốc; parent chốt
 * ma trận (không tự nâng/hạ khi chưa live).
 */
const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const page = readFileSync(
  join(appRoot, 'src/app/thanh-toan/tan-suat-y-lenh/page.tsx'),
  'utf8',
);
const index = readFileSync(
  join(
    repoRoot,
    'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysMedicalOrderFrequency/Index.cshtml',
  ),
  'utf8',
);
const form = readFileSync(
  join(
    repoRoot,
    'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysMedicalOrderFrequency/Form.cshtml',
  ),
  'utf8',
);
const controller = readFileSync(
  join(
    repoRoot,
    'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Controllers/Settlement/SysMedicalOrderFrequencyController.cs',
  ),
  'utf8',
);
const api = readFileSync(
  join(
    repoRoot,
    'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Settlement.cs',
  ),
  'utf8',
);

const fieldNames = [...page.matchAll(/\{ name: '([^']+)'/g)].map((m) => m[1]);

describe('dot-2422 tần suất y lệnh đúng Index/Form gốc (A254/A257)', () => {
  it('gốc: nút Xóa + btn_delete bị comment, chỉ Tạo mới/Sửa', () => {
    expect(index).toContain('id="NF-add"');
    expect(index).toContain('id="NF-edit"');
    // NF-delete nằm trong khối comment Razor @* ... *@
    expect(index).toMatch(/@\*[\s\S]*?id="NF-delete"[\s\S]*?\*@/);
    expect(index).toContain('//function btn_delete()');
    expect(controller).toContain('public IActionResult DeleteForm');
  });

  it('gốc: lưới/form nhãn + required + zt checkbox checked', () => {
    for (const label of [
      'label: "Mã", name: "yzpcCode"',
      'label: "Tên tần suất", name: "yzpcmc"',
      'label: "Mô tả tên", name: "yzpcmcsm"',
      'label: "Chu kỳ thực hiện", name: "zxzq"',
      'label: "Đơn vị thời gian chu kỳ thực hiện", name: "zxzqdw"',
      'label: "Hiệu lực", name: "zt"',
    ]) {
      expect(index).toContain(label);
    }
    expect(form).toContain('id="zt" type="checkbox" checked="checked"');
    expect(form).toContain('<option value="1">ngày</option>');
    expect(form).toContain('<option value="3">Phút</option>');
    expect(controller).toContain('entity.zt = entity.zt == "true" ? "1" : "0"');
    expect(api).toContain('ApplyFlag(entity, r, "zt", yzpcId.HasValue)');
  });

  it('Next: không nút Xóa thừa, action đọc/ghi giữ nguyên', () => {
    expect(page).not.toContain('deleteAction:');
    expect(page).not.toContain('SysMedicalOrderFrequency_DeleteForm');
    expect(page).toContain("listAction: 'SysMedicalOrderFrequency_GetGridJson'");
    expect(page).toContain("formAction: 'SysMedicalOrderFrequency_GetFormJson'");
    expect(page).toContain("submitAction: 'SysMedicalOrderFrequency_SubmitForm'");
    expect(page).toContain("idField: 'yzpcId'");
    expect(page).toContain("keywordPlaceholder: 'Mã/Tên'");
  });

  it('Next: thứ tự + nhãn field đúng lưới gốc, required/options giữ', () => {
    expect(fieldNames).toEqual([
      'yzpcCode',
      'yzpcmc',
      'yzpcmcsm',
      'zxcs',
      'zxzq',
      'zxzqdw',
      'zbz',
      'zxsj',
      'zt',
      'CreatorCode',
      'CreateTime',
      'LastModifierCode',
      'LastModifyTime',
    ]);
    for (const field of [
      "{ name: 'yzpcCode', label: 'Mã', required: true, placeholder: '' }",
      "{ name: 'yzpcmc', label: 'Tên tần suất', required: true, placeholder: '' }",
      "{ name: 'yzpcmcsm', label: 'Mô tả tên', required: true, placeholder: 'VD:mỗi ngày 3 lần' }",
      "{ name: 'zxzq', label: 'Chu kỳ thực hiện', type: 'number', step: '1', required: true, placeholder: '' }",
      "label: 'Đơn vị thời gian chu kỳ thực hiện'",
      "{ name: 'zt', label: 'Hiệu lực' }",
    ]) {
      expect(page).toContain(field);
    }
    expect(page).not.toContain("label: 'Trạng thái'");
    expect(page).not.toContain("label: 'Mã tần suất'");
    expect(page).not.toContain("label: 'Mô tả'");
    // options/default gốc giữ nguyên
    expect(page).toContain("{ value: '1', label: 'ngày' }");
    expect(page).toContain("{ value: '3', label: 'Phút' }");
    expect(page).toContain("{ value: '1', label: 'Có' }");
    expect(page).not.toContain("name: 'px'");
  });
});
