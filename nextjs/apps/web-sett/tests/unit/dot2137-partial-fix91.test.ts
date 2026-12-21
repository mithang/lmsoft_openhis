import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2137 partial-fix91 (verify131): 2 chỗ ngoài UserDetailClient
 * ở web-sett còn `!body?.ok` truthy — ok:'false'/1 qua guard như thành
 * công. BFF trả ok boolean (usersOk/catalogOk/drug-formulations
 * ok:true, lỗi ok:false; drug-usage data {rows} qua extractCatalogRows)
 * nên guard chặt `body?.ok !== true` như dot-2135/2136. Data mảng đã
 * có !Array.isArray/extractCatalogRows + lọc dòng object ở pageState/
 * objectRows; chỗ thiếu lọc dòng mảng/rác bổ sung cùng đợt.
 */
describe('dot-2137 web-sett ok phải đúng true (2 chỗ)', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
  const files: [string, number][] = [
    ['src/app/nguoi-dung/UsersClient.tsx', 2],
  ];

  it('không còn guard truthy !body?.ok, đủ số body?.ok !== true', () => {
    for (const [rel, n] of files) {
      const s = read(rel);
      expect(s, rel).not.toContain('!body?.ok');
      expect(s.match(/body\?\.ok !== true/g), rel).toHaveLength(n);
    }
  });

  it('dept-collect qua bffObjectRows (object không-mảng)', () => {
    expect(read('src/app/nguoi-dung/UsersClient.tsx')).toContain('collected.push(...bffObjectRows<UserRow>(body.data))');
  });
});
