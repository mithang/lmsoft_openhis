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
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3200 slice4 bịt khe hở ZZFAKE web-base-hosp, cơ sở
 * V2.2 bebe193d9. Quy trình 6 bước: Planning (chín dạng
 * phá hoại qua preflight dot-3193 trên bản sao tạm:
 * TRY/CATCH nuốt lỗi, WHILE bọc phần đếm, CAST hex/
 * REVERSE giải mã SQL động, byte ESC, SET LOCK_TIMEOUT,
 * symlink thư mục con/FIFO/thư mục tên .sql trong kiểm
 * kê) → Review (senior tự phê duyệt: cấm TRY/CATCH và
 * vòng lặp, cấm họ hàm giải mã và literal hex, từ chối
 * mọi byte C0/DEL, kiểm kê mọi loại mục; synonym/nội
 * dung RS2_SQL/PATH/điều kiện bọc phần đếm ghi thẳng tồn
 * đọng) → Development (chỉ cổng điều phối + tài liệu +
 * khóa này; không seed mới, không sửa SQL trong sổ) →
 * Testing (phá hoại bản sao tạm bằng chương trình giả
 * lập; bản nguyên vẹn qua chạy khô, TRY_CAST và LEFT
 * JOIN hợp lệ không chặn oan; không login/dựng bản/ghi
 * DB thật) → Review (checklist zero-ZZFAKE, chặn demo/
 * go-live) → Publishing (commit cục bộ chờ parent;
 * không merge/push, HO71 không đụng).
 */

const appRoot = join(__dirname, '..', '..');
const seedDir = join(appRoot, 'scripts/fake-seed');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const norm = (text: string) => text.replace(/\s+/g, ' ');

const doc = read('docs/zzfake-verify-readonly-dot3200.md');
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

describe('dot3200 bịt khe hở ZZFAKE TRY/CATCH/WHILE/giải mã SQL động/byte C0/kiểm kê', () => {
  it('tài liệu đủ sáu bước, các họ đã bịt, tồn đọng và checklist zero-ZZFAKE', () => {
    for (const needle of [
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      'bebe193d9',
      'không trình bày dữ liệu giả như dữ liệu thật',
      'đếm về không trước go-live',
      'không chạy cleanup hay verify trên cơ sở dữ liệu thật',
      'không seed mới',
      'TRY/CATCH nuốt lỗi và WHILE bọc phần đếm (đã bịt)',
      'SQL động giải mã bằng CAST hex và hàm biến đổi chuỗi (đã bịt một phần)',
      'Byte điều khiển C0 và DEL trước chỉ thị sqlcmd (đã bịt)',
      'Kiểm kê symlink thư mục con, FIFO và thư mục tên .sql (đã bịt)',
      'SET khóa và treo trong cleanup (đã bịt một phần)',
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
    expect(wrapper).toContain('PREFLIGHT dot-3200');
  });

  it('bản nguyên vẹn qua preflight: chạy khô mặc định không cần rs2, cờ xác nhận một mình không chạy thật, TRY_CAST/LEFT JOIN không chặn oan', () => {
    const verify139 = read('scripts/fake-seed/verify-zzfake139.sql');
    expect(verify139).toContain('TRY_CAST');
    expect(verify139).toContain('LEFT JOIN');
    const dry = run(join(seedDir, 'cleanup-zzfake-all.sh'), [], {
      RS2_SQL: '/nonexistent/rs2-sql.sh',
      ZZFAKE_CLEANUP_EXECUTE: '1',
    });
    expect(dry.status).toBe(0);
    expect(dry.out).toContain('PREFLIGHT dot-3200');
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
    }> = [
      {
        name: 'TRY/CATCH nuốt lỗi trong verify',
        tamper: (seed) =>
          insertBeforeGo(
            seed,
            'verify-zzfake139.sql',
            'BEGIN TRY SELECT 1; END TRY BEGIN CATCH SELECT 0 AS x; END CATCH;',
          ),
        args: ['--verify'],
        reason: 'TRY/CATCH nuot loi hoac WHILE/BREAK/CONTINUE/THROW boc phan dem (dot-3200)',
      },
      {
        name: 'WHILE bọc phần đếm trong verify',
        tamper: (seed) =>
          insertBeforeGo(
            seed,
            'verify-zzfake139.sql',
            'WHILE 1 = 0 BEGIN SELECT 0 AS x; END;',
          ),
        args: ['--verify'],
        reason: 'TRY/CATCH nuot loi hoac WHILE/BREAK/CONTINUE/THROW boc phan dem (dot-3200)',
      },
      {
        name: 'SQL động CAST hex trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(
            seed,
            'cleanup-zzfake139.sql',
            'DECLARE @s nvarchar(max) = CAST(0x440045004C00450054004500 AS nvarchar(max)); EXEC sp_executesql @s;',
          ),
        args: [],
        reason: 'SQL dong giai ma bang CAST()/CONVERT()/REVERSE()/SUBSTRING()/FORMAT()/hex 0x (dot-3200)',
      },
      {
        name: 'SQL động REVERSE trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(
            seed,
            'cleanup-zzfake139.sql',
            "DECLARE @r nvarchar(max) = REVERSE(N'resu obd MORF ETELED'); EXEC sp_executesql @r;",
          ),
        args: [],
        reason: 'SQL dong giai ma bang CAST()/CONVERT()/REVERSE()/SUBSTRING()/FORMAT()/hex 0x (dot-3200)',
      },
      {
        name: 'byte ESC trước chỉ thị sqlcmd trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', '\x1b:!! echo x'),
        args: ['--verify'],
        reason: 'byte FF hoac CR khong di kem LF (dot-3180) dot-3200 mo rong moi byte C0/DEL',
      },
      {
        name: 'SET LOCK_TIMEOUT trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(seed, 'cleanup-zzfake139.sql', 'SET LOCK_TIMEOUT 0;'),
        args: [],
        reason: 'LOCK_TIMEOUT/DEADLOCK_PRIORITY/QUERY_GOVERNOR_COST_LIMIT',
      },
      {
        name: 'symlink thư mục con trong fake-seed chứa evil.sql',
        tamper: (seed, dir) => {
          const outside = join(dir, 'outside');
          mkdirSync(outside, { recursive: true });
          writeFileSync(join(outside, 'evil.sql'), 'SELECT 1;');
          symlinkSync(outside, join(seed, 'linkdir'), 'dir');
        },
        args: [],
        reason: 'muc fake-seed la lien ket (symlink) dot-3200: linkdir',
      },
      {
        name: 'FIFO trong fake-seed',
        tamper: (seed) => {
          execFileSync('mkfifo', [join(seed, 'payload')]);
        },
        args: [],
        reason: 'muc fake-seed khong phai tep thuong dot-3200: payload',
      },
      {
        name: 'thư mục tên evil.sql trong fake-seed',
        tamper: (seed) => {
          mkdirSync(join(seed, 'evil.sql'));
        },
        args: [],
        reason: 'file fake-seed la ngoai so dot-3125: evil.sql',
      },
    ];
    for (const c of cases) {
      const dir = mkdtempSync(join(tmpdir(), 'dot3200-'));
      try {
        const seed = copySeedDir(dir);
        const { stub, log } = makeStub(dir);
        c.tamper(seed, dir);
        const r = run(join(seed, 'cleanup-zzfake-all.sh'), c.args, {
          RS2_SQL: stub,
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
