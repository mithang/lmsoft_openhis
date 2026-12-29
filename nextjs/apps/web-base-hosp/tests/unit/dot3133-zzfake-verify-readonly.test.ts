import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
  chmodSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3133 slice4b rà soát ZZFAKE chỉ đọc web-base-hosp, cơ
 * sở V2.2 30791e4e1, chạy lại dot-3129 bị chặn rủi ro thực
 * thi (cây làm việc wt-3129 giữ nguyên không đụng). Quy
 * trình 6 bước: Planning (sổ dot-3095/3098/3104, khóa
 * dot-3110, preflight dot-3116/3125, 28 tệp fake-seed,
 * chứng minh khe hở trên bản sao tạm ở cơ sở) → Review
 * (senior tự phê duyệt: chuẩn hóa comment và nối dòng
 * trước khi quét, giữ nguyên chuỗi; chỉ cấm OUTPUT INTO
 * và @DryRun OUTPUT, không cấm OUTPUT hợp lệ) →
 * Development (chỉ cổng điều phối + tài liệu + khóa này;
 * không seed mới) → Testing (phá hoại bản sao tạm: SELECT
 * INTO đa dòng, SET @DryRun compound/comment, FETCH INTO,
 * OUTPUT, đều bị từ chối với 0 lệnh gọi chương trình giả
 * lập; bản nguyên vẹn, OUTPUT hợp lệ, CASE WHEN hợp lệ
 * vẫn qua; không login/dựng bản/ghi DB thật) → Review
 * (checklist zero-ZZFAKE, chặn demo/go-live) → Publishing
 * (commit cục bộ chờ parent; không merge/push, HO71
 * không đụng).
 */

const appRoot = join(__dirname, '..', '..');
const seedDir = join(appRoot, 'scripts/fake-seed');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const norm = (text: string) => text.replace(/\s+/g, ' ');

const doc = read('docs/zzfake-verify-readonly-dot3133.md');
const wrapper = read('scripts/fake-seed/cleanup-zzfake-all.sh');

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
const VERIFIES = [
  'verify-zzfake-must-change.sql',
  'verify-demo-zzfake3036.sql',
  'verify-zzfake169-consult.sql',
  'verify-zzfake149-isroot-grant.sql',
  'verify-zzfake146-menu.sql',
  'verify-zzfake142-root.sql',
  'verify-zzfake137-top.sql',
  'verify-zzfake153.sql',
  'verify-zzfake139.sql',
  'verify-zzfake-all-zero.sql',
];
const SEEDS = [
  'seed-demo-zzfake3036.sql',
  'seed-zzfake139.sql',
  'seed-zzfake142-root.sql',
  'seed-zzfake146-menu.sql',
  'seed-zzfake149-isroot-grant.sql',
  'seed-zzfake153.sql',
  'seed-zzfake169-consult.sql',
];

// Chương trình giả lập thay rs2-sql.sh, đặt ở thư mục con
// riêng để không lẫn vào kiểm kê fake-seed của bản sao: chỉ
// ghi nhật ký lệnh gọi kèm số khai báo cờ, không chạm cơ sở
// dữ liệu nào.
const makeStub = (dir: string) => {
  const stubDir = join(dir, 'stub');
  mkdirSync(stubDir, { recursive: true });
  const log = join(stubDir, 'stub.log');
  const stub = join(stubDir, 'stub-rs2.sh');
  writeFileSync(
    stub,
    [
      '#!/usr/bin/env bash',
      'for a in "$@"; do last="$a"; done',
      `echo "CALL $last decl0=$(grep -c 'DECLARE @DryRun bit = 0;' "$last" || true) decl1=$(grep -c '@DryRun bit = 1' "$last" || true)" >> "${log}"`,
      '',
    ].join('\n'),
  );
  chmodSync(stub, 0o755);
  return { stub, log };
};

const run = (
  script: string,
  args: string[],
  env: Record<string, string>,
) => {
  try {
    const out = execFileSync('bash', [script, ...args], {
      encoding: 'utf8',
      env: { ...process.env, ...env },
    });
    return { status: 0, out, err: '' };
  } catch (error) {
    const e = error as { status?: number; stdout?: string; stderr?: string };
    return { status: e.status ?? -1, out: e.stdout ?? '', err: e.stderr ?? '' };
  }
};

// Bản sao cổng điều phối + toàn bộ SQL trong thư mục tạm để
// phá hoại mà không chạm bản gốc.
const copySeedDir = (dir: string) => {
  for (const f of readdirSync(seedDir)) {
    if (f.endsWith('.sql') || f === 'cleanup-zzfake-all.sh') {
      copyFileSync(join(seedDir, f), join(dir, f));
    }
  }
  return join(dir, 'cleanup-zzfake-all.sh');
};

const append = (dir: string, file: string, text: string) => {
  const p = join(dir, file);
  // dot-3158: GO chi duoc la dong cuoi, nen chen truoc GO
  // cuoi thay vi sau GO (batch sau GO chay ca khi chay kho).
  const body = readFileSync(p, 'utf8');
  writeFileSync(
    p,
    /\nGO\n?$/.test(body)
      ? body.replace(/\nGO\n?$/, `\n${text}\nGO\n`)
      : `${body}\n${text}\n`,
  );
};

describe('dot3133 preflight ZZFAKE đa dòng, compound, comment, FETCH INTO, OUTPUT', () => {
  it('tài liệu đủ sáu bước, các khe hở đã đóng và checklist zero-ZZFAKE', () => {
    for (const needle of [
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      '30791e4e1',
      'wt-3129',
      'không trình bày dữ liệu giả như dữ liệu thật',
      'đếm về không trước go-live',
      'không chạy cleanup hay verify trên cơ sở dữ liệu thật',
      'không seed mới',
      '`SELECT INTO` đa dòng lọt qua preflight verify (đã đóng)',
      '`SET @DryRun` compound và comment chèn (đã đóng)',
      '`FETCH INTO` gán lại cờ và trong verify (đã đóng)',
      '`OUTPUT` gán lại cờ và `OUTPUT INTO` (đã đóng)',
      'Chuẩn hóa giữ chuỗi, không ẩn mã thật',
      'Giới hạn hình thức ghi thẳng',
      'Checklist zero-ZZFAKE trước go-live',
      'total_zzfake_left_must_be_0',
      'verdict GO',
      'Sys_Log',
      'thời gian máy chủ',
      'người chạy',
      'Phân biệt chặn demo và chặn go-live',
      'Chặn demo?',
      'Chặn go-live?',
      ...CLEANUPS,
      ...VERIFIES,
      ...SEEDS,
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of ['dữ liệu', 'chỉ đọc', 'chạy khô', 'kiểm thử']) {
      expect(doc, needle).toContain(needle);
    }
    // Sổ SQL trên đĩa đúng hai mươi sáu tệp đã biết, không
    // tệp lạ nào đang hiện diện trong bản gốc.
    const onDisk = readdirSync(seedDir)
      .filter((f) => f.toLowerCase().endsWith('.sql'))
      .sort();
    expect(onDisk).toEqual([...CLEANUPS, ...VERIFIES, ...SEEDS].sort());
    // Cổng điều phối chuẩn hóa comment và nối dòng, quét
    // các dạng đa dòng, compound, FETCH INTO, OUTPUT; vẫn
    // không gọi seed và thiếu perl thì từ chối.
    expect(wrapper).toContain('load_normalized_code()');
    expect(wrapper).toContain('thieu perl cho chuan hoa preflight dot-3133');
    expect(wrapper).toContain("grep -Eqi '\\bSELECT\\b[^;]*\\bINTO\\b'");
    expect(wrapper).toContain("grep -Eqi '\\bFETCH\\b[^;]*\\bINTO\\b'");
    expect(wrapper).toContain("grep -Eqi '\\bOUTPUT\\b[^;]*\\bINTO\\b'");
    expect(wrapper).toContain('SET|SELECT)[[:space:]]+@DryRun');
    expect(wrapper).toContain('gan lai @DryRun compound');
    expect(wrapper).toContain('FETCH INTO @DryRun');
    expect(wrapper).toContain('@DryRun[[:space:]]+OUTPUT');
    expect(wrapper).not.toMatch(/"\$RS2_SQL"[^\n]*seed-/);
  });

  it('bản nguyên vẹn qua preflight: chạy khô không cần rs2, execute giả lập đúng 19 lệnh gọi', () => {
    const dry = run(join(seedDir, 'cleanup-zzfake-all.sh'), [], {
      RS2_SQL: '/nonexistent/rs2-sql.sh',
      ZZFAKE_CLEANUP_EXECUTE: '1',
    });
    expect(dry.status).toBe(0);
    expect(dry.out).toContain('PREFLIGHT OK (dot-3116)');
    expect(dry.out).toContain('PREFLIGHT dot-3125');
    expect(dry.out).toContain('PREFLIGHT dot-3133');
    expect(dry.out).toContain('0 ghi DB');

    const dir = mkdtempSync(join(tmpdir(), 'dot3133-'));
    try {
      const script = copySeedDir(dir);
      const { stub, log } = makeStub(dir);
      const r = run(script, ['--execute'], {
        RS2_SQL: stub,
        ZZFAKE_CLEANUP_EXECUTE: '1',
      });
      expect(r.status).toBe(0);
      const calls = readFileSync(log, 'utf8').trim().split('\n');
      expect(calls).toHaveLength(19);
      for (const call of calls.slice(0, 9)) {
        expect(call).toContain('decl0=1 decl1=0');
      }
      VERIFIES.forEach((verify, i) => {
        expect(calls[9 + i]).toContain(verify);
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 120000);

  it('dạng hợp lệ vẫn qua: OUTPUT tham số, CASE WHEN, từ khóa trong comment thật', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dot3133-'));
    try {
      const script = copySeedDir(dir);
      const { stub, log } = makeStub(dir);
      append(
        dir,
        'verify-zzfake139.sql',
        [
          '/* delete from dbo.Sys_User; select 1 into dbo.x; */',
          '-- delete from dbo.Sys_User;',
          "DECLARE @c int; EXEC sp_executesql N'SELECT @c = 1', N'@c int OUTPUT', @c = @c OUTPUT;",
          "exec sp_executesql N'select 1 as dot3133_lowercase_ok';",
        ].join('\n'),
      );
      append(
        dir,
        'cleanup-zzfake139.sql',
        'DECLARE @zz int; SET @zz = 1; SELECT CASE WHEN @DryRun = 1 THEN 1 ELSE 0 END AS x, 2 AS y;',
      );
      const r = run(script, ['--verify'], { RS2_SQL: stub });
      expect(r.status).toBe(0);
      expect(readFileSync(log, 'utf8').trim().split('\n')).toHaveLength(10);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 120000);

  it('phá hoại bản sao bị từ chối ở preflight với 0 lệnh gọi DB', () => {
    const cases: Array<{
      name: string;
      tamper: (dir: string) => void;
      args: string[];
      env: Record<string, string>;
      reason: string;
    }> = [
      {
        name: 'SELECT INTO đa dòng trong verify',
        tamper: (dir) =>
          append(dir, 'verify-zzfake139.sql', 'SELECT 1 AS x\nINTO dbo.ZZFAKE_evil;'),
        args: ['--verify'],
        env: {},
        reason: 'chua SELECT INTO',
      },
      {
        name: 'select into chữ thường, comment chen giữa các dòng',
        tamper: (dir) =>
          append(
            dir,
            'verify-zzfake153.sql',
            'select 1 as x /*c*/\n--c\ninto dbo.ZZFAKE_evil;',
          ),
        args: [],
        env: {},
        reason: 'chua SELECT INTO',
      },
      {
        name: 'FETCH INTO trong verify, comment và xuống dòng',
        tamper: (dir) =>
          append(
            dir,
            'verify-zzfake139.sql',
            'DECLARE @v int; DECLARE c CURSOR FOR SELECT 1; OPEN c; FETCH /*c*/ NEXT FROM c\nINTO @v;',
          ),
        args: ['--verify'],
        env: {},
        reason: 'chua FETCH INTO',
      },
      {
        name: 'OUTPUT INTO đa dòng trong verify',
        tamper: (dir) =>
          append(
            dir,
            'verify-zzfake146-menu.sql',
            'SELECT 1 AS x OUTPUT inserted.x\nINTO dbo.ZZFAKE_evil;',
          ),
        args: ['--verify'],
        env: {},
        reason: 'chua OUTPUT INTO',
      },
      {
        name: 'SET compound gán lại @DryRun ở cleanup cuối',
        tamper: (dir) =>
          append(
            dir,
            'cleanup-zzfake139.sql',
            'DECLARE @zz int; SET @zz = 1, @DryRun = 0;',
          ),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'gan lai @DryRun compound',
      },
      {
        name: 'SET compound biểu thức chứa dấu phẩy của hàm',
        tamper: (dir) =>
          append(
            dir,
            'cleanup-zzfake153.sql',
            'DECLARE @zz int; SET @zz = COALESCE(1, 2), @DryRun = 0;',
          ),
        args: [],
        env: {},
        reason: 'gan lai @DryRun compound',
      },
      {
        name: 'SELECT compound gán lại @DryRun',
        tamper: (dir) =>
          append(
            dir,
            'cleanup-zzfake142-root.sql',
            'DECLARE @zz int; SELECT @zz = 1, @DryRun = 0;',
          ),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'gan lai @DryRun compound',
      },
      {
        name: 'SET comment khối chen trước @DryRun',
        tamper: (dir) =>
          append(dir, 'cleanup-zzfake139.sql', 'SET /*c*/ @DryRun = 0;'),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'gan lai @DryRun',
      },
      {
        name: 'SET comment dòng chen trước @DryRun',
        tamper: (dir) =>
          append(dir, 'cleanup-zzfake146-menu.sql', 'SET --c\n  @DryRun = 0;'),
        args: [],
        env: {},
        reason: 'gan lai @DryRun',
      },
      {
        name: 'SET comment chen trước dấu bằng, comment lồng nhau',
        tamper: (dir) =>
          append(
            dir,
            'cleanup-zzfake153.sql',
            'SET @DryRun /* a /* b */ c */ = 0;',
          ),
        args: [],
        env: {},
        reason: 'gan lai @DryRun',
      },
      {
        name: 'FETCH INTO @DryRun trong cleanup',
        tamper: (dir) =>
          append(
            dir,
            'cleanup-zzfake139.sql',
            'DECLARE c CURSOR FOR SELECT CAST(0 AS bit); OPEN c; FETCH NEXT FROM c INTO @DryRun;',
          ),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'FETCH INTO @DryRun',
      },
      {
        name: 'FETCH INTO danh sách compound chứa @DryRun',
        tamper: (dir) =>
          append(
            dir,
            'cleanup-zzfake142-root.sql',
            'DECLARE @zz int; FETCH NEXT FROM c INTO @zz, @DryRun;',
          ),
        args: [],
        env: {},
        reason: 'FETCH INTO @DryRun',
      },
      {
        name: 'tham số @DryRun OUTPUT của sp_executesql',
        tamper: (dir) =>
          append(
            dir,
            'cleanup-zzfake139.sql',
            "EXEC sys.sp_executesql N'SELECT @x = 0', N'@x bit OUTPUT', @x = @DryRun OUTPUT;",
          ),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'tham so @DryRun OUTPUT',
      },
      {
        name: 'tham số @DryRun comment và xuống dòng trước OUTPUT',
        tamper: (dir) =>
          append(
            dir,
            'cleanup-zzfake153.sql',
            'EXEC dbo.zzfake_p @DryRun /*c*/\nOUTPUT;',
          ),
        args: [],
        env: {},
        reason: 'tham so @DryRun OUTPUT',
      },
      {
        name: 'OUTPUT INTO đa dòng trong cleanup',
        tamper: (dir) =>
          append(
            dir,
            'cleanup-zzfake139.sql',
            'DELETE FROM dbo.Sys_User OUTPUT deleted.UserId\nINTO dbo.ZZFAKE_evil WHERE 1 = 0;',
          ),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'chua OUTPUT INTO',
      },
      {
        name: 'khai báo @DryRun lần hai comment chen',
        tamper: (dir) =>
          append(dir, 'cleanup-zzfake139.sql', 'GO\nDECLARE /*c*/ @DryRun bit = 0;'),
        args: [],
        env: {},
        reason: 'khai bao DECLARE @DryRun',
      },
      {
        name: 'khai báo @DryRun lần hai dạng compound',
        tamper: (dir) =>
          append(
            dir,
            'cleanup-zzfake153.sql',
            'GO\nDECLARE @zz int, @DryRun bit = 0;',
          ),
        args: [],
        env: {},
        reason: 'khai bao DECLARE @DryRun',
      },
      {
        name: 'dấu comment khối trong chuỗi không ẩn SELECT INTO đa dòng',
        tamper: (dir) =>
          append(
            dir,
            'verify-zzfake139.sql',
            "SELECT '/*'; SELECT 1 AS x\nINTO dbo.ZZFAKE_evil;",
          ),
        args: ['--verify'],
        env: {},
        reason: 'chua SELECT INTO',
      },
      {
        name: 'dấu comment dòng trong chuỗi không ẩn lệnh xóa',
        tamper: (dir) =>
          append(
            dir,
            'verify-zzfake139.sql',
            "SELECT '--'; delete from dbo.Sys_User;",
          ),
        args: ['--verify'],
        env: {},
        reason: 'chua lenh ghi/DDL',
      },
    ];
    for (const c of cases) {
      const dir = mkdtempSync(join(tmpdir(), 'dot3133-'));
      try {
        const script = copySeedDir(dir);
        const { stub, log } = makeStub(dir);
        c.tamper(dir);
        const r = run(script, c.args, { RS2_SQL: stub, ...c.env });
        expect(r.status, c.name).toBe(2);
        expect(r.err, c.name).toContain('TU CHOI (preflight dot-3116)');
        expect(r.err, c.name).toContain(c.reason);
        expect(r.out, c.name).not.toContain('cleanup that');
        // Không một lệnh gọi DB nào được thực hiện.
        expect(existsSync(log), c.name).toBe(false);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  }, 180000);
});
