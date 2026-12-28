import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error script .mjs không có khai báo kiểu
import {
  SCREENS,
  VIEWPORTS,
  buildPlan,
  parseArgs,
  validateOpts,
} from '../../scripts/demo-screenshots.mjs';

/**
 * dot-3031 slice11 demo-ready 2026-12-30: khóa tài liệu checklist
 * demo tiếng Việt có dấu + khung script chụp ảnh an toàn.
 * Quy trình sáu bước: Planning (một portal đầu tiên, flow quản trị
 * thật) → Review (senior phê duyệt kịch bản mười phút, mười sáu
 * màn, ZZFAKE rõ ràng) → Development (tài liệu + script + test) →
 * Testing (khóa này, chạy khô script, không đăng nhập trong slice)
 * → Review (không tuyên bố sẵn sàng khi chưa có bằng chứng trực
 * tiếp) → Publishing (commit cục bộ, không hợp nhất, không đẩy).
 */

const appRoot = join(__dirname, '..', '..');
const docPath = join(appRoot, 'docs', 'demo-ready-2026-12-30.md');
const doc = existsSync(docPath) ? readFileSync(docPath, 'utf8') : '';
const script = readFileSync(
  join(appRoot, 'scripts', 'demo-screenshots.mjs'),
  'utf8',
);

describe('dot3031 demo-ready tài liệu', () => {
  it('đủ mục bắt buộc: giao diện, tiếng Việt, gstack, ZZFAKE, rủi ro, tiêu chí', () => {
    for (const needle of [
      'Demo-ready 2026-12-30',
      'Không chuyển',
      'sang portal tiếp theo',
      'Giao diện và trải nghiệm (chuẩn senior)',
      'Tiếng Việt có dấu',
      'Pilot gstack',
      'Dữ liệu demo ZZFAKE rõ ràng',
      'Kịch bản giới thiệu mười phút',
      'Danh sách màn hình cần chụp sau đăng nhập',
      'Rủi ro và điểm chặn',
      'Tiêu chí sẵn sàng demo',
      'chưa sẵn sàng',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });

  it('kịch bản mười phút phủ flow thật từ đăng nhập tới hội chẩn', () => {
    for (const route of [
      '/login',
      '/gioi-thieu',
      '/to-chuc/khoa-phong',
      '/to-chuc/nhan-vien',
      '/to-chuc/phan-quyen',
      '/du-lieu-co-ban/thuoc',
      '/thanh-toan/giuong-benh',
      '/he-thong/tu-van',
    ]) {
      expect(doc, route).toContain(route);
    }
    expect(doc).toContain('9:00–10:00');
  });

  it('mười sáu màn trong tài liệu khớp danh sách script, ba mươi hai ảnh', () => {
    expect(SCREENS).toHaveLength(16);
    expect(VIEWPORTS).toEqual([
      { name: 'desktop', width: 1440, height: 900 },
      { name: 'mobile', width: 390, height: 844 },
    ]);
    for (const screen of SCREENS) {
      expect(doc, screen.route).toContain(`| \`${screen.route}\` |`);
      expect(doc, screen.name).toContain(screen.name);
    }
    expect(buildPlan(parseArgs([])).totalShots).toBe(32);
  });
});

describe('dot3031 script chụp ảnh an toàn', () => {
  it('mặc định chạy khô: không đăng nhập, không cần mật khẩu', () => {
    const opts = parseArgs([]);
    expect(opts.execute).toBe(false);
    expect(validateOpts(opts, {})).toEqual({
      mode: 'dry-run',
      loginAttempts: 0,
    });
  });

  it('chạy thật bằng phiên sẵn thì không đăng nhập lần nào', () => {
    const opts = parseArgs([
      '--execute',
      '--storage-state',
      '/tmp/phien.json',
      '--out-dir',
      '/tmp/anh',
    ]);
    expect(validateOpts(opts, {})).toEqual({
      mode: 'storage-state',
      loginAttempts: 0,
    });
  });

  it('đăng nhập một lần cần xác nhận tường minh và mật khẩu qua môi trường', () => {
    const base = ['--execute', '--single-login', '--out-dir', '/tmp/anh'];
    expect(() => validateOpts(parseArgs(base), {})).toThrow(
      'confirm-single-login',
    );
    expect(() =>
      validateOpts(parseArgs([...base, '--confirm-single-login']), {}),
    ).toThrow('BASEHOSP_E2E_PASSWORD');
    expect(
      validateOpts(parseArgs([...base, '--confirm-single-login']), {
        BASEHOSP_E2E_PASSWORD: 'chi-de-kiem-tra-khoa',
      }),
    ).toEqual({ mode: 'single-login', loginAttempts: 1 });
  });

  it('không cho trộn hai cách xác thực, không gửi mật khẩu ra ngoài máy', () => {
    expect(() =>
      validateOpts(
        parseArgs([
          '--execute',
          '--storage-state',
          '/tmp/phien.json',
          '--single-login',
          '--out-dir',
          '/tmp/anh',
        ]),
        {},
      ),
    ).toThrow('chỉ chọn một cách xác thực');
    expect(() =>
      validateOpts(parseArgs(['--base-url', 'http://example.com:3533']), {}),
    ).toThrow('allow-remote');
  });

  it('script chỉ có một điểm gửi đăng nhập, chặn ghi, không thử lại', () => {
    expect(script.match(/\/api\/auth\/login/g)).toHaveLength(1);
    expect(script).toContain('không thử lại');
    expect(script).toContain('blockedWrites');
    expect(script).toContain('bị đá về /login');
    expect(script).not.toMatch(/password\s*[:=]\s*['"][^'"]+['"]/);
  });
});
