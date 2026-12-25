import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2532 review78 slice2 X-19 Error/404/403.
 * Gốc: ErrorController HttpError->View(Error), NotFound/Forbidden chỉ
 * Content("Not Found"/"Forbidden"); ExceptionHandleMiddleware prod trả
 * thông điệp chung "Xin lỗi, hệ thống xử lý ngoại lệ! Vui lòng xem nhật
 * ký hệ thống.", chi tiết/stack chỉ vào log server đã scrub token/
 * password/JWT (LogTrackingAttribute cùng mẫu scrub).
 * Residual Next trước dot này: không global-error.tsx (lỗi root layout
 * rơi trang lỗi mặc định tiếng Anh của Next), error.tsx không ghi log
 * đối chiếu (digest không vào nhật ký client), 404/403 thiếu metadata
 * + mã trạng thái + hướng dẫn nghiệp vụ (403 không có lối đổi tài khoản).
 * Không lộ error.message/stack/secret ở bất kỳ bề mặt nào.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const ERR = 'src/app/error.tsx';
const GERR = 'src/app/global-error.tsx';
const NF = 'src/app/not-found.tsx';
// dot-2535: UI 403 ở boundary forbidden.tsx; metadata vẫn ở forbidden/page.tsx.
const FB = 'src/app/forbidden.tsx';
const FB_PAGE = 'src/app/forbidden/page.tsx';

describe('dot2532 error/global-error', () => {
  it('global-error tồn tại, tự chứa html/body lang=vi, digest + reset, không message/stack', () => {
    expect(existsSync(join(process.cwd(), GERR))).toBe(true);
    const s = read(GERR);
    expect(s).toContain("'use client'");
    expect(s).toContain('<html lang="vi">');
    expect(s).toContain('<body');
    expect(s).toContain('error.digest');
    expect(s).toContain('onClick={reset}');
    expect(s).toContain('Đã xảy ra lỗi');
    expect(s).not.toContain('error.message');
    expect(s).not.toContain('error.stack');
    expect(s).not.toContain('.stack');
  });

  it('error.tsx: mã 500, log chỉ digest (parity nhật ký gốc đã scrub), focus heading, không message/stack', () => {
    const s = read(ERR);
    expect(s).toContain('500');
    expect(s).toContain('useEffect');
    expect(s).toContain('console.error');
    expect(s).toContain('digest');
    expect(s).not.toContain('error.message');
    expect(s).not.toContain('error.stack');
    expect(s).toContain('tabIndex={-1}');
    expect(s).toContain('role="alert"');
    expect(s).toContain('Thử lại');
    expect(s).toContain('href="/"');
  });
});

describe('dot2532 not-found/forbidden', () => {
  it('404: metadata tiếng Việt + mã 404 + hướng dẫn kiểm tra địa chỉ', () => {
    const s = read(NF);
    expect(s).toContain('export const metadata');
    expect(s).toContain('404');
    expect(s).toContain('Không tìm thấy trang');
    expect(s).toContain('href="/"');
    expect(s).not.toContain('>Not Found<');
  });

  it('403: metadata + mã 403 + liên hệ quản trị (không gửi mật khẩu) + đổi tài khoản /login + trang chủ', () => {
    const s = read(FB);
    expect(read(FB_PAGE)).toContain('export const metadata');
    expect(s).toContain('403');
    expect(s).toContain('Không có quyền truy cập');
    expect(s).toContain('quản trị hệ thống');
    expect(s).toContain('mật khẩu');
    expect(s).toContain('href="/login"');
    expect(s).toContain('href="/"');
    expect(s).not.toContain('>Forbidden<');
  });

  it('mọi bề mặt: nút/link chạm >=44px, không chữ Hán, không stack/secret', () => {
    for (const p of [ERR, NF, FB]) {
      const s = read(p);
      expect(s, p).toContain('min-h-[44px]');
      expect(s, p).not.toMatch(/[一-鿿]/);
      expect(s, p).not.toContain('exStackTrace');
    }
  });
});
