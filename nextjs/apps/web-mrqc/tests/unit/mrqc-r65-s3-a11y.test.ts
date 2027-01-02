import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 65 — S3 tiếp cận (a11y), nền cb1d0f15a, phạm vi duy
 * nhất ToanVanHoSo + test này; không chạm globals.css/docs/lib/
 * Shell.tsx/HO71, không đổi endpoint/payload/logic tải/in, chữ
 * nhìn thấy giữ nguyên, tiếng Việt đủ dấu, mẫu 3. Ma trận 47/47,
 * review 65/100. Chọn vùng ít trùng S2: ToanVanHoSo còn residual
 * ghi rõ từ vòng 28/60 (ErrorState/LoadingState dùng chung ngoài
 * phạm vi), vòng 63 S2 chỉ trim meta, vòng 59/60 S3 chỉ gợi ý nút
 * In + focus vùng nội dung.
 *
 * Khiếm khuyết thật còn sót (rà vùng status/alert luôn mounted,
 * Label-in-Name nút Thử lại khi bận, focus khi thử lại, aria-busy/
 * aria-describedby — phần đúng khóa hồi quy bên dưới):
 * (1) Lỗi tải hiện bằng ErrorState dùng chung: role="alert" chỉ
 *     mount kèm chữ khi lỗi xuất hiện (không hiện diện trước) nên
 *     trình đọc màn hình không thông báo tin cậy; nút Thử lại
 *     trong đó tên chung trơ "Thử lại", không tên ngữ cảnh.
 * (2) Đang tải lần đầu hiện bằng LoadingState dùng chung:
 *     role="status" cũng mount kèm chữ "Đang tải…", cùng lỗi
 *     vùng sống chèn kèm nội dung như BllxTree trước vòng 61.
 * (3) Bấm Thử lại: khối lỗi còn mounted (vòng 28) nhưng nút vẫn
 *     hiện "Thử lại" như còn bấm được, không aria-disabled/
 *     aria-busy, tên truy cập không đổi sang "Đang xử lý…"
 *     (Label-in-Name khi bận như họ nút Thử lại vòng 53–62);
 *     handler load() có khóa tải trùng nên bấm nữa không phản hồi
 *     mà không có dấu hiệu bận nào trên nút.
 * Sửa: một cây render — vùng alert (id mrqc-toan-van-error) và
 * vùng status đang tải LUÔN mounted trống sr-only, chữ điền vào
 * vùng đã hiện diện; nút Thử lại nằm NGOÀI vùng alert, chỉ hiện
 * khi có lỗi và còn mounted suốt lúc thử lại, khi bận đổi chữ
 * hiện + tên truy cập sang "Đang xử lý…" kèm aria-disabled/
 * aria-busy và aria-describedby trỏ vùng alert luôn mounted;
 * focus giữ nguyên cơ chế vòng 28/60 (thành công về section, lỗi
 * từ vùng nội dung về khối lỗi, focus ở nút Thử lại không bị
 * đụng). Kiểu dáng khối lỗi/đang tải giữ nguyên lớp của
 * ErrorState/LoadingState cũ.
 *
 * Đã rà, đúng sẵn, không sửa: section aria-busy + aria-labelledby
 * tiêu đề + tabIndex -1 (vòng 21), vùng status văn bản rỗng luôn
 * mounted (vòng 47), nút In aria-disabled + gợi ý describedby
 * luôn mounted (vòng 30/59), vùng cuộn nội dung có tên + tabIndex
 * 0 (vòng 21), khóa tải trùng theo tham số (vòng 28).
 *
 * Assertion cũ parent cần cập nhật khi merge: 1 test vòng 47
 * (mrqc-r47-s3-a11y, "ToanVanHoSo: status đang tải lại + văn
 * bản rỗng luôn mounted") ghim nguyên văn thẻ status tải lại
 * riêng trong khối lỗi — nay gộp một vùng status luôn mounted
 * cho cả tải lần đầu/tải lại nên 2 assertion nguyên văn trong
 * test đó bị thay thế có chủ đích bởi test vòng 65 này.
 *
 * Residual: trình đọc màn hình thật BLOCKED trong VM (không có
 * NVDA/JAWS/VoiceOver) — chỉ khóa cấu trúc vùng sống/tên truy
 * cập/focus bằng test source như các vòng trước, không giả lập
 * PASS nghe thật.
 */
const toanVan = readFileSync(join(process.cwd(), 'src/components/ToanVanHoSo.tsx'), 'utf8');

describe('MRQC r65 S3 a11y — ToanVanHoSo vùng sống luôn mounted', () => {
  it('không còn ErrorState/LoadingState mount kèm nội dung', () => {
    expect(toanVan).not.toContain('<ErrorState');
    expect(toanVan).not.toContain('<LoadingState');
    expect(toanVan).not.toContain("from '@his-next/ui-web'");
  });

  it('vùng alert luôn mounted trống sr-only, chữ lỗi điền vào vùng đã hiện diện', () => {
    expect(toanVan).toContain('id="mrqc-toan-van-error"');
    expect(toanVan).toContain('role="alert"');
    expect(toanVan).toContain("error ? 'Không tải được toàn văn hồ sơ' : ''");
  });

  it('vùng status đang tải luôn mounted, phân biệt tải lần đầu và tải lại', () => {
    expect(toanVan).toContain('role="status"');
    expect(toanVan).toContain("'Đang tải lại toàn văn hồ sơ…'");
    expect(toanVan).toContain("'Đang tải toàn văn hồ sơ…'");
    expect(toanVan).not.toContain('{loading ? (\n          <LoadingState');
  });

  it('vùng status văn bản rỗng luôn mounted giữ nguyên (vòng 47)', () => {
    expect(toanVan).toContain('Văn bản hồ sơ này không có nội dung hiển thị được.');
  });
});

describe('MRQC r65 S3 a11y — ToanVanHoSo nút Thử lại Label-in-Name khi bận', () => {
  it('tên truy cập ngữ cảnh, khi bận bắt đầu bằng chữ hiện "Đang xử lý…"', () => {
    expect(toanVan).toContain(
      "aria-label={loading ? 'Đang xử lý… thử lại tải toàn văn hồ sơ' : 'Thử lại tải toàn văn hồ sơ'}",
    );
    expect(toanVan).toContain("{loading ? 'Đang xử lý…' : 'Thử lại'}");
  });

  it('khi bận aria-disabled + aria-busy, không disabled gốc nên focus không rơi về body', () => {
    expect(toanVan).toContain('aria-disabled={loading || undefined}');
    expect(toanVan).toContain('aria-busy={loading || undefined}');
    expect(toanVan).not.toMatch(/<button[^>]*\sdisabled=/);
  });

  it('aria-describedby trỏ vùng alert luôn mounted, handler chặn bấm khi đang tải', () => {
    expect(toanVan).toContain('aria-describedby="mrqc-toan-van-error"');
    expect(toanVan).toContain('onClick={() => { if (!loading) void load(); }}');
  });

  it('nút Thử lại nằm ngoài vùng alert và còn mounted suốt lúc thử lại', () => {
    const alertIdx = toanVan.indexOf('id="mrqc-toan-van-error"');
    const retryIdx = toanVan.indexOf('Thử lại tải toàn văn hồ sơ');
    expect(alertIdx).toBeGreaterThan(-1);
    expect(retryIdx).toBeGreaterThan(alertIdx);
    // Khối lỗi render theo error (không xóa lỗi lúc bắt đầu tải — vòng 28).
    expect(toanVan).toContain('{error ? (');
  });
});

describe('MRQC r65 S3 a11y — ToanVanHoSo focus/aria-busy giữ nguyên cơ chế cũ', () => {
  it('section aria-busy + aria-labelledby + tabIndex -1 giữ nguyên', () => {
    expect(toanVan).toContain('aria-busy={loading || undefined}');
    expect(toanVan).toContain('aria-labelledby="toan-van-heading"');
    expect(toanVan).toContain('tabIndex={-1}');
  });

  it('focus chuyển có đích khi thành công/lỗi, không rơi về body (vòng 28/60)', () => {
    expect(toanVan).toContain('focusAtLoadStart');
    expect(toanVan).toContain('sectionRef.current?.focus()');
    expect(toanVan).toContain('errorRef.current?.focus()');
  });

  it('nút In giữ aria-disabled + gợi ý describedby luôn mounted (vòng 59)', () => {
    expect(toanVan).toContain('id="mrqc-toan-van-print-hint"');
    expect(toanVan).toContain("aria-describedby={printUnavailable ? 'mrqc-toan-van-print-hint' : undefined}");
  });
});
