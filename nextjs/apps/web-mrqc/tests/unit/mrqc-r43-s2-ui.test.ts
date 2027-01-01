import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 43 — S2 UI mẫu 3, src/components + src/app
 * (trừ Shell.tsx/globals.css, không đụng aria/live-region).
 * Rà tại nền a67fb1c21, bốn khe thật còn sót:
 * - UserDetailClient: nhãn checkbox vai trò chỉ break-words,
 *   thiếu [overflow-wrap:anywhere] như danh sách xác nhận ngay
 *   dưới — tên/mã vai trò chuỗi liền dài trong lưới 2 cột ép
 *   tràn ngang mobile (span con kế thừa overflow-wrap từ nhãn).
 * - UsersClient/trang chủ: ba select lọc (khoa, số dòng/trang,
 *   loại thuốc) thiếu autoComplete="off" như mọi select anh em
 *   (ManageBrowse/ChamDiem/HangMuc/TinNhan) — trình duyệt có
 *   thể gợi ý/điền lại giá trị lọc cũ che mất lựa chọn thật.
 * - UserSelectorClient: ô tìm theo tên/mã là ô search duy nhất
 *   chưa có enterKeyHint="search" như mọi ô tìm kiếm anh em
 *   (UsersClient, trang chủ, BllxTree, PatientSearch…) — bàn
 *   phím mobile hiện phím Enter chung thay vì phím Tìm.
 * - ManageBrowse: ô tiêu chí tìm kiếm trong biểu mẫu role=search
 *   cũng thiếu enterKeyHint="search" (ô lọc client-side ngay
 *   dưới đã có) — Enter gửi tìm kiếm nhưng bàn phím mobile
 *   không gợi ý hành động tìm.
 * Mẫu 3 giữ nguyên: header #003087, menu ngang không sidebar,
 * trắng chủ đạo, một xanh, không gradient/đa màu trang trí,
 * tiếng Việt có dấu, đích chạm 44px, chữ nhập text-base.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const userDetail = read('src/app/nguoi-dung/[account]/UserDetailClient.tsx');
const usersClient = read('src/app/nguoi-dung/UsersClient.tsx');
const home = read('src/app/page.tsx');
const selector = read('src/app/nguoi-dung/chon/UserSelectorClient.tsx');
const manageBrowse = read('src/components/ManageBrowse.tsx');

describe('MRQC r43 S2 — nhãn vai trò bẻ chuỗi liền', () => {
  it('nhãn checkbox vai trò có [overflow-wrap:anywhere] như danh sách xác nhận', () => {
    expect(userDetail).toContain(
      'className={`flex min-h-[44px] min-w-0 max-w-full items-center gap-2 break-words [overflow-wrap:anywhere] text-sm text-slate-800',
    );
  });

  it('đích chạm nhãn vẫn 44px, tên/mã vai trò giữ nguyên', () => {
    expect(userDetail).toContain('min-h-[44px]');
    expect(userDetail).toContain('<span>{o.name}');
  });
});

describe('MRQC r43 S2 — select lọc tắt gợi ý trình duyệt', () => {
  it('select khoa và số dòng/trang có autoComplete off, giữ 44px/text-base', () => {
    for (const testId of ['nguoi-dung-dept', 'nguoi-dung-pagesize']) {
      const at = usersClient.indexOf(`data-testid="${testId}"`);
      expect(at).toBeGreaterThan(-1);
      const select = usersClient.slice(at, at + 600);
      expect(select).toContain('autoComplete="off"');
      expect(select).toContain('min-h-[44px]');
      expect(select).toContain('text-base');
    }
  });

  it('select loại thuốc trang chủ có autoComplete off, giữ nhãn tiếng Việt', () => {
    const at = home.indexOf('id="yplx"');
    expect(at).toBeGreaterThan(-1);
    const select = home.slice(at, at + 400);
    expect(select).toContain('autoComplete="off"');
    expect(select).toContain('min-h-[44px]');
    expect(home).toContain('Tất cả loại thuốc');
  });
});

describe('MRQC r43 S2 — ô tìm kiếm gợi ý phím Tìm trên mobile', () => {
  it('ô tìm người dùng có enterKeyHint search, giữ 44px/text-base', () => {
    const at = selector.indexOf('id="user-selector-keyword"');
    expect(at).toBeGreaterThan(-1);
    const input = selector.slice(at, selector.indexOf('/>', at));
    expect(input).toContain('type="search"');
    expect(input).toContain('enterKeyHint="search"');
    expect(input).toContain('min-h-[44px]');
    expect(input).toContain('text-base');
  });

  it('ô tiêu chí ManageBrowse có enterKeyHint search như ô lọc client-side', () => {
    const at = manageBrowse.indexOf("type={f.type === 'date' ? 'date' : 'text'}");
    expect(at).toBeGreaterThan(-1);
    const input = manageBrowse.slice(at, manageBrowse.indexOf('/>', at));
    // MRQC r51 S2: gợi ý Tìm chỉ cho ô chữ, ô ngày không gắn.
    expect(input).toContain("enterKeyHint={f.type === 'date' ? undefined : 'search'}");
    expect(input).toContain('min-h-[44px]');
    expect(input).toContain('text-base');
    // Ô lọc client-side đã có từ trước, giữ nguyên.
    expect(manageBrowse).toContain('enterKeyHint="search"');
  });
});

describe('MRQC r43 S2 — mẫu 3 khóa regression', () => {
  it('một xanh #003087, không gradient, không text-xs', () => {
    for (const src of [userDetail, usersClient, home, selector, manageBrowse]) {
      expect(src).not.toContain('gradient');
      expect(src).not.toMatch(/\btext-xs\b/);
    }
    expect(selector).toContain('#003087');
    expect(manageBrowse).toContain('#003087');
  });
});
