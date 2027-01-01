import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 32 — S3 tiếp cận (a11y), nền 99820a6de, ma trận
 * 47/47, review 32/100, phạm vi duy nhất src/app/error.tsx
 * (họ trang lỗi gốc, khác họ tràn mobile S2 đang sửa).
 *
 * Khuyết thật còn sót: error boundary hiện ra thay nội dung
 * trang mà không điều hướng — phần tử đang focus bị tháo nên
 * focus rơi về body, trình đọc màn hình không được báo có lỗi
 * và người dùng bàn phím phải Tab lại từ đầu trang. Bấm Thử
 * lại mà lỗi lặp lại cũng vậy: boundary mount lại, focus vẫn
 * ở body. Vòng 3 đã gỡ role="alert" khỏi <main> (giữ landmark)
 * nhưng chưa có quản lý focus nào thay thế.
 *
 * Sửa tối thiểu: tiêu đề h1 nhận focus khi boundary mount
 * (tabIndex -1 + useEffect focus, vòng focus-visible mẫu 3
 * một xanh #003087), aria-describedby trỏ tới đoạn mô tả để
 * nghe cả hướng dẫn/mã lỗi, nút Thử lại có tên truy cập rõ
 * "Thử lại tải trang" (chữ nhìn thấy giữ nguyên). Không đổi
 * nghiệp vụ reset/điều hướng/đích chạm 44px, không disabled
 * thật, tiếng Việt có dấu.
 *
 * Residual trung thực: Thử lại thành công thì boundary tháo
 * và trang đích tự quyết focus (thường về body) — error.tsx
 * không kiểm soát được sau khi unmount, cần vòng riêng ở các
 * trang đích/Shell (ngoài phạm vi, Shell.tsx bị cấm vòng
 * này). Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED
 * trong VM — không nhận đã kiểm, không giả PASS; test chỉ
 * khóa cấu trúc ARIA/focus.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const errorPage = read('src/app/error.tsx');

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';

describe('MRQC r32 S3 a11y — trang lỗi gốc quản lý focus khi boundary hiện ra', () => {
  it('h1 nhận focus khi mount: ref + tabIndex -1 + useEffect focus, không rơi về body', () => {
    expect(errorPage).toContain("import { useEffect, useRef } from 'react';");
    expect(errorPage).toContain('const headingRef = useRef<HTMLHeadingElement>(null);');
    expect(errorPage).toContain('headingRef.current?.focus();');
    expect(errorPage).toContain(
      `<h1 ref={headingRef} tabIndex={-1} aria-describedby="mrqc-error-description" className="text-2xl font-bold text-slate-900 ${FOCUS}">Đã xảy ra lỗi</h1>`,
    );
  });

  it('mô tả lỗi có id để h1 describedby nghe được hướng dẫn + mã lỗi', () => {
    expect(errorPage).toContain('<p id="mrqc-error-description" className="mt-2 text-sm text-slate-600">');
    expect(errorPage).toContain('Cổng MRQC gặp lỗi khi tải trang. Vui lòng thử lại;');
    expect(errorPage).toContain('Mã lỗi: {error.digest}');
  });

  it('nút Thử lại: tên truy cập rõ, vẫn gọi reset, 44px + focus mẫu 3, không disabled thật', () => {
    expect(errorPage).toContain('aria-label="Thử lại tải trang"');
    expect(errorPage).toContain('onClick={reset}');
    expect(errorPage).toContain('min-h-[44px]');
    expect(errorPage).not.toMatch(/(?<!aria-)disabled=\{/);
  });

  it('regression vòng 3: main giữ landmark không role alert, liên kết về tổng quan giữ nguyên', () => {
    expect(errorPage).not.toContain('role="alert"');
    expect(errorPage).toContain('<main className="flex min-h-svh');
    expect(errorPage).toContain(
      `className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 ${FOCUS}"`,
    );
    expect(errorPage).toContain('Về trang tổng quan');
  });
});
