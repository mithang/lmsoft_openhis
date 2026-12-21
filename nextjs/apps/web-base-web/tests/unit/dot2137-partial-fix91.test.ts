import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2137 partial-fix91 (verify131): 5 chỗ ngoài UserDetailClient
 * ở web-base-web còn `!body?.ok` truthy — ok:'false'/1 qua guard như thành
 * công. BFF trả ok boolean (usersOk/catalogOk/drug-formulations
 * ok:true, lỗi ok:false; drug-usage data {rows} qua extractCatalogRows)
 * nên guard chặt `body?.ok !== true` như dot-2135/2136. Data mảng đã
 * có !Array.isArray/extractCatalogRows + lọc dòng object ở pageState/
 * objectRows; chỗ thiếu lọc dòng mảng/rác bổ sung cùng đợt.
 */
describe('dot-2137 web-base-web ok phải đúng true (5 chỗ)', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
  const files: [string, number][] = [
    ['src/app/du-lieu-co-ban/CatalogClient.tsx', 1],
    ['src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx', 1],
    ['src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx', 1],
    ['src/app/quan-tri/nguoi-dung/UsersClient.tsx', 2],
  ];

  it('không còn guard truthy !body?.ok, đủ số body?.ok !== true', () => {
    for (const [rel, n] of files) {
      const s = read(rel);
      expect(s, rel).not.toContain('!body?.ok');
      expect(s.match(/body\?\.ok !== true/g), rel).toHaveLength(n);
    }
  });

  it('dept-collect qua usersPageState fail-closed, không lọc dòng mảng lặng', () => {
    // dot-2169 (partial-fix122): lọc-dòng dot-2137 thành validator
    // fail-closed như web-or dot-2168 — dòng mảng/rác là null ->
    // failed, không thiếu giả.
    const users = read('src/app/quan-tri/nguoi-dung/UsersClient.tsx');
    expect(users).toContain(
      "if (!row || typeof row !== 'object' || Array.isArray(row)) return null;");
    expect(users).toContain('if (!pageState) { failed = true; break; }');
    expect(users).not.toContain(
      "body.data.filter((row) => row && typeof row === 'object'");
  });
});
