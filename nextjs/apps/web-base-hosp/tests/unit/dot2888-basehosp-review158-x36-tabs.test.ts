import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pagedCountStateLabel } from '@/lib/pagination';

/**
 * dot-2888 (review158 X-36, slice2): 11 dòng lệch nhãn Tổng r157
 * (34 action/41 dòng scope: khớp 25, lệch 11, n/a 5) — phân loại
 * từng dòng: defect nhãn thật sửa code vs chỉ thiếu exercised
 * tab/chọn live vs không có bề mặt UI.
 *
 * Planning → Review (senior tự approve, ghi trong doc
 * data-counts-matrix.md mục dot-2888): nghiên cứu mẫu master-data
 * HIS + DataTables/jqGrid — mỗi lưới/panel một nhãn đếm bền vững
 * 3 trạng thái gắn testid riêng để sweep không lấy nhầm nhãn của
 * lưới khác trên cùng trang; chưa chọn cha/tab = chưa xác định,
 * không Tổng 0/rỗng giả; scope '*' không bề mặt UI không tính
 * lệch live. Defect thật: (1) Antibiotic 2 panel không nhãn Tổng
 * (gap dot-2885), (2) mô tả Organize "0 dòng" stale mâu thuẫn
 * nhãn cây Tổng 3, (3) nhãn hệ thống Combination + lưới lookup
 * Organize thiếu testid nên sweep r157 conflated với nhãn khác.
 * Còn lại (ModuleButton chọn module2, Combination chuyển tab +
 * ds2, ItemsData chọn jytj, Organize lookup đọc đúng testid) là
 * exercised live thuộc web-checker vòng này, code đã đúng scope.
 * X-36 giữ PARTIAL, worker không login/build/tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2888 X-36 11 dòng lệch r157: defect nhãn vs exercised tab/chọn', () => {
  it('Antibiotic: 2 panel có nhãn Tổng 3 trạng thái riêng testid, idle cấp 2 chưa xác định', () => {
    const src = read('src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx');
    expect(src).toContain('data-testid="antibiotic-group-count"');
    expect(src).toContain('data-testid="antibiotic-detail-count"');
    expect(src).toContain("unit: 'phân loại cấp 1'");
    expect(src).toContain("unit: 'phân loại cấp 2'");
    // null = chưa xác định (đầu/đang tải/lỗi), rỗng thật mới Tổng 0.
    expect(src).toContain('total: groups === null ? null : groups.length');
    expect(src).toContain('total: details === null ? null : details.length');
    // Chưa chọn nhóm lớn: details=[] khởi tạo không được hiện Tổng 0.
    expect(src).toContain(
      "'Chưa chọn nhóm lớn — chưa xác định tổng số phân loại cấp 2'",
    );
    expect(src).toContain('selectedGroup');
    // Nhãn suy từ helper dùng chung: loaded Tổng N, lỗi chưa xác định.
    expect(
      pagedCountStateLabel({
        loading: false, error: '', total: 3, unit: 'phân loại cấp 1',
        page: 1, totalPages: null, showPage: false,
      }),
    ).toBe('Tổng 3 phân loại cấp 1');
    expect(
      pagedCountStateLabel({
        loading: false, error: '', total: 1, unit: 'phân loại cấp 2',
        page: 1, totalPages: null, showPage: false,
      }),
    ).toBe('Tổng 1 phân loại cấp 2');
    expect(
      pagedCountStateLabel({
        loading: false, error: 'Lỗi', total: null, unit: 'phân loại cấp 1',
        page: 1, totalPages: null, showPage: false,
      }),
    ).toContain('chưa xác định tổng số phân loại cấp 1');
  });

  it('Organize: bỏ mô tả "0 dòng" stale, lookup có testid tách khỏi nhãn cây Tổng 3', () => {
    const page = read('src/app/to-chuc/page.tsx');
    expect(page).not.toContain('Lưới tổ chức hệ thống gốc 0 dòng');
    expect(page).toContain("listAction: 'Organize_GetTreeGridJson'");
    const lookup = read('src/app/to-chuc/OrganizeLookup.tsx');
    expect(lookup).toContain('data-testid="organize-grid-count"');
    expect(lookup).toContain('organizeGridCountLabel({');
    expect(lookup).toContain("action: 'Organize_GetGridJson'");
  });

  it('Combination: nhãn hệ thống có testid tách khỏi nhãn BHYT, tab/ds2 đúng scope chờ exercised', () => {
    const client = read('src/app/to-chuc/to-hop/CombinationClient.tsx');
    expect(client).toContain('data-testid="combination-system-count"');
    expect(client).toContain('data-testid="combination-yb-count"');
    // Mặc định tab thuốc + ds1: Clxx/Xmxx/ds2 chỉ hiện khi chuyển
    // tab/đổi nguồn + Tìm BHYT — exercised live, không phải defect.
    expect(client).toContain("useState(COMBINATION_TABS[0].id)");
    expect(client).toContain("useState('1')");
    expect(client).toContain('<option value="2">Thư mục tải BHYT</option>');
    const config = read('src/app/to-chuc/to-hop/combination-config.ts');
    for (const anchor of [
      "id: 'vat-tu'",
      "systemAction: 'Combination_GetClxxList'",
      "ybAction: 'Combination_GetYbclxxList'",
      "id: 'hang-muc'",
      "systemAction: 'Combination_GetXmxxList'",
      "ybAction: 'Combination_GetYbxmxxList'",
      "ybAction: 'Combination_GetYpypxxList'",
    ]) {
      expect(config, anchor).toContain(anchor);
    }
  });

  it('ModuleButton/ItemsData: 2 nhãn khác scope đã có testid riêng, chờ chọn live', () => {
    const mb = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
    // Tổng 47 menu (select) ≠ Tổng 3 nút module2: đọc đúng testid.
    expect(mb).toContain('data-testid="module-button-modules-count"');
    expect(mb).toContain('data-testid="module-button-count"');
    expect(mb).toContain(
      "'Chưa chọn menu — chưa xác định tổng số nút chức năng'",
    );
    const items = read('src/components/ItemsDataByType.tsx');
    // Tổng số loại (items-type-count) ≠ Tổng 24 mục jytj sau khi chọn.
    expect(items).toContain('data-testid="items-type-count"');
    expect(items).toContain('fixedParams: { itemId: selected.id }');
    expect(items).toContain("listAction: 'ItemsData_GetGridJson'");
    // Scope '*' không config libraryScope -> không bề mặt UI.
    expect(items).not.toContain('libraryScope');
  });

  it('doc dot-2888 phân loại đủ 11 dòng + chỉ rõ dòng cần live tab/chọn vòng này', () => {
    const doc = read('docs/data-counts-matrix.md');
    const section = doc.split('## Cập nhật dot-2888')[1];
    expect(section).toBeTruthy();
    expect(section).toContain('X-36 giữ PARTIAL');
    // 11 dòng r157 ghi đủ action/scope + kỳ vọng nhãn.
    for (const anchor of [
      'Organize_GetGridJson',
      'ModuleButton_GetGridJson',
      'Combination_GetClxxList',
      'Combination_GetXmxxList',
      'Combination_GetYpypxxList',
      'Combination_GetYbclxxList',
      'Combination_GetYbxmxxList',
      'ItemsData_GetGridJson',
      'AntibioticType_SelectGridList',
      'Trang 1/1 — 1 bản ghi',
      'Tổng 3 nút chức năng',
      'Tổng 8 bản ghi · Trang 1/1',
      'Tổng 5854 bản ghi · Trang 1/293',
      'Tổng 0 dòng BHYT',
      'Tổng 24 bản ghi — trang 1/1',
      'Tổng 3 phân loại cấp 1',
      'Tổng 1 phân loại cấp 2',
    ]) {
      expect(section, anchor).toContain(anchor);
    }
    // Phân biệt: defect đã sửa code vs cần live exercised vs n/a UI.
    expect(section).toContain('defect thật');
    expect(section).toContain('cần live');
    expect(section).toContain('không có bề mặt UI');
    expect(section).toContain('antibiotic-group-count');
    expect(section).toContain('combination-system-count');
    expect(section).toContain('organize-grid-count');
    expect(section).toContain('module-button-count');
    expect(section).toContain('0 POST ghi');
  });
});
