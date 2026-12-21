import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2136 partial-fix90: UserDetailClient web-base-hosp cả hai nhánh
 * (hồ sơ + vai trò) còn `!body?.ok` truthy — ok:'false'/1 qua guard
 * như thành công; data vô hướng/mảng không setRow hồ sơ toàn '—'. BFF trả ok boolean;
 * đối chiếu mẫu web-emr/web-cis dot-2135.
 */
describe('dot-2136 web-base-hosp UserDetail ok phải đúng true cả hai nhánh', () => {
  const s = readFileSync(
    join(process.cwd(), 'src/app/to-chuc/nguoi-dung/[account]/UserDetailClient.tsx'),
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
