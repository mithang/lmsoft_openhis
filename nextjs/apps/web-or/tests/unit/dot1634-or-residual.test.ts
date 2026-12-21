import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { firstNonEmptyText, isEmptyCellValue } from '@/lib/or-lookup';

/**
 * dot-1634 OR residual chắc chắn (stacked dot-1623 d0a81e87b): fallback
 * lỗi còn sót guard rỗng/toàn khoảng trắng sau dot-1615 —
 * - `error ?? fallback` (LoginForm/ChargeItemSearch/DrugUsageDictionary
 *   x2/UsersClient/UserDetailClient/StaffClient): error ''/toàn khoảng
 *   trắng chặn fallback; setError trực tiếp còn '' falsy nên không hiện
 *   lỗi nào, toàn khoảng trắng hiện alert trắng; throw qua
 *   friendlyErrorMessage chỉ còn fallback chung, mất 401/404/HTTP.
 * - `detail || error || fallback` (RealMenu) và `error || fallback`
 *   (OrParity callParity): toàn khoảng trắng truthy chặn fallback.
 * - OrParity cell(): formatCellValue chỉ chặn '' nên scalar result toàn
 *   khoảng trắng hiện trắng, []/{} hiện JSON thô -> guard
 *   isEmptyCellValue dot-1424/1445 tại cell().
 * - ChargeItemSearch categoryName toàn khoảng trắng hiện " —    "
 *   (BFF đã clean() nên đây là guard phòng thủ cùng lớp).
 * Tái dùng firstNonEmptyText dot-1615. Chỉ hiển thị; payload/filter/
 * key/session/clipboard không đổi. Không or-api.ts/Shell/backend/
 * allowlist mới.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1634 fallback lỗi rỗng/toàn khoảng trắng', () => {
  it('firstNonEmptyText: error rỗng fallback, error thật giữ nguyên văn', () => {
    expect(firstNonEmptyText('', 'Đăng nhập thất bại')).toBe('Đăng nhập thất bại');
    expect(firstNonEmptyText('   ', 'Không tải được dữ liệu (HTTP 500)')).toBe(
      'Không tải được dữ liệu (HTTP 500)',
    );
    expect(firstNonEmptyText(null, undefined, 'HTTP 502')).toBe('HTTP 502');
    expect(firstNonEmptyText('  ', 'Lỗi thật', 'HTTP 502')).toBe('Lỗi thật');
    expect(firstNonEmptyText('Lỗi thật', 'Fallback')).toBe('Lỗi thật');
  });

  it('isEmptyCellValue: scalar/cell rỗng, 0/false là giá trị thật', () => {
    expect(isEmptyCellValue('')).toBe(true);
    expect(isEmptyCellValue('   ')).toBe(true);
    expect(isEmptyCellValue([])).toBe(true);
    expect(isEmptyCellValue({})).toBe(true);
    expect(isEmptyCellValue(0)).toBe(false);
    expect(isEmptyCellValue(false)).toBe(false);
    expect(isEmptyCellValue('Tên nhóm')).toBe(false);
  });

  it('không còn error/detail ?? hoặc || fallback trong src', () => {
    const files = [
      'src/components/LoginForm.tsx',
      'src/components/ChargeItemSearch.tsx',
      'src/components/DrugUsageDictionary.tsx',
      'src/components/OrParity.tsx',
      'src/components/RealMenu.tsx',
      'src/app/nguoi-dung/UsersClient.tsx',
      'src/app/nguoi-dung/[account]/UserDetailClient.tsx',
      'src/app/nhan-vien/StaffClient.tsx',
    ];
    for (const f of files) {
      const src = read(f);
      expect(src, f).not.toMatch(/\b(error|detail)\s*(\?\?|\|\|)/);
      expect(src, f).toContain('firstNonEmptyText(');
    }
  });

  it('từng bề mặt giữ đúng fallback cũ', () => {
    expect(read('src/components/LoginForm.tsx')).toContain(
      "firstNonEmptyText(json.error, 'Đăng nhập thất bại')",
    );
    expect(read('src/components/ChargeItemSearch.tsx')).toContain(
      'firstNonEmptyText(json.error, `Không tải được danh mục hạng mục phí (HTTP ${res.status})`)',
    );
    const drug = read('src/components/DrugUsageDictionary.tsx');
    // dot-2134: needle cũ stale — production đã là json?.error
    // (null-safe, chặt hơn json.error trần) sau drugDictPageState
    // dot-2130; fallback giữ nguyên, không nới.
    expect(drug).toContain("firstNonEmptyText(json?.error, 'Không tải được danh mục cách dùng')");
    expect(drug).toContain("firstNonEmptyText(json?.error, 'Không tải được quan hệ dạng bào chế')");
    expect(drug).not.toContain('firstNonEmptyText(json.error,');
    expect(read('src/components/OrParity.tsx')).toContain(
      'firstNonEmptyText(json?.error, `máy chủ trả HTTP ${res.status}`)',
    );
    expect(read('src/components/RealMenu.tsx')).toContain(
      'firstNonEmptyText(json?.detail, json?.error, `HTTP ${res.status}`)',
    );
    for (const f of ['src/app/nguoi-dung/UsersClient.tsx', 'src/app/nhan-vien/StaffClient.tsx']) {
      const src = read(f);
      expect(src, f).toContain('body?.error,');
      expect(src, f).toContain("'Phiên đăng nhập đã hết hạn — đăng nhập lại.'");
    }
    const detail = read('src/app/nguoi-dung/[account]/UserDetailClient.tsx');
    expect(detail).toContain('body?.error,');
    expect(detail).toContain('Không tìm thấy người dùng có tài khoản');
    // dot-2107: nhánh vai trò dot-2028 cũng phải qua firstNonEmptyText.
    expect(detail).toContain(
      'firstNonEmptyText(body?.error, `Không tải được vai trò (HTTP ${r.status})`)',
    );
  });

  it('OrParity cell() guard rỗng trước formatCellValue', () => {
    const src = read('src/components/OrParity.tsx');
    expect(src).toContain("return isEmptyCellValue(v) ? '—' : formatCellValue(v, key);");
  });

  it('ChargeItemSearch categoryName guard isEmptyCellValue, key nguyên', () => {
    const src = read('src/components/ChargeItemSearch.tsx');
    // dot-2106: thêm typeof string (object từng hiện [object Object]).
    expect(src).toContain("typeof row.categoryName === 'string' && !isEmptyCellValue(row.categoryName)");
    expect(src).toContain("row.categoryName ?? ''");
  });
});
