import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1867 OR residual (stacked dot-1859 b93504bb1, base V2.2
 * 544f734ca; dot-1859-verify-report chưa có khi mở vòng nên không
 * fix-forward nào được ghi nhận).
 * - Token SSO đệm khoảng trắng chuyển tiếp trần sang callParity ở
 *   dashboard + BFF parity + BFF patients -> cookie OR_... phía .NET
 *   tra trượt phiên, CreatorCode không resolve đúng user thật; token
 *   toàn khoảng trắng truthy còn gửi cookie rác. Bản sao sót trim
 *   validateSsoToken dot-1845 (chỉ đường adopt mới trim). Trim tại
 *   3 điểm chuyển tiếp, trắng = vắng (undefined, không gửi cookie).
 * - Login BFF nhận username nguyên văn: LoginForm đã trim dot-1852
 *   nhưng gọi API trực tiếp với tên đệm qua min(1) rồi CheckPwd trần
 *   hỏng oan, tên toàn khoảng trắng gọi upstream vô ích. Trim ở BFF,
 *   trắng = thiếu (400 như cũ); mật khẩu giữ nguyên văn tuyệt đối.
 * Không chạm users.ts/or-api.ts/baseapi.ts (union merge-tree +
 * svcOrganizeId fallback chờ quyết), Shell/HO71/allowlist/backend,
 * Lưu mẫu phí/BedCode write semantics, foldText trùng để residual,
 * không probe GetNewFieldUniqueValueDB; payload/key/endpoint nguyên.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1867 OR residual', () => {
  it('token SSO trim tại cả 3 điểm chuyển tiếp callParity, trắng = vắng', () => {
    const page = read('src/app/page.tsx');
    expect(page).toContain(
      'const ssoToken = (await cookies()).get(SSO_COOKIE)?.value?.trim() || undefined;',
    );
    expect(page).not.toContain(
      'const ssoToken = (await cookies()).get(SSO_COOKIE)?.value;',
    );

    for (const route of [
      'src/app/api/or/parity/route.ts',
      'src/app/api/or/patients/route.ts',
    ]) {
      const src = read(route);
      expect(src).toContain(
        'req.cookies.get(SSO_COOKIE)?.value?.trim() || undefined,',
      );
      expect(src).not.toContain('      req.cookies.get(SSO_COOKIE)?.value,');
    }

    // Mô phỏng biểu thức trim: đệm -> token sạch, trắng/rỗng -> vắng.
    const pick = (v: string | undefined) => v?.trim() || undefined;
    expect(pick('  abc-guid  ')).toBe('abc-guid');
    expect(pick('\tabc-guid\n')).toBe('abc-guid');
    expect(pick('   ')).toBeUndefined();
    expect(pick('')).toBeUndefined();
    expect(pick(undefined)).toBeUndefined();
    // Khoảng trắng giữa token không bị đụng.
    expect(pick('ab cd')).toBe('ab cd');
  });

  it('login BFF trim username, trắng = 400, mật khẩu nguyên văn', () => {
    const login = read('src/app/api/auth/login/route.ts');
    expect(login).toContain('const username = parsed.data.username.trim();');
    expect(login).toContain('if (!username) {');
    expect(login).toContain('checkPwd(username, parsed.data.password)');
    expect(login).not.toContain('checkPwd(parsed.data.username');
    expect(login).not.toContain('parsed.data.password.trim');
    // Schema + thông điệp 400 cũ nguyên.
    expect(login).toContain(
      'const BodySchema = z.object({ username: z.string().min(1), password: z.string().min(1) });',
    );
    expect(login).toContain("'Tên đăng nhập và mật khẩu là bắt buộc'");

    // Mô phỏng: tên đệm -> sạch, tên trắng -> rỗng (chặn 400).
    expect('  000000 '.trim()).toBe('000000');
    expect('   '.trim()).toBe('');
  });
});
