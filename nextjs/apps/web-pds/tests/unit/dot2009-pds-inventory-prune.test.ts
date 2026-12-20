import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BLOCKED_INTEGRATIONS, findBlocked } from '@/lib/blocked';

// dot-2009: gỡ 503 chết + catalog ma; tồn kho thật ở /ton-kho parity dot-162.
describe('dot-2009 PDS inventory/catalog prune', () => {
  it('DrugSearch + route inventory 503 + BlockedActionForm chết đã gỡ', () => {
    expect(existsSync(join(process.cwd(), 'src/components/DrugSearch.tsx'))).toBe(false);
    expect(existsSync(join(process.cwd(), 'src/app/api/pds/inventory/route.ts'))).toBe(false);
    expect(existsSync(join(process.cwd(), 'src/components/BlockedActionForm.tsx'))).toBe(false);
    const tonKho = readFileSync(join(process.cwd(), 'src/app/ton-kho/page.tsx'), 'utf-8');
    expect(tonKho).toContain('/api/Pharmacy/GetYpKcslAndYpdw');
  });

  it('catalog chỉ còn chặn thật, không entry menu/orgs/users ma', () => {
    expect(BLOCKED_INTEGRATIONS.map((b) => b.id)).toEqual([
      'pds-dispense-out',
      'pds-system',
      'pds-testprint',
    ]);
    for (const id of ['menu', 'orgs', 'departments', 'users', 'user-info']) {
      expect(findBlocked(id)).toBeUndefined();
    }
  });

  it('không String(reason) lọt [object Object], connection-status có FALLBACK_UNLOCK', () => {
    for (const rel of ['src/app/page.tsx', 'src/app/api/connection-status/route.ts']) {
      const src = readFileSync(join(process.cwd(), rel), 'utf-8');
      expect(src).not.toMatch(/String\(\w+\.reason\)/);
      expect(src).toContain('friendlyErrorMessage');
    }
    const cs = readFileSync(join(process.cwd(), 'src/app/api/connection-status/route.ts'), 'utf-8');
    expect(cs).toContain('FALLBACK_UNLOCK');
    expect(cs).not.toContain("blocked?.unlock ?? ''");
  });
});
