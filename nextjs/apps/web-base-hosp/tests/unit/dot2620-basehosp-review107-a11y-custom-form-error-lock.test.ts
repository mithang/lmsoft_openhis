import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2620 (review107 X-21 a11y residual, slice3): residual ghi rõ ở
 * dot-2617 — form riêng còn lại ngoài BaseCrudClient. Audit tại base
 * b61857723 (trừ Shell.tsx): BaseDot160Tools (tỉ lệ BHYT validate từng
 * ô dòng 0–100 + xuất Excel chọn cột), GzybCatalogueClient (chọn danh
 * mục trước khi tìm), ApplicationOrganizeAuth (chọn ứng dụng + tổ chức
 * ủy quyền) đều chỉ hiện banner role="alert", focus ở nút bấm, ô/nhóm
 * sai không aria-invalid/aria-describedby, ô bắt buộc chưa
 * required/aria-required chương trình (WCAG 2.2 AA 3.3.1/3.3.2/1.3.1).
 * CommonLibraryTabs/ItemsDataByType đi qua BaseCrudClient nên đã hưởng
 * dot-2614, không sửa trùng.
 *
 * Nghiên cứu app tương tự: GOV.UK/NHS design system (lỗi inline cạnh
 * ô/nhóm checkbox, aria-describedby trỏ hint+lỗi, focus ô sai đầu
 * tiên) + tiền lệ BaseCrudClient dot-2614 / form riêng dot-2617.
 * Senior UI/UX tự approve: giữ banner/nhãn/validate/payload/flow
 * nguyên văn, thêm lỗi inline + aria-invalid/describedby + focus +
 * xóa lỗi khi sửa; lỗi máy chủ không gắn ô cụ thể. Residual: form
 * riêng khác (ReportClient/ProjectMxClient/DeptWardClient…), Shell
 * aside region (parent), live desktop/mobile + screen reader thật
 * thuộc web-checker — X-21 giữ PARTIAL, không tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const tools = read('src/components/BaseDot160Tools.tsx');
const gzyb = read('src/app/thanh-toan/co-so-bao-hiem-y-te/GzybCatalogueClient.tsx');
const appOrg = read('src/app/to-chuc/ung-dung/ApplicationOrganizeAuth.tsx');

const count = (src: string, needle: string) => src.split(needle).length - 1;

describe('dot-2620 X-21 form riêng tiếp: lỗi từng ô/nhóm + focus', () => {
  it('BaseDot160 tỉ lệ BHYT: validate qua failField gắn đúng ô dòng + focus', () => {
    expect(tools).toContain("failField('ybbl-xmbm', 'Vui lòng nhập Mã hạng mục phí trước khi lưu.')");
    expect(tools).toContain('failField(`ybbl-${i}-${f.name}`');
    expect(tools).not.toContain("setError('Vui lòng nhập Mã hạng mục phí trước khi lưu.')");
    expect(tools).not.toContain('setError(`${f.label} không được để trống.`)');
    expect(count(tools, 'aria-invalid={fieldError?.id ===')).toBe(2);
    expect(count(tools, 'aria-describedby=')).toBe(3); // mã + ô dòng + fieldset cột xuất
    expect(tools).toContain('id="ybbl-xmbm"');
    expect(tools).toContain('id={`ybbl-${i}-${f.name}`}');
    expect(tools).toContain('requestAnimationFrame');
    expect(tools).toContain('clearFieldError(');
  });

  it('BaseDot160 ô tỉ lệ + mã hạng mục: required/aria-required chương trình', () => {
    // xmbm + ô dòng tỉ lệ (map YBBL_FIELDS) đều bắt buộc theo validate.
    expect(count(tools, 'aria-required="true"')).toBe(2);
  });

  it('BaseDot160 xuất Excel: nhóm cột fieldset/legend + hint/lỗi describedby + focus', () => {
    expect(tools).toContain('<fieldset');
    expect(tools).toContain('Cột xuất Excel');
    expect(tools).toContain('id="staff-export-cols-hint"');
    expect(tools).toContain('id="staff-export-cols-error"');
    expect(tools).toContain('staff-export-cols-hint');
    expect(tools).toContain("failCols('Vui lòng chọn cột xuất')");
    expect(tools).not.toContain("setError('Vui lòng chọn cột xuất')");
    expect(tools).toContain('id="staff-export-select-all"');
  });

  it('Gzyb: chưa chọn danh mục gắn lỗi vào select + focus + required', () => {
    expect(gzyb).toContain('id="gzyb-catalogue"');
    expect(gzyb).toContain('htmlFor="gzyb-catalogue"');
    expect(gzyb).toContain("failCatalogue('Vui lòng chọn danh mục')");
    expect(gzyb).not.toContain("setError('Vui lòng chọn danh mục')");
    expect(gzyb).toContain('aria-invalid={catalogueError}');
    expect(gzyb).toContain('aria-describedby={catalogueError ? \'gzyb-catalogue-error\' : undefined}');
    expect(gzyb).toContain('id="gzyb-catalogue-error"');
    expect(gzyb).toContain('aria-required="true"');
    expect(gzyb).toContain('requestAnimationFrame');
  });

  it('ApplicationOrganizeAuth: chưa chọn ứng dụng gắn lỗi select + focus + required', () => {
    expect(appOrg).toContain("failApp('Vui lòng chọn một bản ghi')");
    expect(appOrg).not.toContain("setError('Vui lòng chọn một bản ghi')");
    expect(appOrg).toContain('aria-invalid={appError}');
    expect(appOrg).toContain("aria-describedby={appError ? 'auth-app-error' : undefined}");
    expect(appOrg).toContain('id="auth-app-error"');
    expect(appOrg).toContain('aria-required="true"');
    expect(appOrg).toContain('requestAnimationFrame');
  });

  it('ApplicationOrganizeAuth: chưa chọn tổ chức gắn lỗi nhóm cơ sở + focus vùng danh sách', () => {
    expect(appOrg).toContain("failOrgs('Vui lòng chọn tổ chức được ủy quyền.')");
    expect(appOrg).not.toContain("setError('Vui lòng chọn tổ chức được ủy quyền.')");
    expect(appOrg).toContain('id="auth-org-list"');
    expect(appOrg).toContain("aria-describedby={orgError ? 'auth-org-error' : undefined}");
    expect(appOrg).toContain('id="auth-org-error"');
  });
});
