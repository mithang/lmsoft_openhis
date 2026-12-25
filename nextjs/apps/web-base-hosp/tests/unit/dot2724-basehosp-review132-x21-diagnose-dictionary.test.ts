import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2724 (review132 X-21, slice4): DiagnoseLookup + SysDictionary —
 * residual họ tra cứu/board còn lại sau dot-2718
 * (ChargeItem/Medicine/Material/SupplierSearch).
 * Khuyết tật gốc: cả 2 đã có form role="search" + nhãn đếm aria-live
 * (dot-2694) nhưng board kết quả không id/không landmark nên nút
 * tìm/phân trang không aria-controls tới đích; khi tải, bảng + nav
 * phân trang unmount (DiagnoseLookup: branch loading thay rows/nav;
 * SysDictionary: cả bảng/nav nằm trong branch không-loading) nên nút
 * đang focus (Trang trước/sau, "Xem mục", "← Danh sách loại") biến
 * mất và focus rơi về BODY, không trả lại — người dùng bàn
 * phím/screen reader mất vị trí sau mỗi lần tìm/đổi trang/mở loại.
 *
 * Nghiên cứu app tương tự: WAI-ARIA APG (aria-controls tới vùng kết
 * quả luôn mounted, landmark region có nhãn), GOV.UK/NHS persistent
 * announcer (giữ nguyên nhãn đếm aria-live dot-2694, không thêm
 * announcer trùng), tiền lệ portal dot-2718/2712/2705.
 * Senior UI/UX tự approve (quy trình 6 bước):
 * - DiagnoseLookup: board sẵn có (chan-doan-board) thành region
 *   tabIndex={-1} id="chan-doan-results"; bỏ aria-label trùng trên
 *   <section> cha để không có 2 landmark region cùng tên lồng nhau
 *   (nhãn chuyển nguyên văn xuống board); submit + prev/next
 *   aria-controls tới board (submit không disabled khi tải nhưng
 *   vẫn là nút điều khiển vùng kết quả).
 * - SysDictionary: chưa có board wrapper nên thêm div luôn mounted
 *   bọc branch loading/lỗi/bảng+nav, id="tu-dien-results", nhãn
 *   region đổi theo mức (loại/mục) vì nội dung board đổi bản chất;
 *   submit + back + "Xem mục" + prev/next đều aria-controls tới
 *   board (5 vị trí trong source).
 * - Focus-return cả 2: pendingFocusRef đặt ở mọi handler thay nội
 *   dung board; effect chỉ focus board khi tải xong VÀ focus đã rơi
 *   về BODY — không cướp focus nếu người dùng đã tab đi nơi khác
 *   (vd submit còn mounted giữ focus), không chạy ở tải đầu.
 * - Không aria-expanded giả, không đổi nhãn/flow/nghiệp vụ/API/
 *   payload. X-21 giữ PARTIAL, ma trận 423/461 không tự promote
 *   (chưa live-check).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2724 X-21 DiagnoseLookup board region/controls/focus-return', () => {
  const src = () => read('src/components/DiagnoseLookup.tsx');

  it('board là region landmark duy nhất mang nhãn kết quả + id + tabIndex -1 + ref', () => {
    const s = src();
    expect(s).toContain('id="chan-doan-results"');
    expect(s).toContain('role="region"');
    expect(s).toContain('tabIndex={-1}');
    expect(s).toContain('ref={resultsRef}');
    expect(s).toContain('data-testid="chan-doan-board"');
    // Nhãn kết quả chỉ xuất hiện 1 lần (trên board), section cha
    // không còn aria-label trùng tạo landmark lồng cùng tên.
    const labels = s.match(/aria-label="Kết quả tra cứu chẩn đoán"/g);
    expect(labels).toHaveLength(1);
    expect(s).not.toContain('<section aria-label=');
  });

  it('submit + Trang trước/sau aria-controls tới board (3 nút)', () => {
    const s = src();
    const controls = s.match(/aria-controls="chan-doan-results"/g);
    expect(controls).toHaveLength(3);
    expect(s).not.toContain('aria-expanded');
  });

  it('focus-return: pending khi tìm/đổi trang, chỉ trả khi rơi BODY', () => {
    const s = src();
    expect(s).toContain('const resultsRef = useRef<HTMLDivElement>(null)');
    expect(s).toContain('const pendingFocusRef = useRef(false)');
    const sets = s.match(/pendingFocusRef\.current = true/g);
    expect(sets).toHaveLength(2);
    expect(s).toContain('document.activeElement === document.body');
    expect(s).toContain('resultsRef.current?.focus()');
    expect(s).toContain('pendingFocusRef.current = false');
  });

  it('giữ nguyên announcer đếm aria-live dot-2694 (không trùng live)', () => {
    const s = src();
    expect(s).toContain('data-testid="chan-doan-total"');
    expect(s).toContain('aria-live="polite"');
    expect(s).toContain('pagedCountStateLabel');
  });
});

describe('dot-2724 X-21 SysDictionary board region/controls/focus-return', () => {
  const src = () => read('src/components/SysDictionary.tsx');

  it('board luôn mounted là region landmark nhãn theo mức + id + tabIndex -1 + ref', () => {
    const s = src();
    expect(s).toContain('id="tu-dien-results"');
    expect(s).toContain('data-testid="tu-dien-board"');
    expect(s).toContain('role="region"');
    expect(s).toContain('tabIndex={-1}');
    expect(s).toContain('ref={resultsRef}');
    // Nhãn đổi theo mức loại/mục vì nội dung board đổi bản chất.
    expect(s).toContain('Kết quả tra cứu loại từ điển');
    expect(s).toContain('Kết quả danh sách mục từ điển');
  });

  it('submit + back + Xem mục + Trang trước/sau aria-controls tới board (5 vị trí)', () => {
    const s = src();
    const controls = s.match(/aria-controls="tu-dien-results"/g);
    expect(controls).toHaveLength(5);
    expect(s).not.toContain('aria-expanded');
  });

  it('focus-return: pending ở 5 handler thay board, chỉ trả khi rơi BODY', () => {
    const s = src();
    expect(s).toContain('const resultsRef = useRef<HTMLDivElement>(null)');
    expect(s).toContain('const pendingFocusRef = useRef(false)');
    const sets = s.match(/pendingFocusRef\.current = true/g);
    expect(sets).toHaveLength(5);
    expect(s).toContain('document.activeElement === document.body');
    expect(s).toContain('resultsRef.current?.focus()');
    expect(s).toContain('pendingFocusRef.current = false');
  });

  it('giữ nguyên announcer đếm aria-live dot-2694 (không trùng live)', () => {
    const s = src();
    expect(s).toContain('data-testid="tu-dien-total"');
    expect(s).toContain('aria-live="polite"');
    expect(s).toContain('pagedCountStateLabel');
  });
});
