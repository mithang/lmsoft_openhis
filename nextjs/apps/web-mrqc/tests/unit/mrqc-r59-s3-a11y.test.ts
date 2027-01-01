import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 59 — S3 tiếp cận (a11y), nền V2.2 529b468d1, phạm vi
 * duy nhất DonXinClient + ToanVanHoSo + test này; không chạm
 * globals.css, Shell.tsx, HO71. Không đổi endpoint/payload/logic
 * lọc/in, chữ nhìn thấy giữ nguyên (chỉ thêm chữ sr-only), tiếng
 * Việt đủ dấu, mẫu 3.
 *
 * Khiếm khuyết thật còn sót (đã rà vùng sống luôn mounted,
 * Label-in-Name nút Thử lại khi bận, focus khi chuyển trạng
 * thái/thử lại, aria-busy/aria-invalid/describedby — phần đúng
 * khóa hồi quy bên dưới):
 * (1) Nút lọc trạng thái phê duyệt ở DonXinClient chỉ mang tên
 *     truy cập là nhãn trạng thái trơ ("Tất cả"/"Chưa phê
 *     duyệt"/"Đã phê duyệt") — trình đọc màn hình liệt kê nút
 *     không biết đây là lọc danh sách đơn xin, nhất là "Tất cả"
 *     không nói tất cả cái gì (WCAG 2.4.6/4.1.2; nhóm role=group
 *     có aria-label nhưng danh sách nút phẳng không kèm ngữ
 *     cảnh nhóm). TinNhanClient đã sửa cùng mẫu ở vòng 29/39
 *     (tên bắt đầu bằng đúng chữ đang hiện + ngữ cảnh lọc),
 *     DonXinClient còn sót. Sửa: aria-label bắt đầu bằng nhãn
 *     trạng thái đang hiện (Label-in-Name 2.5.3) kèm ngữ cảnh
 *     lọc đơn xin; aria-pressed và chữ nhìn thấy giữ nguyên.
 * (2) Nút "In hồ sơ" ở ToanVanHoSo khóa bằng aria-disabled khi
 *     đang tải/lỗi/chưa có toàn văn (vòng 30) nhưng không khai
 *     lý do qua aria-describedby — người dùng trình đọc màn
 *     hình Tab tới nút, nghe tên + trạng thái mờ, bấm không có
 *     phản hồi và không biết vì sao chưa in được hay phải chờ/
 *     thử lại ở đâu (mẫu BllxTree/DonXin phê duyệt/UserDetail
 *     cập nhật vai trò đều có gợi ý describedby cho nút khóa).
 *     Sửa: gợi ý sr-only luôn mounted, chữ theo đúng trạng
 *     thái khóa (đang tải/lỗi/chưa có nội dung), nút chỉ trỏ
 *     aria-describedby tới gợi ý khi đang khóa; in được thì
 *     không mô tả thừa, chữ nhìn thấy giữ nguyên.
 *
 * Assertion cũ parent cần cập nhật khi merge: không có — chữ
 * nhìn thấy, endpoint, logic lọc/in và các vùng sống cũ giữ
 * nguyên.
 *
 * Đo regression họ liên quan (mọi mrqc-r*-s3-a11y + mọi test
 * nhắc DonXinClient/ToanVanHoSo, 122 file): nền (git archive
 * 529b468d1 ra thư mục tạm, không stash, 121 file) 815 test/
 * 106 FAIL -> sau sửa kèm file này 821 test/106 FAIL, tập
 * FAIL giống hệt nền, không FAIL mới, không FAIL nền nào tự
 * hết; file này 6/6 xanh (3 test khóa khiếm khuyết đỏ trước
 * khi sửa, 3 test khóa hồi quy xanh cả trước/sau).
 *
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — residual, không khẳng định đã kiểm bằng screen reader,
 * không giả PASS; test chỉ khóa cấu trúc ARIA trong mã nguồn.
 */

const root = join(__dirname, '..', '..');
const donXin = readFileSync(join(root, 'src/components/DonXinClient.tsx'), 'utf8');
const toanVan = readFileSync(join(root, 'src/components/ToanVanHoSo.tsx'), 'utf8');
const tinNhan = readFileSync(join(root, 'src/components/TinNhanClient.tsx'), 'utf8');

describe('MRQC r59 S3 a11y — nút lọc đơn xin có ngữ cảnh trong tên truy cập', () => {
  it('aria-label bắt đầu bằng nhãn trạng thái đang hiện kèm ngữ cảnh lọc đơn xin', () => {
    expect(donXin).toContain(
      'aria-label={`${s.label} — lọc đơn xin theo trạng thái phê duyệt`}',
    );
  });

  it('giữ aria-pressed theo trạng thái đang chọn và chữ nhìn thấy là nhãn trạng thái', () => {
    expect(donXin).toContain('aria-pressed={status === s.value}');
    expect(donXin).toContain('role="group" aria-label="Lọc theo trạng thái phê duyệt"');
  });

  it('mẫu TinNhanClient vòng 29/39 vẫn nguyên (đối chiếu)', () => {
    expect(tinNhan).toContain(
      'aria-label={`${s.label} — lọc tin đã gửi theo trạng thái`}',
    );
  });
});

describe('MRQC r59 S3 a11y — nút In hồ sơ khóa có lý do qua aria-describedby', () => {
  it('nút In chỉ trỏ aria-describedby tới gợi ý khi đang khóa', () => {
    expect(toanVan).toContain(
      "aria-describedby={printUnavailable ? 'mrqc-toan-van-print-hint' : undefined}",
    );
  });

  it('gợi ý sr-only luôn mounted, chữ theo đúng trạng thái khóa', () => {
    expect(toanVan).toContain('id="mrqc-toan-van-print-hint" className="sr-only"');
    expect(toanVan).toContain('Chưa in được vì đang tải toàn văn hồ sơ.');
    expect(toanVan).toContain(
      'Chưa in được vì chưa tải được toàn văn hồ sơ; bấm Thử lại ở khối lỗi bên dưới.',
    );
    expect(toanVan).toContain('Chưa in được vì chưa có toàn văn hồ sơ để in.');
  });

  it('khóa in vòng 30 giữ nguyên: aria-disabled + chặn handler + tên truy cập', () => {
    expect(toanVan).toContain('aria-disabled={printUnavailable || undefined}');
    expect(toanVan).toContain('onClick={() => { if (!printUnavailable) window.print(); }}');
    expect(toanVan).toContain(
      "aria-label={`In hồ sơ — toàn văn${data?.meta.blmc ? ` ${data.meta.blmc}` : ''}`}",
    );
  });
});
