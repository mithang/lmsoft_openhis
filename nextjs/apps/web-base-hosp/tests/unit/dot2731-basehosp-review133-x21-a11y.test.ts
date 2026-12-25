import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2731 (review133 X-21, slice5): họ panel đích còn thiếu
 * landmark/announcer/aria-controls/focus-return, ngoài
 * Diagnose/Dictionary/search boards đã làm dot-2718/2724.
 * Khuyết tật gốc:
 * - PermissionTree: nút thu/mở nhánh có aria-expanded nhưng không
 *   aria-controls (residual ghi docs dot-2685/2698) — cây phẳng,
 *   dòng con cháu là sibling không group nên đích phải là danh sách
 *   id dòng con cháu; thu nhánh thì con cháu unmount nên controls
 *   chỉ khai khi đang mở (IDREF không treo, mẫu dot-2655/2685).
 * - StaffClient: form tìm + nhãn đếm aria-live (dot-2709) nhưng
 *   board kết quả không id/landmark, submit không aria-controls;
 *   load() setRows(null) nên bảng unmount mỗi lần tìm, nút Thử lại
 *   trong ErrorState unmount ngay khi bấm (lỗi bị xóa) → focus rơi
 *   BODY không trả lại.
 * - ChargeItem/Medicine/SupplierDetail: board div trần không
 *   landmark/aria-busy; role="status" Đang tải unmount cùng lúc nội
 *   dung thành công/rỗng hiện nên screen reader không được báo đã
 *   tải xong (4.1.3), trạng thái rỗng không live region nào.
 *
 * Nghiên cứu app tương tự: WAI-ARIA APG disclosure/tree
 * (aria-controls tới phần tử bị điều khiển, chỉ khai khi đích
 * mounted), GOV.UK/NHS persistent announcer sr-only thường trực,
 * tiền lệ portal dot-2718/2724 (board region tabIndex={-1},
 * focus-return chỉ khi focus đã rơi BODY), dot-2698 (announcer
 * không kèm đếm thay đổi theo tích).
 * Senior UI/UX tự approve (quy trình 6 bước): không đổi nhãn/flow/
 * nghiệp vụ/API; announcer chi tiết chỉ báo tên đã tải/rỗng, lỗi
 * giữ role="alert" sẵn có không báo trùng. X-21 giữ PARTIAL,
 * registry live 0/136, ma trận không tự promote (chưa live-check).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2731 X-21 PermissionTree aria-controls nhánh', () => {
  const src = () => read('src/app/to-chuc/vai-tro/PermissionTree.tsx');

  it('nút nhánh aria-controls danh sách id dòng con cháu, chỉ khi đang mở', () => {
    const s = src();
    expect(s).toContain('aria-controls={');
    expect(s).toContain('!isCollapsed ? descendantRowIds.get(node.id) : undefined');
    expect(s).toContain('aria-expanded={!isCollapsed}');
  });

  it('id dòng duy nhất theo instance (useId) + chỉ số phẳng, gắn lên dòng', () => {
    const s = src();
    expect(s).toContain('useId');
    expect(s).toContain('const rowId = useCallback(');
    expect(s).toContain('id={rowId(flatIndex.get(node.id) ?? 0)}');
  });
});

describe('dot-2731 X-21 StaffClient board landmark/controls/focus-return', () => {
  const src = () => read('src/app/to-chuc/nhan-vien/StaffClient.tsx');

  it('board luôn mounted là region có nhãn + id + tabIndex -1 + aria-busy khi tải', () => {
    const s = src();
    expect(s).toContain('id="nhan-vien-results"');
    expect(s).toContain('role="region"');
    expect(s).toContain('aria-label="Kết quả danh sách nhân viên"');
    expect(s).toContain('tabIndex={-1}');
    expect(s).toContain('aria-busy={rows === null && !loadError}');
    expect(s).toContain('ref={resultsRef}');
  });

  it('submit aria-controls tới board; nhãn đếm aria-live giữ nguyên', () => {
    const s = src();
    expect(s).toContain('aria-controls="nhan-vien-results"');
    expect(s).toContain('data-testid="nhan-vien-count" aria-live="polite"');
  });

  it('focus-return: pending ở submit + thử lại, chỉ focus board khi focus rơi BODY', () => {
    const s = src();
    expect(s.match(/pendingFocusRef\.current = true/g)).toHaveLength(2);
    expect(s).toContain('document.activeElement === document.body');
    expect(s).toContain('resultsRef.current?.focus()');
  });
});

describe('dot-2731 X-21 Detail announcer thường trực + board landmark', () => {
  const cases: Array<[string, string, string, string]> = [
    ['src/components/ChargeItemDetail.tsx', 'charge-item-detail', 'Chi tiết hạng mục thu phí', 'row.sfxmmc'],
    ['src/components/MedicineDetail.tsx', 'medicine-detail', 'Chi tiết thuốc', 'row.ypmc'],
    ['src/components/SupplierDetail.tsx', 'supplier-detail', 'Chi tiết nhà cung cấp', 'row.gysmc'],
  ];

  it.each(cases)('%s: board region aria-busy + announcer sr-only thường trực', (rel, tid, label) => {
    const s = read(rel);
    expect(s).toContain('role="region"');
    expect(s).toContain(`aria-label="${label}"`);
    expect(s).toContain('aria-busy={loading}');
    expect(s).toContain(`data-testid="${tid}-announcer"`);
    expect(s).toContain('role="status" className="sr-only"');
    // Lỗi vẫn role="alert" sẵn có, announcer không báo trùng lỗi.
    expect(s).toContain(`data-testid="${tid}-error" role="alert"`);
  });

  it.each(cases)('%s: announcer báo tên đã tải + rỗng, trống khi tải/lỗi', (rel, _tid, _label, nameField) => {
    const s = read(rel);
    expect(s).toContain('const announcerText =');
    expect(s).toContain(`cell(${nameField})`);
    expect(s).toContain('{announcerText}');
  });
});
