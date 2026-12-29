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
 * dot-3138 slice4 rà soát ZZFAKE chỉ đọc web-base-hosp, cơ
 * sở V2.2 257b68b74. Quy trình 6 bước: Planning (sổ
 * dot-3095/3098/3104, khóa dot-3110, preflight
 * dot-3116/3125/3133, 28 tệp fake-seed, chứng minh khe hở
 * trên bản sao tạm ở cơ sở bằng chương trình giả lập) →
 * Review (senior tự phê duyệt: kỷ luật EXEC ba số đếm bằng
 * nhau cho verify và cleanup, dấu chấm phẩy trong chuỗi
 * chuẩn hóa thành khoảng trắng trong bản quét, cấm lệnh
 * quản trị/rowset ngoài, USE chỉ tới NewtouchHIS_Base) →
 * Development (chỉ cổng điều phối + tài liệu + khóa này;
 * không seed mới) → Testing (phá hoại bản sao tạm: EXEC
 * cùng dòng, EXEC trong payload, EXECUTE(@sql), dấu chấm
 * phẩy trong chuỗi, SHUTDOWN/KILL/OPENROWSET, USE lạc DB,
 * đều bị từ chối với 0 lệnh gọi chương trình giả lập; bản
 * nguyên vẹn và dạng hợp lệ vẫn qua; không login/dựng
 * bản/ghi DB thật) → Review (checklist zero-ZZFAKE, chặn
 * demo/go-live) → Publishing (commit cục bộ chờ parent;
 * không merge/push, HO71 không đụng).
 */

const appRoot = join(__dirname, '..', '..');
const seedDir = join(appRoot, 'scripts/fake-seed');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const norm = (text: string) => text.replace(/\s+/g, ' ');

const doc = read('docs/zzfake-verify-readonly-dot3138.md');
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

describe('dot3138 preflight ZZFAKE EXEC cùng dòng, dấu chấm phẩy trong chuỗi, lệnh quản trị', () => {
  it('tài liệu đủ sáu bước, các khe hở đã đóng và checklist zero-ZZFAKE', () => {
    for (const needle of [
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      '257b68b74',
      'không trình bày dữ liệu giả như dữ liệu thật',
      'đếm về không trước go-live',
      'không chạy cleanup hay verify trên cơ sở dữ liệu thật',
      'không seed mới',
      '`EXEC` xấu cùng dòng với `sp_executesql` hợp lệ',
      '`EXEC` thứ hai trong payload và `EXECUTE(@sql)`',
      'Kỷ luật `EXEC` cho cleanup (đã đóng)',
      'Dấu chấm phẩy trong chuỗi cắt đứt quét (đã đóng)',
      'Lệnh quản trị, rowset ngoài và `USE` lạc cơ sở dữ',
      'ba số đếm',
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
    // Cổng điều phối có kỷ luật EXEC ba số đếm, chuẩn hóa
    // dấu chấm phẩy trong chuỗi, cấm lệnh quản trị/rowset
    // ngoài và USE lạc DB; vẫn không gọi seed.
    expect(wrapper).toContain('count_matches()');
    expect(wrapper).toContain('dot-3138: bit khe EXEC cung dong');
    expect(wrapper).toContain('EXEC khong phai sp_executesql mang SELECT (dot-3138');
    expect(wrapper).toContain('EXEC khong phai sp_executesql (dot-3138');
    expect(wrapper).toContain('lenh quan tri/rowset ngoai (dot-3138)');
    expect(wrapper).toContain('USE toi DB khac NewtouchHIS_Base (dot-3138)');
    expect(wrapper).toContain("$out .= $c eq ';' ? ' ' : $c;");
    expect(wrapper).not.toMatch(/"\$RS2_SQL"[^\n]*seed-/);
  });

  it('bản nguyên vẹn qua preflight: chạy khô không cần rs2, execute giả lập đúng 19 lệnh gọi', () => {
    const dry = run(join(seedDir, 'cleanup-zzfake-all.sh'), [], {
      RS2_SQL: '/nonexistent/rs2-sql.sh',
      ZZFAKE_CLEANUP_EXECUTE: '1',
    });
    expect(dry.status).toBe(0);
    expect(dry.out).toContain('PREFLIGHT OK (dot-3116)');
    expect(dry.out).toContain('PREFLIGHT dot-3133');
    expect(dry.out).toContain('PREFLIGHT dot-3138');
    expect(dry.out).toContain('0 ghi DB');

    const dir = mkdtempSync(join(tmpdir(), 'dot3138-'));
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
  }, 180000);

  it('dạng hợp lệ vẫn qua: sys/dbo sp_executesql SELECT, dấu chấm phẩy trong chuỗi, USE đúng DB', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dot3138-'));
    try {
      const script = copySeedDir(dir);
      const { stub, log } = makeStub(dir);
      append(
        dir,
        'verify-zzfake139.sql',
        [
          'USE NewtouchHIS_Base;',
          "SELECT ';' AS x;",
          "EXEC sys.sp_executesql N'SELECT 1';",
          "EXECUTE dbo.sp_executesql N'select 2';",
        ].join('\n'),
      );
      append(
        dir,
        'cleanup-zzfake139.sql',
        "DECLARE @zz varchar(1); SET @zz = ';';",
      );
      const r = run(script, ['--verify'], { RS2_SQL: stub });
      expect(r.status).toBe(0);
      expect(readFileSync(log, 'utf8').trim().split('\n')).toHaveLength(10);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 180000);

  it('phá hoại bản sao bị từ chối ở preflight với 0 lệnh gọi DB', () => {
    const cases: Array<{
      name: string;
      tamper: (dir: string) => void;
      args: string[];
      env: Record<string, string>;
      reason: string;
    }> = [
      {
        name: 'EXEC xấu cùng dòng với sp_executesql hợp lệ trong verify',
        tamper: (dir) =>
          append(
            dir,
            'verify-zzfake139.sql',
            "EXEC sp_executesql N'SELECT 1'; EXEC xp_cmdshell 'dir';",
          ),
        args: ['--verify'],
        env: {},
        reason: 'EXEC khong phai sp_executesql mang SELECT (dot-3138',
      },
      {
        name: 'EXEC thứ hai trong payload sp_executesql',
        tamper: (dir) =>
          append(
            dir,
            'verify-zzfake139.sql',
            "EXEC sp_executesql N'SELECT 1; EXEC xp_cmdshell ''dir''';",
          ),
        args: ['--verify'],
        env: {},
        reason: 'EXEC khong phai sp_executesql mang SELECT (dot-3138',
      },
      {
        name: 'EXECUTE(@sql) cùng dòng với sp_executesql hợp lệ',
        tamper: (dir) =>
          append(
            dir,
            'verify-zzfake153.sql',
            "DECLARE @s nvarchar(max) = N'SELECT 1'; EXEC sp_executesql N'SELECT 1'; EXECUTE(@s);",
          ),
        args: [],
        env: {},
        reason: 'EXEC khong phai sp_executesql mang SELECT (dot-3138',
      },
      {
        name: 'sp_executesql trần không EXEC trong verify',
        tamper: (dir) =>
          append(dir, 'verify-zzfake139.sql', "sp_executesql N'SELECT 1';"),
        args: ['--verify'],
        env: {},
        reason: 'EXEC khong phai sp_executesql mang SELECT (dot-3138',
      },
      {
        name: 'định danh giả mạo dạng hợp lệ cân bằng EXEC xấu',
        tamper: (dir) =>
          append(
            dir,
            'verify-zzfake139.sql',
            "SELECT [EXEC sp_executesql N'SELECT] FROM dbo.Sys_User; EXEC xp_cmdshell 'dir';",
          ),
        args: ['--verify'],
        env: {},
        reason: 'EXEC khong phai sp_executesql mang SELECT (dot-3138',
      },
      {
        name: 'EXEC xp_cmdshell trong cleanup',
        tamper: (dir) =>
          append(dir, 'cleanup-zzfake139.sql', "EXEC xp_cmdshell 'dir';"),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'EXEC khong phai sp_executesql (dot-3138',
      },
      {
        name: 'EXECUTE(@sql) trong cleanup',
        tamper: (dir) =>
          append(
            dir,
            'cleanup-zzfake153.sql',
            "DECLARE @s nvarchar(max) = N'SELECT 1'; EXECUTE(@s);",
          ),
        args: [],
        env: {},
        reason: 'EXEC khong phai sp_executesql (dot-3138',
      },
      {
        name: "SELECT ';' INTO trong verify",
        tamper: (dir) =>
          append(
            dir,
            'verify-zzfake139.sql',
            "SELECT ';' AS x INTO dbo.ZZFAKE_evil;",
          ),
        args: ['--verify'],
        env: {},
        reason: 'chua SELECT INTO',
      },
      {
        name: 'SELECT [;] INTO trong verify',
        tamper: (dir) =>
          append(
            dir,
            'verify-zzfake153.sql',
            'SELECT [;] INTO dbo.ZZFAKE_evil FROM dbo.Sys_User;',
          ),
        args: [],
        env: {},
        reason: 'chua SELECT INTO',
      },
      {
        name: "SET compound dấu chấm phẩy trong chuỗi gán lại @DryRun",
        tamper: (dir) =>
          append(
            dir,
            'cleanup-zzfake139.sql',
            "DECLARE @zz varchar(1); SET @zz = ';', @DryRun = 0;",
          ),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'gan lai @DryRun compound',
      },
      {
        name: "khai báo @DryRun lần hai dấu chấm phẩy trong chuỗi",
        tamper: (dir) =>
          append(
            dir,
            'cleanup-zzfake139.sql',
            "GO\nDECLARE @zz varchar(1) = ';', @DryRun bit = 0;",
          ),
        args: [],
        env: {},
        reason: 'khai bao DECLARE @DryRun',
      },
      {
        name: 'SHUTDOWN trong verify',
        tamper: (dir) => append(dir, 'verify-zzfake139.sql', 'SHUTDOWN;'),
        args: ['--verify'],
        env: {},
        reason: 'lenh quan tri/rowset ngoai (dot-3138)',
      },
      {
        name: 'KILL trong verify',
        tamper: (dir) => append(dir, 'verify-zzfake153.sql', 'KILL 51;'),
        args: [],
        env: {},
        reason: 'lenh quan tri/rowset ngoai (dot-3138)',
      },
      {
        name: 'OPENROWSET trong verify',
        tamper: (dir) =>
          append(
            dir,
            'verify-zzfake139.sql',
            "SELECT * FROM OPENROWSET('SQLOLEDB', 'Server=x;Trusted_Connection=yes;', 'SELECT 1');",
          ),
        args: ['--verify'],
        env: {},
        reason: 'lenh quan tri/rowset ngoai (dot-3138)',
      },
      {
        name: 'SHUTDOWN trong cleanup',
        tamper: (dir) => append(dir, 'cleanup-zzfake139.sql', 'SHUTDOWN;'),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'lenh quan tri/rowset ngoai (dot-3138)',
      },
      {
        name: 'USE master trong verify',
        tamper: (dir) =>
          append(dir, 'verify-zzfake139.sql', 'USE master; SELECT 1;'),
        args: ['--verify'],
        env: {},
        reason: 'USE toi DB khac NewtouchHIS_Base (dot-3138)',
      },
      {
        name: 'USE master trong cleanup',
        tamper: (dir) => append(dir, 'cleanup-zzfake153.sql', 'USE master;'),
        args: [],
        env: {},
        reason: 'USE toi DB khac NewtouchHIS_Base (dot-3138)',
      },
    ];
    for (const c of cases) {
      const dir = mkdtempSync(join(tmpdir(), 'dot3138-'));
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
  }, 300000);
});
