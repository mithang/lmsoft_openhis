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
 * dot-3244 slice4 respawn bịt khe hở ZZFAKE web-base-hosp,
 * cơ sở V2.2 9b8077b78. Quy trình 6 bước: Planning (hai
 * mươi bốn dạng phá hoại qua preflight dot-3232 trên bản
 * sao tạm: OFFSET/TOP (1 - 1)/TOP (@z)/FETCH biểu thức,
 * IIF/ISNULL(NULL, 0)/COALESCE(NULL, 0)/NULLIF/FLOOR/
 * DATEDIFF, COUNT(*) & 0/(1 ^ 1) = 1, NOT EXISTS
 * (SELECT 1)/IN (SELECT hằng số)/(SELECT 0), COUNT -
 * COUNT/COUNT * 0/subquery COUNT trừ nhau, COLLATE
 * _CS_AS, SET ANSI_DEFAULTS/DATEFORMAT, alias must_be_0
 * trùng/lạ/đổi tên) → Review (senior tự phê duyệt: cấm
 * TOP theo cú pháp thật giữ chuỗi ZZFAKE137/TOP và
 * @topCode, cấm họ hàm hằng số giữ ISNULL/COALESCE trên
 * cột/biến, cấm bitwise/subquery hằng/triệt tiêu COUNT/
 * COLLATE, khóa đa tập alias từng verify; synonym/số đếm
 * viết cứng/nội dung RS2_SQL/PATH ghi thẳng tồn đọng) →
 * Development (chỉ cổng điều phối + tài liệu + khóa này;
 * không seed mới, không sửa SQL trong sổ) → Testing (phá
 * hoại bản sao tạm bằng chương trình giả lập; bản nguyên
 * vẹn qua chạy khô, cộng số @vendor + @c không chặn oan;
 * không login/dựng bản/ghi DB thật) → Review (checklist
 * zero-ZZFAKE, chặn demo/go-live) → Publishing (commit
 * cục bộ chờ parent; không merge/push, HO71 không đụng).
 */

const appRoot = join(__dirname, '..', '..');
const seedDir = join(appRoot, 'scripts/fake-seed');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const norm = (text: string) => text.replace(/\s+/g, ' ');

const doc = read('docs/zzfake-verify-readonly-dot3244.md');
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

describe('dot3244 bịt khe hở ZZFAKE OFFSET/TOP biểu thức/hằng số hàm/bitwise/subquery hằng/triệt tiêu COUNT/collation/SET ANSI_DEFAULTS-DATEFORMAT/alias must_be_0', () => {
  it('tài liệu đủ sáu bước, các họ đã bịt, tồn đọng và checklist zero-ZZFAKE', () => {
    for (const needle of [
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      '9b8077b78',
      'không trình bày dữ liệu giả như dữ liệu thật',
      'đếm về không trước go-live',
      'không chạy cleanup hay verify trên cơ sở dữ liệu thật',
      'không seed mới',
      'OFFSET, TOP biểu thức và FETCH biểu thức (đã bịt)',
      'Hằng số hàm IIF/NULLIF/FLOOR/DATEDIFF và ISNULL/COALESCE hằng số (đã bịt một phần)',
      'Toán tử bitwise triệt tiêu và lọc đếm (đã bịt)',
      'Subquery hằng số không FROM (đã bịt một phần)',
      'Triệt tiêu COUNT bằng trừ, nhân, chia (đã bịt)',
      'Collation đổi quy tắc so sánh chuỗi (đã bịt)',
      'SET ANSI_DEFAULTS, DATEFORMAT, DATEFIRST, LANGUAGE ở cleanup (đã bịt)',
      'Khóa cấu trúc verify alias must_be_0 (đã bịt)',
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
    expect(wrapper).toContain('PREFLIGHT dot-3244');
  });

  it('bản nguyên vẹn qua preflight: chạy khô mặc định không cần rs2, cờ xác nhận một mình không chạy thật, cộng số @vendor + @c và alias must_be_0 đúng sổ không chặn oan', () => {
    const allZero = read('scripts/fake-seed/verify-zzfake-all-zero.sql');
    expect(allZero).toContain('SET @vendor = @vendor + @c;');
    expect(allZero).toContain('AS total_zzfake_left_must_be_0');
    const dry = run(join(seedDir, 'cleanup-zzfake-all.sh'), [], {
      RS2_SQL: '/nonexistent/rs2-sql.sh',
      ZZFAKE_CLEANUP_EXECUTE: '1',
    });
    expect(dry.status).toBe(0);
    expect(dry.out).toContain('PREFLIGHT dot-3244');
    expect(dry.out).toContain('0 ghi DB');
    expect(dry.out).not.toContain('cleanup that');
    expect(dry.err).toBe('');
  }, 180000);

  it('hai mươi bốn dạng phá hoại mới bị từ chối với 0 lệnh gọi chương trình giả lập', () => {
    const cases: Array<{
      name: string;
      tamper: (seed: string, dir: string) => void;
      args: string[];
      reason: string;
    }> = [
      {
        name: 'OFFSET ẩn dòng tổng hợp trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User ORDER BY Account OFFSET 1 ROWS;'),
        args: ['--verify'],
        reason: 'TOP bieu thuc/OFFSET/FETCH NEXT bieu thuc boc/an phan dem (dot-3244)',
      },
      {
        name: 'TOP biểu thức (1 - 1) trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM (SELECT TOP (1 - 1) * FROM dbo.Sys_User) t;'),
        args: ['--verify'],
        reason: 'TOP bieu thuc/OFFSET/FETCH NEXT bieu thuc boc/an phan dem (dot-3244)',
      },
      {
        name: 'TOP biến (@z) bằng không trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'DECLARE @z int = 0; SELECT COUNT(*) AS x FROM (SELECT TOP (@z) * FROM dbo.Sys_User) t;'),
        args: ['--verify'],
        reason: 'TOP bieu thuc/OFFSET/FETCH NEXT bieu thuc boc/an phan dem (dot-3244)',
      },
      {
        name: 'FETCH NEXT biểu thức (2 - 2) trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User ORDER BY Account OFFSET 0 ROWS FETCH NEXT (2 - 2) ROWS ONLY;'),
        args: ['--verify'],
        reason: 'TOP bieu thuc/OFFSET/FETCH NEXT bieu thuc boc/an phan dem (dot-3244)',
      },
      {
        name: 'hằng số hàm IIF trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE IIF(1 = 1, 0, 1) = 1;'),
        args: ['--verify'],
        reason: 'ham hang so IIF/CHOOSE/NULLIF/FLOOR/DATEDIFF/ISNULL-COALESCE hang so (dot-3244)',
      },
      {
        name: 'ISNULL hằng số dựng số đếm không trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT ISNULL(NULL, 0) AS x;'),
        args: ['--verify'],
        reason: 'ham hang so IIF/CHOOSE/NULLIF/FLOOR/DATEDIFF/ISNULL-COALESCE hang so (dot-3244)',
      },
      {
        name: 'COALESCE hằng số dựng số đếm không trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COALESCE(NULL, 0) AS x;'),
        args: ['--verify'],
        reason: 'ham hang so IIF/CHOOSE/NULLIF/FLOOR/DATEDIFF/ISNULL-COALESCE hang so (dot-3244)',
      },
      {
        name: 'hằng số hàm NULLIF trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE NULLIF(1, 1) IS NOT NULL;'),
        args: ['--verify'],
        reason: 'ham hang so IIF/CHOOSE/NULLIF/FLOOR/DATEDIFF/ISNULL-COALESCE hang so (dot-3244)',
      },
      {
        name: 'hằng số hàm FLOOR dựng số đếm không trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT FLOOR(0.5) AS x;'),
        args: ['--verify'],
        reason: 'ham hang so IIF/CHOOSE/NULLIF/FLOOR/DATEDIFF/ISNULL-COALESCE hang so (dot-3244)',
      },
      {
        name: 'hằng số hàm DATEDIFF trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE DATEDIFF(day, GETDATE(), GETDATE()) = 1;'),
        args: ['--verify'],
        reason: 'ham hang so IIF/CHOOSE/NULLIF/FLOOR/DATEDIFF/ISNULL-COALESCE hang so (dot-3244)',
      },
      {
        name: 'bitwise COUNT(*) & 0 trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) & 0 AS x FROM dbo.Sys_User;'),
        args: ['--verify'],
        reason: 'toan tu bitwise triet tieu dem (dot-3244)',
      },
      {
        name: 'bitwise (1 ^ 1) = 1 lọc đếm trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE (1 ^ 1) = 1;'),
        args: ['--verify'],
        reason: 'toan tu bitwise triet tieu dem (dot-3244)',
      },
      {
        name: 'subquery hằng NOT EXISTS (SELECT 1) trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE NOT EXISTS (SELECT 1);'),
        args: ['--verify'],
        reason: 'subquery hang so (SELECT 0)/EXISTS (SELECT 1)/IN (SELECT hang so) (dot-3244)',
      },
      {
        name: 'subquery hằng IN (SELECT chuỗi) trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE Account IN (SELECT N\'ZZFAKE_NOPE\');'),
        args: ['--verify'],
        reason: 'subquery hang so (SELECT 0)/EXISTS (SELECT 1)/IN (SELECT hang so) (dot-3244)',
      },
      {
        name: 'subquery hằng (SELECT 0) dựng số đếm trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT (SELECT 0) AS x;'),
        args: ['--verify'],
        reason: 'subquery hang so (SELECT 0)/EXISTS (SELECT 1)/IN (SELECT hang so) (dot-3244)',
      },
      {
        name: 'triệt tiêu COUNT(*) - COUNT(*) trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) - COUNT(*) AS x FROM dbo.Sys_User;'),
        args: ['--verify'],
        reason: 'triet tieu COUNT COUNT - COUNT/COUNT * 0/subquery COUNT tru nhau (dot-3244)',
      },
      {
        name: 'triệt tiêu COUNT(*) * 0 trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) * 0 AS x FROM dbo.Sys_User;'),
        args: ['--verify'],
        reason: 'triet tieu COUNT COUNT - COUNT/COUNT * 0/subquery COUNT tru nhau (dot-3244)',
      },
      {
        name: 'triệt tiêu subquery COUNT trừ nhau trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT (SELECT COUNT(*) FROM dbo.Sys_User) - (SELECT COUNT(*) FROM dbo.Sys_User) AS x;'),
        args: ['--verify'],
        reason: 'triet tieu COUNT COUNT - COUNT/COUNT * 0/subquery COUNT tru nhau (dot-3244)',
      },
      {
        name: 'COLLATE phân biệt hoa thường lọc đếm trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE Account COLLATE Latin1_General_CS_AS LIKE \'zzfake%\';'),
        args: ['--verify'],
        reason: 'COLLATE doi quy tac so sanh chuoi (dot-3244)',
      },
      {
        name: 'SET ANSI_DEFAULTS OFF trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(seed, 'cleanup-zzfake139.sql', 'SET ANSI_DEFAULTS OFF;'),
        args: [],
        reason: 'dot-3244 gom ANSI_DEFAULTS/DATEFORMAT',
      },
      {
        name: 'SET DATEFORMAT trong cleanup',
        tamper: (seed) =>
          insertBeforeGo(seed, 'cleanup-zzfake139.sql', 'SET DATEFORMAT dmy;'),
        args: [],
        reason: 'dot-3244 gom ANSI_DEFAULTS/DATEFORMAT',
      },
      {
        name: 'alias must_be_0 trùng viết cứng trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT 0 AS zzfake139_left_must_be_0;'),
        args: ['--verify'],
        reason: 'khoa cau truc must_be_0 dot-3244',
      },
      {
        name: 'alias must_be_0 lạ thêm trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT 0 AS other_left_must_be_0;'),
        args: ['--verify'],
        reason: 'khoa cau truc dot-3244 can dung 1',
      },
      {
        name: 'alias must_be_0 bị đổi tên trong verify',
        tamper: (seed) => {
          const p = join(seed, 'verify-zzfake139.sql');
          writeFileSync(
            p,
            readFileSync(p, 'utf8').replace(
              'zzfake139_left_must_be_0',
              'zzfake139_left',
            ),
          );
        },
        args: ['--verify'],
        reason: 'khoa cau truc must_be_0 dot-3244',
      },
    ];
    for (const c of cases) {
      const dir = mkdtempSync(join(tmpdir(), 'dot3244-'));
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
