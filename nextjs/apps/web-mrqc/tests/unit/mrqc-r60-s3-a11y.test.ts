import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 60 — S3 tiếp cận (a11y), nền 10e48d37b, phạm vi duy
 * nhất DonXinClient + ToanVanHoSo + test này; không merge/push,
 * không HO71/Shell.tsx, không secret dạng thật, tiếng Việt đủ
 * dấu, mẫu 3. Ma trận 47/47, review 60/100.
 *
 * Khiếm khuyết thật còn sót (rà Label-in-Name khi bận/khóa, focus
 * khi thử lại/đóng/mở, vùng status/alert luôn mounted,
 * aria-describedby cho lỗi/lý do khóa — phần đúng khóa hồi quy):
 * (1) DonXinClient: hai nút Thử lại (danh sách đơn xin + chi tiết
 *     hạng mục) đang được focus suốt lúc thử lại vẫn hiện chữ
 *     "Thử lại" và tên truy cập tĩnh "Thử lại …" kèm aria-disabled
 *     — nhìn như còn bấm được, tên không nói đang bận (chỉ
 *     aria-busy cho trình đọc, mờ opacity cho mắt). Vòng 53 đã sửa
 *     cùng khuyết ở PatientSearch/StaffByDuty/SysConfigClient và
 *     loại trừ DonXinClient khỏi phạm vi vòng đó. Sửa cùng mẫu:
 *     khi bận chữ hiện "Đang xử lý…" và aria-label bắt đầu đúng
 *     chữ đó + ngữ cảnh thử lại (Label-in-Name 2.5.3); rảnh giữ
 *     nguyên chữ/tên cũ. Nút vẫn mounted + focus được
 *     (aria-disabled, không disabled gốc) nên focus không rơi về
 *     body; thành công vẫn chuyển focus tới dòng đếm/summary.
 * (2) DonXinClient: nút Phê duyệt khóa bằng aria-disabled khi chưa
 *     chọn đơn/đang phê duyệt, aria-describedby trỏ tới gợi ý tĩnh
 *     chỉ nói luồng phê duyệt, không nói lý do khóa — Tab tới nút
 *     nghe tên + trạng thái mờ, bấm không phản hồi, không biết
 *     phải chọn đơn trước hay chờ phê duyệt xong (mẫu gợi ý lý do
 *     khóa của nút In ToanVanHoSo vòng 59). Sửa: chữ gợi ý theo
 *     đúng trạng thái (đang phê duyệt/chưa chọn đơn nào), vẫn kèm
 *     câu luồng gốc; describedby và chữ nhìn thấy khác giữ nguyên.
 * (3) ToanVanHoSo: focus đang ở vùng nội dung toàn văn (tabIndex 0)
 *     rồi tải lại/đổi tham số — nhánh loading tháo vùng nội dung
 *     khỏi DOM ngay khi bắt đầu tải, focus rơi về body suốt thời
 *     gian chờ, chỉ được chuyển tới section/khối lỗi sau khi fetch
 *     xong (vòng 28); tải chậm thì người dùng bàn phím mất vị trí
 *     và Tab lại từ đầu trang. Sửa: ngay khi bắt đầu tải mà focus
 *     ở vùng nội dung thì chuyển focus tới section (tên từ h2);
 *     thành công/lỗi vẫn chuyển như vòng 28, focus ở nút Thử lại
 *     trong khối lỗi không bị đụng (khối lỗi còn mounted).
 *
 * Đã rà, đúng sẵn, không sửa: vùng status/alert DonXinClient (lỗi
 * tải, lỗi phê duyệt, thông báo, dòng đếm, chi tiết hạng mục) và
 * status văn bản rỗng/đang tải lại ToanVanHoSo luôn mounted trống
 * sr-only; nút lọc trạng thái Label-in-Name + aria-pressed (vòng
 * 59); nút In khóa có lý do describedby (vòng 59); summary danh
 * mục hạng mục là disclosure gốc, focus giữ tại summary khi
 * đóng/mở; thử lại DonXin thành công chuyển focus khỏi nút sắp
 * tháo (vòng 26).
 *
 * Assertion cũ parent cần cập nhật khi merge:
 * - mrqc-r12-s3-a11y + mrqc-r26-s3-a11y + mrqc-r42-s3-a11y khóa
 *   nguyên văn 'aria-label="Thử lại tải danh sách đơn xin"' (r26
 *   kèm ' aria-disabled={loading || undefined} aria-busy=…') và
 *   r42 khóa 'aria-label="Thử lại tải chi tiết hạng mục kiểm
 *   soát"' — nay aria-label điều kiện theo loading/itemDetailsLoading,
 *   nhánh rảnh giữ nguyên chữ đó. mrqc-r4-s3-a11y khóa tên trong
 *   danh sách tên nút Thử lại của DonXinClient — kiểm lại khi merge.
 * - Test nào khóa nguyên văn câu gợi ý phê duyệt tĩnh
 *   'Phê duyệt qua hệ thống trung tâm trước rồi cập nhật trạng
 *   thái cục bộ, đúng luồng gốc.' đứng một mình trong span gợi ý
 *   — nay câu đó vẫn còn, đứng sau câu lý do khóa khi bị khóa.
 *
 * Đo regression họ liên quan (mọi mrqc-r*-s3-a11y + mọi test nhắc
 * DonXinClient/ToanVanHoSo): nền 10e48d37b (git archive ra thư
 * mục tạm, không stash, 124 file) 834 test/109 FAIL -> sau sửa
 * kèm file này (125 file) 845 test/112 FAIL; 3 FAIL mới đều là
 * assertion cũ ở trên (mrqc-r26-s3-a11y 1 test "đơn xin: cả tải
 * chính và chi tiết hạng mục…", mrqc-r42-s3-a11y 2 test vùng sống
 * DonXinClient), không FAIL mới nào khác, không FAIL nền nào tự
 * hết; file này 11/11 xanh (5 test khóa khiếm khuyết đỏ trước khi
 * sửa, 6 test khóa hồi quy xanh cả trước/sau).
 *
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong VM
 * — residual, không khẳng định đã kiểm bằng screen reader, không
 * giả PASS; test chỉ khóa cấu trúc ARIA/tên truy cập/focus trong
 * mã nguồn. ErrorState/LoadingState dùng chung (role alert/status
 * mount kèm trạng thái, nút Thử lại chung không có tên ngữ cảnh
 * hay trạng thái bận) nằm ngoài phạm vi file được sửa — residual
 * ghi nhận, không sửa tại đây.
 */

const root = join(__dirname, '..', '..');
const donXin = readFileSync(join(root, 'src/components/DonXinClient.tsx'), 'utf8');
const toanVan = readFileSync(join(root, 'src/components/ToanVanHoSo.tsx'), 'utf8');

describe('MRQC r60 S3 a11y — DonXinClient nút Thử lại Label-in-Name khi bận', () => {
  it('nút Thử lại danh sách: đang tải hiện "Đang xử lý…" và tên truy cập bắt đầu đúng chữ đó', () => {
    expect(donXin).toContain(
      "aria-label={loading ? 'Đang xử lý… thử lại tải danh sách đơn xin' : 'Thử lại tải danh sách đơn xin'}",
    );
    expect(donXin).not.toContain('aria-label="Thử lại tải danh sách đơn xin"');
  });

  it('nút Thử lại chi tiết hạng mục: đang tải hiện "Đang xử lý…" và tên truy cập bắt đầu đúng chữ đó', () => {
    expect(donXin).toContain(
      "aria-label={itemDetailsLoading ? 'Đang xử lý… thử lại tải chi tiết hạng mục kiểm soát' : 'Thử lại tải chi tiết hạng mục kiểm soát'}",
    );
    expect(donXin).not.toContain('aria-label="Thử lại tải chi tiết hạng mục kiểm soát"');
  });

  it('chữ hiện của cả hai nút Thử lại đổi theo trạng thái bận, không còn "Thử lại" tĩnh', () => {
    expect(donXin).toContain("{loading ? 'Đang xử lý…' : 'Thử lại'}</button>");
    expect(donXin).toContain("{itemDetailsLoading ? 'Đang xử lý…' : 'Thử lại'}");
  });

  it('hai nút vẫn aria-disabled/aria-busy, không disabled gốc, focus chuyển khi thử lại thành công', () => {
    expect(donXin).toContain('aria-disabled={loading || undefined} aria-busy={loading || undefined}');
    expect(donXin).toContain('aria-disabled={itemDetailsLoading || undefined}');
    expect(donXin).not.toMatch(/(?<!aria-)disabled=\{/);
    expect(donXin).toContain('if (document.activeElement === loadRetryRef.current)');
    expect(donXin).toContain('requestAnimationFrame(() => resultCountRef.current?.focus())');
    expect(donXin).toContain('if (document.activeElement === itemDetailsRetryRef.current)');
  });
});

describe('MRQC r60 S3 a11y — DonXinClient nút Phê duyệt khóa có lý do qua aria-describedby', () => {
  it('gợi ý nói lý do khóa theo đúng trạng thái, vẫn kèm câu luồng gốc', () => {
    expect(donXin).toContain('Chưa phê duyệt được vì đang phê duyệt các đơn đã chọn; vui lòng chờ kết quả.');
    expect(donXin).toContain('Chưa phê duyệt được vì chưa chọn đơn nào; hãy tích chọn ít nhất một đơn chưa phê duyệt trong bảng.');
    expect(donXin).toContain(
      'Phê duyệt qua hệ thống trung tâm trước rồi cập nhật trạng thái cục bộ, đúng luồng gốc.',
    );
  });

  it('nút Phê duyệt vẫn trỏ aria-describedby tới gợi ý, khóa aria-disabled/aria-busy, tên Label-in-Name khi bận', () => {
    expect(donXin).toContain('aria-describedby="mrqc-don-xin-approve-hint"');
    expect(donXin).toContain('id="mrqc-don-xin-approve-hint"');
    expect(donXin).toContain('aria-disabled={approving || checked.size === 0 || undefined}');
    expect(donXin).toContain(
      "aria-label={approving ? 'Đang xử lý… phê duyệt đơn đã chọn' : `Phê duyệt đơn đã chọn (${checked.size})`}",
    );
  });
});

describe('MRQC r60 S3 a11y — ToanVanHoSo focus không rơi về body khi tải lại', () => {
  it('focus ở vùng nội dung thì chuyển tới section ngay khi bắt đầu tải', () => {
    expect(toanVan).toContain(
      "if (focusAtLoadStart === 'content') requestAnimationFrame(() => sectionRef.current?.focus());",
    );
  });

  it('chuyển focus sau khi xong của vòng 28 giữ nguyên (thành công tới section, lỗi tới khối lỗi)', () => {
    expect(toanVan).toContain('if (focusAtLoadStart) requestAnimationFrame(() => sectionRef.current?.focus());');
    expect(toanVan).toContain(
      "if (focusAtLoadStart === 'content') requestAnimationFrame(() => errorRef.current?.focus());",
    );
  });

  it('nút In khóa có lý do describedby và vùng status luôn mounted giữ nguyên (vòng 47/59)', () => {
    expect(toanVan).toContain(
      "aria-describedby={printUnavailable ? 'mrqc-toan-van-print-hint' : undefined}",
    );
    expect(toanVan).toContain('role="status"');
    expect(toanVan).toContain('Văn bản hồ sơ này không có nội dung hiển thị được.');
  });
});

describe('MRQC r60 S3 a11y — hồi quy vùng sống luôn mounted DonXinClient', () => {
  it('lỗi tải/lỗi phê duyệt/thông báo/dòng đếm vẫn role alert/status luôn mounted', () => {
    expect(donXin).toContain('<span role="alert" className="min-w-0 break-words [overflow-wrap:anywhere]">');
    expect(donXin).toContain("className={error ? 'mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'} role=\"alert\"");
    expect(donXin).toContain('ref={messageRef} tabIndex={-1}');
    expect(donXin).toContain('ref={resultCountRef} tabIndex={-1}');
  });

  it('nút lọc trạng thái Label-in-Name + aria-pressed giữ nguyên (vòng 59)', () => {
    expect(donXin).toContain('aria-label={`${s.label} — lọc đơn xin theo trạng thái phê duyệt`}');
    expect(donXin).toContain('aria-pressed={status === s.value}');
  });
});
