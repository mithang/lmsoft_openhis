import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2895 (review159 X-36, slice2): audit nốt nhãn Tổng/scope
 * 58 action paged sau dot-2888 (3 defect đã sửa, 7 dòng thiếu
 * exercised tab/chọn, 1 n/a star).
 *
 * Planning → Review (senior tự approve, ghi trong doc
 * data-counts-matrix.md mục dot-2895): mẫu DataTables/jqGrid +
 * master-data HIS — mỗi lưới/panel một nhãn đếm bền vững
 * 3 trạng thái gắn testid riêng, trang nhiều lưới scope theo
 * section aria-label=config.title; dữ liệu lọc cũ không hiện
 * dưới nhãn lọc mới (null = chưa xác định). Defect thật còn lại:
 * (1) BaseCrudClient nhãn Tổng chính (54 chỗ gọi listAction)
 * không testid — trang nhiều lưới (chan-doan 2 lưới, nhan-vien/
 * nguoi-dung panel đọc + BaseCrud, to-chuc cây + lookup, tu-dien
 * items-type-count + mục theo loại) sweep lấy nhầm nhãn lưới
 * khác, đúng họ conflated dot-2888 đã sửa cho Combination/
 * Organize nhưng chưa sửa lưới dùng chung; (2) GzybCatalogue
 * nhãn Tổng không testid; (3) AdminResetPasswordClient tìm lại
 * giữ Tổng + options của từ khóa cũ suốt lúc tải (residual
 * dot-2870). Họ đã đúng khóa giữ: Role/Combination/ModuleButton/
 * OrganizeLookup/Antibiotic testid riêng. Bảng 7 dòng exercised
 * khóa thao tác driver chính xác trong doc cho web-checker.
 * X-36 giữ PARTIAL, worker không login/DB/tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2895 X-36 nhãn Tổng 58 action: testid lưới dùng chung + stale AdminReset', () => {
  it('BaseCrud: nhãn Tổng chính có testid riêng, scope theo section title', () => {
    const src = read('src/components/BaseCrudClient.tsx');
    expect(src).toContain('data-testid="base-crud-count"');
    // Section bao lưới mang aria-label=config.title để driver
    // phân biệt nhiều BaseCrud trên cùng trang.
    expect(src).toContain('<section aria-label={config.title}');
    // Nhãn vẫn 3 trạng thái qua crudCountLabel, không Tổng 0 giả.
    expect(src).toContain('crudCountLabel({');
  });

  it('Gzyb: nhãn Tổng danh mục BHYT có testid riêng', () => {
    const src = read(
      'src/app/thanh-toan/co-so-bao-hiem-y-te/GzybCatalogueClient.tsx',
    );
    expect(src).toContain('data-testid="gzyb-count"');
    expect(src).toContain('aria-label="Phân trang danh mục BHYT"');
  });

  it('AdminReset: tìm lại xóa Tổng/options cũ trước khi tải (chưa xác định)', () => {
    const src = read(
      'src/app/to-chuc/nguoi-dung/AdminResetPasswordClient.tsx',
    );
    const load = src.split('const loadUsers = useCallback')[1]?.split('}, []);')[0];
    expect(load).toBeTruthy();
    // Trước fetch: records/options về null để nhãn ghi Đang tải —
    // chưa xác định, không giữ Tổng của từ khóa trước.
    const clearAt = load!.indexOf('setRecords(null)');
    const fetchAt = load!.indexOf('fetchUserOptions');
    expect(clearAt).toBeGreaterThan(-1);
    expect(load).toContain('setOptions(null)');
    expect(clearAt).toBeLessThan(fetchAt);
    expect(src).toContain('data-testid="admin-reset-count"');
    expect(src).toContain('Đang tải — chưa xác định tổng số người dùng.');
  });

  it('họ đã đúng giữ testid riêng từng scope (audit 58 action)', () => {
    const anchors: Array<[string, string]> = [
      ['src/app/to-chuc/vai-tro/RoleClient.tsx', 'data-testid="vai-tro-count"'],
      [
        'src/app/to-chuc/to-hop/CombinationClient.tsx',
        'data-testid="combination-system-count"',
      ],
      [
        'src/app/to-chuc/to-hop/CombinationClient.tsx',
        'data-testid="combination-yb-count"',
      ],
      [
        'src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx',
        'data-testid="module-button-count"',
      ],
      ['src/app/to-chuc/OrganizeLookup.tsx', 'data-testid="organize-grid-count"'],
      [
        'src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx',
        'data-testid="antibiotic-group-count"',
      ],
      [
        'src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx',
        'data-testid="antibiotic-detail-count"',
      ],
      ['src/components/ItemsDataByType.tsx', 'data-testid="items-type-count"'],
    ];
    for (const [file, anchor] of anchors) {
      expect(read(file), `${file} ${anchor}`).toContain(anchor);
    }
  });

  it('doc dot-2895 khóa bảng 7 dòng exercised thao tác driver chính xác', () => {
    const doc = read('docs/data-counts-matrix.md');
    const section = doc.split('## Cập nhật dot-2895')[1];
    expect(section).toBeTruthy();
    expect(section).toContain('X-36 giữ PARTIAL');
    expect(section).toContain('base-crud-count');
    expect(section).toContain('gzyb-count');
    // 7 dòng exercised + selector/thao tác/kỳ vọng từng dòng.
    for (const anchor of [
      'ModuleButton_GetGridJson',
      '#module-button-module',
      "value='2'",
      'Tổng 3 nút chức năng',
      'Combination_GetClxxList',
      '#combination-tab-vat-tu',
      'Tổng 8 bản ghi · Trang 1/1',
      'Combination_GetXmxxList',
      '#combination-tab-hang-muc',
      'Tổng 5854 bản ghi · Trang 1/293',
      'Combination_GetYpypxxList',
      'Combination_GetYbclxxList',
      'Combination_GetYbxmxxList',
      'Thư mục tải BHYT',
      'Tổng 0 dòng BHYT (tối đa 200 dòng như hệ thống gốc)',
      'ItemsData_GetGridJson',
      '#items-type-filter',
      '(jytj)',
      'Quản trị mục từ điển',
      'Tổng 24 bản ghi — trang 1/1',
      '0 POST ghi',
    ]) {
      expect(section, anchor).toContain(anchor);
    }
  });
});
