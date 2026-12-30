import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3302 PREMIUM mobile/responsive + thông báo + trang phụ
 * (senior tự approve, mẫu ứng dụng HIS/EMR di động + NHS/GOV.UK):
 * thanh điều hướng đáy điện thoại 4 đích thật, danh sách thẻ thay
 * bảng cuộn ngang ở khổ hẹp, banner đầu trang, typography rõ,
 * đích chạm ≥44px, tiếng Việt có dấu. Chỉ trình bày: không đổi
 * nghiệp vụ/API/route, testid/hợp đồng cũ giữ nguyên.
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

const bottomNav = read('src/components/MobileBottomNav.tsx');
const shell = read('src/components/Shell.tsx');
const noticePage = read('src/app/thong-bao/page.tsx');
const noticeCenter = read('src/components/NoticeCenter.tsx');
const noticeRealtime = read('src/components/NoticeRealtime.tsx');
const noticeSend = read('src/components/NoticeSendForm.tsx');
const orgsPage = read('src/app/chon-co-so/page.tsx');
const orgsClient = read('src/components/OrgsClient.tsx');
const globals = read('src/app/globals.css');

describe('dot-3302 bottom nav điện thoại', () => {
  it('4 đích thật có dấu, không nút giả/tìm kiếm giả', () => {
    for (const [href, label] of [
      ['/', 'Trang chủ'],
      ['/thong-bao', 'Thông báo'],
      ['/chon-co-so', 'Cơ sở'],
      ['/gioi-thieu', 'Giới thiệu'],
    ]) {
      expect(bottomNav).toContain(`href: '${href}'`);
      expect(bottomNav).toContain(`label: '${label}'`);
    }
    expect(bottomNav).not.toContain('type="search"');
    expect(bottomNav).not.toMatch(/href: '\/tim-kiem/);
  });

  it('chỉ hiện dưới lg, cố định đáy, safe-area, ẩn khi in', () => {
    expect(bottomNav).toContain('fixed inset-x-0 bottom-0');
    expect(bottomNav).toContain('lg:hidden');
    expect(bottomNav).toContain('print:hidden');
    expect(bottomNav).toContain('env(safe-area-inset-bottom)');
    expect(bottomNav).toContain('aria-label="Điều hướng nhanh trên điện thoại"');
    expect(bottomNav).toContain('data-testid="mobile-bottom-nav"');
  });

  it('đích chạm ≥44px (cao 56), mục đang mở aria-current + đậm', () => {
    expect(bottomNav).toContain('min-h-[56px] min-w-[44px]');
    expect(bottomNav).toContain('touch-manipulation');
    expect(bottomNav).toContain("aria-current={active ? 'page' : undefined}");
    expect(bottomNav).toContain('border-[#003087] font-bold text-[#003087]');
    expect(bottomNav).toContain('usePathname');
    expect(bottomNav).toContain('isMobileBottomNavActive');
    // Shell không chứa usePathname (hợp đồng dot-3290), chỉ render nav.
    expect(shell).not.toContain('usePathname');
    expect(shell).toContain('<MobileBottomNav />');
    expect(shell).toContain('pb-[calc(6.5rem+env(safe-area-inset-bottom))]');
  });
});

describe('dot-3302 thông báo: banner + card list', () => {
  it('đầu trang trắng vạch xanh đậm, tiêu đề clamp, tài khoản thật', () => {
    expect(noticePage).toContain('w-full border border-[#D7E6F0] border-t-4 border-t-[#003087] bg-white');
    expect(noticePage).toContain('Thông báo hệ thống');
    expect(noticePage).toContain('text-[clamp(1.5rem,6vw,2rem)]');
    expect(noticePage).toContain('Tài khoản hiện tại:');
    expect(noticePage).toContain('min-h-[44px]');
  });

  it('nhóm + hộp tin: thẻ ở điện thoại, bảng từ sm, testid cũ giữ', () => {
    expect(noticeCenter).toContain('data-testid="thong-bao-groups-cards"');
    expect(noticeCenter).toContain('data-testid="thong-bao-inbox-cards"');
    expect(noticeCenter).toContain('sm:hidden');
    expect(noticeCenter).toContain('hidden overflow-x-auto');
    expect(noticeCenter).toContain('sm:block');
    for (const id of [
      'thong-bao-count',
      'thong-bao-loading',
      'thong-bao-error',
      'thong-bao-groups',
      'thong-bao-groups-empty',
      'thong-bao-inbox',
      'thong-bao-inbox-empty',
      'thong-bao-inbox-truncated',
    ]) {
      expect(noticeCenter).toContain(`data-testid="${id}"`);
    }
    // API/nghiệp vụ nguyên vẹn.
    expect(noticeCenter).toContain("fetch('/api/thong-bao'");
    expect(noticeCenter).toContain('min-h-[48px]');
  });

  it('realtime + gửi thông báo: thẻ his-surface, nút ≥48px', () => {
    expect(noticeRealtime).toContain('his-surface mt-8');
    expect(noticeRealtime).toContain('data-testid="thong-bao-realtime-list"');
    expect(noticeRealtime).toContain('min-h-[48px]');
    expect(noticeSend).toContain('his-surface mt-8');
    expect(noticeSend).toContain('Gửi thông báo');
    expect(noticeSend).toContain('min-h-[48px]');
  });
});

describe('dot-3302 trang phụ: cơ sở + 404/403/500 + đổi mật khẩu', () => {
  it('chọn cơ sở: đầu trắng + thẻ điện thoại + bảng từ sm + rỗng mobile', () => {
    expect(orgsPage).toContain('w-full border border-[#D7E6F0] border-t-4 border-t-[#003087] bg-white');
    expect(orgsPage).toContain('Chọn cơ sở y tế');
    expect(orgsClient).toContain('data-testid="orgs-cards"');
    expect(orgsClient).toContain('data-testid="orgs-cards-empty"');
    expect(orgsClient).toContain('data-testid="orgs-table"');
    expect(orgsClient).toContain("fetch('/api/co-so')");
    expect(orgsClient).toContain('min-h-[48px]');
  });

  it('404/403/500: banner mã lớn, nút ≥48px toàn chiều ngang mobile', () => {
    const notFound = read('src/app/not-found.tsx');
    const forbidden = read('src/app/forbidden.tsx');
    const error = read('src/app/error.tsx');
    for (const [src, code, title] of [
      [notFound, '404', 'Không tìm thấy trang'],
      [forbidden, '403', 'Không có quyền truy cập'],
      [error, '500', 'Đã xảy ra lỗi'],
    ]) {
      expect(src).toContain(code);
      expect(src).toContain(title);
      expect(src).toContain('text-5xl font-extrabold');
      expect(src).toContain('min-h-[44px] w-full');
      expect(src).toContain('py-3 text-[15px]');
      expect(src).toContain('min-h-dvh');
      expect(src).toContain('env(safe-area-inset-bottom)');
    }
    expect(error).toContain('onClick={reset}');
    expect(error).not.toContain('error.message');
  });

  it('đổi mật khẩu: đầu trắng bảo mật, không Shell/bottom nav phiên hạn chế', () => {
    const page = read('src/app/doi-mat-khau/page.tsx');
    expect(page).toContain('w-full border border-[#D7E6F0] border-t-4 border-t-[#003087] bg-white');
    expect(page).toContain('Bảo mật tài khoản · Base HOSP');
    expect(page).toContain('Đổi mật khẩu');
    expect(page).not.toContain('<Shell');
    expect(page).not.toContain('MobileBottomNav');
  });

  it('globals: typography mobile + sàn chạm liên kết-nút + ẩn nav khi in', () => {
    expect(globals).toContain('dot-3302');
    expect(globals).toContain('-webkit-text-size-adjust: 100%');
    expect(globals).toContain('@media (max-width: 639px)');
    expect(globals).toContain("nav[data-testid='mobile-bottom-nav']");
    // Guard cũ không bị gỡ.
    expect(globals).toContain('overflow-x: clip');
    expect(globals).toContain('min-height: 44px');
  });
});
