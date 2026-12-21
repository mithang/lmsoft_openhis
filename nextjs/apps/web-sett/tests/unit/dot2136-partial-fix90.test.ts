import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2136 partial-fix90: UserDetailClient web-sett cả hai nhánh
 * (hồ sơ + vai trò) còn `!body?.ok` truthy — ok:'false'/1 qua guard
 * như thành công; data đã qua bffObject (object, không mảng). BFF trả ok boolean;
 * đối chiếu mẫu web-emr/web-cis dot-2135.
 */
describe('dot-2136 web-sett UserDetail ok phải đúng true cả hai nhánh', () => {
  const s = readFileSync(
    join(process.cwd(), 'src/app/nguoi-dung/[account]/UserDetailClient.tsx'),
    'utf8',
  );

  it('không còn guard truthy !body?.ok', () => {
    expect(s).not.toContain('!body?.ok');
  });

  it('hồ sơ + vai trò đều body?.ok !== true, data phải là object', () => {
    expect(s.match(/body\?\.ok !== true/g)).toHaveLength(2);
    expect(s).toContain('const data = bffObject(body?.data);');
  });
});
