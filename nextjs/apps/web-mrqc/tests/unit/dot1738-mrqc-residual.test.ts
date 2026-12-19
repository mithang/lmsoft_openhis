import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hasUnexpectedBody } from '@/lib/request-body';

/**
 * dot-1738 MRQC residual (stacked dot-1729; chưa có
 * dot-1729-verify-report lúc mở vòng, verify dot-1723 PASS tĩnh
 * không fix-forward): mặt còn lại dot-1729 ghi rõ trong
 * lib/request-body — logout POST và DELETE hang-muc đọc body bằng
 * req.text().catch(() => '') nên body đọc lỗi bị coi như rỗng
 * (fail-open): logout vẫn hủy phiên thật, DELETE vẫn xóa thật hạng
 * mục ở ?id=, dù body kèm theo ({dryRun:true}/{id:<khác>}) không
 * đọc được. Nay cả hai dùng chung hasUnexpectedBody dot-1729 —
 * body không rỗng hoặc lỗi đọc đều 400 trước destroySession/
 * deleteQcItem, thứ tự cũ giữ nguyên (logout: query/body 400 trước
 * Content-Type 415 dot-1723; DELETE: 401 phiên + query guard trước
 * 400). Client thật LogoutButton POST không body + header JSON,
 * HangMucClient DELETE ?id= không body nên request sạch qua nguyên
 * vẹn. Không đụng health/sso-adopt/drug-usage, Sfzh/HealthCardNo,
 * ManageBrowse wording, yzlx default, Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

describe('dot-1738: logout/DELETE body đọc lỗi fail-closed', () => {
  it('logout: hasUnexpectedBody sau query guard, trước 415 + destroySession, không còn catch rỗng', () => {
    const logout = read('app/api/auth/logout/route.ts');
    expect(logout).toContain("import { hasUnexpectedBody } from '@/lib/request-body';");
    expect(logout.split('await hasUnexpectedBody(req)').length - 1).toBe(1);
    expect(logout).not.toContain("req.text().catch(() => '')");
    expect(logout).not.toContain('body.length > 0');
    expect(logout.indexOf('hasInvalidQueryParams(req.nextUrl.searchParams, [])')).toBeLessThan(
      logout.indexOf('await hasUnexpectedBody(req)'),
    );
    expect(logout.indexOf('await hasUnexpectedBody(req)')).toBeLessThan(
      logout.indexOf('if (!hasJsonContentType(req))'),
    );
    expect(logout.indexOf('await hasUnexpectedBody(req)')).toBeLessThan(
      logout.indexOf('destroySession('),
    );
    expect(logout.slice(logout.indexOf('await hasUnexpectedBody(req)'))).toContain(
      '{ status: 400 }',
    );
  });

  it('DELETE hang-muc: guard trong DELETE sau 401/query, trước deleteQcItem, không còn catch rỗng', () => {
    const route = read('app/api/qc/hang-muc/route.ts');
    const del = route.slice(route.indexOf('export async function DELETE'));
    expect(del.split('if (await hasUnexpectedBody(req))').length - 1).toBe(1);
    expect(del).not.toContain("req.text().catch(() => '')");
    expect(del).not.toContain('body.length > 0');
    expect(del.indexOf('{ status: 401 }')).toBeLessThan(
      del.indexOf('if (await hasUnexpectedBody(req))'),
    );
    expect(del.indexOf("hasInvalidQueryParams(sp, ['id'])")).toBeLessThan(
      del.indexOf('if (await hasUnexpectedBody(req))'),
    );
    expect(del.indexOf('if (await hasUnexpectedBody(req))')).toBeLessThan(
      del.indexOf('deleteQcItem('),
    );
    expect(
      del.slice(del.indexOf('if (await hasUnexpectedBody(req))'), del.indexOf('deleteQcItem(')),
    ).toContain('{ status: 400 }');
    // Toàn file: GET dot-1729 + DELETE dot-1738 = đúng 2 guard.
    expect(route.split('if (await hasUnexpectedBody(req))').length - 1).toBe(2);
  });

  it('không route API nào còn req.text catch rỗng; health/sso-adopt/drug-usage không bị kéo vào', () => {
    for (const p of [
      'app/api/health/route.ts',
      'app/api/auth/sso-adopt/route.ts',
      'app/api/drug-usage/route.ts',
    ]) {
      expect(read(p), p).not.toContain('hasUnexpectedBody');
    }
  });

  it('client thật không body nên không bị chặn', () => {
    const button = read('components/LogoutButton.tsx');
    expect(button).toContain("headers: { 'Content-Type': 'application/json' }");
    expect(button).not.toContain('body:');
    expect(read('components/HangMucClient.tsx')).toContain(
      "fetch(`/api/qc/hang-muc?id=${encodeURIComponent(String(id))}`, { method: 'DELETE' })",
    );
  });

  it('hành vi helper thật: rỗng qua, body lạ/lỗi đọc chặn (logout + DELETE)', async () => {
    const req = (body: string) => ({ text: async () => body });
    await expect(hasUnexpectedBody(req(''))).resolves.toBe(false);
    await expect(hasUnexpectedBody(req('{"dryRun":true}'))).resolves.toBe(true);
    await expect(hasUnexpectedBody(req('{"id":100}'))).resolves.toBe(true);
    await expect(hasUnexpectedBody(req(' '))).resolves.toBe(true);
    await expect(
      hasUnexpectedBody({
        text: async () => {
          throw new Error('body hỏng');
        },
      }),
    ).resolves.toBe(true);
  });
});
