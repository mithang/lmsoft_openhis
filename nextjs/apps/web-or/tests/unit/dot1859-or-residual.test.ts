import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createSession, destroySession, getSession } from '@/lib/session';

/**
 * dot-1859 OR residual (stacked dot-1852 e16fd91ea, base V2.2
 * 544f734ca; dot-1852-verify-report chưa có khi mở vòng nên không
 * fix-forward của dot-1852 được ghi nhận).
 * - BẮT BUỘC đóng FAIL verify dot-1845: needle phủ định ngắn trong
 *   dot1845-or-residual.test.ts khớp chính comment giải thích ở
 *   page.tsx nên assertion tự hủy khi chạy vitest -> thu hẹp thành
 *   biểu thức đếm cũ đầy đủ, giữ comment, logic yplx nguyên.
 * - Residual thật thêm: cookie session BFF đệm khoảng trắng tra trần
 *   trong getSession trượt phiên sống (401/redirect oan; middleware
 *   thấy cookie truthy nên không adopt SSO), destroySession đệm
 *   không xóa được phiên phía server khi logout, cookie toàn khoảng
 *   trắng ở middleware chặn adopt/login — bản sao sót trim token SSO
 *   dot-1845. Trim id ở get/destroy + trim truthiness ở middleware;
 *   id giữa chuỗi không đụng, TTL/sliding nguyên.
 * Không chạm users.ts/or-api.ts/baseapi.ts (union merge-tree +
 * svcOrganizeId fallback chờ quyết), Shell/HO71/allowlist/backend,
 * Lưu mẫu phí/BedCode write semantics, foldText trùng để residual,
 * không probe GetNewFieldUniqueValueDB; payload/key/endpoint nguyên.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1859 OR residual', () => {
  it('đóng FAIL verify1845: needle thu hẹp vắng, comment + logic yplx nguyên', () => {
    const page = read('src/app/page.tsx');
    // Comment giải thích dot-1845 giữ nguyên (chứa literal ngắn).
    expect(page).toContain("d.yplx === '2' trần");
    // Biểu thức đếm trần cũ vắng mặt — needle mới không tự hủy.
    expect(page).not.toContain("drugs.filter((d) => d.yplx === '2')");
    expect(page).toContain("filterDrugUsage(drugs, '', '2').length");

    const test1845 = read('tests/unit/dot1845-or-residual.test.ts');
    expect(test1845).toContain(
      'expect(page).not.toContain("drugs.filter((d) => d.yplx === \'2\')")',
    );
    expect(test1845).not.toContain('expect(page).not.toContain("d.yplx === \'2\'")');
  });

  it('getSession trim cookie đệm, id trắng/rỗng là vắng, id giữa chuỗi nguyên', () => {
    const { id } = createSession({ userCode: '000000' } as never);
    expect(getSession(id)?.userCode).toBe('000000');
    expect(getSession(`  ${id}  `)?.userCode).toBe('000000');
    expect(getSession(`\t${id}\n`)?.userCode).toBe('000000');
    expect(getSession('   ')).toBeNull();
    expect(getSession('')).toBeNull();
    expect(getSession(null)).toBeNull();
    expect(getSession(undefined)).toBeNull();
    // Khoảng trắng giữa id không bị đụng -> không khớp phiên khác.
    expect(getSession(`${id.slice(0, 4)} ${id.slice(4)}`)).toBeNull();
    destroySession(id);
  });

  it('destroySession trim cookie đệm: logout xóa thật phiên phía server', () => {
    const { id } = createSession({ userCode: '000000' } as never);
    destroySession(`  ${id} `);
    expect(getSession(id)).toBeNull();
    // Id trắng không xóa nhầm phiên khác.
    const other = createSession({ userCode: '000001' } as never);
    destroySession('   ');
    expect(getSession(other.id)?.userCode).toBe('000001');
    destroySession(other.id);
  });

  it('middleware coi cookie toàn khoảng trắng như vắng (adopt/login không bị chặn)', () => {
    const mw = read('src/middleware.ts');
    expect(mw).toContain('!req.cookies.get(SESSION_COOKIE)?.value?.trim()');
    expect(mw).toContain('req.cookies.get(SSO_COOKIE)?.value?.trim()');
    expect(mw).not.toContain('!req.cookies.get(SESSION_COOKIE)?.value)');
    expect(mw).not.toContain('if (req.cookies.get(SSO_COOKIE)?.value)');

    const session = read('src/lib/session.ts');
    expect(session).toContain('const cleanId = id?.trim();');
    expect(session).not.toContain('store.get(id)');
    expect(session).not.toContain('store.delete(id)');
  });
});
