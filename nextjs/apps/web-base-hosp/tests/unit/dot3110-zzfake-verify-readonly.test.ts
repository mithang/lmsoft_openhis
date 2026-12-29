import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3110 slice4 verify ZZFAKE chỉ đọc web-base-hosp, cơ sở
 * V2.2 4f1ae90da. Quy trình 6 bước: Planning (sổ dot-3095,
 * dot-3098, dot-3104, 28 tệp fake-seed) → Review (senior tự
 * phê duyệt: verify chỉ đọc khóa cả payload sp_executesql,
 * cổng điều phối thừa đối số bị từ chối thay vì bỏ qua lặng
 * lẽ) → Development (chỉ guard số đối số của cổng điều phối +
 * tài liệu + khóa này; không seed mới) → Testing (khóa này:
 * verify không ghi kể cả SQL động, cleanup đúng một cờ khô và
 * trả về trước lệnh ghi/thực thi đầu tiên, cổng khô mặc định
 * kể cả khi cờ xác nhận bật mà thiếu --execute, từ chối thiếu
 * cờ/thừa đối số/đối số lạ trước mọi lệnh gọi DB; không
 * login/ghi DB, không chạy cleanup/verify thật) → Review
 * (phân biệt chặn demo và chặn go-live, tồn đọng ghi thẳng)
 * → Publishing (commit cục bộ chờ parent; không merge/push,
 * HO71 không đụng, 7 API tắt giữ nguyên).
 */

const appRoot = join(__dirname, '..', '..');
const seedDir = join(appRoot, 'scripts/fake-seed');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const norm = (text: string) => text.replace(/\s+/g, ' ');
// Bỏ comment SQL để kiểm tra lệnh thật, không tính chữ
// DELETE/UPDATE nhắc trong phần giải thích.
const sqlCode = (text: string) =>
  text
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n');
const count = (text: string, needle: string) =>
  text.split(needle).length - 1;

const doc = read('docs/zzfake-verify-readonly-dot3110.md');
const wrapper = read('scripts/fake-seed/cleanup-zzfake-all.sh');

const VERIFY_TOTALS: Array<[string, string]> = [
  ['verify-zzfake137-top.sql', 'zzfake137_top_left_must_be_0'],
  ['verify-zzfake139.sql', 'zzfake139_left_must_be_0'],
  ['verify-zzfake142-root.sql', 'zzfake142_left_must_be_0'],
  ['verify-zzfake146-menu.sql', 'zzfake146_left_must_be_0'],
  ['verify-zzfake149-isroot-grant.sql', 'zzfake149_left_must_be_0'],
  ['verify-zzfake153.sql', 'zzfake153_left_must_be_0'],
  ['verify-zzfake169-consult.sql', 'zzfake169_left_must_be_0'],
  ['verify-demo-zzfake3036.sql', 'zzfake3036_left_must_be_0'],
  ['verify-zzfake-must-change.sql', 'zzfake_must_change_left_must_be_0'],
  ['verify-zzfake-all-zero.sql', 'total_zzfake_left_must_be_0'],
];
const CLEANUPS = [
  'cleanup-zzfake-must-change.sql',
  'cleanup-demo-zzfake3036.sql',
  'cleanup-zzfake169-consult.sql',
  'cleanup-zzfake149-isroot-grant.sql',
  'cleanup-zzfake146-menu.sql',
  'cleanup-zzfake142-root.sql',
  'cleanup-zzfake137-top.sql',
  'cleanup-zzfake153.sql',
  'cleanup-zzfake139.sql',
];

const runWrapper = (args: string[], env: Record<string, string>) => {
  try {
    const out = execFileSync(
      'bash',
      [join(seedDir, 'cleanup-zzfake-all.sh'), ...args],
      {
        encoding: 'utf8',
        env: {
          ...process.env,
          // Lệnh gọi DB trỏ vào nơi không tồn tại: chạy khô và
          // mọi từ chối phải thành công/thất bại đúng mã mà
          // không hề gọi tới nó.
          RS2_SQL: '/nonexistent/rs2-sql.sh',
          ...env,
        },
      },
    );
    return { status: 0, out, err: '' };
  } catch (error) {
    const e = error as { status?: number; stdout?: string; stderr?: string };
    return { status: e.status ?? -1, out: e.stdout ?? '', err: e.stderr ?? '' };
  }
};

describe('dot3110 verify ZZFAKE chỉ đọc và cleanup chạy khô mặc định', () => {
  it('tài liệu đủ sáu bước, checklist zero-ZZFAKE và phân biệt chặn demo/go-live', () => {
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
      'không chạy cleanup trên cơ sở dữ liệu thật',
      'không seed mới',
      'Checklist zero-ZZFAKE trước go-live',
      'total_zzfake_left_must_be_0',
      'verdict GO',
      'Sys_Log',
      'thời gian máy chủ',
      'người chạy',
      'Phân biệt chặn demo và chặn go-live',
      'Chặn demo?',
      'Chặn go-live?',
      ...VERIFY_TOTALS.map(([script]) => script),
      ...VERIFY_TOTALS.map(([, total]) => total),
      ...CLEANUPS,
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of ['dữ liệu', 'chỉ đọc', 'chạy khô', 'kiểm thử']) {
      expect(doc, needle).toContain(needle);
    }
  });

  it('mọi verify chỉ đọc kể cả SQL động: không ghi, EXEC chỉ là sp_executesql mang SELECT', () => {
    const files = readdirSync(seedDir).filter((f) =>
      f.startsWith('verify-'),
    );
    expect(files.sort()).toEqual(
      VERIFY_TOTALS.map(([script]) => script).sort(),
    );
    for (const [script, total] of VERIFY_TOTALS) {
      const code = sqlCode(read(`scripts/fake-seed/${script}`));
      expect(code, script).toContain(total);
      expect(code, script).not.toMatch(
        /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|MERGE|GRANT|REVOKE|BACKUP|RESTORE|DBCC)\b/,
      );
      // Không SELECT ... INTO tạo bảng mới.
      expect(code, script).not.toMatch(/\bSELECT\b[^;]*\bINTO\b/i);
      // Mọi EXEC đều là sp_executesql, và payload động luôn mở
      // đầu bằng SELECT (chỉ đếm khi bảng/cột có thể vắng).
      const execs = code.match(/\bEXEC(?:UTE)?\b/g) ?? [];
      const dynamic =
        code.match(/\bEXEC\s+(?:sys\.)?sp_executesql\s+N'SELECT\b/g) ?? [];
      expect(dynamic.length, script).toBe(execs.length);
    }
  });

  it('mọi cleanup đúng một cờ khô và trả về trước lệnh ghi/thực thi đầu tiên', () => {
    const files = readdirSync(seedDir).filter(
      (f) => f.startsWith('cleanup-') && f.endsWith('.sql'),
    );
    expect(files.sort()).toEqual([...CLEANUPS].sort());
    for (const script of CLEANUPS) {
      const raw = read(`scripts/fake-seed/${script}`);
      const code = sqlCode(raw);
      // Đúng một dòng cờ để cổng điều phối lật hết khi chạy
      // thật, không sót cờ khô thứ hai.
      expect(count(raw, '@DryRun bit = 1'), script).toBe(1);
      expect(count(code, '@DryRun bit = 0'), script).toBe(0);
      const guard = code.indexOf('IF @DryRun = 1');
      const firstWrite = code.search(
        /\b(DELETE\s+FROM|UPDATE\s+\w+|INSERT\s+INTO|DROP\s+(TABLE|COLUMN)|ALTER\s+TABLE|CREATE\s+\w+|TRUNCATE\s+TABLE|MERGE\s+INTO|EXEC(?:UTE)?\b)/,
      );
      expect(guard, script).toBeGreaterThan(-1);
      expect(firstWrite, script).toBeGreaterThan(guard);
      expect(code.slice(guard, firstWrite), script).toContain('RETURN;');
      expect(code, script).not.toMatch(/DELETE FROM \S*Sys_Log\b/);
    }
    // Cổng điều phối không bao giờ gọi seed ở mọi chế độ.
    // dot-3125: wrapper được nêu tên seed trong sổ kiểm kê
    // fake-seed lạ, nhưng không lệnh gọi DB nào trỏ tới seed.
    expect(wrapper).not.toMatch(/"\$RS2_SQL"[^\n]*seed-/);
  });

  it('cổng mặc định chạy khô kể cả khi cờ xác nhận bật mà thiếu --execute', () => {
    for (const [args, env] of [
      [[], {}],
      [['--dry-run'], {}],
      [[], { ZZFAKE_CLEANUP_EXECUTE: '1' }],
      [['--dry-run'], { ZZFAKE_CLEANUP_EXECUTE: '1' }],
    ] as Array<[string[], Record<string, string>]>) {
      const r = runWrapper(args, env);
      expect(r.status, args.join(' ')).toBe(0);
      expect(r.out).toContain('DRY-RUN');
      expect(r.out).toContain('0 ghi DB');
      expect(r.out).toContain('@DryRun = 1');
      expect(r.out).toContain('verify-zzfake-all-zero.sql');
    }
    // dot-3158: bon lan chay kho qua preflight day du,
    // can han gio nhu cac khoa sau duoi tai song song.
  }, 120000);

  it('từ chối chạy thật thiếu cờ, thừa đối số hoặc đối số lạ, trước mọi lệnh gọi DB', () => {
    for (const [args, env] of [
      [['--execute'], { ZZFAKE_CLEANUP_EXECUTE: '' }],
      [['--execute'], { ZZFAKE_CLEANUP_EXECUTE: '0' }],
      // Thừa đối số bị từ chối kể cả khi cờ xác nhận đã bật:
      // trước dot-3110 "--execute extra" vẫn chạy thật.
      [['--execute', 'extra'], { ZZFAKE_CLEANUP_EXECUTE: '1' }],
      [['--dry-run', '--execute'], { ZZFAKE_CLEANUP_EXECUTE: '1' }],
      [['--verify', 'extra'], {}],
      [['--khong-ro'], {}],
      [['execute'], { ZZFAKE_CLEANUP_EXECUTE: '1' }],
    ] as Array<[string[], Record<string, string>]>) {
      const r = runWrapper(args, env);
      expect(r.status, args.join(' ')).toBe(2);
      expect(r.out, args.join(' ')).not.toContain('cleanup that');
    }
    const refused = runWrapper(['--execute', 'extra'], {
      ZZFAKE_CLEANUP_EXECUTE: '1',
    });
    expect(refused.err).toContain('TU CHOI');
  });
});
