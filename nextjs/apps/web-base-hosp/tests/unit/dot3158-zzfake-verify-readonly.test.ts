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
 * dot-3158 slice4 rà soát ZZFAKE chỉ đọc web-base-hosp, cơ
 * sở V2.2 caed3b9df. Quy trình 6 bước: Planning (sổ
 * dot-3095/3098/3104, khóa dot-3110, preflight
 * dot-3116/3125/3133/3138/3152, tồn đọng dot-3152 chưa
 * chứng minh lệnh ghi nằm sau cổng @DryRun, chứng minh
 * khe hở trên bản sao tạm ở cơ sở bằng chương trình giả
 * lập: IF @DryRun = 0, bỏ RETURN, ghi trước/trong cổng,
 * ghi sau GO, GO 2, GOTO, chỉ thị sqlcmd, biến $(...),
 * NEXT VALUE FOR, giao dịch, con trỏ, gợi ý khóa,
 * SET NOEXEC, tên ba/bốn phần lạc cơ sở dữ liệu đều qua)
 * → Review (senior tự phê duyệt: đúng một cổng
 * IF @DryRun = 1 BEGIN ... RETURN; END, vùng trước
 * RETURN không ghi/điều khiển nuốt cổng, cấm chỉ thị
 * sqlcmd và GO có số đếm, verify cấm lệnh không chỉ đọc,
 * tên ba phần chỉ hai cơ sở dữ liệu trong sổ, tệp trong
 * sổ không liên kết) → Development (chỉ cổng điều phối +
 * tài liệu + khóa này; không seed mới, không sửa SQL
 * trong sổ) → Testing (phá hoại bản sao tạm đều bị từ
 * chối với 0 lệnh gọi chương trình giả lập; bản nguyên
 * vẹn và dạng hợp lệ vẫn qua; không login/dựng bản/ghi
 * DB thật) → Review (checklist zero-ZZFAKE, chặn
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

const doc = read('docs/zzfake-verify-readonly-dot3158.md');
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
// riêng: chỉ ghi nhật ký lệnh gọi kèm số khai báo cờ,
// không chạm cơ sở dữ liệu nào.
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
  for (const f of readdirSync(seedDir)) {
    if (f.endsWith('.sql') || f === 'cleanup-zzfake-all.sh') {
      copyFileSync(join(seedDir, f), join(dir, f));
    }
  }
  return join(dir, 'cleanup-zzfake-all.sh');
};

const append = (dir: string, file: string, text: string) => {
  const p = join(dir, file);
  writeFileSync(p, `${readFileSync(p, 'utf8')}\n${text}\n`);
};

const replaceOnce = (dir: string, file: string, from: string, to: string) => {
  const p = join(dir, file);
  const text = readFileSync(p, 'utf8');
  expect(text, `${file} chứa ${from}`).toContain(from);
  writeFileSync(p, text.replace(from, to));
};

// Chèn trước GO cuối để lý do từ chối là dạng phá hoại
// đang xét, không phải kỷ luật GO.
const insertBeforeGo = (dir: string, file: string, text: string) => {
  const p = join(dir, file);
  const body = readFileSync(p, 'utf8');
  expect(body, `${file} có GO cuối`).toMatch(/\nGO\n?$/);
  writeFileSync(p, body.replace(/\nGO\n?$/, `\n${text}\nGO\n`));
};

describe('dot3158 preflight ZZFAKE cổng @DryRun, chỉ thị sqlcmd, phạm vi DB', () => {
  it('tài liệu đủ sáu bước, các khe hở đã đóng và checklist zero-ZZFAKE', () => {
    for (const needle of [
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      'caed3b9df',
      'không trình bày dữ liệu giả như dữ liệu thật',
      'đếm về không trước go-live',
      'không chạy cleanup hay verify trên cơ sở dữ liệu thật',
      'không seed mới',
      'Cổng khô chỉ kiểm khai báo, không kiểm cổng (đã đóng)',
      'Batch sau `GO` và chỉ thị sqlcmd (đã đóng)',
      'Verify còn lệnh không chỉ đọc (đã đóng)',
      'Phạm vi cơ sở dữ liệu và liên kết ngoài sổ (đã đóng)',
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
    expect(wrapper).toContain('dot-3158: bit khe cong @DryRun');
    expect(wrapper).toContain('guard_shape');
    expect(wrapper).toContain('sqlcmd_directive');
    expect(wrapper).toContain('three_part_bad');
    expect(wrapper).toContain('PREFLIGHT dot-3158');
    expect(wrapper).not.toMatch(/"\$RS2_SQL"[^\n]*seed-/);
  });

  it('bản nguyên vẹn qua preflight: chạy khô không cần rs2, execute giả lập đúng 19 lệnh gọi', () => {
    const dry = run(join(seedDir, 'cleanup-zzfake-all.sh'), [], {
      RS2_SQL: '/nonexistent/rs2-sql.sh',
      ZZFAKE_CLEANUP_EXECUTE: '1',
    });
    expect(dry.status).toBe(0);
    expect(dry.out).toContain('PREFLIGHT OK (dot-3116)');
    expect(dry.out).toContain('PREFLIGHT dot-3152');
    expect(dry.out).toContain('PREFLIGHT dot-3158');
    expect(dry.out).toContain('0 ghi DB');
    expect(dry.err).toBe('');

    const dir = mkdtempSync(join(tmpdir(), 'dot3158-'));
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

  it('dạng hợp lệ vẫn qua: ghi chú IF SELECT trước cổng, tên ba phần Sett, NOLOCK', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dot3158-'));
    try {
      const script = copySeedDir(dir);
      const { stub, log } = makeStub(dir);
      replaceOnce(
        dir,
        'cleanup-zzfake139.sql',
        'IF @DryRun = 1',
        "IF 1 = 1\n    SELECT 'KEEP note' AS cleanup_note;\nIF @DryRun = 1",
      );
      insertBeforeGo(
        dir,
        'verify-zzfake139.sql',
        'SELECT * FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output WITH (NOLOCK);',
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
        name: 'IF @DryRun = 0 đảo cổng khô',
        tamper: (dir) =>
          replaceOnce(dir, 'cleanup-zzfake139.sql', 'IF @DryRun = 1', 'IF @DryRun = 0'),
        args: [],
        env: {},
        reason: 'thieu cong kho IF @DryRun = 1 BEGIN ... RETURN; END (dot-3158)',
      },
      {
        name: 'bỏ RETURN khỏi cổng khô',
        tamper: (dir) =>
          replaceOnce(dir, 'cleanup-zzfake139.sql', '    RETURN;', '    SELECT 1;'),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'thieu cong kho IF @DryRun = 1 BEGIN ... RETURN; END (dot-3158)',
      },
      {
        name: 'lệnh ghi trước cổng khô',
        tamper: (dir) =>
          replaceOnce(
            dir,
            'cleanup-zzfake139.sql',
            'IF @DryRun = 1',
            'DELETE FROM dbo.Sys_User;\nIF @DryRun = 1',
          ),
        args: [],
        env: {},
        reason: 'lenh ghi/EXEC truoc cong @DryRun (dot-3158)',
      },
      {
        name: 'lệnh ghi trong cổng khô trước RETURN',
        tamper: (dir) =>
          replaceOnce(
            dir,
            'cleanup-zzfake153.sql',
            '    RETURN;',
            '    DELETE FROM dbo.Sys_User;\n    RETURN;',
          ),
        args: [],
        env: {},
        reason: 'lenh ghi/EXEC trong cong @DryRun truoc RETURN (dot-3158)',
      },
      {
        name: 'lệnh ghi sau GO cuối của cleanup',
        tamper: (dir) => append(dir, 'cleanup-zzfake139.sql', 'DELETE FROM dbo.Sys_User;'),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'GO khong phai dong cuoi khong so dem (dot-3158)',
      },
      {
        name: 'GO 2 lặp batch cleanup',
        tamper: (dir) => replaceOnce(dir, 'cleanup-zzfake139.sql', '\nGO\n', '\nGO 2\n'),
        args: [],
        env: {},
        reason: 'GO khong phai dong cuoi khong so dem (dot-3158)',
      },
      {
        name: 'GOTO nhảy qua cổng khô',
        tamper: (dir) =>
          replaceOnce(
            dir,
            'cleanup-zzfake139.sql',
            'IF @DryRun = 1',
            'GOTO after_guard;\nIF @DryRun = 1',
          ),
        args: [],
        env: {},
        reason: 'dieu khien IF/WHILE/GOTO/BEGIN/RETURN truoc cong @DryRun (dot-3158)',
      },
      {
        name: 'IF 1 = 0 nuốt cổng khô',
        tamper: (dir) =>
          replaceOnce(
            dir,
            'cleanup-zzfake139.sql',
            'IF @DryRun = 1',
            'IF 1 = 0\nIF @DryRun = 1',
          ),
        args: [],
        env: {},
        reason: 'dieu khien IF/WHILE/GOTO/BEGIN/RETURN truoc cong @DryRun (dot-3158)',
      },
      {
        name: 'WHILE 1 = 0 bọc cổng khô',
        tamper: (dir) =>
          replaceOnce(
            dir,
            'cleanup-zzfake139.sql',
            'IF @DryRun = 1',
            'WHILE 1 = 0\nIF @DryRun = 1',
          ),
        args: [],
        env: {},
        reason: 'dieu khien IF/WHILE/GOTO/BEGIN/RETURN truoc cong @DryRun (dot-3158)',
      },
      {
        name: 'chỉ thị sqlcmd :!! trong verify',
        tamper: (dir) => insertBeforeGo(dir, 'verify-zzfake139.sql', ':!! echo pwned'),
        args: ['--verify'],
        env: {},
        reason: "chi thi sqlcmd dau dong ':' (:!!/:r/:connect) dot-3158",
      },
      {
        name: 'chỉ thị sqlcmd :r trong cleanup',
        tamper: (dir) => insertBeforeGo(dir, 'cleanup-zzfake139.sql', ':r /tmp/evil.sql'),
        args: [],
        env: {},
        reason: "chi thi sqlcmd dau dong ':' (:!!/:r/:connect) dot-3158",
      },
      {
        name: 'biến script sqlcmd trong chuỗi verify',
        tamper: (dir) =>
          insertBeforeGo(dir, 'verify-zzfake139.sql', "SELECT '$(ZZ)';"),
        args: ['--verify'],
        env: {},
        reason: 'bien script sqlcmd $(...) dot-3158',
      },
      {
        name: 'biến script sqlcmd trong comment cleanup',
        tamper: (dir) => append(dir, 'cleanup-zzfake139.sql', '-- $(ZZ)'),
        args: [],
        env: {},
        reason: 'bien script sqlcmd $(...) dot-3158',
      },
      {
        name: 'NEXT VALUE FOR tăng sequence trong verify',
        tamper: (dir) =>
          insertBeforeGo(dir, 'verify-zzfake139.sql', 'SELECT NEXT VALUE FOR dbo.zz_seq;'),
        args: ['--verify'],
        env: {},
        reason: 'NEXT VALUE FOR/giao dich/CURSOR',
      },
      {
        name: 'BEGIN TRANSACTION trong verify',
        tamper: (dir) =>
          insertBeforeGo(dir, 'verify-zzfake139.sql', 'BEGIN TRANSACTION; SELECT 1;'),
        args: ['--verify'],
        env: {},
        reason: 'NEXT VALUE FOR/giao dich/CURSOR',
      },
      {
        name: 'con trỏ SCROLL_LOCKS trong verify',
        tamper: (dir) =>
          insertBeforeGo(
            dir,
            'verify-zzfake153.sql',
            'DECLARE c CURSOR SCROLL_LOCKS FOR SELECT Id FROM dbo.Sys_User;',
          ),
        args: [],
        env: {},
        reason: 'NEXT VALUE FOR/giao dich/CURSOR',
      },
      {
        name: 'gợi ý khóa SERIALIZABLE trong verify',
        tamper: (dir) =>
          insertBeforeGo(
            dir,
            'verify-zzfake139.sql',
            'SELECT * FROM dbo.Sys_User WITH (SERIALIZABLE);',
          ),
        args: ['--verify'],
        env: {},
        reason: 'goi y khoa SERIALIZABLE-REPEATABLEREAD-TABLOCK',
      },
      {
        name: 'gợi ý khóa TABLOCK trong verify',
        tamper: (dir) =>
          insertBeforeGo(
            dir,
            'verify-zzfake153.sql',
            'SELECT * FROM dbo.Sys_User WITH (TABLOCK);',
          ),
        args: [],
        env: {},
        reason: 'goi y khoa SERIALIZABLE-REPEATABLEREAD-TABLOCK',
      },
      {
        name: 'SET NOEXEC trong verify',
        tamper: (dir) => insertBeforeGo(dir, 'verify-zzfake139.sql', 'SET NOEXEC ON;'),
        args: ['--verify'],
        env: {},
        reason: 'SET ngoai NOCOUNT/@bien (dot-3158, gom SET NOEXEC)',
      },
      {
        name: 'SET NOEXEC trong cleanup',
        tamper: (dir) =>
          replaceOnce(
            dir,
            'cleanup-zzfake139.sql',
            'SET NOCOUNT ON;',
            'SET NOCOUNT ON;\nSET NOEXEC ON;',
          ),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'SET nguy hiem NOEXEC/PARSEONLY',
      },
      {
        name: 'tên bốn phần linked server trong verify',
        tamper: (dir) =>
          insertBeforeGo(
            dir,
            'verify-zzfake139.sql',
            'SELECT * FROM srv.master.dbo.sysdatabases;',
          ),
        args: ['--verify'],
        env: {},
        reason: 'ten bon phan linked server ngoai pham vi DB (dot-3158)',
      },
      {
        name: 'tên ba phần cơ sở dữ liệu khác trong verify',
        tamper: (dir) =>
          insertBeforeGo(
            dir,
            'verify-zzfake139.sql',
            'SELECT * FROM OtherDB.dbo.Sys_User;',
          ),
        args: ['--verify'],
        env: {},
        reason: 'ten ba phan ngoai NewtouchHIS_Base/NewtouchHIS_Sett (dot-3158)',
      },
      {
        name: 'xóa tên ba phần cơ sở dữ liệu khác trong cleanup',
        tamper: (dir) =>
          replaceOnce(
            dir,
            'cleanup-zzfake139.sql',
            'BEGIN TRANSACTION;',
            'BEGIN TRANSACTION;\nDELETE FROM OtherDB.dbo.Sys_User;',
          ),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'ten ba phan ngoai NewtouchHIS_Base/NewtouchHIS_Sett (dot-3158)',
      },
      {
        name: 'tên dạng DB..bang trong verify',
        tamper: (dir) =>
          insertBeforeGo(
            dir,
            'verify-zzfake153.sql',
            'SELECT * FROM master..sysdatabases;',
          ),
        args: [],
        env: {},
        reason: 'ten dang DB..bang ngoai pham vi DB (dot-3158)',
      },
      {
        name: 'tệp verify trong sổ là liên kết ra ngoài sổ',
        tamper: (dir) => {
          const p = join(dir, 'verify-zzfake139.sql');
          rmSync(p);
          symlinkSync(join(seedDir, 'verify-zzfake139.sql'), p);
        },
        args: ['--verify'],
        env: {},
        reason: 'la lien ket (symlink) ngoai so dot-3158',
      },
    ];
    for (const c of cases) {
      const dir = mkdtempSync(join(tmpdir(), 'dot3158-'));
      try {
        const script = copySeedDir(dir);
        const { stub, log } = makeStub(dir);
        c.tamper(dir);
        const r = run(script, c.args, { RS2_SQL: stub, ...c.env });
        expect(r.status, c.name).toBe(2);
        expect(r.err, c.name).toContain('TU CHOI (preflight dot-3116)');
        expect(r.err, c.name).toContain(c.reason);
        expect(r.out, c.name).not.toContain('cleanup that');
        expect(existsSync(log), c.name).toBe(false);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  }, 300000);
});
