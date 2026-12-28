import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '../../src/lib/base-actions';

/**
 * dot-3034 — khóa harness pilot demo 100 vòng web-base-hosp.
 * Kiểm kê quét từ mã thật phải khớp 69 trang, 41 tuyến BFF, 271
 * action (170 đọc + 101 ghi, 53 controller), 61 href menu; tracker
 * đủ 100 vòng CHƯA CHẠY không PASS sẵn; harness không mật khẩu,
 * không tự đăng nhập, ghi chỉ ZZFAKE, vòng khách P6 fail-closed.
 */
const root = join(__dirname, '..', '..');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const lib: any = await import(pathToFileURL(join(root, 'scripts', 'pilot100-lib.mjs')).href);
const cli = readFileSync(join(root, 'scripts', 'pilot100-round.mjs'), 'utf8');
const libSrc = readFileSync(join(root, 'scripts', 'pilot100-lib.mjs'), 'utf8');
const tracker = readFileSync(join(root, 'docs', 'pilot100-tracker.md'), 'utf8');

describe('dot3034 pilot100 harness', () => {
  it('kiểm kê quét từ mã thật khớp mẫu số 69/41/271/53/61', () => {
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
    expect(new Set(inv.readActions)).toEqual(new Set(Object.keys(BASE_READ_ACTIONS)));
    expect(new Set(inv.writeActions)).toEqual(new Set(Object.keys(BASE_WRITE_ACTIONS)));
    for (const href of inv.knownMenuHrefs) expect(inv.pages).toContain(href);
  });

  it('phân bổ vòng phủ kín 1..100, mỗi họ có trang thật', () => {
    const inv = lib.scanInventory(root);
    expect(lib.ROUND_BANDS[0].from).toBe(1);
    expect(lib.ROUND_BANDS[lib.ROUND_BANDS.length - 1].to).toBe(100);
    for (let i = 1; i < lib.ROUND_BANDS.length; i += 1) {
      expect(lib.ROUND_BANDS[i].from).toBe(lib.ROUND_BANDS[i - 1].to + 1);
    }
    for (const band of lib.ROUND_BANDS) {
      expect(lib.routesForBand(band, inv.pages).length).toBeGreaterThan(0);
      expect(band.personas.length).toBeGreaterThan(0);
    }
    expect(lib.bandForRound(0)).toBeNull();
    expect(lib.bandForRound(101)).toBeNull();
    expect(lib.planRound(1).safety).toMatchObject({ maxLogins: 1, writesOnlyZzfake: true, harnessHoldsPassword: false });
  });

  it('tracker đủ 100 vòng: 20 BLOCKED vòng 1–20 + 80 CHƯA CHẠY, không PASS sẵn, có dấu tiếng Việt', () => {
    // dot-3048 (pilot batch C vòng 74): vòng 1–20 đã ghi BLOCKED
    // thật (cổng RAM) nên CHƯA CHẠY còn 80; khóa cũ kỳ vọng 100
    // làm test đỏ oan và che mất trạng thái thật của tracker.
    expect(tracker.match(/^\| \d+ \|/gm)).toHaveLength(100);
    expect(tracker.match(/\| BLOCKED \|/g)).toHaveLength(20);
    expect(tracker.match(/\| CHƯA CHẠY \|/g)).toHaveLength(80);
    expect(tracker).not.toMatch(/\|\s*PASS\s*\|/);
    for (const needle of ['ZZFAKE', 'BLOCKED', 'storageState', '44px', 'desktop', 'mobile', 'pilot100-round.mjs', '--run-guest']) {
      expect(tracker).toContain(needle);
    }
  });

  it('harness không mật khẩu, không tự đăng nhập, vòng phiên bắt buộc storageState', () => {
    for (const src of [cli, libSrc]) {
      expect(src).not.toMatch(/password\s*[:=]\s*['"][^'"]+['"]/i);
      expect(src).not.toContain('CheckLogin');
    }
    expect(cli).toContain("mode: 'dry-run'");
    expect(cli).toContain('run-guest');
    expect(lib.validateArgs(lib.parseArgs(['--run']))).toContain('storage-state');
    expect(lib.validateArgs(lib.parseArgs(['--run', '--storage-state', '/tmp/s.json']))).toBeNull();
    expect(lib.validateArgs(lib.parseArgs(['--round', '101']))).toContain('1..100');
    expect(lib.validateArgs(lib.parseArgs(['--run-guest']))).toBeNull();
  });

  it('cổng ghi chỉ ZZFAKE và phân loại khách P6 fail-closed', () => {
    expect(lib.isAllowedWrite('GET', 'http://127.0.0.1:3533/api/base')).toBe(true);
    expect(lib.isAllowedWrite('POST', 'http://127.0.0.1:3533/api/base', '{"code":"ZZFAKE3034"}')).toBe(true);
    expect(lib.isAllowedWrite('POST', 'http://127.0.0.1:3533/api/base', '{"code":"REAL01"}')).toBe(false);
    expect(lib.isAllowedWrite('DELETE', 'http://127.0.0.1:3533/api/base')).toBe(false);
    expect(lib.classifyGuestPage('/to-chuc/nhan-vien', 307, '/login').pass).toBe(true);
    expect(lib.classifyGuestPage('/to-chuc/nhan-vien', 200, null).pass).toBe(false);
    expect(lib.classifyGuestPage('/login', 200, null).pass).toBe(true);
    expect(lib.classifyGuestPage('/login', 500, null).pass).toBe(false);
    expect(lib.classifyGuestBff('/api/menu', 401).pass).toBe(true);
    expect(lib.classifyGuestBff('/api/menu', 200).pass).toBe(false);
    expect(lib.classifyGuestBff('/api/health', 200).pass).toBe(true);
    expect(lib.classifyGuestBff('/api/health', 200, true).pass).toBe(false);
    expect(lib.concretizeRoute('/to-chuc/nguoi-dung/[account]')).toContain('ZZFAKE');
    expect(lib.summarizeChecks([{ pass: true }, { pass: false }]).conclusion).toBe('FAIL');
    expect(lib.summarizeChecks([]).conclusion).toBe('FAIL');
  });
});
