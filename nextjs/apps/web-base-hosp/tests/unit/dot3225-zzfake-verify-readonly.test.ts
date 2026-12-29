import { execFileSync } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3225 slice4 respawn dot-3221 bịt khe hở ZZFAKE
 * web-base-hosp, cơ sở V2.2 54ca40746. Quy trình 6 bước:
 * Planning (chín dạng phá hoại qua preflight dot-3200 trên
 * bản sao tạm: nối biến @a + @b/@s += @b, SET
 * IMPLICIT_TRANSACTIONS/ANSI_NULLS, BEGIN TRAN không
 * COMMIT, IF/CASE 1 = 0 bọc phần đếm, DECOMPRESS giải mã,
 * RS2_SQL FIFO treo) → Review (senior tự phê duyệt: cấm
 * nối biến ở cleanup giữ cộng số verify, mở rộng SET nguy
 * hiểm, cân bằng giao dịch, cấm so sánh hằng số, RS2_SQL
 * tệp thường; synonym/số đếm viết cứng/nội dung
 * RS2_SQL/PATH ghi thẳng tồn đọng) → Development (chỉ cổng
 * điều phối + tài liệu + khóa này; không seed mới, không
 * sửa SQL trong sổ) → Testing (phá hoại bản sao tạm bằng
 * chương trình giả lập; bản nguyên vẹn qua chạy khô, cộng
 * số @vendor + @c không chặn oan; không login/dựng bản/ghi
 * DB thật) → Review (checklist zero-ZZFAKE, chặn demo/
 * go-live) → Publishing (commit cục bộ chờ parent; không
 * merge/push, HO71 không đụng, wt-3221 giữ nguyên).
 */

const appRoot = join(__dirname, '..', '..');
const seedDir = join(appRoot, 'scripts/fake-seed');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const norm = (text: string) => text.replace(/\s+/g, ' ');

const doc = read('docs/zzfake-verify-readonly-dot3225.md');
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

const makeStub = (dir: string) => {
  const stubDir = join(dir, 'stub');
  mkdirSync(stubDir, { recursive: true });
  const log = join(stubDir, 'stub.log');
  const stub = join(stubDir, 'stub-rs2.sh');
  writeFileSync(
    stub,
    ['#!/usr/bin/env bash', `echo "CALL $@" >> "${log}"`, ''].join('\n'),
  );
  chmodSync(stub, 0o755);
  return { stub, log };
};

const run = (script: string, args: string[], env: Record<string, string>) => {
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

const copySeedDir = (dir: string) => {
  const seed = join(dir, 'seed');
  mkdirSync(seed, { recursive: true });
  for (const f of readdirSync(seedDir)) {
    if (f.endsWith('.sql') || f === 'cleanup-zzfake-all.sh') {
      copyFileSync(join(seedDir, f), join(seed, f));
    }
  }
  return seed;
};

const insertBeforeGo = (seed: string, file: string, text: string) => {
  const p = join(seed, file);
  const body = readFileSync(p, 'utf8');
  expect(body, `${file} có GO cuối`).toMatch(/\nGO\n?$/);
  writeFileSync(p, body.replace(/\nGO\n?$/, `\n${text}\nGO\n`));
};

const stubCalls = (log: string) =>
  existsSync(log)
    ? readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).length
    : 0;

describe('dot3225 bịt khe hở ZZFAKE nối biến/SET đổi ngữ nghĩa/giao dịch lệch/điều kiện hằng số/RS2_SQL FIFO', () => {
  it('tài liệu đủ sáu bước, các họ đã bịt, tồn đọng và checklist zero-ZZFAKE', () => {
    for (const needle of [
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      '54ca40746',
      'không trình bày dữ liệu giả như dữ liệu thật',
      'đếm về không trước go-live',
      'không chạy cleanup hay verify trên cơ sở dữ liệu thật',
      'không seed mới',
      'SQL động nối biến ở cleanup (đã bịt một phần)',
      'SET đổi ngữ nghĩa ở cleanup (đã bịt một phần)',
      'Giao dịch lệch BEGIN không COMMIT ở cleanup (đã bịt)',
      'Điều kiện hằng số bọc và lọc phần đếm (đã bịt một phần)',
      'Giải mã DECOMPRESS và OPENJSON (đã bịt một phần)',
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
    const onDisk = readdirSync(seedDir)
      .filter((f) => f.toLowerCase().endsWith('.sql'))
      .sort();
    expect(onDisk).toEqual([...CLEANUPS, ...VERIFIES, ...SEEDS].sort());
    expect(wrapper).not.toMatch(/"\$RS2_SQL"[^\n]*seed-/);
    expect(wrapper).toContain('PREFLIGHT dot-3225');
  });

  it('bản nguyên vẹn qua preflight: chạy khô mặc định không cần rs2, cờ xác nhận một mình không chạy thật, cộng số @vendor + @c không chặn oan', () => {
    const allZero = read('scripts/fake-seed/verify-zzfake-all-zero.sql');
    expect(allZero).toContain('SET @vendor = @vendor + @c;');
    const dry = run(join(seedDir, 'cleanup-zzfake-all.sh'), [], {
      RS2_SQL: '/nonexistent/rs2-sql.sh',
      ZZFAKE_CLEANUP_EXECUTE: '1',
    });
    expect(dry.status).toBe(0);
    expect(dry.out).toContain('PREFLIGHT dot-3225');
    expect(dry.out).toContain('0 ghi DB');
    expect(dry.out).not.toContain('cleanup that');
    expect(dry.err).toBe('');
  }, 180000);

  it('chín dạng phá hoại mới bị từ chối với 0 lệnh gọi chương trình giả lập', () => {
    const cases: Array<{
      name: string;
      tamper: (seed: string, dir: string) => void;
      args: string[];
      reason: string;
      rs2?: (dir: string) => string;
    }> = [
      {
        name: 'SQL động nối biến @a + @b trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(
            seed,
            'cleanup-zzfake139.sql',
            "DECLARE @a nvarchar(max) = N'DEL'; DECLARE @b nvarchar(max) = N'ETE FROM dbo.Sys_User;'; DECLARE @s nvarchar(max) = @a + @b; EXEC sp_executesql @s;",
          ),
        args: [],
        reason: 'SQL dong noi bien @a + @b/@s += @b (dot-3225)',
      },
      {
        name: 'SQL động nối biến compound @s += @b trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(
            seed,
            'cleanup-zzfake139.sql',
            "DECLARE @s nvarchar(max) = N'DEL'; DECLARE @b nvarchar(max) = N'ETE FROM dbo.Sys_User;'; SET @s += @b; EXEC sp_executesql @s;",
          ),
        args: [],
        reason: 'SQL dong noi bien @a + @b/@s += @b (dot-3225)',
      },
      {
        name: 'SET IMPLICIT_TRANSACTIONS ON trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(
            seed,
            'cleanup-zzfake139.sql',
            'SET IMPLICIT_TRANSACTIONS ON;',
          ),
        args: [],
        reason: 'dot-3225 gom IMPLICIT_TRANSACTIONS/ANSI_NULLS',
      },
      {
        name: 'SET ANSI_NULLS OFF trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(seed, 'cleanup-zzfake139.sql', 'SET ANSI_NULLS OFF;'),
        args: [],
        reason: 'dot-3225 gom IMPLICIT_TRANSACTIONS/ANSI_NULLS',
      },
      {
        name: 'BEGIN TRANSACTION không COMMIT trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(seed, 'cleanup-zzfake139.sql', 'BEGIN TRANSACTION;'),
        args: [],
        reason: 'giao dich lech BEGIN TRAN/COMMIT hoac ROLLBACK/SAVE TRAN (dot-3225)',
      },
      {
        name: 'IF 1 = 0 bọc phần đếm trong verify',
        tamper: (seed) =>
          insertBeforeGo(
            seed,
            'verify-zzfake139.sql',
            'IF 1 = 0 BEGIN SELECT COUNT(*) AS x FROM dbo.Sys_User; END;',
          ),
        args: ['--verify'],
        reason: 'dieu kien hang so 1 = 0 boc/loc phan dem (dot-3225)',
      },
      {
        name: 'CASE WHEN 1 = 0 lọc phần đếm trong verify',
        tamper: (seed) =>
          insertBeforeGo(
            seed,
            'verify-zzfake139.sql',
            'SELECT CASE WHEN 1 = 0 THEN (SELECT COUNT(*) FROM dbo.Sys_User) ELSE 0 END AS x;',
          ),
        args: ['--verify'],
        reason: 'dieu kien hang so 1 = 0 boc/loc phan dem (dot-3225)',
      },
      {
        name: 'SQL động DECOMPRESS trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(
            seed,
            'cleanup-zzfake139.sql',
            'DECLARE @s nvarchar(max) = DECOMPRESS(@b); EXEC sp_executesql @s;',
          ),
        args: [],
        reason: 'DECOMPRESS()/OPENJSON (dot-3225)',
      },
      {
        name: 'RS2_SQL là FIFO treo cổng điều phối',
        tamper: () => undefined,
        args: ['--verify'],
        reason: 'rs2-sql.sh khong phai tep thuong dot-3225 (FIFO/socket/device)',
        rs2: (dir) => {
          const fifo = join(dir, 'rs2-fifo');
          execFileSync('mkfifo', [fifo]);
          chmodSync(fifo, 0o755);
          return fifo;
        },
      },
    ];
    for (const c of cases) {
      const dir = mkdtempSync(join(tmpdir(), 'dot3225-'));
      try {
        const seed = copySeedDir(dir);
        const { stub, log } = makeStub(dir);
        c.tamper(seed, dir);
        const r = run(join(seed, 'cleanup-zzfake-all.sh'), c.args, {
          RS2_SQL: c.rs2 ? c.rs2(dir) : stub,
        });
        expect(r.status, c.name).toBe(2);
        expect(r.err, c.name).toContain('TU CHOI (preflight dot-3116)');
        expect(r.err, c.name).toContain(c.reason);
        expect(stubCalls(log), c.name).toBe(0);
        expect(r.out, c.name).not.toContain('cleanup that');
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  }, 300000);
});
