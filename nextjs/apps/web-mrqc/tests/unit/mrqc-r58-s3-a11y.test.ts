import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 58 — S3 tiếp cận (a11y), nền V2.2 352f9272b, phạm vi
 * duy nhất UserSelectorClient (src/app/nguoi-dung/chon) + test
 * này; không chạm NoticeTabs/UnreadNoticeBadge/OrgSwitchList/
 * UsersClient (trọng tâm vòng 56–57), globals.css, text bảng
 * TinNhan/BllxTree, session/typed/docs, HO71. Không đổi
 * endpoint/payload/điều kiện xác nhận/logic chọn, chữ nhìn thấy
 * giữ nguyên (chỉ thêm chữ sr-only khi trước đây im lặng),
 * tiếng Việt đủ dấu, mẫu 3.
 *
 * Khiếm khuyết thật còn sót (đã rà vùng sống luôn mounted,
 * Label-in-Name khi bận, focus khi thử lại/bỏ chọn/xác nhận
 * sai, aria-busy/status, fallback tên rỗng — phần đúng khóa hồi
 * quy bên dưới; lỗi tải/xác nhận/sao chép đã luôn mounted ở
 * vòng 43, tên/mã nút người dùng đã được chuẩn hóa cắt khoảng
 * trắng ở lib nên không ghép giá trị rỗng):
 * (1) Xác nhận THÀNH CÔNG im lặng: khối kết quả
 *     (data-testid="selector-result") chỉ mount kèm nội dung
 *     sau khi bấm "Xác nhận lựa chọn", không vùng sống nào
 *     thông báo, focus vẫn ở nút Xác nhận — trình đọc màn
 *     hình không biết kết quả đã xuất hiện ở dưới nút, phải
 *     tự rà xuống tìm ô kết quả/nút Sao chép (WCAG 4.1.3).
 *     Lỗi xác nhận đã có role="alert" luôn mounted + chuyển
 *     focus về ô sai (vòng 43), chỉ nhánh thành công còn sót.
 *     Sửa: vùng role="status" sr-only LUÔN mounted ngoài khối
 *     kết quả, trống khi chưa có kết quả; thành công điền chữ
 *     tiếng Việt có dấu kèm số người đã chọn và vị trí kết
 *     quả. Xác nhận lại cùng lựa chọn cho chữ giống hệt lần
 *     trước nên vùng sống không thông báo lại — kèm số thứ tự
 *     lần xác nhận (chỉ sr-only, chữ nhìn thấy không đổi) để
 *     mỗi lần bấm thành công đều có phản hồi nghe được; đổi
 *     lựa chọn/tải lại xóa kết quả nên chữ cũng xóa theo.
 * (2) Sao chép lặp im lặng: "Đã sao chép." và lỗi sao chép
 *     nằm trong vùng sống luôn mounted trong khối kết quả
 *     (vòng 22/43), nhưng bấm "Sao chép kết quả" lần hai khi
 *     chữ chưa đổi (copied/copyError giữ nguyên true) thì nội
 *     dung vùng sống không đổi nên trình đọc không thông báo
 *     lại — người dùng không biết lần sao chép này có thành
 *     công không. Xóa trạng thái sao chép ngay lúc bắt đầu
 *     sao chép để chữ rỗng rồi điền lại, thông báo lại được;
 *     nút vẫn mounted/focus được nên focus không rơi về body.
 *
 * Assertion cũ parent cần cập nhật khi merge: không có — chữ
 * nhìn thấy, endpoint, điều kiện xác nhận và các vùng sống cũ
 * giữ nguyên; chỉ thêm vùng status sr-only và xóa trạng thái
 * sao chép lúc bắt đầu sao chép.
 *
 * Đo regression họ liên quan (mọi mrqc-r*-s3-a11y + mọi test
 * nhắc UserSelectorClient, 76 file): nền 531 test/93 FAIL ->
 * sau sửa kèm file này 538 test/93 FAIL, tập FAIL giống hệt
 * nền, không FAIL mới, không FAIL nền nào tự hết; file này
 * 7/7 xanh (3 test khóa khiếm khuyết đỏ trước khi sửa).
 *
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — residual, không khẳng định đã kiểm bằng screen reader,
 * không giả PASS; test chỉ khóa cấu trúc ARIA/trạng thái trong
 * mã. Residual thêm: dòng đếm aria-live="polite" vẫn thông
 * báo mỗi lần tích/bỏ tích và khi tải xong (phản hồi chọn
 * người, giữ nguyên có chủ đích); khối kết quả vẫn mount muộn
 * cho mắt nhưng đã có vùng status luôn mounted thông báo thay.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const selector = read('src/app/nguoi-dung/chon/UserSelectorClient.tsx');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('MRQC r58 S3 a11y — UserSelectorClient xác nhận thành công có thông báo', () => {
  it('vùng status sr-only luôn mounted ngoài khối kết quả, trống khi chưa có kết quả', () => {
    expect(selector).toContain('<p className="sr-only" role="status" data-testid="selector-result-status">');
    // Vùng status đứng trước khối kết quả mount muộn, không nằm trong nó.
    expect(selector.indexOf('data-testid="selector-result-status"')).toBeLessThan(
      selector.indexOf('data-testid="selector-result"'),
    );
    expect(selector).toContain(
      "{result !== null ? `Đã tạo kết quả lựa chọn cho ${selected.length} người dùng (lần xác nhận thứ ${resultSeq}). Kết quả nằm dưới nút Xác nhận lựa chọn, kèm nút Sao chép kết quả.` : ''}",
    );
  });

  it('mỗi lần xác nhận thành công tăng số thứ tự để chữ status đổi và thông báo lại, xác nhận sai không tăng', () => {
    expect(selector).toContain('const [resultSeq, setResultSeq] = useState(0);');
    expect(selector).toContain('if (err) setResult(null);');
    expect(selector).toContain('setResult(selectorResultText(flat, checked, callbackType));');
    expect(selector).toContain('setResultSeq((n) => n + 1);');
    // Đổi lựa chọn/tải lại xóa kết quả nên chữ status xóa theo.
    expect(selector).toContain('const toggle = (node: SelectorNode, next: boolean) => {\n    setResult(null);');
  });

  it('hồi quy: khối kết quả, nhãn ô kết quả và nút Sao chép giữ nguyên chữ nhìn thấy', () => {
    expect(selector).toContain('<div className="mt-4 min-w-0 max-w-full" data-testid="selector-result">');
    expect(selector).toContain('Kết quả lựa chọn ({callbackType === \'json\' ? \'dạng JSON\' : \'mã người dùng\'})');
    expect(selector).toContain('Sao chép kết quả');
    expect(selector).toContain('Xác nhận lựa chọn');
    expect(CJK.test(selector)).toBe(false);
  });
});

describe('MRQC r58 S3 a11y — UserSelectorClient sao chép lặp vẫn thông báo lại', () => {
  it('xóa trạng thái sao chép ngay lúc bắt đầu sao chép, trước khi chờ clipboard', () => {
    expect(selector).toContain(
      'const copyResult = async () => {\n    if (result === null) return;',
    );
    const copyStart = selector.indexOf('const copyResult = async () => {');
    const clearAt = selector.indexOf('setCopied(false);\n    setCopyError(false);', copyStart);
    const clipboardAt = selector.indexOf('await navigator.clipboard.writeText(result);');
    expect(clearAt).toBeGreaterThan(copyStart);
    expect(clearAt).toBeLessThan(clipboardAt);
  });

  it('hồi quy: vùng sống sao chép thành công/lỗi trong khối kết quả giữ nguyên', () => {
    expect(selector).toContain('<span className="text-sm text-slate-700" aria-live="polite">');
    expect(selector).toContain("{copied ? 'Đã sao chép.' : ''}");
    expect(selector).toContain(
      "{copyError ? 'Không sao chép được tự động — hãy chọn nội dung kết quả ở trên và sao chép thủ công.' : ''}",
    );
    expect(selector).toContain('setCopied(true);');
    expect(selector).toContain('setCopyError(true);');
  });
});

describe('MRQC r58 S3 a11y — UserSelectorClient hồi quy vùng sống/focus cũ', () => {
  it('dòng đếm aria-live, lỗi xác nhận alert luôn mounted và Label-in-Name khi bận giữ nguyên', () => {
    expect(selector).toContain('id="user-selector-count"');
    expect(selector).toContain('aria-live="polite" data-testid="selector-count"');
    expect(selector).toContain(
      "<p className={acceptError ? 'min-w-0 break-words [overflow-wrap:anywhere] text-sm font-medium text-red-800' : 'sr-only'} role=\"alert\">",
    );
    expect(selector).toContain(
      "aria-label={loading ? 'Xác nhận lựa chọn (đang tải cây người dùng)' : undefined}",
    );
    expect(selector).toContain('aria-describedby="user-selector-count"');
  });

  it('bỏ chọn trả focus, xác nhận sai về ô sai, tên nút người dùng có fallback giữ nguyên', () => {
    expect(selector).toContain('if (remaining > 0) selectedHeadingRef.current?.focus();');
    expect(selector).toContain('else acceptButtonRef.current?.focus();');
    expect(selector).toContain(
      "aria-label={`Chọn người dùng ${node.text?.trim() ? node.text : 'Chưa có tên'}${node.code ? ` (${node.code})` : ''}`}",
    );
    expect(selector).toContain(
      "aria-label={`Bỏ chọn ${n.text || 'Chưa có tên'}${n.code ? ` (${n.code})` : ''}`}",
    );
  });
});
