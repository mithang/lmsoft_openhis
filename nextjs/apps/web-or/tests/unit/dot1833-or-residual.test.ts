import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1833 OR residual (stacked dot-1805 c650a70cf, base V2.2
 * 544f734ca; dot-1805-verify PASS tĩnh xuất hiện trước commit,
 * không fix-forward bắt buộc, foldText trùng để lại).
 * FE/BFF tĩnh, không backend: userCode session đệm khoảng trắng
 * lọt trần UserCode/rygh upstream ở parity/patients/dashboard
 * (bản sao sót org trim dot-1750, or-api `operator.userCode || ''`
 * không trim) -> trim định danh, rỗng thành undefined như cũ qua
 * `|| ''`; org session ở route dictionary/department qua filter
 * trim nhưng gửi trần vào envelope/token svc (cqfs/relative-type
 * đã trim dot-1750, extract khoa đã trim khi lọc) -> trim từng
 * org, thứ tự/rỗng nguyên, caller duy nhất của
 * getDepartmentDictionary. Không chạm users.ts/or-api.ts/baseapi.ts
 * (union merge-tree + svcOrganizeId fallback chờ quyết), Shell/
 * HO71/allowlist/backend, Lưu mẫu phí/BedCode, không probe
 * GetNewFieldUniqueValueDB; payload ghi/key/endpoint nguyên,
 * hủy-only/multi-cancel nguyên.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1833 OR residual', () => {
  it('userCode trim ở parity/patients/dashboard, không còn gửi trần', () => {
    for (const p of [
      'src/app/api/or/parity/route.ts',
      'src/app/api/or/patients/route.ts',
      'src/app/page.tsx',
    ]) {
      const src = read(p);
      expect(src).toContain('userCode: operator.userCode?.trim() || undefined,');
      expect(src).not.toContain('userCode: operator.userCode,');
      // org trim-pick dot-1750 nguyên, không đụng fallback demo or-api.
      expect(src).toContain('operator.organizeId?.trim()');
    }
    // Mô hình logic: đệm -> mã thật; rỗng/toàn khoảng trắng -> undefined
    // (or-api `|| ''` cho UserCode/rygh rỗng như cũ).
    const norm = (v: string | null | undefined) => v?.trim() || undefined;
    expect(norm(' NV01 ')).toBe('NV01');
    expect(norm('NV01')).toBe('NV01');
    expect(norm('   ')).toBeUndefined();
    expect(norm('')).toBeUndefined();
    expect(norm(null)).toBeUndefined();
    expect(norm(undefined)).toBeUndefined();
  });

  it('route dictionary/department trim từng org trước envelope/token svc', () => {
    const src = read('src/app/api/dictionary/department/route.ts');
    expect(src).toContain(".map((o) => (typeof o === 'string' ? o.trim() : ''))");
    expect(src).toContain(".filter((o) => o !== '')");
    expect(src).not.toContain("o.trim() !== ''");
    // Thiếu org vẫn 502, không fallback org demo.
    expect(src).toContain('Phiên đăng nhập thiếu mã tổ chức');
    // Mô hình logic: đệm -> org thật giữ thứ tự; rỗng/toàn khoảng
    // trắng/null bị bỏ như filter cũ.
    const orgIds = (xs: readonly (string | null | undefined)[]) =>
      xs.map((o) => (typeof o === 'string' ? o.trim() : '')).filter((o) => o !== '');
    expect(orgIds([' org-1 ', ' org-2'])).toEqual(['org-1', 'org-2']);
    expect(orgIds(['   ', 'org-2'])).toEqual(['org-2']);
    expect(orgIds([null, undefined, ''])).toEqual([]);
    expect(orgIds(['org-1', null])).toEqual(['org-1']);
  });
});
