import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2135 partial-fix89 (residual verify128, test dot-1775 đỏ ở HEAD):
 * nhánh vai trò UserDetailClient còn `!body?.ok` truthy — ok:'false'/1
 * qua guard như thành công. BFF /api/sso-admin trả ok boolean
 * (ok:true/false), nhánh hồ sơ đã `body?.ok !== true` từ trước;
 * nay cả hai nhánh guard chặt.
 */
describe('dot-2135 CIS UserDetail ok phải đúng true cả hai nhánh', () => {
  const s = readFileSync(
    join(process.cwd(), 'src/app/nguoi-dung/[account]/UserDetailClient.tsx'),
    'utf8',
  );

  it('không còn guard truthy !body?.ok', () => {
    expect(s).not.toContain('!body?.ok');
  });

  it('hồ sơ + vai trò đều body?.ok !== true', () => {
    expect(s.match(/body\?\.ok !== true/g)).toHaveLength(2);
    expect(s).toContain(
      'if (!r.ok || body?.ok !== true) throw new Error(errorText(`Không tải được vai trò (HTTP ${r.status})`, body?.error));',
    );
  });
});
