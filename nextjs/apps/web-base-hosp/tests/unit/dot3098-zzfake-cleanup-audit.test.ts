import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3098 rà sổ ZZFAKE web-base-hosp, cơ sở V2.2 b91e525f7.
 * Quy trình 6 bước: Planning (sổ dot-3095/dot-3036, nhật ký
 * vòng 137, script vòng 147 ngoài repo, 17 script fake-seed)
 * → Review (senior tự phê duyệt: họ 137 theo khóa cố định,
 * ZZFAKE_TOP theo marker ZZFAKE147, không sửa cleanup họ cũ,
 * cổng điều phối chạy khô mặc định, phần ủy quyền xử lý tay)
 * → Development (chỉ docs/script cleanup + khóa này) →
 * Testing (khóa này: chạy khô mặc định trả về trước lệnh xóa,
 * verify chỉ đọc, cổng điều phối in kế hoạch không gọi DB và
 * từ chối chạy thật thiếu cờ; không login/ghi DB, không chạy
 * cleanup/verify thật) → Review (truy vết khoa/phòng ZZFAKE
 * là họ 142, tồn đọng ghi thẳng) → Publishing (commit cục bộ
 * chờ parent; không merge/push, HO71 không đụng).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const norm = (text: string) => text.replace(/\s+/g, ' ');
// Bỏ comment SQL để kiểm tra lệnh ghi thật, không tính chữ
// DELETE/UPDATE nhắc trong phần giải thích.
const sqlCode = (text: string) =>
  text
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n');

const doc = read('docs/zzfake-cleanup-audit-dot3098.md');
const cleanup137 = read('scripts/fake-seed/cleanup-zzfake137-top.sql');
const verify137 = read('scripts/fake-seed/verify-zzfake137-top.sql');
const verifyAll = read('scripts/fake-seed/verify-zzfake-all-zero.sql');
const wrapper = read('scripts/fake-seed/cleanup-zzfake-all.sh');

const FAMILIES = [
  'ZZFAKE137',
  'ZZFAKE_TOP',
  'ZZFAKE139',
  'ZZFAKE142',
  'ZZFAKE146',
  'ZZFAKE149',
  'ZZFAKE153',
  'ZZFAKE169',
  'ZZFAKE3036',
  'Must-change',
];
const SCRIPTS = [
  'cleanup-zzfake137-top.sql',
  'verify-zzfake137-top.sql',
  'verify-zzfake-all-zero.sql',
  'cleanup-zzfake-all.sh',
  'cleanup-zzfake139.sql',
  'cleanup-zzfake142-root.sql',
  'cleanup-zzfake146-menu.sql',
  'cleanup-zzfake149-isroot-grant.sql',
  'cleanup-zzfake153.sql',
  'cleanup-zzfake169-consult.sql',
  'cleanup-demo-zzfake3036.sql',
  'cleanup-zzfake-must-change.sql',
  'verify-zzfake139.sql',
  'verify-zzfake142-root.sql',
  'verify-zzfake146-menu.sql',
  'verify-zzfake149-isroot-grant.sql',
  'verify-zzfake153.sql',
  'verify-zzfake169-consult.sql',
  'verify-demo-zzfake3036.sql',
  'verify-zzfake-must-change.sql',
];

describe('dot3098 sổ ZZFAKE và script bổ sung', () => {
  it('tài liệu đủ sáu bước, mọi họ, nguyên tắc không trình giả là thật', () => {
    for (const needle of [
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      'không trình bày dữ liệu giả như dữ liệu thật',
      'đếm về không trước go-live',
      'không chạy cleanup thật',
      'không ghi cơ sở dữ liệu',
      'Khoa/phòng mã `ZZFAKE` chưa rõ họ:** đã truy vết, đây là họ 142',
      '14200000-0000-4000-8000-000000000005',
      '14700000-0000-4000-8000-000000000001',
      'ZZFAKE147',
      ...FAMILIES,
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('mọi script trong sổ tồn tại thật và được nhắc trong tài liệu/cổng', () => {
    for (const script of SCRIPTS) {
      expect(
        existsSync(join(appRoot, 'scripts/fake-seed', script)),
        script,
      ).toBe(true);
      expect(doc + wrapper, script).toContain(script);
    }
  });

  it('cleanup 137/TOP mặc định chạy khô, trả về trước mọi lệnh xóa', () => {
    const code = sqlCode(cleanup137);
    expect(code).toContain('DECLARE @DryRun bit = 1');
    const dryReturn = code.indexOf('IF @DryRun = 1');
    const firstDelete = code.indexOf('DELETE FROM');
    expect(dryReturn).toBeGreaterThan(-1);
    expect(firstDelete).toBeGreaterThan(dryReturn);
    expect(code.slice(dryReturn, firstDelete)).toContain('RETURN;');
    // Khóa cố định vòng 137 + marker vòng 147, luôn kèm người tạo.
    for (const needle of [
      '13700000-0000-4000-8000-000000000001',
      '13700000-0000-4000-8000-000000000002',
      '13700000-0000-4000-8000-000000000003',
      '14700000-0000-4000-8000-000000000001',
      "CreatorCode = @mark137",
      "CreatorCode = @mark147",
      'BEGIN TRANSACTION;',
      'COMMIT TRANSACTION;',
      'KEEP ZZFAKE_TOP',
    ]) {
      expect(code, needle).toContain(needle);
    }
    // Không xóa nhật ký kiểm toán, không xóa ủy quyền '*' app 1/2.
    expect(code).not.toContain('DELETE FROM dbo.Sys_Log');
    expect(code).not.toMatch(/OrganizeId\s*=\s*'\*'/);
  });

  it('verify 137/TOP và verify toàn bộ chỉ đọc, có kiểm tra về không', () => {
    for (const [name, sql] of [
      ['verify137', verify137],
      ['verifyAll', verifyAll],
    ] as const) {
      const code = sqlCode(sql);
      expect(code, name).not.toMatch(
        /\b(INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE|MERGE)\b/,
      );
      expect(code, name).toContain('must_be_0');
      expect(code, name).toContain('Sys_Log');
    }
    // Phạm vi toàn bộ: mọi bảng/họ trong sổ + Sett + sentinel.
    for (const needle of [
      'Sys_Organize',
      'Sys_Department',
      'Sys_Duty',
      'Sys_Staff',
      'Sys_User',
      'Sys_Role',
      'Sys_Module',
      'Sys_OrganizeApplication',
      'Sys_OrganizeAuthorize',
      'kf_sfxm',
      'kf_sffl',
      'xt_zyzh',
      'xt_zs',
      'xt_accessregistor',
      'sys_kmglmx',
      '139139139',
      'Sys_StaffConsult',
      'Dzcf_CFYP_output',
      'extended_properties',
      'MustChangePassword',
      'total_zzfake_left_must_be_0',
      'NO-GO',
    ]) {
      expect(verifyAll, needle).toContain(needle);
    }
  });

  it('cổng điều phối: thứ tự phụ thuộc, 153 trước 139, 137 sau 142', () => {
    const order = [
      'cleanup-zzfake-must-change.sql',
      'cleanup-demo-zzfake3036.sql',
      'cleanup-zzfake169-consult.sql',
      'cleanup-zzfake149-isroot-grant.sql',
      'cleanup-zzfake146-menu.sql',
      'cleanup-zzfake142-root.sql',
      'cleanup-zzfake137-top.sql',
      'cleanup-zzfake153.sql',
      'cleanup-zzfake139.sql',
      'verify-zzfake-all-zero.sql',
    ];
    let last = -1;
    for (const script of order) {
      const at = wrapper.indexOf(script);
      expect(at, script).toBeGreaterThan(last);
      last = at;
    }
    expect(wrapper).toContain('ZZFAKE_CLEANUP_EXECUTE');
    expect(wrapper).toContain('sed');
    expect(wrapper).toContain('@DryRun bit = 1');
  });

  it('chạy cổng mặc định chỉ in kế hoạch, không gọi DB; thiếu cờ thì từ chối chạy thật', () => {
    const script = join(appRoot, 'scripts/fake-seed/cleanup-zzfake-all.sh');
    // RS2_SQL trỏ vào lệnh không tồn tại: chạy khô vẫn phải
    // thành công vì không hề gọi tới nó.
    const out = execFileSync('bash', [script], {
      encoding: 'utf8',
      env: { ...process.env, RS2_SQL: '/nonexistent/rs2-sql.sh' },
    });
    expect(out).toContain('DRY-RUN');
    expect(out).toContain('0 ghi DB');
    expect(out).toContain('cleanup-zzfake137-top.sql');
    expect(out).toContain('verify-zzfake-all-zero.sql');

    let refused = '';
    try {
      execFileSync('bash', [script, '--execute'], {
        encoding: 'utf8',
        env: {
          ...process.env,
          RS2_SQL: '/nonexistent/rs2-sql.sh',
          ZZFAKE_CLEANUP_EXECUTE: '',
        },
      });
    } catch (error) {
      const e = error as { status?: number; stderr?: string };
      expect(e.status).toBe(2);
      refused = e.stderr ?? '';
    }
    expect(refused).toContain('TU CHOI');
  });
});
