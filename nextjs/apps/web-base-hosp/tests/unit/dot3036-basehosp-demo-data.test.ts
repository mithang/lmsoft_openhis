import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3036 demo data/flow: khóa tài liệu dữ liệu demo mười sáu màn
 * và bộ script ZZFAKE3036 (seed/verify/cleanup) của web-base-hosp.
 * Quy trình sáu bước: Planning (rà SELECT chỉ đọc, danh mục demo
 * đã đủ dày nên không seed dữ liệu nghiệp vụ giả) → Review (senior
 * phê duyệt đúng một vai trò giả ZZFAKE3036_DEMO, bác bệnh nhân
 * giả/số liệu giả/tên bệnh viện giả) → Development (tài liệu +
 * ba script + khóa này) → Testing (khóa này + chạy khô script,
 * không ghi cơ sở dữ liệu, không đăng nhập) → Review (đối chiếu
 * mười sáu màn, câu nói trung thực từng màn) → Publishing (commit
 * cục bộ, không hợp nhất, không đẩy, không sang portal tiếp theo).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/demo-data-flow-dot3036.md');
const seed = read('scripts/fake-seed/seed-demo-zzfake3036.sql');
const verify = read('scripts/fake-seed/verify-demo-zzfake3036.sql');
const cleanup = read('scripts/fake-seed/cleanup-demo-zzfake3036.sql');

const SCREENS = [
  '/login',
  '/gioi-thieu',
  '/to-chuc',
  '/to-chuc/khoa-phong',
  '/to-chuc/nhan-vien',
  '/to-chuc/nguoi-dung',
  '/to-chuc/vai-tro',
  '/to-chuc/phan-quyen',
  '/to-chuc/menu',
  '/du-lieu-co-ban/thuoc',
  '/du-lieu-co-ban/chan-doan',
  '/thanh-toan/hang-muc-phi',
  '/thanh-toan/giuong-benh',
  '/thong-bao',
  '/he-thong/tu-van',
];

describe('dot3036 tài liệu dữ liệu demo', () => {
  it('đủ quy trình sáu bước, phê duyệt senior, không trình bày giả như thật', () => {
    for (const needle of [
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      'không trình bày dữ liệu giả như dữ liệu thật',
      'không seed thêm dữ liệu nghiệp vụ giả',
      'Dọn sạch toàn bộ ZZFAKE về không trước go-live',
      'Tiêu chí đạt của slice dữ liệu demo',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });

  it('phủ mười sáu màn kịch bản mười phút kèm nguồn dữ liệu và ZZFAKE dự kiến', () => {
    for (const route of SCREENS) {
      expect(doc, route).toContain(`| \`${route}\` |`);
    }
    expect(doc).toContain('| `/` |');
    for (const needle of [
      '0:00–1:00',
      '9:00–10:00',
      'ZZFAKE137',
      'ZZFAKE169A/B',
      'ZZFAKE3036_DEMO',
      '37.781',
      'không bấm lưu trên biểu mẫu dữ liệu',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });

  it('liệt kê cleanup mọi họ ZZFAKE trước go-live, trừ nhật ký kiểm toán', () => {
    for (const needle of [
      'cleanup-zzfake139.sql',
      'cleanup-zzfake142-root.sql',
      'cleanup-zzfake146-menu.sql',
      'cleanup-zzfake149-isroot-grant.sql',
      'cleanup-zzfake153.sql',
      'cleanup-zzfake169-consult.sql',
      'cleanup-demo-zzfake3036.sql',
      'Sys_Log',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});

describe('dot3036 script ZZFAKE3036', () => {
  it('seed mặc định chạy khô, idempotent, đúng một vai trò giả rõ dấu', () => {
    expect(seed).toContain('DECLARE @DryRun bit = 1');
    expect(seed).toContain('ZZFAKE3036_DEMO');
    expect(seed).toContain('30360000-0000-4000-8000-000000000001');
    expect(seed).toContain('IF NOT EXISTS');
    expect(seed).toContain('BEGIN TRANSACTION');
    expect(seed).toContain('THROW 53038');
    expect(seed.match(/INSERT INTO dbo\.Sys_Role/g)).toHaveLength(1);
    expect(seed).not.toMatch(/INSERT INTO dbo\.Sys_(User|Staff|UserRole|RoleAuthorize)\b/);
    expect(seed).not.toMatch(/\b(UPDATE|DELETE)\b/);
  });

  it('verify chỉ đọc: không INSERT/UPDATE/DELETE, có kiểm tra về không', () => {
    const verifyCode = verify
      .split('\n')
      .filter((line) => !line.trimStart().startsWith('--'))
      .join('\n');
    expect(verifyCode).not.toMatch(/\b(INSERT|UPDATE|DELETE)\b/);
    expect(verify).toContain('GO-LIVE ZERO CHECK');
    expect(verify).toContain('zzfake3036_role');
    for (const tbl of ['Sys_Organize', 'Sys_Staff', 'xt_yp', 'xt_zd', 'xt_sfxm', 'xt_cw', 'xt_zs']) {
      expect(verify, tbl).toContain(tbl);
    }
  });

  it('cleanup mặc định chạy khô, chỉ xóa đúng vai trò của seed này', () => {
    expect(cleanup).toContain('DECLARE @DryRun bit = 1');
    expect(cleanup).toContain('DELETE FROM dbo.Sys_RoleAuthorize WHERE RoleId = @roleId');
    expect(cleanup).toContain('DELETE FROM dbo.Sys_UserRole WHERE RoleId = @roleId');
    expect(cleanup).toContain("CreatorCode = @mark");
    expect(cleanup).not.toMatch(/DELETE FROM dbo\.Sys_(User|Staff|Organize|Department|Module)\b/);
    expect(cleanup).not.toContain('Sys_Log;');
  });

  it('không mật khẩu, không tài khoản đăng nhập trong bộ script', () => {
    for (const script of [seed, verify, cleanup]) {
      expect(script).not.toMatch(/password|UserPwd|Locked\s*=/i);
    }
  });
});
