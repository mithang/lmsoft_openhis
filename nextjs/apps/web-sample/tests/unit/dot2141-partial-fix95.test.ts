import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2141 partial-fix95: chi tiết trạng thái tích hợp từng
// String(reason) — hiện 'Error: ...' tiếng Anh thô (hoặc
// '[object Object]') ra bảng. Nay friendlyErrorMessage như các
// cổng khác, đủ 4 nguồn probe.
describe('dot-2141 web-sample friendly error detail', () => {
  it('không còn String(reason), đủ 4 friendlyErrorMessage', () => {
    const s = readFileSync(join(process.cwd(), 'src/app/page.tsx'), 'utf-8');
    expect(s).not.toContain('String(orgRes.reason)');
    expect(s).not.toContain('.reason)');
    expect(s.match(/friendlyErrorMessage\((?:org|dept|user|menu)Res\.reason,/g)).toHaveLength(4);
  });
});
