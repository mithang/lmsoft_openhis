import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2135 partial-fix89 residual disjoint ngoài web-cis: UserDetailClient
 * EMR cả hai nhánh (hồ sơ + vai trò) còn `!body?.ok` truthy —
 * ok:'false'/1 qua guard như thành công, data vô hướng/mảng setRow
 * hồ sơ toàn '—'. BFF /api/nguoi-dung/[account] + /api/sso-admin đều
 * trả ok boolean; đối chiếu mẫu web-cis (dot-1662/2135).
 */
describe('dot-2135 EMR UserDetail ok phải đúng true cả hai nhánh', () => {
  const s = readFileSync(
    join(process.cwd(), 'src/app/nguoi-dung/[account]/UserDetailClient.tsx'),
    'utf8',
  );

  it('không còn guard truthy !body?.ok', () => {
    expect(s).not.toContain('!body?.ok');
  });

  it('hồ sơ + vai trò đều body?.ok !== true, data phải là object', () => {
    expect(s.match(/body\?\.ok !== true/g)).toHaveLength(2);
    expect(s).toContain("typeof body.data !== 'object'");
    expect(s).toContain('Array.isArray(body.data)');
  });
});
