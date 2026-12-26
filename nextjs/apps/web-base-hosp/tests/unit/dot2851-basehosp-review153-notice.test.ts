import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  LEGACY_ROUTE_REDIRECTS,
  resolveLegacyRedirect,
} from '@/lib/legacy-route-redirects';

/**
 * dot-2851 review153 slice2 — A081/A114/A115 Notice + A407
 * Organize/Details, audit sau khi dot-2845 (notice actions) +
 * dot-2848 (A407 detailsReadonly 17 field) da merge vao base
 * 65810994a va hub ticket dot-2833 da deploy/live 2 phien
 * PASS r151+r152 (X-16 promote r151).
 *
 * Thieu sot con lai tim thay khi audit:
 * (1) A407: ca hai variant view Details that (Views/Organize +
 *     Areas/Sys/Views/Organize, controller ca hai variant) chua
 *     co legacy redirect — deep-link/bookmark/menu Sys_Module
 *     /Organize/Details va /Sys/Organize/Details roi 404 du
 *     /to-chuc da co nut Chi tiet chi-doc (dot-2848), dung mau
 *     thieu sot A081 /Home/Notice da va dot-2845. Query keyValue
 *     bi bo nhu moi legacy redirect (dap danh sach, khong tu mo
 *     ban ghi — residual da ghi o legacy-route-redirects).
 * (2) Description trang /to-chuc con ghi "He thong goc co them
 *     trang chi tiet" — stale sau dot-2848, nguoi dung doc se
 *     tuong Next thieu Chi tiet.
 * Notice A081/A114/A115: khong con thieu sot code (checklist
 * docs/notice-actions-matrix.md dot-2845); residual chi con
 * parent merge/rebuild/web-check r153 + promote, secret/deploy
 * hub ticket da xong r151 (khong ghi gia tri secret o day).
 */

const appRoot = join(__dirname, '..', '..');

describe('dot2851 A407 legacy Organize/Details -> /to-chuc', () => {
  it('ca hai variant GET/HEAD, khong phan biet hoa/thuong, slash cuoi', () => {
    expect(resolveLegacyRedirect('/Organize/Details', 'GET')).toBe('/to-chuc');
    expect(resolveLegacyRedirect('/Sys/Organize/Details', 'GET')).toBe(
      '/to-chuc',
    );
    expect(resolveLegacyRedirect('/organize/details/', 'HEAD')).toBe(
      '/to-chuc',
    );
    expect(resolveLegacyRedirect('/SYS/ORGANIZE/DETAILS', 'GET')).toBe(
      '/to-chuc',
    );
  });

  it('fail-closed: POST/segment thua khong redirect', () => {
    expect(resolveLegacyRedirect('/Organize/Details', 'POST')).toBeNull();
    expect(resolveLegacyRedirect('/Sys/Organize/Details', 'DELETE')).toBeNull();
    expect(
      resolveLegacyRedirect('/Organize/Details/ZZFAKE-NOT-EXIST', 'GET'),
    ).toBeNull();
    expect(
      resolveLegacyRedirect('/Sys/Organize/Details/ZZFAKE-NOT-EXIST', 'GET'),
    ).toBeNull();
  });

  it('bang legacy co dung 2 dong A407, tong 129 mapping', () => {
    const a407 = LEGACY_ROUTE_REDIRECTS.filter((e) => e.matrixId === 'A407');
    expect(a407.map((e) => e.legacy).sort()).toEqual([
      '/Organize/Details',
      '/Sys/Organize/Details',
    ]);
    expect(LEGACY_ROUTE_REDIRECTS).toHaveLength(129);
  });

  it('A081 /Home/Notice van map /thong-bao (dot-2845 khong hoi quy)', () => {
    expect(resolveLegacyRedirect('/Home/Notice', 'GET')).toBe('/thong-bao');
    expect(resolveLegacyRedirect('/Home/Notice', 'POST')).toBeNull();
  });
});

describe('dot2851 A407 description /to-chuc khong stale', () => {
  it('khong con claim goc co them trang chi tiet; detailsReadonly giu', () => {
    const page = readFileSync(
      join(appRoot, 'src/app/to-chuc/page.tsx'),
      'utf8',
    );
    expect(page).not.toContain('có thêm trang chi tiết');
    expect(page).toContain('detailsReadonly: true');
  });
});
