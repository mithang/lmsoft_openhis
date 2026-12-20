import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1335 — placeholder hỏng 'bản gốc' ở HangMucClient (raw-headers-scan mục 2.2):
 * ô nhập mã loại mẫu trực tiếp (blmbId) phải gợi đúng nghĩa 'Mã loại mẫu'.
 */
describe('dot-1335 placeholder mã loại mẫu HangMucClient', () => {
  const src = readFileSync(join(process.cwd(), 'src/components/HangMucClient.tsx'), 'utf8');

  it('không còn placeholder bản gốc', () => {
    expect(src).not.toContain('placeholder="bản gốc"');
  });

  it('input blmbId (nhãn nhập mã loại mẫu trực tiếp) placeholder Mã loại mẫu', () => {
    expect(src).toMatch(
      /Hoặc nhập mã loại mẫu trực tiếp\s*<input value=\{blmbId\} onChange=\{\(e\) => setBlmbId\(e\.target\.value\)\} placeholder="Mã loại mẫu bệnh án"/,
    );
  });
});
