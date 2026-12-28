import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-3045 (slice 3) — khóa kiểm kê + ma trận phân bổ pilot 100 vòng
 * web-base-hosp. Số thật tại base e190c5002: 69 trang, 41 tuyến BFF,
 * 271 action allowlist (170 đọc + 101 ghi) của 53 controller gốc,
 * 61 href menu. Ma trận phải phủ chính vòng 1–90 mỗi trang/tuyến/
 * action đúng một vòng, đủ 53 controller, hồi quy 91–100 chạm lại
 * toàn bộ; harness không mật khẩu, không tự đăng nhập, ghi chỉ ZZFAKE.
 */
const root = join(__dirname, '..', '..');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const lib: any = await import(pathToFileURL(join(root, 'scripts', 'pilot100-lib.mjs')).href);
const cli = readFileSync(join(root, 'scripts', 'pilot100-round.mjs'), 'utf8');
const plan = readFileSync(join(root, 'docs', 'pilot100-plan-dot3045.md'), 'utf8');

describe('dot3045 pilot100 inventory + matrix', () => {
  it('kiểm kê mã thật khớp 69 trang / 271 action / 53 controller', () => {
    const inv = lib.scanInventory(root);
    expect(inv.counts).toEqual({
      pages: 69,
      bffRoutes: 41,
      allowlistRead: 170,
      allowlistWrite: 101,
      allowlistTotal: 271,
      controllers: 53,
      knownMenuHrefs: 61,
      overlap: 0,
    });
    expect(lib.inventoryDiff(inv)).toEqual([]);
    // Mọi controller đều đã khai họ; khai thừa cũng là lệch kiểm kê.
    expect(Object.keys(lib.CONTROLLER_FAMILY).sort()).toEqual(Object.keys(inv.controllers).sort());
  });

  it('ma trận 100 vòng phủ kín: chính 1–90 không trùng, hồi quy 91–100 chạm lại đủ', () => {
    const inv = lib.scanInventory(root);
    const matrix = lib.buildPilotMatrix(inv);
    expect(matrix.map((r: { round: number }) => r.round)).toEqual(
      Array.from({ length: 100 }, (_, i) => i + 1),
    );
    const report = lib.coverageReport(inv, matrix);
    expect(report.problems).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.primary.pages).toMatchObject({ covered: 69, total: 69, duplicates: [] });
    expect(report.primary.bffRoutes).toMatchObject({ covered: 41, total: 41, duplicates: [] });
    expect(report.primary.actions).toMatchObject({ covered: 271, total: 271, duplicates: [] });
    expect(report.primary.controllers).toMatchObject({ covered: 53, total: 53 });
    expect(report.regression.pages).toMatchObject({ covered: 69, total: 69 });
    expect(report.regression.actions).toMatchObject({ covered: 271, total: 271 });
    // Xác định: dựng hai lần cho cùng kết quả.
    expect(lib.buildPilotMatrix(inv)).toEqual(matrix);
  });

  it('persona/chế độ đúng thiết kế senior duyệt, vòng khách chỉ GET', () => {
    const inv = lib.scanInventory(root);
    const matrix = lib.buildPilotMatrix(inv);
    const byRound = new Map(matrix.map((r: { round: number }) => [r.round, r]));
    expect(byRound.get(1)).toMatchObject({ persona: 'P6', mode: 'guest' });
    expect(byRound.get(9)).toMatchObject({ persona: 'P6', mode: 'guest' });
    expect(byRound.get(100)).toMatchObject({ persona: 'P6', mode: 'guest+final-sweep' });
    expect(byRound.get(100).bffRoutes).toHaveLength(41);
    for (const r of matrix) {
      expect(['P1', 'P2', 'P3', 'P4', 'P5', 'P6']).toContain(r.persona);
      if (r.writeActions.length > 0 && r.round <= 90) {
        expect(r.mode).toBe('read+zzfake-write+negative');
      }
      // Vòng chia hết cho 5 (ngoài kịch bản 1–20) là P5 âm tính.
      if (r.round > 20 && r.round <= 90 && r.round % 5 === 0) expect(r.persona).toBe('P5');
    }
    // Kịch bản vòng 15 (vai trò) căn đúng trang phân bổ.
    expect(byRound.get(15).pages).toContain('/to-chuc/vai-tro');
  });

  it('coverageReport fail-closed khi thiếu phủ hoặc controller lạ', () => {
    const inv = lib.scanInventory(root);
    const matrix = lib.buildPilotMatrix(inv);
    const broken = matrix.map((r: object) => ({ ...r }));
    broken[30] = { ...broken[30], pages: [], readActions: [], writeActions: [] };
    const report = lib.coverageReport(inv, broken);
    expect(report.ok).toBe(false);
    expect(report.problems.join(' ')).toMatch(/chưa phủ/);
    const alien = { ...inv, controllers: { ...inv.controllers, ControllerLa: 1 } };
    expect(lib.coverageReport(alien, matrix).problems.join(' ')).toContain('ControllerLa');
  });

  it('CLI có --matrix không mạng/ghi, --inventory in JSON, không mật khẩu', () => {
    expect(lib.parseArgs(['--matrix'])).toMatchObject({ matrix: true, run: false, runGuest: false });
    expect(cli).toContain('buildPilotMatrix');
    expect(cli).toContain('coverageReport');
    // Sửa lỗi dot-3045: --inventory/--matrix phải in JSON kể cả thiếu --json.
    expect(cli).toContain('args.json || args.out || args.inventory || args.matrix');
    expect(cli).not.toMatch(/password\s*[:=]\s*['"][^'"]+['"]/i);
    expect(lib.validateArgs(lib.parseArgs(['--run']))).toContain('storage-state');
  });

  it('kế hoạch ghi số thật, đối chiếu API và giới hạn chưa chạy vòng nào', () => {
    for (const needle of [
      '69', '271', '53', '170 đọc + 101 ghi', '271/271', '282',
      'Senior tự phê duyệt', 'không đăng nhập thật, không POST',
      '69/69', '41/41', '53/53', '271/271', 'ZZFAKE', 'BLOCKED',
    ]) {
      expect(plan).toContain(needle);
    }
  });
});
