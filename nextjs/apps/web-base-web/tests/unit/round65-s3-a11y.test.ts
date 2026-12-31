import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 65 slice S3 web-base-web — a11y BaseCrudClient +
 * ClientsDataPanel, đóng residual vòng 64: vòng 64 ép viền
 * tiêu điểm của lớp nút/ô nhập/ô tích dùng chung về Highlight
 * hệ thống ở forced-colors, nhưng các vùng nhận tiêu điểm còn
 * lại trong hai component vẫn chỉ có viền tác giả #003087.
 *
 * Khuyết thật rà được:
 * 1. BaseCrudClient: vùng bảng cuộn ngang (tabIndex 0), hộp
 *    thông báo role="status" và hộp rỗng cây loại nhận tiêu
 *    điểm chương trình (tabIndex -1), tiêu đề panel chọn liên
 *    hệ (tabIndex -1) và vùng danh sách chọn cuộn dọc
 *    (tabIndex 0) chưa có Highlight ở forced-colors.
 * 2. Lớp lỗi trường inputErrorCls ghi đè viền focus-visible
 *    thành đỏ red-700 nhưng không ghi đè lại ở forced-colors,
 *    nên viền Highlight của lớp ô nhập dùng chung có thể bị
 *    lớp lỗi thắng theo thứ tự CSS sinh ra.
 * 3. ClientsDataPanel: hộp lỗi role="alert" nhận tiêu điểm
 *    chương trình, vùng bảng cơ sở cuộn ngang (tabIndex 0) và
 *    summary mở loại từ điển (điều khiển gốc, viền inset +
 *    ring box-shadow bị ép mất ở forced-colors) chưa có
 *    Highlight ở forced-colors.
 *
 * Nay mọi dòng khai viền focus-visible màu tác giả trong hai
 * component đều kèm Highlight hệ thống ở forced-colors; giao
 * diện thường giữ nguyên. Tên truy cập vẫn khớp chữ hiện
 * (WCAG 2.5.3), đích chạm summary/nút/ô nhập giữ ≥44px,
 * role="alert"/"status" chỉ bọc câu chữ, nút hành động nằm
 * ngoài vùng live. Guard quét tĩnh, không thay kiểm chứng
 * trình đọc màn hình thật (BLOCKED trong VM: không có
 * NVDA/VoiceOver/Orca) hay web-checker live của controller.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const crud = read('src/components/BaseCrudClient.tsx');
const clients = read('src/components/ClientsDataPanel.tsx');

/** Mọi dòng khai viền focus-visible màu tác giả phải kèm Highlight. */
function focusOutlineLinesWithoutHighlight(src: string): string[] {
  return src
    .split('\n')
    .filter(
      (line) =>
        /focus-visible:outline-(?:\[#003087\]|red-700)/.test(line) &&
        !line.includes('forced-colors:') &&
        !line.includes('forced-colors:!'),
    )
    .map((line) => line.trim().slice(0, 120));
}

describe('vòng 65 S3 — vùng nhận tiêu điểm còn sót có Highlight ở forced-colors', () => {
  it('BaseCrudClient: không dòng viền focus-visible nào thiếu Highlight', () => {
    expect(focusOutlineLinesWithoutHighlight(crud)).toEqual([]);
    // 6 của vòng 64 + vùng bảng, hộp thông báo, hộp rỗng cây
    // loại, tiêu đề panel liên hệ, vùng danh sách chọn.
    expect(count(crud, 'focus-visible:forced-colors:outline-[Highlight]')).toBe(11);
  });

  it('BaseCrudClient: vùng cuộn và vùng nhận tiêu điểm chương trình giữ tabIndex/aria', () => {
    expect(crud).toContain('role="region" aria-label={`Bảng dữ liệu: ${config.title}`} tabIndex={0}');
    expect(crud).toContain('<p ref={noticeRef} tabIndex={-1} role="status"');
    expect(crud).toContain('<p ref={treeEmptyRef} tabIndex={-1} role="status"');
    expect(crud).toContain('<h3 ref={checkHeadingRef} tabIndex={-1}');
    expect(crud).toContain('cuộn để xem thêm mục`} tabIndex={0}');
  });

  it('lớp lỗi trường ghi đè viền đỏ bằng Highlight ở forced-colors, thường vẫn đỏ', () => {
    expect(crud).toContain(
      "' border-red-700 focus:border-red-700 focus:ring-red-700 focus-visible:outline-red-700 focus-visible:forced-colors:!outline-[Highlight]';",
    );
  });

  it('ClientsDataPanel: không dòng viền focus-visible nào thiếu Highlight', () => {
    expect(focusOutlineLinesWithoutHighlight(clients)).toEqual([]);
    // 3 của vòng 64 + hộp lỗi, vùng bảng cơ sở, summary loại từ điển.
    expect(count(clients, 'focus-visible:forced-colors:outline-[Highlight]')).toBe(6);
  });

  it('ClientsDataPanel: hộp lỗi/vùng bảng/summary giữ vai trò, tên và đích chạm 44px', () => {
    expect(clients).toContain('<p ref={errorRef} tabIndex={-1} role="alert"');
    expect(clients).toContain('role="region"');
    expect(clients).toContain('aria-label="Bảng cơ sở cấp cao nhất"');
    expect(clients).toContain('tabIndex={0}');
    // Summary không aria-label ghi đè: tên truy cập lấy từ chữ
    // hiện (mã loại + số mục), khớp WCAG 2.5.3; viền inset âm
    // vòng 49 giữ nguyên để không bị li overflow-hidden cắt.
    expect(clients).toContain(
      '<summary className="flex min-h-[44px] w-full min-w-0 max-w-none cursor-pointer',
    );
    expect(clients).toContain('focus-visible:!outline-offset-[-2px]');
    expect(clients).toContain('focus-visible:ring-inset');
    expect(clients).not.toMatch(/<summary[^>]*aria-label/);
  });
});

describe('vòng 65 S3 — role alert/status không bọc nút, tên khớp chữ hiện', () => {
  it('BaseCrudClient: alert chỉ bọc câu lỗi, nút tải lại nằm ngoài vùng live', () => {
    expect(crud).toContain(
      '<span role="alert" className="min-w-0 flex-1 basis-64 break-words [overflow-wrap:anywhere]">{error}</span>',
    );
    expect(crud).not.toMatch(/role="(?:alert|status)"[^>]*>\s*<button/);
    expect(crud).toContain("aria-label={loading ? `Đang tải lại… — ${config.title}` : `Tải lại danh sách ${config.title}`}");
    expect(crud).toContain("{loading ? 'Đang tải lại…' : 'Tải lại danh sách'}");
  });

  it('ClientsDataPanel: hộp lỗi chỉ chứa câu lỗi, nút tải lại/xóa ngoài vùng live', () => {
    expect(clients).not.toMatch(/role="(?:alert|status)"[^>]*>\s*<button/);
    expect(clients).toContain("{loading ? 'Đang tải…' : 'Tải lại'}");
    expect(clients).toContain('aria-label="Xóa từ khóa tìm từ điển dùng chung"');
    expect(count(clients, 'min-h-[44px] min-w-[44px]')).toBeGreaterThanOrEqual(2);
  });

  it('không tệp nào chứa chữ Hán và chú thích tiếng Việt có dấu của vòng này', () => {
    for (const src of [crud, clients]) {
      expect(src).not.toMatch(/[぀-ヿ㐀-鿿]/);
      expect(src).toContain('Vòng 65 S3 a11y');
    }
  });
});
