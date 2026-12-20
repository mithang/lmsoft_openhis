import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { normalizeRole, normalizeSysLog } from '@/lib/sso-admin';

describe('dot-2056 partial-fix18 (web-mrqc)', () => {
  it('normalizeSysLog/Role: rác không thành [object Object]/true/Infinity', () => {
    const log = normalizeSysLog({ id: { x: 1 }, account: ['000000'], date: true, description: Number.POSITIVE_INFINITY });
    expect(log.id).toBe('');
    expect(log.account).toBeNull();
    expect(log.date).toBeNull();
    expect(log.description).toBeNull();
    const ok = normalizeSysLog({ id: 7, account: ' 000000 ', date: '2026-12-20' });
    expect(ok.id).toBe('7');
    expect(ok.account).toBe(' 000000 ');
    const role = normalizeRole({ id: ['r1'], name: true, px: Number.POSITIVE_INFINITY, zt: ' 1 ' });
    expect(role.id).toBe('');
    expect(role.name).toBe('');
    expect(role.px).toBeNull();
    expect(role.zt).toBe(' 1 ');
  });
  it('ManageBrowse rawFmt/indent chỉ scalar thật (needle)', () => {
    const src = readFileSync('src/components/ManageBrowse.tsx', 'utf8');
    expect(src).toContain('dot-2056: rawFmt là nền rowKey');
    expect(src).toContain('rawFmt(row[cell.indentIfNotRoot])');
    expect(src).not.toContain("String(row[cell.indentIfNotRoot] ?? '')");
  });
});
