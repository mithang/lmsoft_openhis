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
 * dot-3232 slice4 respawn dot-3229 bịt khe hở ZZFAKE
 * web-base-hosp, cơ sở V2.2 4b37c4faf. Quy trình 6 bước:
 * Planning (mười chín dạng phá hoại qua preflight dot-3232
 * trên bản sao tạm: hằng số (1) = (0)/1.0 = 0.0/-1 = 1/
 * 1 - 1 = 1/NOT/LIKE/IN/BETWEEN/NULL/LEN, TOP 0, nối
 * TRIM(@a) + TRIM(@b) và (@a) + (@b), JSON_VALUE/XML
 * .value()/STRING_SPLIT, BEGIN DISTRIBUTED và COMMIT
 * trong chuỗi, SET XACT_ABORT OFF) → Review (senior tự phê duyệt: đánh giá hằng số giữ
 * CASE WHEN 1 = 1 và IN trên cột, cấm TOP 0, cấm họ hàm
 * biến đổi chuỗi và nối ngoặc biến, đếm giao dịch trên
 * bản đã bỏ chuỗi, chỉ cấm XACT_ABORT OFF; synonym/số đếm viết cứng/nội dung
 * RS2_SQL/PATH ghi thẳng tồn đọng) → Development (chỉ cổng
 * điều phối + tài liệu + khóa này; không seed mới, không
 * sửa SQL trong sổ) → Testing (phá hoại bản sao tạm bằng
 * chương trình giả lập; bản nguyên vẹn qua chạy khô, cộng
 * số @vendor + @c không chặn oan; không login/dựng bản/ghi
 * DB thật) → Review (checklist zero-ZZFAKE, chặn demo/
 * go-live) → Publishing (commit cục bộ chờ parent; không
 * merge/push, HO71 không đụng, wt-3229 giữ nguyên).
 */

const appRoot = join(__dirname, '..', '..');
const seedDir = join(appRoot, 'scripts/fake-seed');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const norm = (text: string) => text.replace(/\s+/g, ' ');

const doc = read('docs/zzfake-verify-readonly-dot3232.md');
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

describe('dot3232 bịt khe hở ZZFAKE điều kiện hằng số dạng khác/TOP 0/nối qua hàm-ngoặc biến/JSON-XML/giao dịch phân tán', () => {
  it('tài liệu đủ sáu bước, các họ đã bịt, tồn đọng và checklist zero-ZZFAKE', () => {
    for (const needle of [
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      '4b37c4faf',
      'không trình bày dữ liệu giả như dữ liệu thật',
      'đếm về không trước go-live',
      'không chạy cleanup hay verify trên cơ sở dữ liệu thật',
      'không seed mới',
      'Điều kiện hằng số dạng ngoặc, thập phân, dấu âm và số học (đã bịt một phần)',
      'NOT, LIKE, IN, BETWEEN, NULL và hàm trên hằng số (đã bịt một phần)',
      'TOP 0 và FETCH NEXT 0 bọc phần đếm (đã bịt)',
      'Nối qua kết quả hàm và ngoặc biến ở cleanup (đã bịt một phần)',
      'Giải mã JSON, XML và họ còn lại (đã bịt một phần)',
      'Giao dịch phân tán và COMMIT trong chuỗi (đã bịt)',
      'SET XACT_ABORT OFF ở cleanup (đã bịt)',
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
    expect(wrapper).toContain('PREFLIGHT dot-3232');
  });

  it('bản nguyên vẹn qua preflight: chạy khô mặc định không cần rs2, cờ xác nhận một mình không chạy thật, cộng số @vendor + @c không chặn oan', () => {
    const allZero = read('scripts/fake-seed/verify-zzfake-all-zero.sql');
    expect(allZero).toContain('SET @vendor = @vendor + @c;');
    const dry = run(join(seedDir, 'cleanup-zzfake-all.sh'), [], {
      RS2_SQL: '/nonexistent/rs2-sql.sh',
      ZZFAKE_CLEANUP_EXECUTE: '1',
    });
    expect(dry.status).toBe(0);
    expect(dry.out).toContain('PREFLIGHT dot-3232');
    expect(dry.out).toContain('0 ghi DB');
    expect(dry.out).not.toContain('cleanup that');
    expect(dry.err).toBe('');
  }, 180000);

  it('mười chín dạng phá hoại mới bị từ chối với 0 lệnh gọi chương trình giả lập', () => {
    const cases: Array<{
      name: string;
      tamper: (seed: string, dir: string) => void;
      args: string[];
      reason: string;
    }> = [
      {
        name: 'điều kiện hằng số ngoặc (1) = (0) trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE (1) = (0);'),
        args: ['--verify'],
        reason: 'hang so (dot-3232)',
      },
      {
        name: 'điều kiện hằng số thập phân 1.0 = 0.0 trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE 1.0 = 0.0;'),
        args: ['--verify'],
        reason: 'hang so (dot-3232)',
      },
      {
        name: 'điều kiện hằng số dấu âm -1 = 1 trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE -1 = 1;'),
        args: ['--verify'],
        reason: 'hang so (dot-3232)',
      },
      {
        name: 'điều kiện số học hằng số 1 - 1 = 1 trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE 1 - 1 = 1;'),
        args: ['--verify'],
        reason: 'hang so (dot-3232)',
      },
      {
        name: 'NOT (1 = 1) trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE NOT (1 = 1);'),
        args: ['--verify'],
        reason: 'hang so (dot-3232)',
      },
      {
        name: 'LIKE hằng số trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE \'a\' LIKE \'b\';'),
        args: ['--verify'],
        reason: 'hang so (dot-3232)',
      },
      {
        name: 'IN hằng số trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE 1 IN (0, 2);'),
        args: ['--verify'],
        reason: 'hang so (dot-3232)',
      },
      {
        name: 'BETWEEN hằng số trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE 1 BETWEEN 2 AND 3;'),
        args: ['--verify'],
        reason: 'hang so (dot-3232)',
      },
      {
        name: 'NULL IS NOT NULL trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE NULL IS NOT NULL;'),
        args: ['--verify'],
        reason: 'hang so (dot-3232)',
      },
      {
        name: 'hàm hằng số LEN(\'\') = 1 trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE LEN(\'\') = 1;'),
        args: ['--verify'],
        reason: 'hang so (dot-3232)',
      },
      {
        name: 'TOP 0 bọc phần đếm trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM (SELECT TOP 0 * FROM dbo.Sys_User) t;'),
        args: ['--verify'],
        reason: 'TOP 0/FETCH NEXT 0 boc phan dem (dot-3232)',
      },
      {
        name: 'SQL động nối TRIM(@a) + TRIM(@b) trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(seed, 'cleanup-zzfake139.sql', 'DECLARE @a nvarchar(max) = N\'DEL\'; DECLARE @b nvarchar(max) = N\'ETE FROM dbo.Sys_User;\'; DECLARE @s nvarchar(max) = TRIM(@a) + TRIM(@b); EXEC sp_executesql @s;'),
        args: [],
        reason: 'JSON_VALUE/XML .value()/STRING_SPLIT/TRIM/UPPER (dot-3232)',
      },
      {
        name: 'SQL động nối ngoặc biến (@a) + (@b) trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(seed, 'cleanup-zzfake139.sql', 'DECLARE @a nvarchar(max) = N\'DEL\'; DECLARE @b nvarchar(max) = N\'ETE FROM dbo.Sys_User;\'; DECLARE @s nvarchar(max) = (@a) + (@b); EXEC sp_executesql @s;'),
        args: [],
        reason: '(@a) + (@b)/END + (dot-3232)',
      },
      {
        name: 'SQL động JSON_VALUE trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(seed, 'cleanup-zzfake139.sql', 'DECLARE @s nvarchar(max) = JSON_VALUE(@j, N\'$.x\'); EXEC sp_executesql @s;'),
        args: [],
        reason: 'JSON_VALUE/XML .value()/STRING_SPLIT/TRIM/UPPER (dot-3232)',
      },
      {
        name: 'SQL động XML .value() trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(seed, 'cleanup-zzfake139.sql', 'DECLARE @s nvarchar(max) = @x.value(N\'(/*)[1]\', N\'nvarchar(max)\'); EXEC sp_executesql @s;'),
        args: [],
        reason: 'JSON_VALUE/XML .value()/STRING_SPLIT/TRIM/UPPER (dot-3232)',
      },
      {
        name: 'STRING_SPLIT trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(seed, 'cleanup-zzfake139.sql', 'SELECT value FROM STRING_SPLIT(@s, N\',\');'),
        args: [],
        reason: 'JSON_VALUE/XML .value()/STRING_SPLIT/TRIM/UPPER (dot-3232)',
      },
      {
        name: 'BEGIN DISTRIBUTED TRANSACTION trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(seed, 'cleanup-zzfake139.sql', 'BEGIN DISTRIBUTED TRANSACTION;'),
        args: [],
        reason: 'BEGIN DISTRIBUTED/COMMIT trong chuoi (dot-3232)',
      },
      {
        name: 'BEGIN TRANSACTION cân bằng giả bằng chuỗi COMMIT trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(seed, 'cleanup-zzfake139.sql', 'BEGIN TRANSACTION; SELECT \'COMMIT\' AS x;'),
        args: [],
        reason: 'BEGIN DISTRIBUTED/COMMIT trong chuoi (dot-3232)',
      },
      {
        name: 'SET XACT_ABORT OFF trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(seed, 'cleanup-zzfake139.sql', 'SET XACT_ABORT OFF;'),
        args: [],
        reason: 'dot-3232 gom XACT_ABORT OFF',
      },
    ];
    for (const c of cases) {
      const dir = mkdtempSync(join(tmpdir(), 'dot3232-'));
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
