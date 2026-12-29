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
 * dot-3180 slice4 bịt khe hở ZZFAKE web-base-hosp, cơ sở
 * V2.2 bef37a360. Quy trình 6 bước: Planning (sáu họ khe
 * hở dot-3176, bản nguyên vẹn không CHAR/CONCAT/SHOWPLAN/
 * CR/FF, seed GO giữa tệp + char(1) hợp lệ) → Review
 * (senior tự phê duyệt: cấm điều khiển trong thân cổng,
 * quét tệp gốc theo dòng, từ chối byte điều khiển lạ và
 * liên kết thư mục/script/RS2_SQL/hardlink; synonym và
 * nội dung RS2_SQL ghi thẳng tồn đọng) → Development
 * (chỉ cổng điều phối + tài liệu + khóa này, lật kỳ vọng
 * dot-3176; không seed mới, không sửa SQL trong sổ) →
 * Testing (phá hoại bản sao tạm bằng chương trình giả
 * lập; bản nguyên vẹn qua chạy khô; không login/dựng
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

const doc = read('docs/zzfake-verify-readonly-dot3180.md');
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

const replaceOnce = (seed: string, file: string, from: string, to: string) => {
  const p = join(seed, file);
  const text = readFileSync(p, 'utf8');
  expect(text, `${file} chứa ${from}`).toContain(from);
  writeFileSync(p, text.replace(from, to));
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

describe('dot3180 bịt khe hở ZZFAKE ELSE/sqlcmd/SQL động/CR/SET/symlink', () => {
  it('tài liệu đủ sáu bước, sáu họ đã bịt, tồn đọng và checklist zero-ZZFAKE', () => {
    for (const needle of [
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      'bef37a360',
      'không trình bày dữ liệu giả như dữ liệu thật',
      'đếm về không trước go-live',
      'không chạy cleanup hay verify trên cơ sở dữ liệu thật',
      'không seed mới',
      'ELSE lồng trong cổng khô (đã bịt)',
      'Chỉ thị sqlcmd trong comment khối và dạng không dấu hai chấm (đã bịt)',
      'SQL động dựng bằng CHAR() và synonym (đã bịt một phần)',
      'Ký tự CR và FF trước chỉ thị sqlcmd (đã bịt)',
      'SET SHOWPLAN trong cleanup (đã bịt)',
      'Symlink thư mục, hardlink và đích rs2-sql.sh (đã bịt một phần)',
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
    expect(wrapper).toContain('PREFLIGHT dot-3180');
  });

  it('bản nguyên vẹn qua preflight: chạy khô mặc định không cần rs2, cờ xác nhận một mình không chạy thật', () => {
    const dry = run(join(seedDir, 'cleanup-zzfake-all.sh'), [], {
      RS2_SQL: '/nonexistent/rs2-sql.sh',
      ZZFAKE_CLEANUP_EXECUTE: '1',
    });
    expect(dry.status).toBe(0);
    expect(dry.out).toContain('PREFLIGHT dot-3180');
    expect(dry.out).toContain('0 ghi DB');
    expect(dry.out).not.toContain('cleanup that');
    expect(dry.err).toBe('');
  }, 180000);

  it('dạng phá hoại mới bị từ chối với 0 lệnh gọi chương trình giả lập', () => {
    const cases: Array<{
      name: string;
      tamper: (seed: string, dir: string, stub: string) => { script: string; rs2: string };
      args: string[];
      reason: string;
    }> = [
      {
        name: 'ELSE gắn ngay sau END của cổng khô',
        tamper: (seed, _dir, stub) => {
          replaceOnce(
            seed,
            'cleanup-zzfake139.sql',
            '    RETURN;\nEND',
            '    RETURN;\nEND\nELSE DELETE FROM dbo.Sys_User;',
          );
          return { script: join(seed, 'cleanup-zzfake-all.sh'), rs2: stub };
        },
        args: [],
        reason: 'ELSE/IF/BEGIN/WHILE trong cong @DryRun',
      },
      {
        name: 'lệnh sqlcmd ED đầu dòng trong verify',
        tamper: (seed, _dir, stub) => {
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'ED');
          return { script: join(seed, 'cleanup-zzfake-all.sh'), rs2: stub };
        },
        args: ['--verify'],
        reason: 'chi thi sqlcmd dau dong tren tep goc',
      },
      {
        name: 'SET SHOWPLAN_TEXT trong cleanup',
        tamper: (seed, _dir, stub) => {
          replaceOnce(
            seed,
            'cleanup-zzfake139.sql',
            'SET NOCOUNT ON;',
            'SET NOCOUNT ON;\nSET SHOWPLAN_TEXT ON;',
          );
          return { script: join(seed, 'cleanup-zzfake-all.sh'), rs2: stub };
        },
        args: [],
        reason: 'SHOWPLAN_TEXT',
      },
      {
        name: 'SET SHOWPLAN_XML trong cleanup',
        tamper: (seed, _dir, stub) => {
          replaceOnce(
            seed,
            'cleanup-zzfake139.sql',
            'SET NOCOUNT ON;',
            'SET NOCOUNT ON;\nSET SHOWPLAN_XML ON;',
          );
          return { script: join(seed, 'cleanup-zzfake-all.sh'), rs2: stub };
        },
        args: [],
        reason: 'SHOWPLAN_XML',
      },
      {
        name: 'SQL động CONCAT() trong cleanup',
        tamper: (seed, _dir, stub) => {
          insertBeforeGo(
            seed,
            'cleanup-zzfake139.sql',
            "DECLARE @s nvarchar(max) = CONCAT(N'DE', N'LETE'); EXEC sp_executesql @s;",
          );
          return { script: join(seed, 'cleanup-zzfake-all.sh'), rs2: stub };
        },
        args: [],
        reason: 'CHAR()/NCHAR()/CONCAT()',
      },
      {
        name: 'SQL động NCHAR() trong verify',
        tamper: (seed, _dir, stub) => {
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT NCHAR(68);');
          return { script: join(seed, 'cleanup-zzfake-all.sh'), rs2: stub };
        },
        args: ['--verify'],
        reason: 'CHAR()/NCHAR()/CONCAT()',
      },
      {
        name: 'RS2_SQL là symlink',
        tamper: (seed, dir, stub) => {
          const link = join(dir, 'rs2-link.sh');
          symlinkSync(stub, link);
          return { script: join(seed, 'cleanup-zzfake-all.sh'), rs2: link };
        },
        args: ['--verify'],
        reason: 'rs2-sql.sh la lien ket (symlink) dot-3180',
      },
      {
        name: 'script được gọi qua symlink',
        tamper: (seed, dir, stub) => {
          const link = join(dir, 'wrapper-link.sh');
          symlinkSync(join(seed, 'cleanup-zzfake-all.sh'), link);
          return { script: link, rs2: stub };
        },
        args: [],
        reason: 'duoc goi qua lien ket (symlink) dot-3180',
      },
    ];
    for (const c of cases) {
      const dir = mkdtempSync(join(tmpdir(), 'dot3180-'));
      try {
        const seed = copySeedDir(dir);
        const { stub, log } = makeStub(dir);
        const { script, rs2 } = c.tamper(seed, dir, stub);
        const r = run(script, c.args, { RS2_SQL: rs2 });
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

  it('CRLF cuối dòng vẫn hợp lệ: bản sao CRLF qua chạy khô', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dot3180-'));
    try {
      const seed = copySeedDir(dir);
      const p = join(seed, 'verify-zzfake139.sql');
      writeFileSync(p, readFileSync(p, 'utf8').replace(/\n/g, '\r\n'));
      const r = run(join(seed, 'cleanup-zzfake-all.sh'), [], {
        RS2_SQL: '/nonexistent/rs2-sql.sh',
      });
      expect(r.status).toBe(0);
      expect(r.out).toContain('PREFLIGHT dot-3180');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 180000);
});
