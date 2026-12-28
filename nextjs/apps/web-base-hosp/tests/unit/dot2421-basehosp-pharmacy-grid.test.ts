import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2421 review vòng 21 (Tier A PharmacyDepartment/OpenMedicine/
 * PharmacyWindow A126-A130/A134 + kế thừa A408-A413): đối chiếu trực
 * tiếp HOSP.Web Views/PharmacyDepartment/{Index,Form}.cshtml +
 * Views/PharmacyWindow/{Index,Form}.cshtml.
 * - PharmacyDepartment/Index lưới: yfbmId(key ẩn)/yfbmmc Tên/yfbmCode
 *   Mã/py/ksCode Mã khoa/zt Hiệu lực/audit/px — KHÔNG có cột
 *   ynwbz/yjbmjb/fybz/mzzybz (4 field chỉ ở Form: ynwbz checkbox
 *   Trong viện checked, yjbmjb select cấp 1/2 required, fybz checkbox
 *   Cho phép phát thuốc checked, mzzybz select 0/1/2/3 required).
 *   Next cũ hiện cả 4 cột thừa trên lưới khoa-duoc.
 * - zt: Index gốc cột "Hiệu lực", Form checkbox checked nhãn Hiệu
 *   lực; Next cũ nhãn "Trạng thái" ở cả khoa-duoc lẫn
 *   cua-so-phat-thuoc (PharmacyWindow Index/Form cũng Hiệu lực).
 * - PharmacyWindow Form/Index nhãn yfckmc="Tên", yfckCode="Mã";
 *   Next cũ "Tên cửa sổ"/"Mã cửa sổ".
 * Giữ nguyên action/form/submit, required, options, default checkbox;
 * chỉ ẩn 4 cột thừa khỏi lưới (vẫn ở form + payload như gốc) và sửa
 * nhãn. Thứ tự fields ưu tiên form gốc nên lưới py/ksCode/px/zt/audit
 * không đúng thứ tự Index gốc — ghi rõ, không đổi (BaseCrudClient
 * dùng chung 1 thứ tự cho lưới+form, mẫu review20 WardBed).
 * Residual: yfbmCode/yfckCode tự sinh mã khi focus
 * (GetNewFieldUniqueValue xt_yfbm/xt_yfck, A078 BLOCKED), OrganizeId
 * chọn cơ sở con (X-08) — ngoài lát cắt.
 */
const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const deptPage = readFileSync(
  join(appRoot, 'src/app/du-lieu-co-ban/khoa-duoc/page.tsx'),
  'utf8',
);
const windowPage = readFileSync(
  join(appRoot, 'src/app/du-lieu-co-ban/cua-so-phat-thuoc/page.tsx'),
  'utf8',
);
const deptIndex = readFileSync(
  join(
    repoRoot,
    'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/PharmacyDepartment/Index.cshtml',
  ),
  'utf8',
);
const deptForm = readFileSync(
  join(
    repoRoot,
    'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/PharmacyDepartment/Form.cshtml',
  ),
  'utf8',
);
const windowIndex = readFileSync(
  join(
    repoRoot,
    'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/PharmacyWindow/Index.cshtml',
  ),
  'utf8',
);
const windowForm = readFileSync(
  join(
    repoRoot,
    'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/PharmacyWindow/Form.cshtml',
  ),
  'utf8',
);

describe('dot-2421 review21 lưới khoa dược/cửa sổ đúng Index gốc', () => {
  it('gốc: Index khoa dược không cột ynwbz/yjbmjb/fybz/mzzybz, 4 field chỉ ở Form', () => {
    for (const f of ['ynwbz', 'yjbmjb', 'fybz', 'mzzybz']) {
      expect(deptIndex, f).not.toContain(`name: '${f}'`);
      expect(deptIndex, f).not.toContain(`name: "${f}"`);
      expect(deptForm, f).toContain(`id="${f}"`);
    }
    expect(deptIndex).toContain('label: "Hiệu lực", name: "zt"');
    expect(windowIndex).toContain('label: "Hiệu lực", name: "zt"');
    expect(windowForm).toContain('id="yfckmc"');
    expect(windowIndex).toContain("label: 'Tên', name: 'yfckmc'");
    expect(windowIndex).toContain('label: "Mã", name: "yfckCode"');
  });

  it('khoa-duoc: 4 field form-only hideInTable, giữ required/options/default gốc', () => {
    expect(deptPage).toContain(
      "{ name: 'ynwbz', label: 'Cờ trong/ngoài viện', type: 'checkbox', defaultValue: '1', hideInTable: true }",
    );
    expect(deptPage).toContain(
      "{ name: 'yjbmjb', label: 'Cấp khoa dược', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Khoa dược cấp 1' }, { value: '2', label: 'Khoa dược cấp 2' }] }",
    );
    expect(deptPage).toContain(
      "{ name: 'fybz', label: 'Cờ phát thuốc', type: 'checkbox', defaultValue: '1', hideInTable: true }",
    );
    expect(deptPage).toContain(
      "name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, hideInTable: true",
    );
  });

  it('khoa-duoc: zt nhãn Hiệu lực, cột lưới gốc còn đủ, action không đổi, không xóa', () => {
    expect(deptPage).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(deptPage).not.toContain("{ name: 'zt', label: 'Trạng thái' }");
    for (const f of ['yfbmmc', 'yfbmCode', 'py', 'ksCode', 'px', 'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime']) {
      expect(deptPage, f).toContain(`name: '${f}'`);
    }
    expect(deptPage).toContain("listAction: 'PharmacyDepartment_GetGridJson'");
    expect(deptPage).toContain("formAction: 'PharmacyDepartment_GetFormJson'");
    expect(deptPage).toContain("submitAction: 'PharmacyDepartment_SubmitForm'");
    expect(deptPage).toContain("idField: 'yfbmId'");
    expect(deptPage).not.toContain('deleteAction');
  });

  it('cua-so-phat-thuoc: nhãn Tên/Mã + zt Hiệu lực đúng gốc, action không đổi, không xóa', () => {
    expect(windowPage).toContain("{ name: 'yfckmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }"); // dot-2615
    expect(windowPage).toContain("{ name: 'yfckCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập tên' }"); // dot-2615
    expect(windowPage).not.toContain("label: 'Tên cửa sổ'");
    expect(windowPage).not.toContain("label: 'Mã cửa sổ'");
    expect(windowPage).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(windowPage).not.toContain("{ name: 'zt', label: 'Trạng thái' }");
    expect(windowPage).toContain("listAction: 'PharmacyWindow_GetWindowsInformation'");
    expect(windowPage).toContain("formAction: 'PharmacyWindow_GetFormJson'");
    expect(windowPage).toContain("submitAction: 'PharmacyWindow_SubmitForm'");
    expect(windowPage).toContain("idField: 'yfckId'");
    expect(windowPage).not.toContain('deleteAction');
  });
});
