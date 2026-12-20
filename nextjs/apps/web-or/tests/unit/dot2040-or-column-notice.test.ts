import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2040: LookupPanel cột tự động slice(0, 8) cắt cột im lặng, không
// panel chi tiết — phải ghi rõ 8 cột đầu / tổng số cột (cột tường minh
// không bị cắt nên không hiện ghi chú).
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2040 web-or column truncation notice', () => {
  it('ghi chú khi cột tự động vượt 8', () => {
    const s = read('src/components/OrParity.tsx');
    expect(s).toContain('const autoKeys = Array.isArray(result)');
    expect(s).toContain('columns ?? autoKeys.slice(0, 8)');
    expect(s).toContain('!columns && autoKeys.length > 8');
    expect(s).toContain('Hiển thị 8 cột đầu trên tổng {autoKeys.length} cột dữ liệu gốc.');
  });
});
