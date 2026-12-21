import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2147 partial-fix101 (verify141): fetchYy (YyQueryView) từng
 * `Array.isArray(json.data) ? (json.data as Row[]) : []` — data
 * không phải mảng bị nuốt thành [] giả "rỗng thật", dòng rác
 * null/số/chuỗi/mảng lồng cast trần vào lưới/param chi tiết.
 * Đối chiếu spec BFF: YyQuery kind 'rows' (herp-actions) qua
 * HerpRowsSchema=pagedRows (herp-api dot-2114) nên ok:true luôn
 * kèm data mảng dòng object và [] là rỗng thật; client nay
 * fail-closed khi data không phải mảng + lọc dòng object thật,
 * [] thật giữ nguyên qua filter.
 */
describe('dot-2147 web-herp YyQuery fail-closed, lọc dòng rác', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
  const view = read('src/components/YyQueryView.tsx');

  it('spec BFF: YyQuery rows + HerpRowsSchema lọc dòng object', () => {
    expect(read('src/lib/herp-actions.ts')).toContain("YyQuery: 'rows'");
    const api = read('src/lib/herp-api.ts');
    expect(api).toContain('export const HerpRowsSchema = pagedRows;');
    expect(api).toContain('const pagedRows = z.array(HerpRowSchema);'); // dot-2207 strict thay lọc
  });

  it('fetchYy không còn cast trần / nuốt data lạ thành []', () => {
    expect(view).not.toContain('Array.isArray(json.data) ? (json.data as Row[]) : []');
    expect(view).toContain(
      "if (!Array.isArray(json.data)) throw new Error('Dữ liệu trả về không đúng định dạng');",
    );
    expect(view).toContain(
      '(r): r is Row => !!r && typeof r === \'object\' && !Array.isArray(r)',
    );
  });
});
