import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 40 — S3 tiếp cận (a11y) tầng page, nền 9ca1a4282,
 * phạm vi src/app/ (page/layout/error/loading; không components
 * của S2, không globals.css/lib/docs, không HO71).
 *
 * Đã rà toàn bộ 26 page + layout/error/loading/not-found:
 * 25 trang nghiệp vụ dùng Shell (skip-link #mrqc-main-content →
 * main tabIndex=-1) với đúng 1 h1 tiếng Việt có dấu khớp title
 * metadata; login có main + h1 trong LoginForm; not-found có
 * main + h1 + title. Ba khe thật còn lại ở trạng thái biên:
 * (1) error.tsx là client component nên không export được
 *     metadata — tiêu đề tài liệu giữ nguyên tên trang trước
 *     (hoặc trang gốc) trong khi nội dung đã là trang lỗi; trình
 *     đọc màn hình/lịch sử duyệt nghe sai tên trang (WCAG 2.4.2).
 *     Phải đặt document.title tiếng Việt có dấu khi boundary
 *     mount, cùng effect đưa focus về h1 (r32 S3).
 * (2) loading.tsx thay toàn bộ nội dung khi chuyển trang nhưng
 *     không có tiêu đề nào — điều hướng theo heading/landmark
 *     không định vị được, chỉ còn role="status" của LoadingState.
 *     Thêm h1 sr-only "Đang tải trang" trong main, giữ nguyên
 *     nhãn status đang thông báo.
 * (3) login/page.tsx: fallback Suspense chỉ là LoadingState trần
 *     — lúc chờ, trang mất cả landmark main lẫn h1 mà LoginForm
 *     sẽ dựng. Bọc fallback trong main + h1 sr-only "Đăng nhập"
 *     khớp title metadata, giữ nguyên nhãn đang tải.
 *
 * Không đổi endpoint/payload/điều kiện nghiệp vụ, chữ nhìn thấy
 * giữ nguyên (h1 thêm vào đều sr-only), không login thật.
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — không nhận đã kiểm bằng screen reader, không giả PASS;
 * test chỉ khóa cấu trúc heading/landmark/title trong mã.
 * Residual: section ngoài không tên bọc AppCard (section có
 * aria-label) ở trang tổng quan là generic, không thành
 * landmark trùng; đổi sang div sẽ phá assertion r7 S2 ngoài
 * phạm vi file test vòng này nên giữ nguyên.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const errorPage = read('src/app/error.tsx');
const loadingPage = read('src/app/loading.tsx');
const loginPage = read('src/app/login/page.tsx');

describe('MRQC r40 S3 a11y — trang lỗi có tiêu đề tài liệu tiếng Việt', () => {
  it('đặt document.title có dấu khi boundary mount, cùng effect focus h1', () => {
    expect(errorPage).toContain("document.title = 'Đã xảy ra lỗi — MRQC | Viet HIS';");
    expect(errorPage).toContain('headingRef.current?.focus();');
    expect(errorPage).toContain('<h1 ref={headingRef} tabIndex={-1} aria-describedby="mrqc-error-description"');
  });

  it('giữ nguyên main, nút Thử lại và liên kết về tổng quan', () => {
    expect(errorPage).toContain('<main className="flex min-h-svh');
    expect(errorPage).toContain('aria-label="Thử lại tải trang"');
    expect(errorPage).toContain('Về trang tổng quan');
  });
});

describe('MRQC r40 S3 a11y — trạng thái đang tải có heading định vị', () => {
  it('loading.tsx có h1 sr-only trong main, giữ nhãn status', () => {
    expect(loadingPage).toContain('<h1 className="sr-only">Đang tải trang</h1>');
    expect(loadingPage).toContain('<LoadingState label="Đang tải trang…" />');
    expect(loadingPage).toContain('<main className="min-h-svh');
  });
});

describe('MRQC r40 S3 a11y — fallback đăng nhập giữ landmark + heading', () => {
  it('fallback Suspense bọc trong main với h1 sr-only khớp title', () => {
    expect(loginPage).toContain("title: 'Đăng nhập — MRQC | Viet HIS'");
    expect(loginPage).toContain('<h1 className="sr-only">Đăng nhập</h1>');
    expect(loginPage).toContain('<LoadingState label="Đang tải trang đăng nhập…" />');
    expect(loginPage).toMatch(/fallback=\{\s*<main[\s\S]*<\/main>\s*\}/);
  });
});
