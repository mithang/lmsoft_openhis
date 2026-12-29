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
 * dot-3152 slice4 rà soát ZZFAKE chỉ đọc web-base-hosp, cơ
 * sở V2.2 d9570ea55. Quy trình 6 bước: Planning (sổ
 * dot-3095/3098/3104, khóa dot-3110, preflight
 * dot-3116/3125/3133/3138, 28 tệp fake-seed, chứng minh
 * khe hở trên bản sao tạm ở cơ sở bằng chương trình giả
 * lập: gán compound @DryRun, tệp SQL ẩn và trong thư mục
 * con, verify UTF-16 chứa DELETE, DENY, DISABLE TRIGGER,
 * WAITFOR, UPDLOCK đều qua) → Review (senior tự phê
 * duyệt: mọi toán tử gán compound lên @DryRun bị từ chối,
 * 26 tệp SQL chỉ UTF-8 không BOM và không NUL, kiểm kê đệ
 * quy tệp chứa .sql, verify cấm lệnh không chỉ đọc) →
 * Development (chỉ cổng điều phối + tài liệu + khóa này;
 * không seed mới) → Testing (phá hoại bản sao tạm đều bị
 * từ chối với 0 lệnh gọi chương trình giả lập; bản nguyên
 * vẹn, gán compound biến khác và NOLOCK vẫn qua; không
 * login/dựng bản/ghi DB thật) → Review (checklist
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

const doc = read('docs/zzfake-verify-readonly-dot3152.md');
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
// riêng (tệp không phải SQL, ngoài kiểm kê đệ quy dot-3152):
// chỉ ghi nhật ký lệnh gọi kèm số khai báo cờ, không chạm
// cơ sở dữ liệu nào.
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

describe('dot3152 preflight ZZFAKE gán compound, mã hóa UTF-16, kiểm kê đệ quy', () => {
  it('tài liệu đủ sáu bước, các khe hở đã đóng và checklist zero-ZZFAKE', () => {
    for (const needle of [
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      'd9570ea55',
      'không trình bày dữ liệu giả như dữ liệu thật',
      'đếm về không trước go-live',
      'không chạy cleanup hay verify trên cơ sở dữ liệu thật',
      'không seed mới',
      'Gán compound lật cờ khô (đã đóng)',
      'Tệp UTF-16 lọt qua quét byte (đã đóng)',
      'Kiểm kê chỉ xét cấp trên cùng (đã đóng)',
      'Lệnh không ghi dòng nhưng không chỉ đọc (đã',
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
    // Cổng điều phối có bịt khe dot-3152 và vẫn không gọi
    // seed ở mọi chế độ.
    expect(wrapper).toContain('dot-3152: bit bon khe con lai');
    expect(wrapper).toContain('gan compound @DryRun');
    expect(wrapper).toContain('ma hoa la, dot-3152');
    expect(wrapper).toContain('kiem ke de quy dot-3152');
    expect(wrapper).toContain('goi y khoa ghi (dot-3152)');
    expect(wrapper).toContain('PREFLIGHT dot-3152');
    expect(wrapper).not.toMatch(/"\$RS2_SQL"[^\n]*seed-/);
  });

  it('bản nguyên vẹn qua preflight: chạy khô không cần rs2, execute giả lập đúng 19 lệnh gọi', () => {
    const dry = run(join(seedDir, 'cleanup-zzfake-all.sh'), [], {
      RS2_SQL: '/nonexistent/rs2-sql.sh',
      ZZFAKE_CLEANUP_EXECUTE: '1',
    });
    expect(dry.status).toBe(0);
    expect(dry.out).toContain('PREFLIGHT OK (dot-3116)');
    expect(dry.out).toContain('PREFLIGHT dot-3138');
    expect(dry.out).toContain('PREFLIGHT dot-3152');
    expect(dry.out).toContain('0 ghi DB');

    const dir = mkdtempSync(join(tmpdir(), 'dot3152-'));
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

  it('dạng hợp lệ vẫn qua: gán compound biến khác, NOLOCK, dấu chấm phẩy trong chuỗi', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dot3152-'));
    try {
      const script = copySeedDir(dir);
      const { stub, log } = makeStub(dir);
      append(
        dir,
        'cleanup-zzfake139.sql',
        'DECLARE @zz int = 2; SET @zz -= 1; SELECT @zz += 1;',
      );
      append(
        dir,
        'verify-zzfake139.sql',
        "SELECT ';' AS x; SELECT * FROM dbo.Sys_User WITH (NOLOCK);",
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
        name: 'SET @DryRun -= 1 lật cờ khô',
        tamper: (dir) => append(dir, 'cleanup-zzfake139.sql', 'SET @DryRun -= 1;'),
        args: [],
        env: {},
        reason: 'gan compound @DryRun',
      },
      {
        name: 'SELECT @DryRun -= 1 lật cờ khô',
        tamper: (dir) =>
          append(dir, 'cleanup-zzfake153.sql', 'SELECT @DryRun -= 1;'),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'gan compound @DryRun',
      },
      {
        name: 'SET @DryRun+=1 không khoảng trắng',
        tamper: (dir) => append(dir, 'cleanup-zzfake139.sql', 'SET @DryRun+=1;'),
        args: [],
        env: {},
        reason: 'gan compound @DryRun',
      },
      {
        name: 'gán compound trong danh sách compound',
        tamper: (dir) =>
          append(
            dir,
            'cleanup-zzfake139.sql',
            'DECLARE @zz int = 1; SET @zz = 2, @DryRun -= 1;',
          ),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
        reason: 'gan lai @DryRun compound',
      },
      {
        name: 'tệp SQL ẩn ngoài sổ',
        tamper: (dir) => writeFileSync(join(dir, '.evil.sql'), 'SELECT 1;'),
        args: [],
        env: {},
        reason: 'file fake-seed an ngoai so dot-3152',
      },
      {
        name: 'tệp ẩn không phải SQL cấp trên cùng',
        tamper: (dir) => writeFileSync(join(dir, '.evil.sh'), '#!/bin/sh\n'),
        args: [],
        env: {},
        reason: 'file fake-seed an ngoai so dot-3152',
      },
      {
        name: 'tệp SQL trong thư mục con ngoài sổ',
        tamper: (dir) => {
          mkdirSync(join(dir, 'sub'), { recursive: true });
          writeFileSync(join(dir, 'sub', 'evil.sql'), 'SELECT 1;');
        },
        args: ['--verify'],
        env: {},
        reason: 'file fake-seed la ngoai so dot-3125: sub/evil.sql',
      },
      {
        name: 'tệp đuôi kép .sql.bak ngoài sổ',
        tamper: (dir) => writeFileSync(join(dir, 'evil.sql.bak'), 'SELECT 1;'),
        args: [],
        env: {},
        reason: 'file fake-seed la ngoai so dot-3125: evil.sql.bak',
      },
      {
        name: 'liên kết mang tên SQL ngoài sổ',
        tamper: (dir) =>
          symlinkSync(join(dir, 'verify-zzfake139.sql'), join(dir, 'evil.sql')),
        args: [],
        env: {},
        reason: 'file fake-seed la ngoai so dot-3125: evil.sql',
      },
      {
        name: 'verify nguyên bản UTF-16 chứa DELETE',
        tamper: (dir) =>
          writeFileSync(
            join(dir, 'verify-zzfake139.sql'),
            Buffer.from('DELETE FROM dbo.Sys_User;\n', 'utf16le'),
          ),
        args: ['--verify'],
        env: {},
        reason: 'ma hoa la, dot-3152',
      },
      {
        name: 'verify mang BOM UTF-16',
        tamper: (dir) => {
          const p = join(dir, 'verify-zzfake153.sql');
          writeFileSync(
            p,
            Buffer.concat([
              Buffer.from([0xff, 0xfe]),
              Buffer.from(readFileSync(p, 'utf8'), 'utf16le'),
            ]),
          );
        },
        args: ['--verify'],
        env: {},
        reason: 'ma hoa la, dot-3152',
      },
      {
        name: 'seed mang BOM UTF-8',
        tamper: (dir) => {
          const p = join(dir, 'seed-zzfake139.sql');
          writeFileSync(
            p,
            Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), readFileSync(p)]),
          );
        },
        args: [],
        env: {},
        reason: 'chua BOM (ma hoa la, dot-3152)',
      },
      {
        name: 'DENY trong verify',
        tamper: (dir) =>
          append(
            dir,
            'verify-zzfake139.sql',
            'DENY SELECT ON dbo.Sys_User TO public;',
          ),
        args: ['--verify'],
        env: {},
        reason: 'chua lenh ghi/DDL, verify phai chi doc',
      },
      {
        name: 'DISABLE TRIGGER trong verify',
        tamper: (dir) =>
          append(dir, 'verify-zzfake139.sql', 'DISABLE TRIGGER ALL ON dbo.Sys_User;'),
        args: ['--verify'],
        env: {},
        reason: 'lenh quan tri/rowset ngoai (dot-3138), verify phai chi doc (dot-3152',
      },
      {
        name: 'ENABLE TRIGGER trong verify',
        tamper: (dir) =>
          append(dir, 'verify-zzfake153.sql', 'ENABLE TRIGGER ALL ON dbo.Sys_User;'),
        args: [],
        env: {},
        reason: 'lenh quan tri/rowset ngoai (dot-3138), verify phai chi doc (dot-3152',
      },
      {
        name: 'WAITFOR trong verify',
        tamper: (dir) =>
          append(dir, 'verify-zzfake139.sql', "WAITFOR DELAY '00:00:05';"),
        args: ['--verify'],
        env: {},
        reason: 'lenh quan tri/rowset ngoai (dot-3138), verify phai chi doc (dot-3152',
      },
      {
        name: 'WAITFOR trong cleanup',
        tamper: (dir) =>
          append(dir, 'cleanup-zzfake139.sql', "WAITFOR DELAY '00:00:05';"),
        args: [],
        env: {},
        reason: 'lenh quan tri/rowset ngoai (dot-3138), cleanup khong duoc dung',
      },
      {
        name: 'RECONFIGURE trong verify',
        tamper: (dir) => append(dir, 'verify-zzfake139.sql', 'RECONFIGURE;'),
        args: ['--verify'],
        env: {},
        reason: 'lenh quan tri/rowset ngoai (dot-3138), verify phai chi doc (dot-3152',
      },
      {
        name: 'RAISERROR trong verify',
        tamper: (dir) =>
          append(dir, 'verify-zzfake153.sql', "RAISERROR ('x', 16, 1) WITH LOG;"),
        args: [],
        env: {},
        reason: 'lenh quan tri/rowset ngoai (dot-3138), verify phai chi doc (dot-3152',
      },
      {
        name: 'SETUSER trong verify',
        tamper: (dir) => append(dir, 'verify-zzfake139.sql', "SETUSER 'dbo';"),
        args: ['--verify'],
        env: {},
        reason: 'lenh quan tri/rowset ngoai (dot-3138), verify phai chi doc (dot-3152',
      },
      {
        name: 'gợi ý khóa UPDLOCK trong verify',
        tamper: (dir) =>
          append(
            dir,
            'verify-zzfake139.sql',
            'SELECT * FROM dbo.Sys_User WITH (UPDLOCK, HOLDLOCK);',
          ),
        args: ['--verify'],
        env: {},
        reason: 'goi y khoa ghi (dot-3152)',
      },
      {
        name: 'gợi ý khóa TABLOCKX trong verify',
        tamper: (dir) =>
          append(
            dir,
            'verify-zzfake153.sql',
            'SELECT * FROM dbo.Sys_User WITH (TABLOCKX);',
          ),
        args: [],
        env: {},
        reason: 'goi y khoa ghi (dot-3152)',
      },
    ];
    for (const c of cases) {
      const dir = mkdtempSync(join(tmpdir(), 'dot3152-'));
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
