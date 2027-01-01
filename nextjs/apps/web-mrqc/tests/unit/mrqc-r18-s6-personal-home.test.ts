import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ownProfileOf } from '@/lib/personal-info';
import { qcIndicatorBars } from '@/lib/home-default';

/**
 * Vòng 18 S6 web-mrqc — đóng mục 30 SysUser/PersonalInfo và mục 43
 * Home/Default ở mức mã nguồn.
 * Mục 30: trang thông tin cá nhân của CHÍNH tài khoản đăng nhập
 * (danh tính từ phiên máy chủ, hồ sơ thật, vai trò thật), không nhận
 * tài khoản từ URL/query và không hiện hồ sơ người khác khi mã người
 * dùng lệch phiên.
 * Mục 43: đối chiếu từng khối Default.cshtml gốc — khối trình diễn
 * cứng/ngẫu nhiên không chép sang; thay bằng chỉ số QC dữ liệu thật,
 * khối loại trừ ghi quyết định trong docs.
 */
const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

describe('mục 30 — thông tin cá nhân của chính tài khoản', () => {
  it('chỉ nhận hồ sơ khớp cả tài khoản lẫn mã người dùng của phiên', () => {
    const rows = [
      { account: '000000   ', id: 'u-khac', name: 'Người khác' },
      { account: '000000', id: 'u-minh', name: 'Chính mình' },
    ];
    expect(ownProfileOf(rows, '000000', 'u-minh')?.name).toBe('Chính mình');
    // Khớp tài khoản nhưng lệch mã người dùng phiên: không hiện hồ sơ người khác.
    expect(ownProfileOf(rows, '000000', 'u-khong-co')).toBeUndefined();
    expect(ownProfileOf(rows, '  ', 'u-minh')).toBeUndefined();
    expect(ownProfileOf(rows, '000000', '')).toBeUndefined();
  });

  it('có trang /thong-tin-ca-nhan mẫu 3, dữ liệu thật, chỉ đọc, tiếng Việt có dấu', () => {
    const pagePath = 'src/app/thong-tin-ca-nhan/page.tsx';
    expect(existsSync(join(appRoot, pagePath))).toBe(true);
    const page = read(pagePath);
    expect(page).toContain('requireOperator()');
    expect(page).toContain('fetchSysUserPage');
    expect(page).toContain('ownProfileOf');
    expect(page).toContain('callSsoAdmin');
    expect(page).toContain('parseHeldRoles');
    expect(page).toContain('<Shell');
    for (const label of [
      'Thông tin cá nhân',
      'Tài khoản đăng nhập',
      'Tên nhân viên',
      'Mã nhân viên',
      'Khoa / Phòng',
      'Cơ sở y tế',
      'Vai trò đang giữ',
      'Trạng thái khóa',
      'Chỉ đọc',
    ]) {
      expect(page, label).toContain(label);
    }
    // Không nhận tài khoản đích từ URL/query, không form mật khẩu bịa.
    expect(page).not.toContain('searchParams');
    expect(page).not.toContain('userPassword');
    expect(page).not.toContain('userSecretkey');
  });

  it('Shell có lối vào thông tin cá nhân như header gốc', () => {
    const shell = read('src/components/Shell.tsx');
    expect(shell).toContain("href: '/thong-tin-ca-nhan'");
    expect(shell).toContain("label: 'Thông tin cá nhân'");
  });
});

describe('mục 43 — Home/Default đối chiếu từng khối', () => {
  it('thanh chỉ số QC: lỗi nguồn là null (không thành 0), 0 thật giữ 0', () => {
    const bars = qcIndicatorBars({
      pendingApplies: 3,
      approvedApplies: 1,
      unreadNotices: 0,
      sysConfigs: null,
    });
    expect(bars.map((b) => [b.key, b.value])).toEqual([
      ['pendingApplies', 3],
      ['approvedApplies', 1],
      ['unreadNotices', 0],
      ['sysConfigs', null],
    ]);
    expect(bars[0].widthPercent).toBe(100);
    expect(bars[1].widthPercent).toBeCloseTo(33.333, 2);
    expect(bars[2].widthPercent).toBe(0);
    expect(bars[3].widthPercent).toBeNull();
  });

  it('tổng quan nối chỉ số QC thật, không chép chỉ số trình diễn cứng gốc', () => {
    const home = read('src/app/page.tsx');
    expect(home).toContain('getBlApplyList');
    expect(home).toContain('getNoticeUnReadProc');
    expect(home).toContain('getSysConfigList');
    expect(home).toContain('qcIndicatorBars');
    // Nhãn chỉ số nằm trong lib/home-default.ts (qcIndicatorBars),
    // tiêu đề khối + lối vào thông tin cá nhân nằm trên trang.
    const homeWithLib = home + read('src/lib/home-default.ts');
    for (const label of [
      'Chỉ số kiểm soát chất lượng (dữ liệu thật)',
      'Đơn xin chưa phê duyệt',
      'Đơn xin đã phê duyệt',
      'Thông báo chưa đọc',
      'Cấu hình hệ thống',
      'Thông tin cá nhân',
    ]) {
      expect(homeWithLib, label).toContain(label);
    }
    // Chỉ số cứng + nhãn trình diễn của Default.cshtml không sang Next.js.
    for (const demo of ['Đăng ký khám ngoại trú', 'Thu phí ngoại trú', 'Quyết toán xuất viện', 'Văn hóa doanh nghiệp', 'Math.random']) {
      expect(home, demo).not.toContain(demo);
    }
  });

  it('docs ghi đối chiếu từng khối gốc và quyết định loại trừ có căn cứ', () => {
    const doc = read('docs/doi-chieu-muc-30-43-vong-18.md');
    for (const block of [
      'Chỉ số thời gian thực của dữ liệu quan trọng',
      'Thống kê đăng ký khám',
      'Thống kê theo loại đăng ký khám',
      'Cập nhật hệ thống',
      'Thông báo chung',
      'Văn hóa doanh nghiệp',
      'Math.random',
      'PersonalInfo',
      'RevisePassword',
      'PASS mức mã nguồn',
      'live-check',
    ]) {
      expect(doc, block).toContain(block);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
  });
});
