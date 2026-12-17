import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-263: build Base HOSP đỏ vì `URL.revokeObjectURL;` thiếu `(url)`
// (regex dot-261 chạm code). Khóa cả 2 cổng Base gọi đúng revokeObjectURL(url).
describe('dot-263 revokeObjectURL Base', () => {
  it('cả 2 cổng Base gọi URL.revokeObjectURL(url)', () => {
    for (const app of ['web-base-hosp', 'web-base-web']) {
      const src = readFileSync(
        join(process.cwd(), '..', app, 'src/components/BaseDot160Tools.tsx'),
        'utf8',
      );
      expect(src).toContain('URL.revokeObjectURL(url);');
      expect(src).not.toContain('URL.revokeObjectURL;');
    }
  });
});
