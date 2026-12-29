import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3104 rà soát cuối ZZFAKE web-base-hosp, cơ sở V2.2
 * 599ccbdcf. Quy trình 6 bước: Planning (sổ dot-3095/dot-3098,
 * GO/NO-GO dot-3099, 28 tệp fake-seed) → Review (senior tự phê
 * duyệt: mọi cleanup tự chạy khô mặc định kể cả chạy trực tiếp,
 * mọi verify họ có một cột tổng *_left_must_be_0) →
 * Development (chỉ scripts/fake-seed + tài liệu + khóa này) →
 * Testing (khóa này: cặp seed/verify/cleanup đủ, guard trả về
 * trước lệnh ghi đầu tiên, verify chỉ đọc có cột tổng, cổng
 * chạy khô in kế hoạch không gọi DB và từ chối chạy thật thiếu
 * cờ; không login/ghi DB, không chạy cleanup/verify thật) →
 * Review (phân biệt chặn demo và chặn go-live, tồn đọng ghi
 * thẳng) → Publishing (commit cục bộ chờ parent; không
 * merge/push, HO71 không đụng).
 */

const appRoot = join(__dirname, '..', '..');
const seedDir = join(appRoot, 'scripts/fake-seed');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const norm = (text: string) => text.replace(/\s+/g, ' ');
// Bỏ comment SQL để kiểm tra lệnh ghi thật, không tính chữ
// DELETE/UPDATE nhắc trong phần giải thích.
const sqlCode = (text: string) =>
  text
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n');

const doc = read('docs/demo-zzfake-dot3104.md');
const wrapper = read('scripts/fake-seed/cleanup-zzfake-all.sh');

// Sổ đầy đủ: seed (null = không có seed trong repo) → verify →
// cột tổng về không → cleanup.
const LEDGER: Array<{
  family: string;
  seed: string | null;
  verify: string;
  total: string;
  cleanup: string;
}> = [
  {
    family: 'ZZFAKE137',
    seed: null,
    verify: 'verify-zzfake137-top.sql',
    total: 'zzfake137_top_left_must_be_0',
    cleanup: 'cleanup-zzfake137-top.sql',
  },
  {
    family: 'ZZFAKE139',
    seed: 'seed-zzfake139.sql',
    verify: 'verify-zzfake139.sql',
    total: 'zzfake139_left_must_be_0',
    cleanup: 'cleanup-zzfake139.sql',
  },
  {
    family: 'ZZFAKE142',
    seed: 'seed-zzfake142-root.sql',
    verify: 'verify-zzfake142-root.sql',
    total: 'zzfake142_left_must_be_0',
    cleanup: 'cleanup-zzfake142-root.sql',
  },
  {
    family: 'ZZFAKE146',
    seed: 'seed-zzfake146-menu.sql',
    verify: 'verify-zzfake146-menu.sql',
    total: 'zzfake146_left_must_be_0',
    cleanup: 'cleanup-zzfake146-menu.sql',
  },
  {
    family: 'ZZFAKE149',
    seed: 'seed-zzfake149-isroot-grant.sql',
    verify: 'verify-zzfake149-isroot-grant.sql',
    total: 'zzfake149_left_must_be_0',
    cleanup: 'cleanup-zzfake149-isroot-grant.sql',
  },
  {
    family: 'ZZFAKE153',
    seed: 'seed-zzfake153.sql',
    verify: 'verify-zzfake153.sql',
    total: 'zzfake153_left_must_be_0',
    cleanup: 'cleanup-zzfake153.sql',
  },
  {
    family: 'ZZFAKE169',
    seed: 'seed-zzfake169-consult.sql',
    verify: 'verify-zzfake169-consult.sql',
    total: 'zzfake169_left_must_be_0',
    cleanup: 'cleanup-zzfake169-consult.sql',
  },
  {
    family: 'ZZFAKE3036',
    seed: 'seed-demo-zzfake3036.sql',
    verify: 'verify-demo-zzfake3036.sql',
    total: 'zzfake3036_left_must_be_0',
    cleanup: 'cleanup-demo-zzfake3036.sql',
  },
  {
    family: 'Must-change',
    seed: null,
    verify: 'verify-zzfake-must-change.sql',
    total: 'zzfake_must_change_left_must_be_0',
    cleanup: 'cleanup-zzfake-must-change.sql',
  },
];

describe('dot3104 rà soát cuối ZZFAKE', () => {
  it('tài liệu đủ sáu bước, sổ, checklist và phân biệt chặn demo/go-live', () => {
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
      'không chạy cơ sở dữ liệu thật',
      'Checklist zero-ZZFAKE trước go-live',
      'total_zzfake_left_must_be_0',
      'Phân biệt chặn demo và chặn go-live',
      'Chặn demo?',
      'Chặn go-live?',
      'ZZFAKE141',
      'ZZFAKE_ROTATION_PROBE',
      'Sys_Log',
      ...LEDGER.map((row) => row.family),
      ...LEDGER.map((row) => row.total),
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('mọi seed trong thư mục đều có cặp verify/cleanup trong sổ và ngược lại', () => {
    const files = readdirSync(seedDir);
    const seeds = files.filter((f) => f.startsWith('seed-'));
    const verifies = files.filter((f) => f.startsWith('verify-'));
    const cleanups = files.filter(
      (f) => f.startsWith('cleanup-') && f.endsWith('.sql'),
    );
    expect(seeds.sort()).toEqual(
      LEDGER.map((row) => row.seed)
        .filter(Boolean)
        .sort(),
    );
    expect(verifies.sort()).toEqual(
      [...LEDGER.map((row) => row.verify), 'verify-zzfake-all-zero.sql'].sort(),
    );
    expect(cleanups.sort()).toEqual(LEDGER.map((row) => row.cleanup).sort());
    for (const row of LEDGER) {
      for (const script of [row.seed, row.verify, row.cleanup]) {
        if (!script) continue;
        expect(existsSync(join(seedDir, script)), script).toBe(true);
        expect(doc, script).toContain(script);
      }
    }
  });

  it('mọi cleanup mặc định @DryRun = 1 và trả về trước lệnh ghi đầu tiên', () => {
    for (const row of LEDGER) {
      const code = sqlCode(read(`scripts/fake-seed/${row.cleanup}`));
      expect(code, row.cleanup).toContain('DECLARE @DryRun bit = 1');
      const guard = code.indexOf('IF @DryRun = 1');
      const firstWrite = code.search(
        /\b(DELETE\s+FROM|UPDATE\s+\w+|INSERT\s+INTO|DROP\s+(TABLE|COLUMN)|ALTER\s+TABLE)\b/,
      );
      expect(guard, row.cleanup).toBeGreaterThan(-1);
      expect(firstWrite, row.cleanup).toBeGreaterThan(guard);
      expect(
        code.slice(guard, firstWrite),
        row.cleanup,
      ).toContain('RETURN;');
      // Không cleanup nào xóa nhật ký kiểm toán.
      expect(code, row.cleanup).not.toContain('DELETE FROM dbo.Sys_Log');
      expect(code, row.cleanup).not.toMatch(
        /DELETE FROM \S*Sys_Log\b/,
      );
    }
  });

  it('mọi verify chỉ đọc và có đúng cột tổng về không của họ', () => {
    for (const row of LEDGER) {
      const code = sqlCode(read(`scripts/fake-seed/${row.verify}`));
      expect(code, row.verify).not.toMatch(
        /\b(INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE|MERGE)\b/,
      );
      expect(code, row.verify).toContain(row.total);
    }
    const allZero = sqlCode(
      read('scripts/fake-seed/verify-zzfake-all-zero.sql'),
    );
    expect(allZero).not.toMatch(
      /\b(INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE|MERGE)\b/,
    );
    expect(allZero).toContain('total_zzfake_left_must_be_0');
    expect(allZero).toContain('NO-GO');
    expect(allZero).toContain('Sys_Log');
  });

  it('cổng điều phối lật cờ cả chín cleanup khi chạy thật, giữ thứ tự phụ thuộc', () => {
    const order = [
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
    // Thứ tự trong danh sách CLEANUPS của wrapper.
    const listAt = wrapper.indexOf('CLEANUPS=(');
    let last = listAt;
    for (const script of order) {
      const at = wrapper.indexOf(script, listAt);
      expect(at, script).toBeGreaterThan(last);
      last = at;
    }
    // DRYRUN_SCRIPTS chứa đủ chín cleanup để --execute lật cờ.
    const dryLine =
      wrapper.split('\n').find((line) => line.startsWith('DRYRUN_SCRIPTS=')) ??
      '';
    for (const script of order) {
      expect(dryLine, script).toContain(script);
    }
    expect(wrapper).toContain('ZZFAKE_CLEANUP_EXECUTE');
    expect(wrapper).toContain("sed 's/@DryRun bit = 1/@DryRun bit = 0/'");
  });

  it('chạy cổng mặc định chỉ in kế hoạch, không gọi DB; thiếu cờ thì từ chối chạy thật', () => {
    const script = join(seedDir, 'cleanup-zzfake-all.sh');
    const out = execFileSync('bash', [script], {
      encoding: 'utf8',
      env: { ...process.env, RS2_SQL: '/nonexistent/rs2-sql.sh' },
    });
    expect(out).toContain('DRY-RUN');
    expect(out).toContain('0 ghi DB');
    expect(out).toContain('@DryRun = 1');
    expect(out).toContain('verify-zzfake-all-zero.sql');

    let refused = '';
    try {
      execFileSync('bash', [script, '--execute'], {
        encoding: 'utf8',
        env: {
          ...process.env,
          RS2_SQL: '/nonexistent/rs2-sql.sh',
          ZZFAKE_CLEANUP_EXECUTE: '',
        },
      });
    } catch (error) {
      const e = error as { status?: number; stderr?: string };
      expect(e.status).toBe(2);
      refused = e.stderr ?? '';
    }
    expect(refused).toContain('TU CHOI');
  });
});
