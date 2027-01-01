import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 33 — S3 tiếp cận (a11y), nền 77198eeac, phạm vi duy
 * nhất src/components/ManageBrowse.tsx (khung duyệt chỉ-đọc dùng
 * chung nhiều trang; chưa được sửa a11y vòng 25–32, các vòng đó
 * chỉ ghi residual về nút Thử lại của ErrorState).
 *
 * Khuyết thật còn sót thuộc họ focus/vùng sống/tên truy cập:
 * (1) fetchRows xóa lỗi + bật loading ngay khi bắt đầu nên khối
 * ErrorState kèm nút Thử lại đang focus bị tháo khỏi DOM — focus
 * rơi về body suốt lúc thử lại, thành công cũng không ai đưa
 * focus tới kết quả; (2) nút Thử lại của ErrorState dùng chung
 * (@his-next/ui-web) chỉ tên "Thử lại" trơ, không ngữ cảnh bảng
 * nào (trang có nhiều ManageBrowse thì các nút giống hệt nhau),
 * không aria-disabled/aria-busy nên bấm đúp gửi trùng; (3) dòng
 * đếm role="status" chỉ mount ở nhánh thành công — vùng sống
 * chèn kèm nội dung sẵn nên trình đọc màn hình có thể không
 * thông báo kết quả tải/thử lại.
 *
 * Sửa tối thiểu trong ManageBrowse: không xóa lỗi lúc bắt đầu
 * (khối lỗi + nút Thử lại còn mounted suốt lúc thử lại, chỉ xóa
 * khi thành công), khối lỗi tự vẽ như PatientSearch vòng 26 —
 * chữ lỗi trong span role="alert", nút Thử lại có ref, tên truy
 * cập kèm caption bảng, aria-disabled/aria-busy khi đang tải và
 * handler chặn gửi trùng; thử lại thành công mà focus vẫn ở nút
 * Thử lại thì chuyển tới dòng đếm (tabIndex -1). Dòng đếm luôn
 * mounted (sr-only khi chưa có kết quả hiện được) để chữ đổi
 * trong vùng sống đã hiện diện mới được thông báo, gồm trạng
 * thái đang thử lại/tải lại. Không đổi apiPath/param/điều kiện
 * thử lại (requestedParams), phân trang, chi tiết dòng, ô trống
 * "—" sr-only sẵn có; không disabled thật; tiếng Việt có dấu.
 *
 * Residual trung thực: LoadingState chung vẫn chèn kèm nội dung
 * ở lần tải đầu (thuộc @his-next/ui-web, ngoài phạm vi) — dòng
 * đếm luôn mounted đỡ phần thông báo các lần tải sau. Trình đọc
 * màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong VM — không
 * nhận đã kiểm bằng screen reader, không giả PASS; test chỉ
 * khóa cấu trúc ARIA/focus trong mã nguồn.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const browse = read('src/components/ManageBrowse.tsx');

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';

describe('MRQC r33 S3 a11y — ManageBrowse thử lại giữ focus, vùng sống mounted sẵn', () => {
  it('không xóa lỗi lúc bắt đầu tải: khối lỗi + nút Thử lại còn mounted suốt lúc thử lại', () => {
    const start = browse.indexOf('const fetchRows = useCallback(');
    const end = browse.indexOf('useEffect(() => {', start);
    const fetchRows = browse.slice(start, end);
    expect(fetchRows).toContain('setLoading(true);');
    // Chỉ xóa lỗi khi tải thành công, không xóa ở đầu hàm.
    expect(fetchRows.indexOf('setError(null);')).toBeGreaterThan(
      fetchRows.indexOf('setRows(dataRows);'),
    );
    expect(fetchRows).not.toContain('setError(null);\n      setSelected(null);');
    // Nhánh lỗi xét trước nhánh loading để khối lỗi không bị thay
    // bằng LoadingState trong lúc thử lại.
    expect(browse.indexOf('{error ? (')).toBeLessThan(browse.indexOf(') : loading ? ('));
    expect(browse).not.toContain('<ErrorState');
  });

  it('nút Thử lại: tên truy cập kèm caption, aria-disabled/busy, chặn gửi trùng, 44px', () => {
    expect(browse).toContain('const loadRetryRef = useRef<HTMLButtonElement | null>(null);');
    expect(browse).toContain('<span role="alert" className="min-w-0 break-words [overflow-wrap:anywhere]">');
    expect(browse).toContain('ref={loadRetryRef}');
    expect(browse).toContain('aria-label={`Thử lại tải ${caption}`}');
    expect(browse).toContain('aria-disabled={loading || undefined}');
    expect(browse).toContain('aria-busy={loading || undefined}');
    expect(browse).toContain(
      'onClick={() => { if (!loading) void fetchRows(requestedParams ?? params); }}',
    );
    expect(browse).toContain(`min-h-[44px] min-w-[44px]`);
    expect(browse).toContain(FOCUS);
    expect(browse).not.toMatch(/(?<!aria-)disabled=\{/);
  });

  it('thử lại thành công: focus ở nút Thử lại thì chuyển tới dòng đếm, không rơi về body', () => {
    expect(browse).toContain('const resultCountRef = useRef<HTMLParagraphElement | null>(null);');
    expect(browse).toContain('if (document.activeElement === loadRetryRef.current)');
    expect(browse).toContain('requestAnimationFrame(() => resultCountRef.current?.focus());');
    expect(browse).toContain('ref={resultCountRef}');
    expect(browse).toContain('tabIndex={-1}');
  });

  it('dòng đếm role=status luôn mounted, sr-only khi chưa có kết quả hiện được', () => {
    expect(browse).toContain('role="status"');
    expect(browse).toContain('data-testid="manage-browse-count"');
    expect(browse).toContain("error || (loading && rows === null)\n              ? 'sr-only'");
    // Đang thử lại/tải lại cũng đổi chữ trong vùng sống đã mounted.
    expect(browse).toContain('Đang thử lại tải ${caption}…');
    expect(browse).toContain('— đang tải lại…');
    // Dòng đếm nằm ngoài nhánh loading/error/thành công (trước nó).
    expect(browse.indexOf('data-testid="manage-browse-count"')).toBeLessThan(
      browse.indexOf('{error ? ('),
    );
  });

  it('giữ nguyên nghiệp vụ: điều kiện thử lại, đếm, ô trống sr-only, phân trang', () => {
    expect(browse).toContain('void fetchRows(requestedParams ?? params)');
    expect(browse).not.toContain('void fetchRows(params); }}');
    expect(browse).toContain('<span className="sr-only">Không có dữ liệu</span>');
    expect(browse).toContain('<span aria-hidden="true">—</span>');
    expect(browse).toContain('aria-label={`Phân trang ${caption}`}');
    expect(browse).toContain('emptyDescription={emptyDescription}');
  });
});
