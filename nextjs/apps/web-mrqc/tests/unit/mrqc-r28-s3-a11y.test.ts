import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 28 — S3 tiếp cận (a11y), nền 88681d235, phạm vi
 * ToanVanHoSo (không đụng HO71/Shell.tsx/globals.css/
 * UserSelectorClient).
 *
 * Khuyết thật còn sót (residual vòng 26, vòng 27 mới sửa
 * SsoAdminGrids): load() xóa lỗi đồng bộ ngay khi bắt đầu và
 * nhánh render ưu tiên loading, nên bấm "Thử lại" trong
 * ErrorState làm cả khối lỗi + nút đang focus tháo khỏi DOM —
 * focus rơi về body; thử lại thành công cũng không chuyển focus
 * tới kết quả; tải lại (đổi tham số) khi focus đang ở vùng nội
 * dung cuộn ngang (tabIndex 0) thì vùng đó tháo khỏi DOM, focus
 * cũng rơi về body; nút Thử lại của ErrorState không có
 * aria-disabled nên bấm đúp gửi trùng; không có aria-busy/dòng
 * status báo đang tải lại trong khối lỗi.
 *
 * Sửa tối thiểu cùng mẫu SsoAdminGrids vòng 27: không xóa lỗi
 * lúc bắt đầu tải (khối lỗi + nút đang focus còn mounted suốt
 * lúc thử lại, chỉ xóa khi thành công), khóa tải trùng bằng
 * ref, dòng role="status" khi đang tải lại trong khối lỗi,
 * aria-busy trên section khi đang tải; vị trí focus lúc bắt đầu
 * tải được ghi lại — thành công mà focus từng ở khối lỗi/vùng
 * nội dung thì chuyển tới section (tabIndex -1, tên từ h2), lỗi
 * mà focus từng ở vùng nội dung thì chuyển tới khối lỗi
 * (tabIndex -1) thay vì rơi về body. Giữ nguyên nghiệp vụ/
 * payload/onRetry/đích chạm 44px/tiếng Việt có dấu.
 *
 * Residual: nút Thử lại trong ErrorState thuộc @his-next/ui-web
 * (ngoài phạm vi) — vẫn tên chung "Thử lại" chưa aria-disabled/
 * aria-busy (đã khóa gửi trùng + dòng status + aria-busy bù ở
 * phía màn này); nút In hồ sơ vẫn bấm được khi đang tải/lỗi
 * (in trang chưa có toàn văn). Trình đọc màn hình thật
 * (NVDA/VoiceOver/Orca) BLOCKED trong VM — không nhận PASS
 * giả; test chỉ khóa cấu trúc ARIA/focus/trạng thái.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const toanVan = read('src/components/ToanVanHoSo.tsx');

describe('MRQC r28 S3 a11y — ToanVanHoSo giữ focus khi thử lại / tải lại', () => {
  it('không xóa lỗi lúc bắt đầu tải, khóa gửi trùng, status + aria-busy khi đang tải lại', () => {
    expect(toanVan).not.toMatch(/setLoading\(true\);\s*setError\(null\);/);
    expect(toanVan).toContain('if (loadingRef.current === loadKey) return;');
    expect(toanVan).toContain('loadingRef.current = loadKey;');
    expect(toanVan).toContain('aria-busy={loading || undefined}');
    expect(toanVan).toContain('Đang tải lại toàn văn hồ sơ…');
    expect(toanVan).toMatch(/\{loading \? \(\s*<p role="status"/);
    // Khối lỗi render trước nhánh loading để còn mounted khi thử lại.
    expect(toanVan.indexOf('error ? (')).toBeGreaterThan(-1);
    expect(toanVan.indexOf('error ? (')).toBeLessThan(toanVan.indexOf('loading ? ('));
  });

  it('thành công: focus từng ở khối lỗi/vùng nội dung chuyển tới section; lỗi: focus từng ở vùng nội dung chuyển tới khối lỗi', () => {
    expect(toanVan).toContain("const focusAtLoadStart = errorRef.current?.contains(document.activeElement)");
    expect(toanVan).toContain("contentRef.current?.contains(document.activeElement)");
    expect(toanVan).toContain('if (focusAtLoadStart) requestAnimationFrame(() => sectionRef.current?.focus());');
    expect(toanVan).toContain("if (focusAtLoadStart === 'content') requestAnimationFrame(() => errorRef.current?.focus());");
    expect(toanVan).toContain('ref={sectionRef}');
    expect(toanVan).toContain('ref={errorRef}');
    expect(toanVan).toContain('ref={contentRef}');
    // Đích focus không vào thứ tự Tab, có viền focus mẫu 3.
    expect(toanVan).toMatch(/ref=\{errorRef\} tabIndex=\{-1\}[^>]*focus-visible:outline-\[#003087\]/);
    expect(toanVan).toMatch(/className="mt-6 rounded-md border border-slate-200 bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-\[#003087\]"/);
  });

  it('regression: onRetry/vùng cuộn/landmark/nút in giữ nguyên, không disabled thật', () => {
    expect(toanVan).toContain('onRetry={() => void load()}');
    expect(toanVan).toContain('aria-labelledby="toan-van-heading"');
    expect(toanVan).toContain('role="region"');
    expect(toanVan).toContain('aria-label="Nội dung toàn văn hồ sơ"');
    expect(toanVan).toContain('tabIndex={0}');
    expect(toanVan).toContain('min-h-[44px]');
    expect(toanVan).not.toContain('disabled={loading}');
    expect(toanVan).not.toContain('disabled={');
  });
});
