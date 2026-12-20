import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2031: StockSearch chết 0 importer (trang tồn kho thật
// /kho/ton-kho dùng WarehouseStorage trực tiếp; header cũ còn ghi
// BLOCKED-NO-API sai trạng thái) đã gỡ, tiền lệ dot-2021. BFF
// /api/herp/stock thật + trang tồn kho thật giữ nguyên.
describe('dot-2031 web-herp StockSearch dead prune', () => {
  it('file chết đã gỡ và không còn tham chiếu trong src', () => {
    expect(existsSync(join(process.cwd(), 'src/components/StockSearch.tsx'))).toBe(false);
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
      );
    for (const f of walk(join(process.cwd(), 'src')).filter((f) => /\.tsx?$/.test(f))) {
      const text = readFileSync(f, 'utf-8');
      expect(text, `${f} còn StockSearch`).not.toMatch(/\bStockSearch\b/);
    }
  });

  it('BFF stock + trang tồn kho thật giữ nguyên', () => {
    const route = readFileSync(join(process.cwd(), 'src/app/api/herp/stock/route.ts'), 'utf-8');
    expect(route).toContain("'WarehouseStorage'");
    expect(route).toContain('{ status: 401 }');
    const page = readFileSync(join(process.cwd(), 'src/app/kho/ton-kho/page.tsx'), 'utf-8');
    expect(page).toContain("action: 'WarehouseStorage'");
  });
});
