import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 61 — S3 tiếp cận (a11y), nền 6f60060a5, phạm vi duy
 * nhất BllxTree + test này (tránh DonXin/PatientSearch của S2,
 * tránh Shell/menu); không merge/push, không HO71, không secret
 * dạng thật, tiếng Việt đủ dấu, mẫu 3. Ma trận 47/47, review
 * 61/100.
 *
 * Khiếm khuyết thật còn sót (rà focus khi thử lại/chuyển trạng
 * thái, Label-in-Name khi bận, vùng sống sr-only luôn mounted,
 * aria-describedby lý do khóa — phần đúng khóa hồi quy):
 * BllxTree (cây loại mẫu bệnh án đầy đủ, /cay-loai-mau-benh-an)
 * chưa được vòng a11y gần đây chạm (r47 vùng rỗng, r13 khóa mở/
 * thu khi tìm, r9 trả focus khi Đóng) và còn trả sớm 3 cây
 * LoadingState/ErrorState/nội dung — đúng khuyết HangMucTypes
 * (cùng endpoint /api/qc/cay-loai-mau, bản tóm tắt) đã sửa vòng
 * 50 nhưng bản cây đầy đủ bị bỏ sót:
 * (1) Bấm "Thử lại" trong ErrorState: load() đặt loading, cây
 *     ErrorState (gồm nút đang focus) tháo khỏi DOM, focus rơi
 *     về body suốt lúc chờ; tải xong cây nội dung mount mới,
 *     không ai chuyển focus tới dòng đếm/khối lỗi — người dùng
 *     bàn phím mất vị trí, Tab lại từ đầu trang.
 * (2) Vùng sống chèn kèm chữ: LoadingState/ErrorState/dòng đếm
 *     role="status" chỉ mount kèm nội dung ở từng trạng thái nên
 *     thông báo đang tải/đã tải/lỗi không tin cậy (vùng sống
 *     phải hiện diện trước khi chữ điền vào).
 * (3) Đóng chi tiết mẫu sau khi thu gọn loại chứa mẫu đó (hoặc
 *     "Thu gọn tất cả"): nút mẫu đã mở chi tiết bị tháo khỏi DOM
 *     trong khi vùng chi tiết vẫn mở, Đóng gọi focus() lên nút
 *     đã tháo — no-op, focus rơi về body thay vì về ô tìm kiếm.
 * Sửa tối thiểu theo mẫu HangMucTypes vòng 50: một cây render
 * duy nhất, vùng status (dòng đếm, tabIndex -1) + vùng alert
 * luôn mounted trống sr-only, chữ điền vào vùng đã hiện diện;
 * bấm Thử lại chuyển focus ngay sang vùng status trước khi nút
 * tháo, tải xong focus về status (thành công) hoặc alert (lỗi),
 * tải lần đầu không cướp focus; nút Thử lại có tên ngữ cảnh
 * "Thử lại tải cây loại mẫu bệnh án" (chữ hiện "Thử lại" nằm
 * đầu tên — Label-in-Name); Đóng chi tiết kiểm isConnected của
 * nút mở, nút đã tháo thì focus về ô tìm mẫu.
 *
 * Đã rà, đúng sẵn, không sửa: khóa mở/thu khi đang tìm có
 * aria-describedby tới gợi ý lý do khóa (r13); vùng rỗng luôn
 * mounted (r47); aria-expanded/aria-controls/aria-pressed và
 * tên nút loại/mẫu Label-in-Name (r11/r15); chi tiết Đóng trả
 * focus về nút mở còn mounted (r9).
 *
 * Assertion cũ parent cần cập nhật khi merge (đều do đổi cấu
 * trúc một-cây-render, chữ/testid giữ nguyên):
 * - mrqc-r38-s2-ui khóa nguyên văn thẻ <p> dòng đếm className
 *   tĩnh — nay className điều kiện theo loading/thành công/lỗi,
 *   nhánh thành công giữ nguyên chuỗi class đó.
 * - mrqc-r44-s2-ui khóa nguyên văn div gốc bllx-tree — nay thêm
 *   aria-busy={loading || undefined}.
 * - dot1629-mrqc-residual khóa 'onRetry={() => void load()}'
 *   cho cả BllxTree lẫn HangMucTypes — test này đã đỏ sẵn ở nền
 *   (HangMucTypes bỏ onRetry từ vòng 50), nay BllxTree cũng bỏ,
 *   nút Thử lại riêng onClick={retry} (retry vẫn gọi load());
 *   parent cập nhật vòng lặp đó thành retry riêng từng file.
 * Chuỗi 'detailTriggerRef.current?.focus();' (r9) và
 * 'role="status" data-testid="bllx-tree-count"' (r4) giữ nguyên.
 *
 * Đo regression họ liên quan (mọi mrqc-r*-s3-a11y + mọi test
 * nhắc BllxTree): nền 6f60060a5 (git archive nextjs ra thư mục
 * tạm, không stash, 120 file) 826 test/104 FAIL -> sau sửa kèm
 * file này (121 file) 836 test/106 FAIL; 2 FAIL mới đều là
 * assertion cũ ở trên (mrqc-r38-s2-ui dòng đếm, mrqc-r44-s2-ui
 * khung gốc), không FAIL mới nào khác, không FAIL nền nào tự
 * hết; file này 10/10 xanh (7 test khóa khiếm khuyết đỏ trước
 * khi sửa, 3 test khóa hồi quy xanh cả trước/sau). tsc toàn app:
 * 8 lỗi cú pháp DonXinClient có sẵn ở nền (ngoài phạm vi, không
 * đụng), 0 lỗi BllxTree.
 *
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong VM
 * — residual, không khẳng định đã kiểm bằng screen reader, không
 * giả PASS; test chỉ khóa cấu trúc ARIA/tên truy cập/focus trong
 * mã nguồn.
 */

const root = join(__dirname, '..', '..');
const bllx = readFileSync(join(root, 'src/components/BllxTree.tsx'), 'utf8');

describe('MRQC r61 S3 a11y — BllxTree một cây render, vùng sống luôn mounted', () => {
  it('không còn trả sớm LoadingState/ErrorState theo trạng thái', () => {
    expect(bllx).not.toContain('if (loading) return <LoadingState');
    expect(bllx).not.toContain('<ErrorState');
    expect(bllx).not.toContain('<LoadingState');
    expect(bllx).toContain("import { AppButton } from '@his-next/ui-web';");
  });

  it('vùng status dòng đếm luôn mounted, nhận focus được, chữ theo trạng thái', () => {
    expect(bllx).toContain('ref={statusRef}');
    expect(bllx).toContain('data-testid="bllx-tree-count"');
    expect(bllx).toContain("'Đang tải cây loại mẫu bệnh án thật từ hệ thống gốc…'");
    expect(bllx).toContain('const statusRef = useRef<HTMLParagraphElement>(null);');
  });

  it('vùng alert lỗi luôn mounted trống sr-only, nút Thử lại có tên ngữ cảnh Label-in-Name', () => {
    expect(bllx).toContain('ref={alertRef}');
    expect(bllx).toContain('const alertRef = useRef<HTMLDivElement>(null);');
    expect(bllx).toContain('aria-label="Thử lại tải cây loại mẫu bệnh án"');
    expect(bllx).toContain('Không tải được cây loại mẫu bệnh án');
  });

  it('gốc cây luôn mounted kèm aria-busy khi đang tải', () => {
    expect(bllx).toContain('data-testid="bllx-tree"');
    expect(bllx).toContain('aria-busy={loading || undefined}');
  });
});

describe('MRQC r61 S3 a11y — BllxTree focus không rơi về body khi thử lại', () => {
  it('bấm Thử lại chuyển focus sang vùng status trước khi nút tháo khỏi DOM', () => {
    expect(bllx).toContain('focusAfterLoadRef.current = true;');
    expect(bllx).toContain('statusRef.current?.focus();');
    expect(bllx).toContain('onClick={retry}');
  });

  it('tải xong focus về status khi thành công, alert khi lỗi; tải đầu không cướp focus', () => {
    expect(bllx).toContain('if (loading || !focusAfterLoadRef.current) return;');
    expect(bllx).toContain('if (error || !tree) alertRef.current?.focus();');
    expect(bllx).toContain('else statusRef.current?.focus();');
  });
});

describe('MRQC r61 S3 a11y — BllxTree Đóng chi tiết khi nút mở đã tháo', () => {
  it('nút mở còn mounted thì trả focus về đó, đã tháo thì về ô tìm mẫu', () => {
    expect(bllx).toContain('detailTriggerRef.current?.isConnected');
    expect(bllx).toContain('detailTriggerRef.current?.focus();');
    expect(bllx).toContain('searchRef.current?.focus();');
    expect(bllx).toContain('ref={searchRef}');
  });
});

describe('MRQC r61 S3 a11y — hồi quy phần đúng sẵn của BllxTree', () => {
  it('khóa mở/thu khi đang tìm vẫn aria-disabled + describedby lý do khóa (r13)', () => {
    expect(bllx).toContain("aria-disabled={q !== '' || undefined}");
    expect(bllx).toContain("aria-describedby={q !== '' ? 'mrqc-bllx-toggle-hint' : undefined}");
    expect(bllx).toContain('id="mrqc-bllx-toggle-hint"');
    expect(bllx).not.toMatch(/(?<!aria-)disabled=\{/);
  });

  it('aria-expanded/pressed/controls và tên nút loại/mẫu giữ nguyên (r11/r15)', () => {
    expect(bllx).toContain('aria-expanded={allExpanded}');
    expect(bllx).toContain('aria-pressed={selectedType === node.type}');
    expect(bllx).toContain('aria-labelledby="mrqc-bllx-detail-heading"');
    expect(bllx).toContain('data-testid="bllx-tree-detail"');
  });

  it('vùng rỗng luôn mounted role=status giữ nguyên (r47)', () => {
    expect(bllx).toContain('Không có mẫu bệnh án nào khớp từ khóa');
    expect(bllx).toContain("visibleNodes.length === 0 && visibleUnmatched.length === 0 ?");
  });
});
