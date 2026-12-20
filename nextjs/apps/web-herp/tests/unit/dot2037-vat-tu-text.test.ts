import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2037 Partial: mô tả trang Danh mục vật tư hư hại đầu câu
 * "Cứu, thêm/sửa/xóa vật tư…" (mất "Tra") — khôi phục "Tra cứu,".
 */
describe('dot-2037 web-herp text vật tư', () => {
  it('mô tả bắt đầu "Tra cứu," không còn "Cứu,"', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/vat-tu/page.tsx'),
      'utf8',
    );
    expect(page).toContain(
      "description: 'Tra cứu, thêm/sửa/xóa vật tư, kiểm tra trùng mã",
    );
    expect(page).not.toContain("description: 'Cứu,");
  });
});
