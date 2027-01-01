import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 64 — S3 tiếp cận (a11y), nền V2.2 51a830738, phạm vi
 * duy nhất DrgGroupForm + test này; không chạm Shell.tsx/
 * globals.css/HO71, không đổi endpoint/payload/logic phân nhóm,
 * chữ nhìn thấy giữ nguyên, tiếng Việt đủ dấu, mẫu 3. Ma trận
 * 47/47, review 64/100. Component chưa sửa a11y từ vòng 36
 * (vùng sống luôn mounted + focus ô trống), vòng 62 chỉ S2 chữ
 * ô bảng.
 *
 * Khiếm khuyết thật còn sót (rà vùng status/alert luôn mounted,
 * Label-in-Name khi bận, focus khi chạy lại, aria-busy/
 * aria-disabled, placeholder — phần đúng khóa hồi quy bên dưới):
 * (1) Ô số hồ sơ có placeholder đang hiện "01000" khi xóa trống
 *     nhưng tên truy cập chỉ "Số hồ sơ" — điều khiển bằng giọng
 *     nói theo chữ đang hiện không khớp tên truy cập (Label-in-
 *     Name WCAG 2.5.3; ManageBrowse vòng 48 và SsoAdminGrids vòng
 *     63 đã đưa placeholder vào aria-label, DrgGroupForm còn sót).
 *     Sửa: aria-label bắt đầu bằng nhãn đang hiện "Số hồ sơ" kèm
 *     placeholder trong ngoặc như mẫu vòng 48/63; placeholder,
 *     gợi ý aria-describedby và chữ nhìn thấy giữ nguyên.
 * (2) Chạy lại nhóm hàng loạt trong khi focus đang ở vùng cuộn
 *     bảng kết quả (tabIndex 0, vòng 24) — kích hoạt nút bằng
 *     trình đọc màn hình/giọng nói hoặc chuột trên trình duyệt
 *     không đưa focus vào nút thì runBatch xóa batch, vùng bảng
 *     tháo khỏi DOM và focus rơi về body suốt lúc chờ, tải xong
 *     cũng không ai đưa focus tới dòng trạng thái (đúng mẫu
 *     NoticeTabs vòng 57 / BllxTree vòng 61). Sửa: trước khi xóa
 *     kết quả cũ, focus đang nằm trong vùng bảng thì chuyển sang
 *     dòng role="status" hàng loạt luôn mounted (tabIndex -1);
 *     focus ở nút/ô số hồ sơ/nơi khác không bị cướp, vùng status
 *     vẫn thông báo đang gọi bộ xử lý rồi kết quả/lỗi như cũ.
 *
 * Đã rà, đúng sẵn, không sửa: năm vùng status/alert luôn mounted
 * trống sr-only (vòng 36), hai nút chạy nhóm Label-in-Name khi
 * bận + aria-disabled/aria-busy không disabled gốc nên focus
 * không rơi về body, gửi số hồ sơ trống chuyển focus về ô sai
 * kèm aria-invalid/describedby, section aria-busy khi đang tải,
 * vùng cuộn bảng hàng loạt có tên + tabIndex 0 (vòng 24).
 *
 * Assertion cũ parent cần cập nhật khi merge: không có — chữ
 * nhìn thấy, endpoint và các vùng sống cũ giữ nguyên, chỉ tên
 * truy cập ô số hồ sơ thêm placeholder và thêm ref/tabIndex cho
 * vùng bảng + dòng trạng thái hàng loạt (ref đặt sau className
 * như mẫu vòng 24 để không phá assertion ghim nguyên văn thẻ
 * div của mrqc-r11/r16-s2-ui).
 *
 * Đo regression họ liên quan (mọi mrqc-r*-s3-a11y + mọi test
 * nhắc DrgGroupForm): nền (git archive 51a830738 ra thư mục
 * tạm, không stash, 93 file) 687 test/130 FAIL đỏ sẵn; sau sửa
 * (94 file gồm test này) 695 test/130 FAIL — đúng cùng tập FAIL
 * (đối chiếu tên test), +8 test mới xanh, 0 FAIL mới. Test này
 * đỏ trước sửa 3/8, xanh sau sửa 8/8.
 *
 * Residual: trình đọc màn hình thật BLOCKED trong VM (không có
 * NVDA/JAWS/VoiceOver) — chỉ khóa cấu trúc vùng sống/tên truy
 * cập/focus bằng test source như các vòng trước, không giả lập
 * PASS nghe thật.
 */
const drg = readFileSync(join(process.cwd(), 'src/components/DrgGroupForm.tsx'), 'utf8');

describe('MRQC r64 S3 a11y — DrgGroupForm placeholder vào tên truy cập', () => {
  it('aria-label ô số hồ sơ bắt đầu bằng nhãn đang hiện và chứa placeholder', () => {
    expect(drg).toContain('placeholder="01000"');
    expect(drg).toContain('aria-label="Số hồ sơ (01000)"');
    expect(drg).not.toContain('aria-label="Số hồ sơ"');
  });

  it('gợi ý và mô tả lỗi của ô số hồ sơ giữ nguyên', () => {
    expect(drg).toContain(
      "aria-describedby={zyhInvalid ? 'mrqc-drg-zyh-hint mrqc-drg-zyh-error' : 'mrqc-drg-zyh-hint'}",
    );
    expect(drg).toContain('id="mrqc-drg-zyh-hint"');
  });
});

describe('MRQC r64 S3 a11y — DrgGroupForm focus khi chạy lại hàng loạt', () => {
  it('vùng cuộn bảng và dòng trạng thái hàng loạt có ref, dòng trạng thái focus được', () => {
    expect(drg).toContain('const batchRegionRef = useRef<HTMLDivElement | null>(null);');
    expect(drg).toContain('const batchStatusRef = useRef<HTMLParagraphElement | null>(null);');
    expect(drg).toContain('ref={batchRegionRef}');
    expect(drg).toContain('ref={batchStatusRef}');
    expect(drg).toMatch(/ref=\{batchStatusRef\}[\s\S]{0,400}tabIndex=\{-1\}/);
  });

  it('chạy lại: focus trong vùng bảng chuyển sang dòng trạng thái trước khi xóa kết quả cũ', () => {
    const runBatch = drg.slice(drg.indexOf('async function runBatch()'), drg.indexOf('return (', drg.indexOf('async function runBatch()')));
    expect(runBatch).toContain('const active = document.activeElement;');
    expect(runBatch).toContain('if (active && batchRegionRef.current?.contains(active)) batchStatusRef.current?.focus();');
    expect(runBatch.indexOf('batchStatusRef.current?.focus()')).toBeLessThan(runBatch.indexOf('setBatch(null)'));
  });

  it('dòng trạng thái hàng loạt vẫn luôn mounted role=status, có outline khi nhận focus', () => {
    expect(drg).toContain("batchPhase === 'loading' || (batchPhase === 'success' && batch?.results)");
    expect(drg).toContain('Đang gọi bộ xử lý DRG…');
    expect(drg).toContain('focus-visible:outline-[#003087]');
  });
});

describe('MRQC r64 S3 a11y — DrgGroupForm phần đúng khóa hồi quy', () => {
  it('vùng status/alert luôn mounted, không mount kèm nội dung', () => {
    expect(drg.match(/role="status"/g)?.length).toBe(3);
    expect(drg.match(/role="alert"/g)?.length).toBe(2);
  });

  it('hai nút chạy nhóm Label-in-Name khi bận, aria-disabled/aria-busy, không disabled gốc', () => {
    expect(drg).toContain("aria-label={phase === 'loading' ? 'Đang nhóm… DRG một hồ sơ' : undefined}");
    expect(drg).toContain("aria-label={batchPhase === 'loading' ? 'Đang nhóm… DRG hàng loạt (2 hồ sơ mẫu kiểm chứng)' : undefined}");
    expect(drg).toContain("aria-disabled={phase === 'loading' || undefined}");
    expect(drg).toContain("aria-disabled={batchPhase === 'loading' || undefined}");
    expect(drg).not.toMatch(/\sdisabled=\{/);
  });

  it('gửi số hồ sơ trống vẫn chuyển focus về ô sai', () => {
    expect(drg).toContain('requestAnimationFrame(() => zyhRef.current?.focus());');
    expect(drg).toContain('aria-invalid={zyhInvalid ? true : undefined}');
  });
});
