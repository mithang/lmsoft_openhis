import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2034: lib cầu nối dot-136 (lien-ket-phi) chết 0 importer — trang
// /danh-muc/lien-ket-phi đã parity thật dot-153 (MrFeeRel GetPagintionList/
// GetFeeSel), hằng số cầu nối + test duy nhất của nó đã gỡ. Text hư hại
// "Sách" (mất "Danh") ở 6 trang sửa lại "Danh sách".
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2034 web-mrms partial fix4', () => {
  it('lib cầu nối chết đã gỡ, trang liên kết phí parity thật giữ nguyên', () => {
    expect(existsSync(join(process.cwd(), 'src/lib/lien-ket-phi.ts'))).toBe(false);
    const page = read('src/app/danh-muc/lien-ket-phi/page.tsx');
    expect(page).toContain('/api/MrFeeRel/GetPagintionList');
    expect(page).not.toContain('lien-ket-phi');
  });

  it('text "Sách" hư hại đã sửa thành "Danh sách" ở 6 trang', () => {
    const files = [
      'src/app/cai-dat/page.tsx',
      'src/app/he-thong/tham-so/page.tsx',
      'src/app/nhan-ho-so/page.tsx',
      'src/app/trang-dau-benh-an/chan-doan/page.tsx',
      'src/app/trang-dau-benh-an/phau-thuat/page.tsx',
      'src/app/trang-dau-benh-an/tra-cuu-xuat-vien/page.tsx',
    ];
    for (const f of files) {
      const text = read(f);
      expect(text, f).toContain('Danh sách');
      expect(text, f).not.toMatch(/["'>]Sách /);
    }
  });
});
