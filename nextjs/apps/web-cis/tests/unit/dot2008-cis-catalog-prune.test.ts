import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BLOCKED_INTEGRATIONS, findBlocked } from '@/lib/blocked';

// dot-2008: catalog CIS chỉ còn HARD-BAN thật; entry đã nối dữ liệu thật
// (menu/orgs/users + cis-* workspace) không còn thổi phồng số chặn.
describe('dot-2008 CIS catalog prune', () => {
  it('chỉ còn cis-default + cis-unique HARD-BAN', () => {
    expect(BLOCKED_INTEGRATIONS.map((b) => b.id)).toEqual(['cis-default', 'cis-unique']);
    expect(BLOCKED_INTEGRATIONS.every((b) => b.kind === 'HARD-BAN')).toBe(true);
    for (const id of ['menu', 'orgs', 'departments', 'users', 'user-info', 'cis-register', 'cis-queue', 'cis-api']) {
      expect(findBlocked(id)).toBeUndefined();
    }
  });

  it('connection-status probe lỗi dùng FALLBACK_UNLOCK, không unlock rỗng', () => {
    const src = readFileSync(join(process.cwd(), 'src/app/api/connection-status/route.ts'), 'utf-8');
    expect(src).toContain('FALLBACK_UNLOCK');
    expect(src).not.toContain("blocked?.unlock ?? ''");
  });
});
