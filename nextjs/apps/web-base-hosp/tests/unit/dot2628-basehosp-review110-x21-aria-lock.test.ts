import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2628 (review110 X-21, slice2): triage + đóng bulk 28 file tsx
 * có input/select/textarea chưa aria-invalid (hàng đợi dot-2626,
 * mẫu số con 12/40). Senior UI/UX tự approve (mẫu GOV.UK/NHS +
 * BaseCrudClient dot-2614): form lưu/gửi/xác nhận thật có validate
 * gắn ô thì failField (banner + lỗi inline + aria-invalid/
 * aria-describedby + focus ô sai đầu tiên + xóa lỗi khi sửa);
 * file chỉ tìm kiếm/lọc/chọn không validate gắn ô thì phân loại
 * kèm lý do, không gắn aria-invalid giả. Kết quả: 5 sửa + 23 phân
 * loại, mẫu số con mới 17/40, triage 28/28, 0 chưa triage.
 * Residual: Shell aside (parent), live 136 lượt + screen-reader
 * thật thuộc web-checker — X-21 giữ PARTIAL, không tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const FIXED = [
  'src/app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx',
  'src/app/he-thong/bao-cao/ReportClient.tsx',
  'src/app/he-thong/tu-van/ConsultClient.tsx',
  'src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx',
  'src/app/to-chuc/nguoi-dung/UserSelectorTree.tsx',
];

// 23 file chỉ tìm kiếm/lọc/chọn — lý do từng file trong
// docs/x-coverage-denominators.md (mục X-21).
const CLASSIFIED = [
  'src/app/page.tsx',
  'src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx',
  'src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx',
  'src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx',
  'src/app/to-chuc/OrganizeLookup.tsx',
  'src/app/to-chuc/du-an/ProjectMxClient.tsx',
  'src/app/to-chuc/nguoi-dung/UserRelationsClient.tsx',
  'src/app/to-chuc/nguoi-dung/UsersClient.tsx',
  'src/app/to-chuc/nhan-vien/StaffClient.tsx',
  'src/app/to-chuc/nhan-vien/StaffRelationsClient.tsx',
  'src/app/to-chuc/to-hop/CombinationClient.tsx',
  'src/app/to-chuc/vai-tro/PermissionTree.tsx',
  'src/components/CatalogClient.tsx',
  'src/components/ChargeItemSearch.tsx',
  'src/components/DiagnoseLookup.tsx',
  'src/components/ItemsDataByType.tsx',
  'src/components/MaterialSearch.tsx',
  'src/components/MedicineSearch.tsx',
  'src/components/OrgsClient.tsx',
  'src/components/SupplierSearch.tsx',
  'src/components/SysDictionary.tsx',
  'src/components/SystemAppsClient.tsx',
  'src/components/WardBedClient.tsx',
];

function walkTsx(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walkTsx(p));
    else if (e.name.endsWith('.tsx')) out.push(relative(appRoot, p));
  }
  return out;
}

describe('dot-2628 X-21 triage bulk aria-invalid: 17/40, triage 28/28', () => {
  it('mẫu số con mới: 40 file form, 17 có aria-invalid, 23 phân loại, 0 chưa triage', () => {
    const formFiles = walkTsx(join(appRoot, 'src')).filter((p) =>
      /<(input|select|textarea)[\s>]/.test(read(p)),
    );
    expect(formFiles).toHaveLength(40);
    const withAria = formFiles.filter((p) => read(p).includes('aria-invalid'));
    expect(withAria).toHaveLength(17);
    const without = formFiles.filter((p) => !read(p).includes('aria-invalid'));
    expect(without.sort()).toEqual([...CLASSIFIED].sort());
    for (const p of FIXED) expect(withAria).toContain(p);
  });

  it('23 file phân loại có tên + lý do trong denominators doc, không aria-invalid giả', () => {
    const doc = read('docs/x-coverage-denominators.md');
    for (const p of CLASSIFIED) {
      expect(doc).toContain(`\`${p}\` —`);
      expect(read(p)).not.toContain('aria-invalid');
    }
    for (const needle of ['17/40', 'triage 28/28', '23 file còn lại phân loại']) {
      expect(doc).toContain(needle);
    }
    const matrix = read('docs/a11y-responsive-matrix.md');
    expect(matrix).toContain('dot-2628 (review110 slice2');
    expect(matrix).toContain('17/40');
  });

  it('ReportClient: tiền-validate đúng message report.ts + failField 4 ô', () => {
    const src = read('src/app/he-thong/bao-cao/ReportClient.tsx');
    for (const needle of [
      "failField('report-hospital', 'Vui lòng chọn bệnh viện')",
      "failField('report-name', 'Vui lòng nhập tên báo cáo.')",
      "failField('report-px', 'Thứ tự phải là số nguyên không âm.')",
      "failField('report-detail-name', 'Vui lòng nhập tên')",
      'document.getElementById(id)?.focus()',
      "aria-describedby={fieldError?.id === 'report-hospital' ? 'report-hospital-error' : undefined}",
      'id="report-name-error"',
      'id="report-px-error"',
      'id="report-detail-name-error"',
      "clearFieldError('report-hospital')",
    ]) {
      expect(src).toContain(needle);
    }
    // Tên chi tiết dùng ở cả thêm + sửa.
    expect(count(src, 'id="report-detail-name-error"')).toBe(2);
    expect(count(src, 'aria-invalid=')).toBe(5);
  });

  it('ConsultClient: zssl validateZssl + noValidate + describedby hint+lỗi', () => {
    const src = read('src/app/he-thong/tu-van/ConsultClient.tsx');
    for (const needle of [
      'validateZssl(zssl)',
      "failField('consult-zssl', zsslCheck.error)",
      'noValidate',
      "'consult-zssl-hint consult-zssl-error' : 'consult-zssl-hint'",
      'id="consult-zssl-error"',
      "fieldError?.id === 'consult-zssl' ? true : undefined",
    ]) {
      expect(src).toContain(needle);
    }
  });

  it('MedicineBhytClient: từ khóa BHYT nông thôn mới bắt buộc gắn ô', () => {
    const src = read('src/app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx');
    for (const needle of [
      'id="medicine-bhyt-xnh-keyword"',
      "'Vui lòng nhập từ khóa tra cứu BHYT nông thôn mới'",
      'id="medicine-bhyt-xnh-keyword-error"',
      "fieldError?.id === 'medicine-bhyt-xnh-keyword' ? true : undefined",
    ]) {
      expect(src).toContain(needle);
    }
  });

  it('UserSelectorDialog/Tree: lỗi chọn quá một gắn checkbox đã tick + focus', () => {
    const dialog = read('src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx');
    for (const needle of [
      'data-user-selector-check=""',
      // dot-2905: id lỗi qua useId (confirmErrorId) thay id cứng
      // trùng khi hai hộp cùng mount; quan hệ describedby giữ nguyên.
      'aria-describedby={confirmError && checked.has(key) ? confirmErrorId : undefined}',
      "querySelector<HTMLInputElement>('input[data-user-selector-check]:checked')",
      'id={confirmError || externalError ? confirmErrorId : undefined}',
    ]) {
      expect(dialog).toContain(needle);
    }
    const tree = read('src/app/to-chuc/nguoi-dung/UserSelectorTree.tsx');
    for (const needle of [
      'data-user-tree-check=""',
      "aria-describedby={confirmError && checked.has(key) ? 'user-tree-confirm-error' : undefined}",
      "querySelector<HTMLInputElement>('input[data-user-tree-check]:checked')",
      'id="user-tree-confirm-error"',
    ]) {
      expect(tree).toContain(needle);
    }
  });
});
