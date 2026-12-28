import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2432 review vòng 31 (SysMedicineUsage A313 Form / A316 Index
 * PARTIAL): đối chiếu trực tiếp HOSP.Web cả hai Index
 * (Views/SysMedicineUsage/Index.cshtml +
 * Areas/PharmacyDrugStorage/Views/SysMedicineUsage/{Index,Form}.cshtml)
 * + Areas controller + HOSP.API BaseController.Catalog.cs +
 * SysMedicineUsageRepo/Entity (xt_ypyf).
 * - Cả hai Index gốc đều KHÔNG có nút Xóa: Area chỉ Tạo mới/Sửa,
 *   non-Area chỉ refresh (btn_add không nút gọi). DeleteForm tồn tại
 *   ở controller/API/allowlist (A312) nhưng UI gốc không mở — Next cũ
 *   phơi deleteAction = nút Xóa phá hủy (repo DeleteForm xóa cứng
 *   xt_ypyf) mà gốc không có (tiền lệ dot-2422 Frequency).
 * - px (Thứ tự): không cột ở cả hai Index, không input ở Form gốc
 *   (form chỉ *yfmc/*yfCode/*py/*yplx + zt checkbox Hiệu lực).
 *   Next cũ thêm field px vào lưới+form quản trị, sửa được px ghi
 *   thật ngoài gốc. Bỏ field: tạo mới px null, sửa Ent overlay old
 *   giữ px cũ như form gốc không post px. Cột px ở CatalogClient
 *   tham chiếu phía trên (BaseAPI GetMediUsageList) giữ nguyên.
 * - zt nhãn gốc 'Hiệu lực' ở cả hai Index + Form; Next cũ 'Trạng thái'.
 * Residual: hai Index gốc lệch nhau (Area Tên/Mã/Pinyin + Create/
 * LastModify, non-Area Mã cách dùng/Tên cách dùng + audit 4,
 * placeholder Tên/Mã vs Mã/Tên) — giữ lựa chọn các dot trước
 * (audit 4 dot-1666, placeholder Mã/Tên dot-1899, nhãn Mã/Tên cách
 * dùng), yfCode tự sinh GetNewFieldUniqueValue + py tự suy
 * toShouPin khi gõ yfmc chưa port, BFF required khi gọi thẳng
 * /api/base chưa ép — ngoài lát cắt này. Parent chốt ma trận.
 */
const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const page = readFileSync(
  join(appRoot, 'src/app/du-lieu-co-ban/cach-dung-thuoc/page.tsx'),
  'utf8',
);
const hospWeb = join(
  repoRoot,
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot',
);
const areaIndex = readFileSync(
  join(hospWeb, 'Areas/PharmacyDrugStorage/Views/SysMedicineUsage/Index.cshtml'),
  'utf8',
);
const areaForm = readFileSync(
  join(hospWeb, 'Areas/PharmacyDrugStorage/Views/SysMedicineUsage/Form.cshtml'),
  'utf8',
);
const plainIndex = readFileSync(
  join(hospWeb, 'Views/SysMedicineUsage/Index.cshtml'),
  'utf8',
);
const api = readFileSync(
  join(
    repoRoot,
    'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Catalog.cs',
  ),
  'utf8',
);

describe('dot-2432 review31 SysMedicineUsage A313/A316', () => {
  it('gốc: cả hai Index không nút Xóa, không cột px; Form không px, zt Hiệu lực', () => {
    for (const index of [areaIndex, plainIndex]) {
      expect(index).not.toContain('DeleteForm');
      expect(index).not.toContain('btn_delete');
      expect(index).not.toContain('name: "px"');
      expect(index).toContain('label: "Hiệu lực", name: "zt"');
    }
    expect(areaIndex).toContain('onclick="btn_add()"');
    expect(areaIndex).toContain('onclick="btn_edit()"');
    for (const name of ['yfmc', 'yfCode', 'py', 'yplx', 'zt']) {
      expect(areaForm).toContain(`name="${name}"`);
    }
    expect(areaForm).not.toContain('name="px"');
    expect(areaForm).toContain('Hiệu lực:');
    // API giữ DeleteForm + overlay old khi sửa (px vắng mặt = giữ cũ).
    expect(api).toContain('SysMedicineUsage_DeleteForm');
    expect(api).toContain('Ent<SysMedicineUsageEntity>(r, old)');
  });

  it('Next: bỏ deleteAction + field px quản trị, zt nhãn Hiệu lực', () => {
    expect(page).not.toContain("deleteAction: 'SysMedicineUsage_DeleteForm'");
    const admin = page.slice(page.indexOf('title: "Quản trị cách dùng thuốc"'));
    expect(admin).not.toContain("{ name: 'px'");
    expect(admin).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(admin).not.toContain("{ name: 'zt', label: 'Trạng thái' }");
    // Giữ nguyên action đọc/ghi gốc + field bắt buộc của Form.
    expect(admin).toContain("listAction: 'SysMedicineUsage_GetGridJson'");
    expect(admin).toContain("formAction: 'SysMedicineUsage_GetFormJson'");
    expect(admin).toContain("submitAction: 'SysMedicineUsage_SubmitForm'");
    for (const name of ['yfCode', 'yfmc', 'py', 'yplx']) {
      expect(admin).toContain(`{ name: '${name}'`);
    }
    // Catalog tham chiếu phía trên giữ cột px của BaseAPI.
    expect(page).toContain("{ key: 'px', header: 'Thứ tự', mono: true }");
  });
});
