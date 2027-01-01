import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 50 — S3 tiếp cận (a11y), nền 67e9957af, phạm vi DUY
 * NHẤT src/components/HangMucTypes.tsx (khác file S2 thường chạm,
 * tránh Shell/LoginForm/BllxTree/UserSelectorClient). Không
 * globals.css, không HO71, không secret dạng thật, không đổi
 * endpoint/payload/logic nghiệp vụ, không disabled gốc.
 *
 * Khuyết thật còn sót: component trả sớm 3 cây render rời nhau
 * (LoadingState / ErrorState dùng chung / nội dung thành công)
 * nên mọi vùng sống đều chèn kèm nội dung — role="status" của
 * LoadingState và khung rỗng/chưa ghép, role="alert" của
 * ErrorState chỉ mount khi đã có chữ, trình đọc màn hình không
 * được thông báo tin cậy; dòng đếm thành công không có vai trò
 * vùng sống. Nút Thử lại nằm trong ErrorState: bấm xong khối lỗi
 * tháo khỏi DOM, focus rơi về body suốt lúc tải lại và cả sau
 * khi tải xong/thất bại (tiền lệ tự vẽ khối lỗi vòng 33).
 *
 * Sửa: một cây render duy nhất — vùng role="status" (đang tải /
 * dòng đếm kèm câu rỗng/chưa ghép) và vùng role="alert" (khối
 * lỗi tự vẽ kèm nút Thử lại) LUÔN mounted, trống thì sr-only,
 * chữ điền vào vùng đã hiện diện. Bấm Thử lại chuyển focus ngay
 * sang vùng status trước khi nút tháo, tải xong focus về vùng
 * status (thành công) hoặc vùng alert (lỗi) — không rơi body,
 * lần tải đầu không cướp focus. Label-in-Name: nút hiện
 * "Thử lại", aria-label bắt đầu đúng chữ đó + ngữ cảnh.
 *
 * Assertion cũ parent cần cập nhật khi merge:
 * - mrqc-r32-s2-ui khóa nguyên văn
 *   '<p className="mb-2 min-w-0 break-words
 *   [overflow-wrap:anywhere] text-sm text-slate-600"
 *   data-testid="hang-muc-count">' — dòng đếm nay là vùng
 *   role="status" luôn mounted, className điều kiện theo trạng
 *   thái (nhánh thành công giữ nguyên các lớp đó + viền focus)
 *   nên chuỗi nguyên văn không còn.
 * - mrqc-r41-s2-ui khóa khung rỗng/chưa ghép kèm
 *   ' role="status"' ở cuối thẻ p — hai khung nay bỏ role (câu
 *   rỗng/chưa ghép đã gộp vào vùng status luôn mounted, tránh
 *   thông báo đôi), lớp co/bẻ chuỗi giữ nguyên.
 *
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — residual, không nhận đã kiểm bằng screen reader, không
 * giả PASS; test chỉ khóa cấu trúc ARIA/tên truy cập/focus
 * trong mã.
 */

const src = readFileSync(
  join(process.cwd(), 'src/components/HangMucTypes.tsx'),
  'utf8',
);

describe('MRQC r50 S3 a11y — HangMucTypes: vùng sống luôn mounted, hết trả sớm 3 cây', () => {
  it('không còn LoadingState/ErrorState dùng chung chèn kèm nội dung, không trả sớm theo trạng thái', () => {
    expect(src).not.toContain('<LoadingState');
    expect(src).not.toContain('<ErrorState');
    expect(src).not.toContain("from '@his-next/ui-web'");
    expect(src).not.toContain('if (loading) return');
    expect(src).not.toContain('if (error || !summary)\n    return');
  });

  it('vùng role=status luôn mounted: đang tải hiện khối chờ, thành công hiện dòng đếm, lỗi thì sr-only trống', () => {
    expect(src).toContain('ref={statusRef}');
    expect(src).toContain('role="status"');
    expect(src).toContain('data-testid="hang-muc-count"');
    expect(src).toContain("? 'Đang tải cây loại mẫu bệnh án thật từ hệ thống gốc…'");
    expect(src).toContain(
      '`Có ${summary.totalTypes} loại bệnh án, ${summary.totalTemplates} mẫu bệnh án thật.`',
    );
    // Câu rỗng/chưa ghép gộp vào chính vùng status đã hiện diện.
    expect(src).toContain("' Chưa có loại bệnh án nào trong dữ liệu trả về.'");
    expect(src).toContain(
      '` Có ${summary.unmatchedTemplates} mẫu không ghép được vào loại nào (mã loại lạ trong dữ liệu gốc).`',
    );
    expect(src).toContain("aria-busy={loading || undefined}");
  });

  it('khung rỗng/chưa ghép nhìn thấy giữ nguyên chữ + lớp co, bỏ role=status gắn kèm nội dung', () => {
    expect(src).toContain(
      '<p className="min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-700">',
    );
    expect(src).toContain(
      '<p className="mt-3 min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">',
    );
    expect(src).not.toContain('bg-white p-4 text-sm text-slate-700" role="status">');
    expect(src).not.toContain('bg-amber-50 p-3 text-sm text-amber-900" role="status">');
  });

  it('vùng role=alert luôn mounted: khối lỗi tự vẽ, trống sr-only, giữ tiêu đề + chữ lỗi', () => {
    expect(src).toContain('ref={alertRef}');
    expect(src).toContain('role="alert"');
    expect(src).toContain('Không tải được cây loại mẫu bệnh án');
    expect(src).toContain(
      "typeof error === 'string' && error.trim() ? error.trim() : 'Không tải được dữ liệu'",
    );
    expect(src).toContain("const showError = !loading && (error !== null || !summary);");
  });
});

describe('MRQC r50 S3 a11y — HangMucTypes: focus thử lại không rơi body, Label-in-Name', () => {
  it('bấm Thử lại: focus sang vùng status ngay trước khi nút tháo, rồi mới tải lại', () => {
    expect(src).toContain('focusAfterLoadRef.current = true;');
    expect(src).toContain('statusRef.current?.focus();');
    expect(src.indexOf('statusRef.current?.focus();')).toBeLessThan(
      src.indexOf('void load();', src.indexOf('const retry')),
    );
  });

  it('tải lại xong: focus về vùng status khi thành công, vùng alert khi lỗi; tải đầu không cướp focus', () => {
    expect(src).toContain('if (loading || !focusAfterLoadRef.current) return;');
    expect(src).toContain('focusAfterLoadRef.current = false;');
    expect(src).toContain('if (error || !summary) alertRef.current?.focus();');
    expect(src).toContain('else statusRef.current?.focus();');
    // Hai vùng đích focus được bằng chương trình, không vào thứ tự Tab.
    expect(src.split('tabIndex={-1}').length - 1).toBe(2);
  });

  it('Label-in-Name: nút hiện "Thử lại", aria-label bắt đầu đúng chữ đó + ngữ cảnh, đích chạm 44px', () => {
    expect(src).toContain('aria-label="Thử lại tải cây loại mẫu bệnh án"');
    expect(src).toContain('onClick={retry}');
    expect(src).toContain('min-h-[44px] min-w-[44px]');
    expect(src).not.toContain('disabled=');
  });

  it('hồi quy: liên kết cây đầy đủ + fallback tên/mã + khóa duy nhất giữ nguyên', () => {
    expect(src).toContain('Xem cây loại mẫu bệnh án đầy đủ');
    expect(src).toContain("href=\"/cay-loai-mau-benh-an\"");
    expect(src).toContain("'(không rõ tên loại bệnh án)'");
    expect(src).toContain("'(không rõ mã loại)'");
    expect(src).toContain('uniqueRowKey(trimmedCode(t.id) || trimmedCode(t.code), i)');
    expect(src).toContain("fetch('/api/qc/cay-loai-mau')");
  });
});
