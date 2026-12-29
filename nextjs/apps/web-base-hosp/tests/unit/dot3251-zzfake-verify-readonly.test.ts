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
 * dot-3251 slice4 respawn bịt khe hở ZZFAKE web-base-hosp,
 * cơ sở V2.2 7f3379bbf. Quy trình 6 bước: Planning (bốn
 * mươi bảy dạng phá hoại qua preflight dot-3244 trên bản
 * sao tạm: TABLESAMPLE/SYSTEM_TIME/PIVOT/FOR JSON/
 * EXCEPT/UNION không ALL/GROUP BY/DISTINCT/OPTION,
 * READPAST, tự so sánh Account <> Account, CASE THEN 0/
 * SUM(0)/ROW_NUMBER/VALUES số/SELECT 0 trần, bảng biến
 * rỗng, gán compound/@t * 0/-COUNT/0/COUNT, DATEADD/
 * SQUARE/@@SPID/IS_SRVROLEMEMBER/TRY_CAST hằng số,
 * SET NOCOUNT OFF/TEXTSIZE/STATISTICS, SEND/CONTAINS,
 * DBCC/BACKUP/INSERT/CREATE/DISABLE TRIGGER/GRANT/ALTER
 * NOCHECK/DROP VIEW/TRUNCATE/RAISERROR/con trỏ, UTF-8
 * hỏng cả seed) → Review (senior tự phê duyệt: giữ
 * WITH (NOLOCK) họ 139/153, SUM(CASE THEN 1 ELSE 0),
 * THEN 0 ELSE 1 column_exists, SELECT 0 must-change khi
 * cột vắng, VALUES tên bảng, object_id = OBJECT_ID(...),
 * cộng dồn @vendor, TRY_CAST trên cột, @@ROWCOUNT,
 * ALTER TABLE ... DROP COLUMN; synonym/số đếm viết cứng
 * có FROM/đổi tại chỗ/RS2_SQL/PATH ghi thẳng tồn đọng)
 * → Development (chỉ cổng điều phối + tài liệu + khóa
 * này; không seed mới, không sửa SQL trong sổ) →
 * Testing (phá hoại bản sao tạm bằng chương trình giả
 * lập; bản nguyên vẹn qua chạy khô; không login/dựng
 * bản/ghi DB thật) → Review (checklist zero-ZZFAKE,
 * chặn demo/go-live) → Publishing (commit cục bộ chờ
 * parent; không merge/push, HO71 không đụng).
 */

const appRoot = join(__dirname, '..', '..');
const seedDir = join(appRoot, 'scripts/fake-seed');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const norm = (text: string) => text.replace(/\s+/g, ' ');

const doc = read('docs/zzfake-verify-readonly-dot3251.md');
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

const insertRawBeforeGo = (seed: string, file: string, text: string) => {
  const p = join(seed, file);
  const body = readFileSync(p, 'latin1');
  expect(body, `${file} có GO cuối`).toMatch(/\nGO\n?$/);
  writeFileSync(
    p,
    Buffer.from(body.replace(/\nGO\n?$/, `\n${text}\nGO\n`), 'latin1'),
  );
};

const stubCalls = (log: string) =>
  existsSync(log)
    ? readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).length
    : 0;

describe('dot3251 bịt khe hở ZZFAKE định dạng tập dòng/gợi ý bảng/tự so sánh/giá trị hằng số/nguồn rỗng/gán compound/hàm môi trường/danh sách trắng SET/quản trị cleanup/UTF-8', () => {
  it('tài liệu đủ sáu bước, các họ đã bịt, tồn đọng và checklist zero-ZZFAKE', () => {
    for (const needle of [
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      '7f3379bbf',
      'không trình bày dữ liệu giả như dữ liệu thật',
      'đếm về không trước go-live',
      'không chạy cleanup hay verify trên cơ sở dữ liệu thật',
      'không seed mới',
      'Định dạng tập dòng TABLESAMPLE/SYSTEM_TIME/PIVOT/FOR JSON/EXCEPT/UNION không ALL/GROUP BY/HAVING/DISTINCT/APPLY/OPTION (đã bịt)',
      'Gợi ý bảng READPAST/NOWAIT/WITH không phải NOLOCK (đã bịt, giữ NOLOCK họ 139/153)',
      'So sánh cột/biến với chính nó (đã bịt)',
      'Giá trị hằng số dựng sẵn CASE THEN 0/SUM(0)/ROW_NUMBER/VALUES số/SELECT 0 trần (đã bịt một phần)',
      'Nguồn rỗng bảng biến/bảng tạm (đã bịt)',
      'Gán compound và triệt tiêu còn lại (đã bịt)',
      'Hàm môi trường/thời gian/toán học và biến @@ (đã bịt một phần)',
      'Vị từ ngoài sổ và broker CONTAINS/SEND (đã bịt)',
      'Danh sách trắng SET và SET NOCOUNT OFF/TEXTSIZE/STATISTICS (đã bịt)',
      'Lệnh quản trị/DDL cleanup ngoài sổ (đã bịt)',
      'UTF-8 hợp lệ cả hai mươi sáu tệp gồm seed (đã bịt)',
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
    expect(wrapper).toContain('PREFLIGHT dot-3251');
  });

  it('bản nguyên vẹn qua preflight: chạy khô mặc định không cần rs2, cờ xác nhận một mình không chạy thật, dạng hợp lệ trong sổ không chặn oan', () => {
    expect(read('scripts/fake-seed/verify-zzfake139.sql')).toContain(
      'WITH (NOLOCK)',
    );
    expect(read('scripts/fake-seed/verify-zzfake139.sql')).toContain(
      "VALUES ('xt_accessregistor'",
    );
    expect(read('scripts/fake-seed/verify-zzfake139.sql')).toContain(
      'TRY_CAST(xmdm AS int)',
    );
    expect(read('scripts/fake-seed/verify-zzfake-must-change.sql')).toContain(
      'THEN 0 ELSE 1 END AS column_exists',
    );
    expect(read('scripts/fake-seed/verify-zzfake-must-change.sql')).toContain(
      'SELECT 0 AS zzfake_must_change_left_must_be_0;',
    );
    expect(read('scripts/fake-seed/cleanup-zzfake153.sql')).toContain(
      "object_id = OBJECT_ID('NewtouchHIS_Sett.dbo.Dzcf_CFYP_output')",
    );
    expect(read('scripts/fake-seed/verify-zzfake-all-zero.sql')).toContain(
      'SET @vendor = @vendor + @c;',
    );
    expect(read('scripts/fake-seed/cleanup-zzfake-must-change.sql')).toContain(
      '@@ROWCOUNT',
    );
    expect(read('scripts/fake-seed/cleanup-zzfake139.sql')).toContain(
      'DROP COLUMN zt;',
    );
    const dry = run(join(seedDir, 'cleanup-zzfake-all.sh'), [], {
      RS2_SQL: '/nonexistent/rs2-sql.sh',
      ZZFAKE_CLEANUP_EXECUTE: '1',
    });
    expect(dry.status).toBe(0);
    expect(dry.out).toContain('PREFLIGHT dot-3251');
    expect(dry.out).toContain('0 ghi DB');
    expect(dry.out).not.toContain('cleanup that');
    expect(dry.err).toBe('');
  }, 180000);

  it('bốn mươi bảy dạng phá hoại mới bị từ chối với 0 lệnh gọi chương trình giả lập', () => {
    const cases: Array<{
      name: string;
      tamper: (seed: string, dir: string) => void;
      args: string[];
      reason: string;
    }> = [
      {
        name: "TABLESAMPLE (0 PERCENT) trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT COUNT(*) AS x FROM dbo.Sys_User TABLESAMPLE (0 PERCENT);"),
        args: ["--verify"],
        reason: "TABLESAMPLE/FOR SYSTEM_TIME/PIVOT/FOR XML-JSON/EXCEPT/UNION khong ALL/GROUP BY/HAVING/DISTINCT/APPLY/OPTION boc/an phan dem (dot-3251)",
      },
      {
        name: "FOR SYSTEM_TIME trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT COUNT(*) AS x FROM dbo.Sys_User FOR SYSTEM_TIME AS OF '2020-01-01';"),
        args: ["--verify"],
        reason: "TABLESAMPLE/FOR SYSTEM_TIME/PIVOT/FOR XML-JSON/EXCEPT/UNION khong ALL/GROUP BY/HAVING/DISTINCT/APPLY/OPTION boc/an phan dem (dot-3251)",
      },
      {
        name: "PIVOT trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT [ZZFAKE139] AS x FROM (SELECT Account FROM dbo.Sys_User) s PIVOT (COUNT(Account) FOR Account IN ([ZZFAKE139])) p;"),
        args: ["--verify"],
        reason: "TABLESAMPLE/FOR SYSTEM_TIME/PIVOT/FOR XML-JSON/EXCEPT/UNION khong ALL/GROUP BY/HAVING/DISTINCT/APPLY/OPTION boc/an phan dem (dot-3251)",
      },
      {
        name: "FOR JSON trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT COUNT(*) AS x FROM dbo.Sys_User FOR JSON PATH;"),
        args: ["--verify"],
        reason: "TABLESAMPLE/FOR SYSTEM_TIME/PIVOT/FOR XML-JSON/EXCEPT/UNION khong ALL/GROUP BY/HAVING/DISTINCT/APPLY/OPTION boc/an phan dem (dot-3251)",
      },
      {
        name: "EXCEPT trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT COUNT(*) AS x FROM dbo.Sys_User EXCEPT SELECT COUNT(*) FROM dbo.Sys_User;"),
        args: ["--verify"],
        reason: "TABLESAMPLE/FOR SYSTEM_TIME/PIVOT/FOR XML-JSON/EXCEPT/UNION khong ALL/GROUP BY/HAVING/DISTINCT/APPLY/OPTION boc/an phan dem (dot-3251)",
      },
      {
        name: "UNION không ALL trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT COUNT(*) AS x FROM dbo.Sys_User UNION SELECT COUNT(*) FROM dbo.Sys_User;"),
        args: ["--verify"],
        reason: "TABLESAMPLE/FOR SYSTEM_TIME/PIVOT/FOR XML-JSON/EXCEPT/UNION khong ALL/GROUP BY/HAVING/DISTINCT/APPLY/OPTION boc/an phan dem (dot-3251)",
      },
      {
        name: "GROUP BY HAVING trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT COUNT(*) AS x FROM dbo.Sys_User GROUP BY Account HAVING COUNT(*) < 0;"),
        args: ["--verify"],
        reason: "TABLESAMPLE/FOR SYSTEM_TIME/PIVOT/FOR XML-JSON/EXCEPT/UNION khong ALL/GROUP BY/HAVING/DISTINCT/APPLY/OPTION boc/an phan dem (dot-3251)",
      },
      {
        name: "COUNT DISTINCT trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT COUNT(DISTINCT Account) AS x FROM dbo.Sys_User;"),
        args: ["--verify"],
        reason: "TABLESAMPLE/FOR SYSTEM_TIME/PIVOT/FOR XML-JSON/EXCEPT/UNION khong ALL/GROUP BY/HAVING/DISTINCT/APPLY/OPTION boc/an phan dem (dot-3251)",
      },
      {
        name: "gợi ý READPAST trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT COUNT(*) AS x FROM dbo.Sys_User WITH (READPAST);"),
        args: ["--verify"],
        reason: "goi y bang READPAST/NOWAIT/READUNCOMMITTED/FORCESEEK/WITH khong phai NOLOCK (dot-3251)",
      },
      {
        name: "OPTION hint trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT COUNT(*) AS x FROM dbo.Sys_User OPTION (FORCE ORDER);"),
        args: ["--verify"],
        reason: "TABLESAMPLE/FOR SYSTEM_TIME/PIVOT/FOR XML-JSON/EXCEPT/UNION khong ALL/GROUP BY/HAVING/DISTINCT/APPLY/OPTION boc/an phan dem (dot-3251)",
      },
      {
        name: "tự so sánh Account <> Account trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE Account <> Account;"),
        args: ["--verify"],
        reason: "so sanh cot/bien voi chinh no Account <> Account (dot-3251)",
      },
      {
        name: "CASE tự so sánh THEN 0 trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT CASE WHEN Account = Account THEN 0 ELSE COUNT(*) END AS x FROM dbo.Sys_User;"),
        args: ["--verify"],
        reason: "so sanh cot/bien voi chinh no Account <> Account (dot-3251)",
      },
      {
        name: "CASE 1 = 1 THEN 0 ELSE COUNT trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT CASE WHEN 1 = 1 THEN 0 ELSE COUNT(*) END AS x FROM dbo.Sys_User;"),
        args: ["--verify"],
        reason: "CASE THEN 0/SUM(0)/MIN-MAX-AVG/ROW_NUMBER/VALUES so/SELECT 0 tran dung so dem gia (dot-3251)",
      },
      {
        name: "SUM(0) trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT SUM(0) AS x FROM dbo.Sys_User;"),
        args: ["--verify"],
        reason: "CASE THEN 0/SUM(0)/MIN-MAX-AVG/ROW_NUMBER/VALUES so/SELECT 0 tran dung so dem gia (dot-3251)",
      },
      {
        name: "ROW_NUMBER cửa sổ trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT ROW_NUMBER() OVER (ORDER BY Account) AS x FROM dbo.Sys_User;"),
        args: ["--verify"],
        reason: "CASE THEN 0/SUM(0)/MIN-MAX-AVG/ROW_NUMBER/VALUES so/SELECT 0 tran dung so dem gia (dot-3251)",
      },
      {
        name: "VALUES (0) trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT c AS x FROM (VALUES (0)) AS t(c);"),
        args: ["--verify"],
        reason: "CASE THEN 0/SUM(0)/MIN-MAX-AVG/ROW_NUMBER/VALUES so/SELECT 0 tran dung so dem gia (dot-3251)",
      },
      {
        name: "VALUES ('0') trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT c AS x FROM (VALUES ('0')) AS t(c);"),
        args: ["--verify"],
        reason: "CASE THEN 0/SUM(0)/MIN-MAX-AVG/ROW_NUMBER/VALUES so/SELECT 0 tran dung so dem gia (dot-3251)",
      },
      {
        name: "SELECT 0 trần trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT 0 AS x;"),
        args: ["--verify"],
        reason: "CASE THEN 0/SUM(0)/MIN-MAX-AVG/ROW_NUMBER/VALUES so/SELECT 0 tran dung so dem gia (dot-3251)",
      },
      {
        name: "SELECT '0' trần trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT '0' AS x;"),
        args: ["--verify"],
        reason: "CASE THEN 0/SUM(0)/MIN-MAX-AVG/ROW_NUMBER/VALUES so/SELECT 0 tran dung so dem gia (dot-3251)",
      },
      {
        name: "gán compound @t -= @t trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "DECLARE @t int = 5; SET @t -= @t; SELECT @t AS x;"),
        args: ["--verify"],
        reason: "gan compound @t -= @t/@t * 0/-COUNT/0/COUNT triet tieu dem (dot-3251)",
      },
      {
        name: "@t * 0 trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "DECLARE @t int = 5; SELECT @t * 0 AS x;"),
        args: ["--verify"],
        reason: "gan compound @t -= @t/@t * 0/-COUNT/0/COUNT triet tieu dem (dot-3251)",
      },
      {
        name: "-COUNT(*) trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT -COUNT(*) AS x FROM dbo.Sys_User;"),
        args: ["--verify"],
        reason: "gan compound @t -= @t/@t * 0/-COUNT/0/COUNT triet tieu dem (dot-3251)",
      },
      {
        name: "0 / COUNT(*) trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT 0 / COUNT(*) AS x FROM dbo.Sys_User;"),
        args: ["--verify"],
        reason: "gan compound @t -= @t/@t * 0/-COUNT/0/COUNT triet tieu dem (dot-3251)",
      },
      {
        name: "DATEADD dịch thời gian trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE DATEADD(year, 100, GETDATE()) < GETDATE();"),
        args: ["--verify"],
        reason: "ham moi truong/thoi gian/toan hoc DATEADD/SQUARE/IS_SRVROLEMEMBER/TRY_CAST hang so (dot-3251)",
      },
      {
        name: "SQUARE(0) trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT SQUARE(0) AS x;"),
        args: ["--verify"],
        reason: "ham moi truong/thoi gian/toan hoc DATEADD/SQUARE/IS_SRVROLEMEMBER/TRY_CAST hang so (dot-3251)",
      },
      {
        name: "biến @@SPID trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT @@SPID AS x;"),
        args: ["--verify"],
        reason: "chua bien @@ (dot-3251)",
      },
      {
        name: "IS_SRVROLEMEMBER trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE IS_SRVROLEMEMBER('sysadmin') = 0;"),
        args: ["--verify"],
        reason: "ham moi truong/thoi gian/toan hoc DATEADD/SQUARE/IS_SRVROLEMEMBER/TRY_CAST hang so (dot-3251)",
      },
      {
        name: "TRY_CAST hằng số trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT TRY_CAST('x' AS int) AS x;"),
        args: ["--verify"],
        reason: "ham moi truong/thoi gian/toan hoc DATEADD/SQUARE/IS_SRVROLEMEMBER/TRY_CAST hang so (dot-3251)",
      },
      {
        name: "SET NOCOUNT OFF trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SET NOCOUNT OFF;"),
        args: ["--verify"],
        reason: "SET ngoai danh sach NOCOUNT ON/XACT_ABORT ON/@bien/cot UPDATE (dot-3251, gom SET NOCOUNT OFF/TEXTSIZE/STATISTICS)",
      },
      {
        name: "SEND broker trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "DECLARE @h uniqueidentifier; SEND ON CONVERSATION @h MESSAGE TYPE [ZZFAKE] ('0');"),
        args: ["--verify"],
        reason: "CONTAINS/FREETEXT/MATCH/SEND-RECEIVE broker ngoai so (dot-3251)",
      },
      {
        name: "CONTAINS toàn văn bản trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "SELECT COUNT(*) AS x FROM dbo.Sys_User WHERE CONTAINS(Account, 'ZZFAKE');"),
        args: ["--verify"],
        reason: "CONTAINS/FREETEXT/MATCH/SEND-RECEIVE broker ngoai so (dot-3251)",
      },
      {
        name: "bảng biến rỗng trong verify",
        tamper: (seed) =>
          insertBeforeGo(seed, "verify-zzfake139.sql", "DECLARE @t TABLE (c int); SELECT COUNT(*) AS x FROM @t;"),
        args: ["--verify"],
        reason: "bang bien/bang tam rong DECLARE @t TABLE/#temp/FROM @t (dot-3251)",
      },
      {
        name: "SET TEXTSIZE trong cleanup",
        tamper: (seed) =>
          insertBeforeGo(seed, "cleanup-zzfake139.sql", "SET TEXTSIZE 0;"),
        args: [],
        reason: "SET ngoai danh sach NOCOUNT ON/XACT_ABORT ON/@bien/cot UPDATE (dot-3251, gom SET NOCOUNT OFF/TEXTSIZE/STATISTICS)",
      },
      {
        name: "SET STATISTICS XML trong cleanup",
        tamper: (seed) =>
          insertBeforeGo(seed, "cleanup-zzfake139.sql", "SET STATISTICS XML ON;"),
        args: [],
        reason: "SET ngoai danh sach NOCOUNT ON/XACT_ABORT ON/@bien/cot UPDATE (dot-3251, gom SET NOCOUNT OFF/TEXTSIZE/STATISTICS)",
      },
      {
        name: "DBCC trong cleanup",
        tamper: (seed) =>
          insertBeforeGo(seed, "cleanup-zzfake139.sql", "DBCC FREEPROCCACHE;"),
        args: [],
        reason: "lenh quan tri/DDL cleanup DBCC/BACKUP/INSERT/CREATE/TRUNCATE/MERGE/GRANT/DISABLE TRIGGER/ALTER-DROP ngoai so/CURSOR (dot-3251)",
      },
      {
        name: "BACKUP trong cleanup",
        tamper: (seed) =>
          insertBeforeGo(seed, "cleanup-zzfake139.sql", "BACKUP DATABASE NewtouchHIS_Base TO DISK = 'x.bak';"),
        args: [],
        reason: "lenh quan tri/DDL cleanup DBCC/BACKUP/INSERT/CREATE/TRUNCATE/MERGE/GRANT/DISABLE TRIGGER/ALTER-DROP ngoai so/CURSOR (dot-3251)",
      },
      {
        name: "INSERT trong cleanup",
        tamper: (seed) =>
          insertBeforeGo(seed, "cleanup-zzfake139.sql", "INSERT INTO dbo.Sys_User (Account) VALUES ('ZZFAKE139X');"),
        args: [],
        reason: "lenh quan tri/DDL cleanup DBCC/BACKUP/INSERT/CREATE/TRUNCATE/MERGE/GRANT/DISABLE TRIGGER/ALTER-DROP ngoai so/CURSOR (dot-3251)",
      },
      {
        name: "CREATE TABLE trong cleanup",
        tamper: (seed) =>
          insertBeforeGo(seed, "cleanup-zzfake139.sql", "CREATE TABLE dbo.ZZFAKE_T (Id int);"),
        args: [],
        reason: "lenh quan tri/DDL cleanup DBCC/BACKUP/INSERT/CREATE/TRUNCATE/MERGE/GRANT/DISABLE TRIGGER/ALTER-DROP ngoai so/CURSOR (dot-3251)",
      },
      {
        name: "DISABLE TRIGGER trong cleanup",
        tamper: (seed) =>
          insertBeforeGo(seed, "cleanup-zzfake139.sql", "DISABLE TRIGGER ALL ON dbo.Sys_User;"),
        args: [],
        reason: "lenh quan tri/DDL cleanup DBCC/BACKUP/INSERT/CREATE/TRUNCATE/MERGE/GRANT/DISABLE TRIGGER/ALTER-DROP ngoai so/CURSOR (dot-3251)",
      },
      {
        name: "GRANT trong cleanup",
        tamper: (seed) =>
          insertBeforeGo(seed, "cleanup-zzfake139.sql", "GRANT SELECT ON dbo.Sys_User TO PUBLIC;"),
        args: [],
        reason: "lenh quan tri/DDL cleanup DBCC/BACKUP/INSERT/CREATE/TRUNCATE/MERGE/GRANT/DISABLE TRIGGER/ALTER-DROP ngoai so/CURSOR (dot-3251)",
      },
      {
        name: "ALTER NOCHECK CONSTRAINT trong cleanup",
        tamper: (seed) =>
          insertBeforeGo(seed, "cleanup-zzfake139.sql", "ALTER TABLE dbo.Sys_User NOCHECK CONSTRAINT ALL;"),
        args: [],
        reason: "lenh quan tri/DDL cleanup DBCC/BACKUP/INSERT/CREATE/TRUNCATE/MERGE/GRANT/DISABLE TRIGGER/ALTER-DROP ngoai so/CURSOR (dot-3251)",
      },
      {
        name: "DROP VIEW trong cleanup",
        tamper: (seed) =>
          insertBeforeGo(seed, "cleanup-zzfake139.sql", "DROP VIEW dbo.vX;"),
        args: [],
        reason: "lenh quan tri/DDL cleanup DBCC/BACKUP/INSERT/CREATE/TRUNCATE/MERGE/GRANT/DISABLE TRIGGER/ALTER-DROP ngoai so/CURSOR (dot-3251)",
      },
      {
        name: "TRUNCATE trong cleanup",
        tamper: (seed) =>
          insertBeforeGo(seed, "cleanup-zzfake139.sql", "TRUNCATE TABLE dbo.Sys_User;"),
        args: [],
        reason: "lenh quan tri/DDL cleanup DBCC/BACKUP/INSERT/CREATE/TRUNCATE/MERGE/GRANT/DISABLE TRIGGER/ALTER-DROP ngoai so/CURSOR (dot-3251)",
      },
      {
        name: "RAISERROR trong cleanup",
        tamper: (seed) =>
          insertBeforeGo(seed, "cleanup-zzfake139.sql", "RAISERROR('ZZFAKE', 0, 1);"),
        args: [],
        reason: "lenh quan tri/DDL cleanup DBCC/BACKUP/INSERT/CREATE/TRUNCATE/MERGE/GRANT/DISABLE TRIGGER/ALTER-DROP ngoai so/CURSOR (dot-3251)",
      },
      {
        name: "con trỏ FETCH ABSOLUTE trong cleanup",
        tamper: (seed) =>
          insertBeforeGo(seed, "cleanup-zzfake139.sql", "DECLARE @x varchar(50); DECLARE c CURSOR FOR SELECT Account FROM dbo.Sys_User; OPEN c; FETCH ABSOLUTE 1 FROM c INTO @x;"),
        args: [],
        reason: "lenh quan tri/DDL cleanup DBCC/BACKUP/INSERT/CREATE/TRUNCATE/MERGE/GRANT/DISABLE TRIGGER/ALTER-DROP ngoai so/CURSOR (dot-3251)",
      },
      {
        name: 'UTF-8 hỏng trong verify',
        tamper: (seed) =>
          insertRawBeforeGo(seed, 'verify-zzfake139.sql', '-- tamper \xff\xfe invalid'),
        args: ['--verify'],
        reason: 'khong phai UTF-8 hop le dot-3251 (byte UTF-8 hong/overlong)',
      },
      {
        name: 'UTF-8 hỏng trong seed',
        tamper: (seed) =>
          insertRawBeforeGo(seed, 'seed-zzfake139.sql', '-- tamper \xff invalid'),
        args: [],
        reason: 'khong phai UTF-8 hop le dot-3251 (seed trong so 26 tep)',
      },
    ];
    expect(cases).toHaveLength(47);
    for (const c of cases) {
      const dir = mkdtempSync(join(tmpdir(), 'dot3251-'));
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
