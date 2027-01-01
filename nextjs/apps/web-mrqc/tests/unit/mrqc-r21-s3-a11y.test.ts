import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 21 — S3 tiếp cận (a11y), ưu tiên màn toàn văn
 * (ToanVanHoSo, vòng 18 S5) + vùng chi tiết "Xem chi tiết"
 * (ManageBrowse, dùng ở Xem trước hồ sơ). Nền 6e568df35.
 *
 * Khuyết thật còn sót trên hai bề mặt này:
 *
 * 1) Toàn văn: <section aria-label="Toàn văn văn bản hồ sơ">
 *    không gắn với h2 (h2 không id, tên landmark không chứa
 *    tên văn bản blmc mà mắt thấy ở tiêu đề); đích hash
 *    #toan-van không focusable nên bấm "Xem toàn văn hồ sơ"
 *    cuộn tới nơi nhưng focus/điểm bắt đầu điều hướng tuần
 *    tự vẫn ở đầu trang, người dùng bàn phím/trình đọc phải
 *    rà lại qua cây văn bản. Nút nhìn thấy "In hồ sơ" nhưng
 *    aria-label "In toàn văn hồ sơ" không chứa nguyên văn
 *    nhãn nhìn thấy (Label in Name, WCAG 2.5.3) — điều khiển
 *    bằng giọng nói nói "In hồ sơ" không khớp. Meta trống
 *    hiện "—" trần (ManageBrowse/BllxTree đã sửa sr-only
 *    "Không có dữ liệu", toàn văn chưa). Vùng nội dung
 *    overflow-x-auto (bảng rộng) không tới được bằng bàn
 *    phím để cuộn ngang và không có tên vùng. Văn bản rỗng
 *    hiện <p> thường, không thông báo khi tải xong.
 * 2) Chi tiết ManageBrowse: h2 trơ "Chi tiết" — điều hướng
 *    theo tiêu đề không phân biệt được dòng nào đang mở;
 *    link chi tiết ("Xem toàn văn hồ sơ") tên truy cập
 *    không nêu dòng/văn bản đích. Phân trang không đóng
 *    chi tiết: dòng đã chọn rời khỏi trang đang hiện, nút
 *    Xem đã mở bị tháo khỏi DOM, bấm Đóng trả focus về nút
 *    đã tháo nên focus rơi về body (lọc client-side đã đóng
 *    chi tiết vì cùng lý do dot-1608, phân trang chưa).
 *
 * Sửa: section toàn văn aria-labelledby h2 (kèm blmc) +
 * tabIndex={-1} làm đích hash nhận focus; aria-label nút In
 * chứa nguyên văn "In hồ sơ" + tên văn bản; meta "—" có
 * sr-only; vùng nội dung role="region" có tên + tabIndex 0
 * + focus-visible; rỗng role="status". h2 chi tiết kèm
 * dòng đã chọn; link chi tiết aria-label chứa nguyên văn
 * nhãn + dòng; đổi trang đóng chi tiết mồ côi. Giữ nguyên
 * nghiệp vụ/payload/testid/nhãn nhìn thấy/id #toan-van
 * (CSS in), mẫu 3 một xanh #003087, tiếng Việt có dấu,
 * đích chạm 44px không đổi. Không đụng HO71/globals.css/
 * src/lib.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca)
 * BLOCKED — không có trong VM; test chỉ khóa cấu trúc
 * ARIA/tên truy cập/focus, không chứng minh trải nghiệm
 * đọc màn hình.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const toanVan = read('src/components/ToanVanHoSo.tsx');
const manageBrowse = read('src/components/ManageBrowse.tsx');

describe('MRQC r21 S3 a11y — toàn văn: landmark gắn tiêu đề, đích hash nhận focus', () => {
  it('section aria-labelledby h2 kèm tên văn bản, không aria-label lệch tiêu đề', () => {
    expect(toanVan).toContain('aria-labelledby="toan-van-heading"');
    expect(toanVan).toContain('<h2 id="toan-van-heading"');
    expect(toanVan).not.toContain('aria-label="Toàn văn văn bản hồ sơ"');
    // Tiêu đề mắt thấy giữ nguyên, kèm blmc khi có.
    expect(toanVan).toContain("Toàn văn hồ sơ{data?.meta.blmc ? `: ${data.meta.blmc}` : ''}");
  });

  it('đích #toan-van focusable bằng chương trình (tabIndex -1), giữ id cho CSS in', () => {
    expect(toanVan).toContain('id="toan-van"');
    expect(toanVan).toContain('tabIndex={-1}');
  });

  it('nút In: tên truy cập chứa nguyên văn nhãn nhìn thấy + tên văn bản', () => {
    expect(toanVan).toContain(
      "aria-label={`In hồ sơ — toàn văn${data?.meta.blmc ? ` ${data.meta.blmc}` : ''}`}",
    );
    expect(toanVan).not.toContain('aria-label="In toàn văn hồ sơ"');
    expect(toanVan).toContain('min-h-[44px]');
    expect(toanVan).toContain('print:hidden');
  });

  it('meta trống: gạch cho mắt, "Không có dữ liệu" cho trình đọc (như ManageBrowse)', () => {
    expect(toanVan).toContain('<span className="sr-only">Không có dữ liệu</span>');
    expect(toanVan).not.toContain("|| '—'}");
    // Tiền đề mẫu anh em.
    expect(manageBrowse).toContain('<span className="sr-only">Không có dữ liệu</span>');
  });

  it('vùng nội dung cuộn ngang tới được bằng bàn phím và có tên vùng', () => {
    expect(toanVan).toContain('role="region"');
    expect(toanVan).toContain('aria-label="Nội dung toàn văn hồ sơ"');
    expect(toanVan).toContain('tabIndex={0}');
    expect(toanVan).toContain('overflow-x-auto');
    expect(toanVan).toContain('focus-visible:outline-[#003087]');
  });

  it('văn bản rỗng thông báo role="status" khi tải xong', () => {
    expect(toanVan).toContain('<p className="text-sm text-slate-600" role="status">');
  });
});

describe('MRQC r21 S3 a11y — chi tiết Xem: tiêu đề/link nêu dòng, phân trang không mồ côi', () => {
  it('h2 chi tiết kèm dòng đã chọn, không trơ "Chi tiết"', () => {
    expect(manageBrowse).toContain(
      "Chi tiết{columns[0] ? `: ${cellText(selected, columns[0])}` : ''}",
    );
    expect(manageBrowse).not.toContain(
      '<h2 className="text-lg font-semibold text-slate-900">Chi tiết</h2>',
    );
    // Tên vùng chi tiết cũ giữ nguyên (khóa r4).
    expect(manageBrowse).toContain('aria-label={`Chi tiết dòng đã chọn trong ${caption}`}');
  });

  it('link chi tiết: tên truy cập chứa nguyên văn nhãn + dòng đích', () => {
    expect(manageBrowse).toContain(
      "aria-label={`${detailLink.label}${columns[0] ? `: ${cellText(selected, columns[0])}` : ''}`}",
    );
    expect(manageBrowse).toContain('{detailLink.label}');
    expect(manageBrowse).toContain('min-h-[44px]');
  });

  it('đổi trang đóng chi tiết của dòng không còn trên trang (Đóng không trả focus về nút đã tháo)', () => {
    expect(manageBrowse).toContain('if (page > 1) { setPage(page - 1); setSelected(null); }');
    expect(manageBrowse).toContain('if (page < totalPages) { setPage(page + 1); setSelected(null); }');
  });

  it('regression: Đóng vẫn trả focus về nút Xem, aria-pressed/controls giữ nguyên', () => {
    expect(manageBrowse).toContain('detailTriggerRef.current?.focus()');
    expect(manageBrowse).toContain('aria-pressed={selected === row}');
    expect(manageBrowse).toContain('aria-controls={selected === row ? detailId : undefined}');
  });
});
