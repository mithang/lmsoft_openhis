import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('dot-273 tìm kiếm/phân trang', () => {
  it('tồn kho PDS placeholder đúng gốc: chỉ tìm theo tên thuốc', () => {
    const src = readFileSync(join(process.cwd(), 'src/app/ton-kho/page.tsx'), 'utf8');
    expect(src).toContain("searchPlaceholder: 'Tên thuốc'");
    expect(src).not.toContain("searchPlaceholder: 'Mã/tên thuốc'");
  });

  it('danh mục phí sắp xếp ổn định: CreateTime + mã + id', () => {
    const src = readFileSync(
      join(
        process.cwd(),
        '..',
        '..',
        '..',
        'Newtouch.HIS.Center/NewtouchHIS.Base.DomainService/BaseData/ChargeItemService.cs',
      ),
      'utf8',
    );
    const hits = src.match(/new \{ a\.CreateTime, a\.sfxmCode, a\.sfxmId \}/g) ?? [];
    expect(hits.length).toBe(2);
    expect(src).not.toContain('new { a.CreateTime }, OrderByType.Desc');
  });
});
