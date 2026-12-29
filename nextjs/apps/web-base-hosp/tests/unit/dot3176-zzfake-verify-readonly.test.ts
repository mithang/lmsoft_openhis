import { execFileSync } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  existsSync,
  linkSync,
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
 * dot-3176 slice4 rà soát ZZFAKE chỉ đọc web-base-hosp, cơ
 * sở V2.2 e39095e47. Quy trình 6 bước: Planning (sổ
 * dot-3095/3098/3104, preflight
 * dot-3110/3116/3125/3133/3138/3152/3158, sáu họ khe hở
 * ELSE/sqlcmd/SQL động/CR/SET/symlink chứng minh trên bản
 * sao tạm bằng chương trình giả lập) → Review (senior tự
 * phê duyệt slice nhỏ: chỉ tài liệu + khóa này, không sửa
 * script vì bịt ELSE/comment chạm chuẩn hóa dùng chung
 * cần vòng riêng; khe hở chưa đóng ghi thẳng kèm biện
 * pháp giảm thiểu) → Development (không seed mới, không
 * sửa SQL trong sổ, không sửa cổng điều phối) → Testing
 * (phá hoại bản sao tạm khóa trạng thái hiện tại của
 * preflight; bản nguyên vẹn qua chạy khô; không
 * login/dựng bản/ghi DB thật) → Review (checklist
 * zero-ZZFAKE, chặn demo/go-live) → Publishing (commit
 * cục bộ chờ parent; không merge/push, HO71 không đụng).
 * Khóa này xanh không có nghĩa khe hở đã đóng: vòng sửa
 * script sau phải lật từng kỳ vọng "qua preflight" dưới
 * đây có chủ đích kèm bằng chứng. Dot-3180 đã lật các kỳ
 * vọng đó: mười dạng dưới đây nay bị từ chối, chỉ còn
 * synonym là tồn đọng hình thức ghi thẳng.
 */

const appRoot = join(__dirname, '..', '..');
const seedDir = join(appRoot, 'scripts/fake-seed');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const norm = (text: string) => text.replace(/\s+/g, ' ');

const doc = read('docs/zzfake-verify-readonly-dot3176.md');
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
// riêng: chỉ ghi nhật ký lệnh gọi, không chạm cơ sở dữ
// liệu nào.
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

// Chèn trước GO cuối để lý do xét là dạng phá hoại đang
// xét, không phải kỷ luật GO.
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

describe('dot3176 khe hở ZZFAKE ELSE/sqlcmd/SQL động/CR/SET/symlink', () => {
  it('tài liệu đủ sáu bước, sáu họ khe hở chưa đóng và checklist zero-ZZFAKE', () => {
    for (const needle of [
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      'e39095e47',
      'không trình bày dữ liệu giả như dữ liệu thật',
      'đếm về không trước go-live',
      'không chạy cleanup hay verify trên cơ sở dữ liệu thật',
      'không seed mới',
      'không sửa script',
      'ELSE lồng trong cổng khô (chưa đóng)',
      'Chỉ thị sqlcmd trong comment khối và dạng không dấu hai chấm (chưa đóng)',
      'SQL động dựng bằng CHAR() và synonym (chưa đóng một phần)',
      'Ký tự CR và FF trước chỉ thị sqlcmd (chưa đóng, chưa chứng minh phía sqlcmd)',
      'SET SHOWPLAN trong cleanup (chưa đóng)',
      'Symlink thư mục, hardlink và đích rs2-sql.sh (chưa đóng)',
      'Giới hạn hình thức ghi thẳng',
      'khóa test xanh không có nghĩa khe hở đã đóng',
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
  });

  it('bản nguyên vẹn qua preflight: chạy khô không cần rs2, 0 lệnh gọi', () => {
    const dry = run(join(seedDir, 'cleanup-zzfake-all.sh'), [], {
      RS2_SQL: '/nonexistent/rs2-sql.sh',
      ZZFAKE_CLEANUP_EXECUTE: '1',
    });
    expect(dry.status).toBe(0);
    expect(dry.out).toContain('PREFLIGHT dot-3158');
    expect(dry.out).toContain('PREFLIGHT dot-3180');
    expect(dry.out).toContain('0 ghi DB');
    expect(dry.err).toBe('');
  }, 180000);

  it('dot-3180 đã bịt khe hở: phá hoại bản sao bị từ chối, synonym còn tồn đọng', () => {
    const cases: Array<{
      name: string;
      tamper: (seed: string, dir: string) => string;
      args: string[];
      calls: number;
      reason?: string;
    }> = [
      {
        name: 'ELSE lồng trong cổng khô giấu lệnh ghi khỏi vùng quét',
        tamper: (seed) => {
          replaceOnce(
            seed,
            'cleanup-zzfake139.sql',
            "    SELECT 'DRY-RUN dot-3104: cleanup-zzfake139.sql chi in ke hoach, 0 ghi DB; doi @DryRun = 0 moi chay that' AS dry_run_plan;\n    RETURN;",
            '    IF 1 = 0 BEGIN SELECT 1; RETURN; END ELSE DELETE FROM dbo.Sys_User;\n    RETURN;',
          );
          return join(seed, 'cleanup-zzfake-all.sh');
        },
        args: [],
        calls: 0,
        reason: 'ELSE/IF/BEGIN/WHILE trong cong @DryRun',
      },
      {
        name: 'chỉ thị sqlcmd :!! trong comment khối của verify',
        tamper: (seed) => {
          insertBeforeGo(seed, 'verify-zzfake139.sql', '/*\n:!! echo pwned\n*/\nSELECT 1;');
          return join(seed, 'cleanup-zzfake-all.sh');
        },
        args: ['--verify'],
        calls: 10,
        reason: 'chi thi sqlcmd dau dong tren tep goc',
      },
      {
        name: 'GO trong comment khối giữa cổng khô và thân cleanup',
        tamper: (seed) => {
          replaceOnce(
            seed,
            'cleanup-zzfake139.sql',
            '    RETURN;\nEND',
            '    RETURN;\nEND\n/*\nGO\n*/',
          );
          return join(seed, 'cleanup-zzfake-all.sh');
        },
        args: [],
        calls: 0,
        reason: 'GO tren tep goc khong phai dong cuoi',
      },
      {
        name: 'sqlcmd !! không dấu hai chấm trong verify',
        tamper: (seed) => {
          insertBeforeGo(seed, 'verify-zzfake139.sql', '!! echo pwned');
          return join(seed, 'cleanup-zzfake-all.sh');
        },
        args: ['--verify'],
        calls: 10,
        reason: 'chi thi sqlcmd dau dong tren tep goc',
      },
      {
        name: 'CR trước chỉ thị sqlcmd trong verify',
        tamper: (seed) => {
          insertBeforeGo(seed, 'verify-zzfake139.sql', '\r:!! echo pwned');
          return join(seed, 'cleanup-zzfake-all.sh');
        },
        args: ['--verify'],
        calls: 10,
        reason: 'byte FF hoac CR khong di kem LF',
      },
      {
        name: 'FF trước chỉ thị sqlcmd trong verify',
        tamper: (seed) => {
          insertBeforeGo(seed, 'verify-zzfake139.sql', '\f:!! echo pwned');
          return join(seed, 'cleanup-zzfake-all.sh');
        },
        args: ['--verify'],
        calls: 10,
        reason: 'byte FF hoac CR khong di kem LF',
      },
      {
        name: 'SET SHOWPLAN_ALL trong cleanup thành công giả',
        tamper: (seed) => {
          replaceOnce(
            seed,
            'cleanup-zzfake139.sql',
            'SET NOCOUNT ON;',
            'SET NOCOUNT ON;\nSET SHOWPLAN_ALL ON;',
          );
          return join(seed, 'cleanup-zzfake-all.sh');
        },
        args: [],
        calls: 0,
        reason: 'SHOWPLAN_ALL',
      },
      {
        name: 'SQL động CHAR() qua sp_executesql sau cổng cleanup',
        tamper: (seed) => {
          insertBeforeGo(
            seed,
            'cleanup-zzfake139.sql',
            'DECLARE @s nvarchar(max) = CHAR(68) + CHAR(69); EXEC sp_executesql @s;',
          );
          return join(seed, 'cleanup-zzfake-all.sh');
        },
        args: [],
        calls: 0,
        reason: 'CHAR()/NCHAR()/CONCAT()',
      },
      {
        name: 'verify đọc qua synonym ngoài phạm vi tên ba phần',
        tamper: (seed) => {
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SELECT * FROM dbo.zz_synonym;');
          return join(seed, 'cleanup-zzfake-all.sh');
        },
        args: ['--verify'],
        calls: 10,
      },
      {
        name: 'cả thư mục fake-seed là symlink ra ngoài sổ',
        tamper: (seed, dir) => {
          const link = join(dir, 'linkdir');
          symlinkSync(seed, link, 'dir');
          return join(link, 'cleanup-zzfake-all.sh');
        },
        args: [],
        calls: 0,
        reason: 'thu muc fake-seed la lien ket',
      },
      {
        name: 'tệp verify trong sổ là hardlink tới tệp ngoài sổ',
        tamper: (seed, dir) => {
          const target = join(seed, 'verify-zzfake139.sql');
          const outside = join(dir, 'outside.sql');
          copyFileSync(target, outside);
          rmSync(target);
          linkSync(outside, target);
          return join(seed, 'cleanup-zzfake-all.sh');
        },
        args: [],
        calls: 0,
        reason: 'hardlink (nlink=2)',
      },
    ];
    for (const c of cases) {
      const dir = mkdtempSync(join(tmpdir(), 'dot3176-'));
      try {
        const seed = copySeedDir(dir);
        const { stub, log } = makeStub(dir);
        const script = c.tamper(seed, dir);
        const r = run(script, c.args, { RS2_SQL: stub });
        if (c.reason) {
          expect(r.status, c.name).toBe(2);
          expect(r.err, c.name).toContain('TU CHOI (preflight dot-3116)');
          expect(r.err, c.name).toContain(c.reason);
          expect(stubCalls(log), c.name).toBe(0);
        } else {
          // Tồn đọng duy nhất: synonym ngoài sổ, parent rà
          // diff trước --execute, verify về không là cổng cuối.
          expect(r.status, c.name).toBe(0);
          expect(stubCalls(log), c.name).toBe(c.calls);
        }
        expect(r.out, c.name).not.toContain('cleanup that');
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  }, 300000);

  it('dạng đã đóng vẫn bị từ chối: SET SHOWPLAN verify, SQL động lồng, EXECUTE AS', () => {
    const cases: Array<{
      name: string;
      tamper: (seed: string) => void;
      args: string[];
      reason: string;
    }> = [
      {
        name: 'SET SHOWPLAN_ALL trong verify',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', 'SET SHOWPLAN_ALL ON;'),
        args: ['--verify'],
        reason: 'SET ngoai NOCOUNT/@bien (dot-3158, gom SET NOEXEC)',
      },
      {
        name: 'SQL động lồng nhau trong verify lệch số đếm EXEC',
        tamper: (seed) =>
          insertBeforeGo(
            seed,
            'verify-zzfake139.sql',
            "EXEC sp_executesql N'SELECT 1; EXEC sp_executesql N''DE''+''LETE FROM dbo.Sys_User''';",
          ),
        args: ['--verify'],
        reason: 'EXEC khong phai sp_executesql mang SELECT',
      },
      {
        name: 'EXECUTE AS trong cleanup lệch số đếm EXEC',
        tamper: (seed) =>
          insertBeforeGo(seed, 'cleanup-zzfake139.sql', "EXECUTE AS USER = 'dbo';"),
        args: [],
        reason: 'EXEC khong phai sp_executesql (dot-3138',
      },
      {
        name: 'GO trong chuỗi verify bị từ chối chặn oan an toàn',
        tamper: (seed) =>
          insertBeforeGo(seed, 'verify-zzfake139.sql', "SELECT '\nGO\n';"),
        args: ['--verify'],
        reason: 'GO khong phai dong cuoi khong so dem (dot-3158)',
      },
    ];
    for (const c of cases) {
      const dir = mkdtempSync(join(tmpdir(), 'dot3176-'));
      try {
        const seed = copySeedDir(dir);
        const { stub, log } = makeStub(dir);
        c.tamper(seed);
        const r = run(join(seed, 'cleanup-zzfake-all.sh'), c.args, {
          RS2_SQL: stub,
        });
        expect(r.status, c.name).toBe(2);
        expect(r.err, c.name).toContain('TU CHOI (preflight dot-3116)');
        expect(r.err, c.name).toContain(c.reason);
        expect(stubCalls(log), c.name).toBe(0);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  }, 300000);
});
