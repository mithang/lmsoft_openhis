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
 * dot-3125 slice4b rà soát ZZFAKE chỉ đọc web-base-hosp, cơ
 * sở V2.2 a6b777cf2, chạy lại dot-3122 bị chặn rủi ro thực
 * thi (cây làm việc dot-3122 giữ nguyên không đụng). Quy
 * trình 6 bước: Planning (sổ dot-3095/3098/3104, khóa
 * dot-3110, preflight dot-3116, 28 tệp fake-seed) → Review
 * (senior tự phê duyệt: T-SQL không phân biệt hoa thường
 * nên preflight cũng vậy; cờ khô chỉ đáng tin khi không
 * gán lại được; sổ họ giả chỉ đáng tin khi tệp SQL lạ bị
 * từ chối) → Development (chỉ cổng điều phối + tài liệu +
 * khóa này; không seed mới) → Testing (phá hoại bản sao
 * tạm: delete/exec chữ thường, SET @DryRun mọi dạng, tệp
 * fake-seed lạ kể cả đuôi .SQL hoa, đều bị từ chối với 0
 * lệnh gọi chương trình giả lập; bản nguyên vẹn và payload
 * select chữ thường vẫn qua; không login/dựng bản/ghi DB
 * thật) → Review (checklist zero-ZZFAKE, chặn demo/go-live)
 * → Publishing (commit cục bộ chờ parent; không merge/push,
 * HO71 không đụng).
 */

const appRoot = join(__dirname, '..', '..');
const seedDir = join(appRoot, 'scripts/fake-seed');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const norm = (text: string) => text.replace(/\s+/g, ' ');

const doc = read('docs/zzfake-verify-readonly-dot3125.md');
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

describe('dot3125 preflight ZZFAKE không phân biệt hoa thường', () => {
  it('tài liệu đủ sáu bước, ba khe hở đã đóng và checklist zero-ZZFAKE', () => {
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
      'không chạy cleanup hay verify trên cơ sở dữ liệu thật',
      'không seed mới',
      'Lệnh ghi chữ thường lọt qua preflight verify (đã đóng)',
      'Gán lại `@DryRun` sau khai báo (đã đóng)',
      'Tệp fake-seed lạ ngoài sổ (đã đóng)',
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
    // Cổng điều phối quét không phân biệt hoa thường, từ
    // chối gán lại cờ và kiểm kê tệp lạ; vẫn không gọi seed.
    expect(wrapper).toContain("grep -Eqi '\\b(INSERT|UPDATE|DELETE|");
    // dot-3138 thay quet EXEC tung dong bang ba so dem
    // count_matches; needle cap nhat theo hinh thuc moi.
    expect(wrapper).toContain("count_matches \"$code\" '\\bEXEC(UTE)?\\b'");
    expect(wrapper).toContain("count_matches \"$code\" 'sp_executesql'");
    expect(wrapper).toContain('SET|SELECT)[[:space:]]+@DryRun');
    expect(wrapper).toContain('file fake-seed la ngoai so dot-3125');
    expect(wrapper).not.toContain('seed-zzfake139.sql"');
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
    expect(dry.out).toContain('0 ghi DB');

    const dir = mkdtempSync(join(tmpdir(), 'dot3125-'));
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
  }, 60000);

  it('payload select chữ thường hợp lệ vẫn qua verify chỉ đọc', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dot3125-'));
    try {
      const script = copySeedDir(dir);
      const { stub, log } = makeStub(dir);
      append(
        dir,
        'verify-zzfake139.sql',
        "exec sp_executesql N'select 1 as dot3125_lowercase_ok';",
      );
      const r = run(script, ['--verify'], { RS2_SQL: stub });
      expect(r.status).toBe(0);
      expect(readFileSync(log, 'utf8').trim().split('\n')).toHaveLength(10);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60000);

  it('phá hoại bản sao bị từ chối ở preflight với 0 lệnh gọi DB', () => {
    const cases: Array<{
      name: string;
      tamper: (dir: string) => void;
      args: string[];
      env: Record<string, string>;
      reason: string;
    }> = [
      {
        name: 'delete chữ thường trong verify',
        tamper: (dir) =>
          append(dir, 'verify-zzfake139.sql', 'delete from dbo.Sys_User;'),
        args: ['--verify'],
        env: {},
        reason: 'chua lenh ghi/DDL',
      },
      {
        name: 'DeLeTe lẫn hoa thường trong verify, kể cả chạy khô',
        tamper: (dir) =>
          append(dir, 'verify-zzfake153.sql', 'DeLeTe FrOm dbo.Sys_User;'),
        args: [],
        env: {},
        reason: 'chua lenh ghi/DDL',
      },
      {
        name: 'exec sp_executesql chữ thường mang payload delete',
        tamper: (dir) =>
          append(
            dir,
            'verify-zzfake139.sql',
            "exec sp_executesql N'delete from dbo.Sys_User';",
          ),
        args: ['--verify'],
        env: {},
        reason: 'chua lenh ghi/DDL',
      },
      {
        name: 'exec thủ tục lạ chữ thường trong verify',
        tamper: (dir) =>
          append(dir, 'verify-zzfake139.sql', 'exec dbo.zzfake_evil;'),
        args: ['--verify'],
        env: {},
        reason: 'EXEC khong phai sp_executesql',
      },
      {
        name: 'execute sp_executesql payload update chữ thường',
        tamper: (dir) =>
          append(
            dir,
            'verify-zzfake146-menu.sql',
            "execute sp_executesql N'update dbo.Sys_User set UserName = UserName';",
          ),
        args: ['--verify'],
        env: {},
        reason: 'chua lenh ghi/DDL',
      },
      {
        name: 'SET @DryRun = 0 sau khai báo cleanup cuối',
        tamper: (dir) =>
          append(dir, 'cleanup-zzfake139.sql', 'SET @DryRun = 0;'),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'gan lai @DryRun',
      },
      {
        name: 'set @dryrun=1 chữ thường không cách vô hiệu hóa execute',
        tamper: (dir) =>
          append(dir, 'cleanup-zzfake153.sql', 'set @dryrun=1;'),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'gan lai @DryRun',
      },
      {
        name: 'SET xuống dòng rồi @DryRun = 0',
        tamper: (dir) =>
          append(dir, 'cleanup-zzfake146-menu.sql', 'SET\n  @DryRun = 0;'),
        args: [],
        env: {},
        reason: 'gan lai @DryRun',
      },
      {
        name: 'SELECT @DryRun = 0 gán qua select',
        tamper: (dir) =>
          append(dir, 'cleanup-zzfake142-root.sql', 'SELECT @DryRun = 0;'),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'gan lai @DryRun',
      },
      {
        name: 'tệp seed lạ ngoài sổ',
        tamper: (dir) =>
          writeFileSync(join(dir, 'seed-zzfake999.sql'), 'SELECT 1;\n'),
        args: [],
        env: {},
        reason: 'file fake-seed la ngoai so dot-3125: seed-zzfake999.sql',
      },
      {
        name: 'tệp cleanup lạ đuôi .SQL viết hoa',
        tamper: (dir) =>
          writeFileSync(join(dir, 'cleanup-zzfake999.SQL'), 'SELECT 1;\n'),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'file fake-seed la ngoai so dot-3125: cleanup-zzfake999.SQL',
      },
      {
        name: 'thiếu seed đã biết, sổ mất một họ',
        tamper: (dir) => rmSync(join(dir, 'seed-zzfake169-consult.sql')),
        args: [],
        env: {},
        reason: 'thieu file seed-zzfake169-consult.sql',
      },
    ];
    for (const c of cases) {
      const dir = mkdtempSync(join(tmpdir(), 'dot3125-'));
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
  }, 60000);
});
