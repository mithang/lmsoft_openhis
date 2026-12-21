import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { extractCatalogRows } from '@/lib/drug-dictionary';

/**
 * dot-2137 partial-fix91 (verify131): 5 chỗ ngoài UserDetailClient
 * ở web-base-hosp còn `!body?.ok` truthy — ok:'false'/1 qua guard như thành
 * công. BFF trả ok boolean (usersOk/catalogOk/drug-formulations
 * ok:true, lỗi ok:false; drug-usage data {rows} qua extractCatalogRows)
 * nên guard chặt `body?.ok !== true` như dot-2135/2136. Data mảng đã
 * có !Array.isArray/extractCatalogRows + lọc dòng object ở pageState/
 * objectRows; chỗ thiếu lọc dòng mảng/rác bổ sung cùng đợt.
 */
describe('dot-2137 web-base-hosp ok phải đúng true (5 chỗ)', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
  const files: [string, number][] = [
    ['src/app/to-chuc/nguoi-dung/UsersClient.tsx', 2],
    ['src/app/to-chuc/nhan-vien/StaffClient.tsx', 1],
    ['src/components/CatalogClient.tsx', 1],
    ['src/components/DutyDoctors.tsx', 1],
  ];

  it('không còn guard truthy !body?.ok, đủ số body?.ok !== true', () => {
    for (const [rel, n] of files) {
      const s = read(rel);
      expect(s, rel).not.toContain('!body?.ok');
      expect(s.match(/body\?\.ok !== true/g), rel).toHaveLength(n);
    }
  });

  it('dept-collect fail-closed (dot-2169) + DutyDoctors/extractCatalogRows fail-closed (dot-2174)', () => {
    // dot-2169 (partial-fix122): lọc-dòng dot-2137 ở UsersClient
    // thành validator fail-closed như web-or dot-2168 — dòng
    // mảng/rác là null -> failed, không thiếu giả.
    // dot-2174 (partial-fix127): DutyDoctors/extractCatalogRows hết
    // lọc lặng — dòng không-object là null/lỗi tường minh, [] thật giữ.
    const users = read('src/app/to-chuc/nguoi-dung/UsersClient.tsx');
    expect(users).toContain(
      "if (!row || typeof row !== 'object' || Array.isArray(row)) return null;",
    );
    expect(users).toContain('if (!pageState) { failed = true; break; }');
    expect(users).not.toContain(
      "body.data.filter((row) => row && typeof row === 'object'",
    );
    const duty = read('src/components/DutyDoctors.tsx');
    expect(duty).not.toContain('(r): r is Row =>');
    expect(duty).toContain("throw new Error('máy chủ trả dòng dữ liệu không hợp lệ.')");
    expect(extractCatalogRows({ data: [{ a: 1 }, null, 'x', ['y']] })).toBeNull();
    expect(extractCatalogRows({ data: { rows: [{ a: 1 }, 5] } })).toBeNull();
    expect(extractCatalogRows({ data: [] })).toEqual([]);
    expect(extractCatalogRows({ data: 'x' })).toBeNull();
  });
});
