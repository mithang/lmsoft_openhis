import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-3066 (slice 2) — khóa chuẩn bị pilot live vòng 76–100 +
 * kiểm thử lại vòng 53 (dot-3064) web-base-hosp. Script live nằm
 * ngoài repo (hidden_files/verify-pilot-live-76-100) do web-checker
 * chạy sau rebuild; test này khóa phân bổ ma trận chuẩn và kịch bản
 * trong docs để script không lệch khỏi ma trận khi mã thay đổi.
 */
const root = join(__dirname, '..', '..');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const lib: any = await import(pathToFileURL(join(root, 'scripts', 'pilot100-lib.mjs')).href);
const doc = readFileSync(join(root, 'docs', 'pilot76-100-live-prep-dot3066.md'), 'utf8');
const allowlist = readFileSync(join(root, 'src', 'lib', 'base-actions.ts'), 'utf8');

describe('dot3066 pilot live 76-100 prep', () => {
  it('ma trận vòng 76–100 đủ 25 vòng, đếm 198 đọc / 117 ghi / 79 trang / 43 BFF', () => {
    const matrix = lib.buildPilotMatrix(lib.scanInventory(root));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const slice = matrix.filter((r: any) => r.round >= 76 && r.round <= 100);
    expect(slice.map((r: { round: number }) => r.round)).toEqual(
      Array.from({ length: 25 }, (_, i) => i + 76),
    );
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sum = (k: string) => slice.reduce((n: number, r: any) => n + r[k].length, 0);
    expect(sum('readActions')).toBe(198);
    expect(sum('writeActions')).toBe(117);
    expect(sum('pages')).toBe(79);
    expect(sum('bffRoutes')).toBe(43);
    // Vòng 86–90 không gán trang ở ma trận (driver gán trang cùng họ).
    for (const n of [86, 87, 88, 89, 90]) {
      expect(slice[n - 76].pages).toEqual([]);
    }
    // Vòng 100 là quét cuối khách P6.
    expect(slice[24].mode).toContain('guest');
  });

  it('kiểm thử lại vòng 53: empowerment + DeleteForm có trong allowlist và kịch bản', () => {
    for (const action of [
      'SysMedicine_GetEmpowermentPharmacyDepartment',
      'SysMedicine_GetAllYfbm',
      'SysMedicineUsage_DeleteForm',
      'ProductUnit_DeleteForm',
      'SysMedicine_SubmitEmpowermentPharmacyDepartment',
    ]) {
      expect(allowlist).toContain(action);
      expect(doc).toContain(action);
    }
    expect(doc).toContain('xt_yp_bmypxx');
    expect(doc).toContain('400');
    expect(doc).toContain('ZZFAKE-PILOT3066-KHONG-TON-TAI');
    expect(doc).toContain('chưa chạy');
  });
});
