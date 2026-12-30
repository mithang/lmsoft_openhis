import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { findBlocked } from '@/lib/blocked';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

/**
 * dot-1999 — gỡ BFF `GET /api/clients-data` 503 BLOCKED-NO-API chết
 * (base V2.2 a718059fa): grep caller UI trong src = 0 (chỉ còn route tự
 * thân + entry lib/blocked + test/docs), không có endpoint BaseAPI tương
 * đương cho ClientsData/GetClientsDataJson nên nối lại sẽ phải bịa shape
 * hoặc trùng sys-items/co-so. Action .NET vẫn BLOCKED-NO-API (residual,
 * ROUTE-INVENTORY #13) — gỡ route giả không tính là chuyển đổi xong.
 */
describe('dot-1999 gỡ clients-data 503 chết Base Web', () => {
  it('route clients-data không còn tồn tại', () => {
    expect(existsSync(join(root, 'src/app/api/clients-data/route.ts'))).toBe(false);
    expect(existsSync(join(root, 'src/app/api/clients-data'))).toBe(false);
  });

  it('không còn caller route clients-data chết trong src (chỉ data-testid panel thật)', () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const full = join(dir, e.name);
        if (e.isDirectory()) return walk(full);
        return /\.(ts|tsx)$/.test(e.name) ? [full] : [];
      });
    const hits = walk(join(root, 'src'))
      .filter((f) => readFileSync(f, 'utf8').includes('clients-data'))
      .map((f) => relative(root, f).split(sep).join('/'));
    // dot-3417: dot-3355 nối ClientsData thật qua /api/base; chuỗi
    // clients-data duy nhất còn lại là data-testid của panel, không
    // phải caller tới route 503 đã gỡ.
    expect(hits).toEqual(['src/components/ClientsDataPanel.tsx']);
    const panel = readFileSync(join(root, 'src/components/ClientsDataPanel.tsx'), 'utf8');
    expect(panel).toContain('data-testid="clients-data-panel"');
    expect(panel).not.toContain('/api/clients-data');
    expect(panel).toContain('/api/base?action=ClientsData_GetClientsDataJson');
  });

  it('lib/blocked không còn entry clients-data', () => {
    expect(findBlocked('clients-data')).toBeUndefined();
  });

  it('e2e không còn kỳ vọng 503 cho clients-data/applications', () => {
    const e2e = readFileSync(join(root, 'tests/e2e/base-web.spec.ts'), 'utf8');
    expect(e2e).not.toContain("fetch('/api/clients-data')");
    expect(e2e).not.toContain('clients-data, /api/applications trả 503');
    expect(e2e).toContain("fetch('/api/applications')");
  });
});
