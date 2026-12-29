import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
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
 * dot-3116 slice4 rà soát ZZFAKE chỉ đọc web-base-hosp, cơ
 * sở V2.2 d5aba8605. Quy trình 6 bước: Planning (sổ
 * dot-3095/3098/3104, khóa dot-3110, 28 tệp fake-seed,
 * dot-3111/3112 không họ mới) → Review (senior tự phê
 * duyệt: preflight toàn bộ trước lệnh gọi DB đầu tiên, bỏ
 * nhánh cleanup không lật cờ; trước dot-3116 lỗi ở cleanup
 * cuối chỉ lộ sau khi các cleanup trước đã ghi thật) →
 * Development (chỉ cổng điều phối + tài liệu + khóa này;
 * không seed mới) → Testing (chương trình giả lập thay
 * rs2-sql.sh chứng minh 19 lệnh gọi và cờ, phá hoại bản sao
 * tạm bị từ chối với 0 lệnh gọi, đối xứng bảng đích cleanup
 * với phạm vi đếm all-zero; không login/ghi DB thật) →
 * Review (checklist zero-ZZFAKE, chặn demo/go-live) →
 * Publishing (commit cục bộ chờ parent; không merge/push,
 * HO71 không đụng).
 */

const appRoot = join(__dirname, '..', '..');
const seedDir = join(appRoot, 'scripts/fake-seed');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const norm = (text: string) => text.replace(/\s+/g, ' ');
const sqlCode = (text: string) =>
  text
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n');

const doc = read('docs/zzfake-verify-readonly-dot3116.md');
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

// Chương trình giả lập thay rs2-sql.sh: chỉ ghi nhật ký lệnh
// gọi kèm số khai báo cờ trong tệp được truyền, không chạm
// cơ sở dữ liệu nào.
const makeStub = (dir: string) => {
  const log = join(dir, 'stub.log');
  const stub = join(dir, 'stub-rs2.sh');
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

describe('dot3116 rà soát ZZFAKE chỉ đọc và preflight cleanup', () => {
  it('tài liệu đủ sáu bước, phát hiện rà soát và checklist zero-ZZFAKE', () => {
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
      'Cleanup nửa vời do lỗi lộ giữa chừng (đã đóng)',
      'Nhánh chạy cleanup không lật cờ (đã đóng)',
      'Đối xứng cleanup và kiểm tra về không (đạt, khóa lại)',
      'Không họ ZZFAKE mới sau dot-3110',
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
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of ['dữ liệu', 'chỉ đọc', 'chạy khô', 'kiểm thử']) {
      expect(doc, needle).toContain(needle);
    }
  });

  it('chạy khô mặc định qua preflight, không cần rs2-sql.sh tồn tại', () => {
    for (const args of [[], ['--dry-run']]) {
      const r = run(join(seedDir, 'cleanup-zzfake-all.sh'), args, {
        RS2_SQL: '/nonexistent/rs2-sql.sh',
        ZZFAKE_CLEANUP_EXECUTE: '1',
      });
      expect(r.status, args.join(' ')).toBe(0);
      expect(r.out).toContain('DRY-RUN');
      expect(r.out).toContain('PREFLIGHT OK (dot-3116)');
      expect(r.out).toContain('0 ghi DB');
    }
    // Cổng điều phối không bao giờ gọi seed, preflight đứng
    // trước mọi lệnh gọi DB trong cả ba chế độ. dot-3125:
    // wrapper được nêu tên seed trong sổ kiểm kê fake-seed
    // lạ, nhưng không lệnh gọi DB nào trỏ tới seed.
    expect(wrapper).not.toMatch(/"\$RS2_SQL"[^\n]*seed-/);
    const firstCall = wrapper.indexOf('"$RS2_SQL" -d');
    for (const fn of [
      'preflight_inventory',
      'preflight_verify_readonly',
      'preflight_rs2',
    ]) {
      expect(wrapper.indexOf(fn), fn).toBeGreaterThan(-1);
      expect(wrapper.indexOf(fn), fn).toBeLessThan(firstCall);
    }
    // Vòng lặp cleanup chỉ chạy tệp tạm đã lật cờ.
    expect(wrapper).toContain('"$RS2_SQL" -d "$DB" -i "${tmp_files[$idx]}"');
  });

  it('execute giả lập: 9 cleanup tạm đã lật cờ rồi 10 verify, bản gốc nguyên vẹn', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dot3116-'));
    try {
      const { stub, log } = makeStub(dir);
      const r = run(join(seedDir, 'cleanup-zzfake-all.sh'), ['--execute'], {
        RS2_SQL: stub,
        ZZFAKE_CLEANUP_EXECUTE: '1',
      });
      expect(r.status).toBe(0);
      expect(r.out).toContain(
        '9 file tam da lat co va kiem chung truoc lenh goi DB dau tien',
      );
      const calls = readFileSync(log, 'utf8').trim().split('\n');
      expect(calls).toHaveLength(19);
      // Chín lệnh gọi đầu là tệp tạm cleanup: đúng một khai
      // báo bằng không, không còn cụm cờ khô.
      for (const call of calls.slice(0, 9)) {
        expect(call).toContain('decl0=1 decl1=0');
      }
      // Mười lệnh gọi sau là verify theo đúng thứ tự, không
      // mang khai báo cờ nào.
      VERIFIES.forEach((verify, i) => {
        expect(calls[9 + i]).toContain(verify);
        expect(calls[9 + i]).toContain('decl0=0 decl1=0');
      });
      // Bản gốc không bị sửa: mỗi cleanup vẫn đúng một cờ khô.
      for (const cleanup of CLEANUPS) {
        const raw = read(`scripts/fake-seed/${cleanup}`);
        expect(raw.split('DECLARE @DryRun bit = 1;').length - 1, cleanup).toBe(1);
        expect(raw, cleanup).not.toContain('DECLARE @DryRun bit = 0;');
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('phá hoại bản sao bị từ chối ở preflight với 0 lệnh gọi DB', () => {
    const cases: Array<{
      name: string;
      tamper: (dir: string) => void;
      args: string[];
      env: Record<string, string>;
    }> = [
      {
        // Cleanup CUỐI danh sách bị lật cờ sẵn: trước
        // dot-3116 tám cleanup đầu đã ghi thật mới lộ lỗi.
        name: 'cờ khô cleanup cuối bị lật sẵn',
        tamper: (dir) => {
          const p = join(dir, 'cleanup-zzfake139.sql');
          writeFileSync(
            p,
            readFileSync(p, 'utf8').replace(
              'DECLARE @DryRun bit = 1;',
              'DECLARE @DryRun bit = 0;',
            ),
          );
        },
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
      },
      {
        name: 'verify bị chèn lệnh xóa',
        tamper: (dir) => {
          const p = join(dir, 'verify-zzfake139.sql');
          writeFileSync(p, `${readFileSync(p, 'utf8')}\nDELETE FROM dbo.Sys_User;\n`);
        },
        args: ['--verify'],
        env: {},
      },
      {
        name: 'thiếu tệp verify',
        tamper: (dir) => rmSync(join(dir, 'verify-zzfake153.sql')),
        args: ['--execute'],
        env: { ZZFAKE_CLEANUP_EXECUTE: '1' },
      },
      {
        name: 'khai báo cờ khô trùng',
        tamper: (dir) => {
          const p = join(dir, 'cleanup-zzfake146-menu.sql');
          writeFileSync(
            p,
            `${readFileSync(p, 'utf8')}\nDECLARE @DryRun bit = 1;\n`,
          );
        },
        args: [],
        env: {},
      },
    ];
    for (const c of cases) {
      const dir = mkdtempSync(join(tmpdir(), 'dot3116-'));
      try {
        const script = copySeedDir(dir);
        const { stub, log } = makeStub(dir);
        c.tamper(dir);
        const r = run(script, c.args, { RS2_SQL: stub, ...c.env });
        expect(r.status, c.name).toBe(2);
        expect(r.err, c.name).toContain('TU CHOI (preflight dot-3116)');
        expect(r.out, c.name).not.toContain('cleanup that');
        // Không một lệnh gọi DB nào được thực hiện.
        expect(existsSync(log), c.name).toBe(false);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
    // rs2-sql.sh không chạy được cũng bị chặn ở preflight,
    // trước cleanup đầu tiên, dù cờ xác nhận đã bật.
    const r = run(join(seedDir, 'cleanup-zzfake-all.sh'), ['--execute'], {
      RS2_SQL: '/nonexistent/rs2-sql.sh',
      ZZFAKE_CLEANUP_EXECUTE: '1',
    });
    expect(r.status).toBe(2);
    expect(r.err).toContain('TU CHOI (preflight dot-3116)');
    expect(r.out).not.toContain('cleanup that');
  });

  it('đối xứng: bảng đích cleanup nằm trong phạm vi đếm all-zero, tổng đủ 15 thành phần', () => {
    const allZero = sqlCode(read('scripts/fake-seed/verify-zzfake-all-zero.sql'));
    const allZeroLower = allZero.toLowerCase();
    const targets = new Set<string>();
    for (const cleanup of CLEANUPS) {
      const code = sqlCode(read(`scripts/fake-seed/${cleanup}`));
      expect(code, cleanup).not.toMatch(/Sys_Log\b/);
      const found =
        code.match(
          /\b(?:DELETE\s+FROM|UPDATE|INSERT\s+INTO|DROP\s+TABLE|ALTER\s+TABLE)\s+([A-Za-z0-9_.]+)/gi,
        ) ?? [];
      for (const hit of found) {
        const table = hit.trim().split(/\s+/).pop() ?? '';
        targets.add(table.split('.').pop()?.toLowerCase() ?? '');
      }
    }
    // 'logon' là bí danh của Sys_UserLogOn trong cleanup
    // must-change, đã được đếm qua họ must-change và links.
    targets.delete('logon');
    expect(targets.size).toBeGreaterThan(20);
    for (const table of targets) {
      expect(allZeroLower, table).toContain(table);
    }
    expect(allZeroLower).toContain('sys_userlogon');
    // Tổng cộng đủ mười lăm thành phần, GO chỉ khi tổng 0.
    const totalExpr =
      allZero.match(/DECLARE @total int =([\s\S]*?);/)?.[1] ?? '';
    for (const component of [
      '@organize',
      '@department',
      '@duty',
      '@staff',
      '@user',
      '@role',
      '@module',
      '@links',
      '@organizeApplication',
      '@organizeAuthorizeManual',
      '@kf',
      '@consultRoom',
      '@vendor',
      '@extProps',
      '@mustChange',
    ]) {
      expect(totalExpr, component).toContain(component);
    }
    expect(norm(allZero)).toContain('CASE WHEN @total = 0');
    expect(allZero).toContain('total_zzfake_left_must_be_0');
    expect(allZero).toContain('NO-GO');
  });
});
