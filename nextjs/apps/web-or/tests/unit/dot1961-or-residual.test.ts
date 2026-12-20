import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveSelectDisplay } from '@/lib/or-lookup';

/**
 * dot-1961 OR residual (stacked dot-1957 e438521e0, base V2.2
 * 544f734ca; verify dot-1957 PASS, không fix-forward). Residual
 * race/applied + nhãn raw thật còn lại:
 * - Select danh mục (catalogField/qkdj) lúc chưa tải là ô nhập mã
 *   tay: gõ mã trước rồi danh mục tải xong, giá trị đang giữ không
 *   khớp option nào (mã lạ/khác hoa-thường/đệm khoảng trắng) thì
 *   select hiện trống như chưa chọn trong khi state vẫn gửi mã đó
 *   đi (filter GridPanel/payload ActionForm) — resolveSelectDisplay
 *   hiện đúng giá trị đang giữ, state/payload nguyên văn.
 * - Dashboard + /api/connection-status hiện lỗi thô String(reason)
 *   ('Error: fetch failed', '', 'null'), bản sao sót
 *   friendlyErrorMessage mọi BFF/client khác đã dùng.
 * - Nhãn raw còn sót: nút lọc 'Thuốc tây (yplx=1)'/'Thuốc đông y
 *   (yplx=2)', câu 'chép mã yfCode', nút sắp xếp 'Account:' —
 *   đổi tiếng Việt như nhãn cột/dashboard đã có, value/filter/
 *   sort payload không đổi (e2e dot39 selector cập nhật theo).
 * Rà còn lại: trim/dedupe/query trùng dot-1946/applied dot-1933/
 * race seq GridPanel/ChargeItemSearch/DrugUsageDictionary, Users/
 * Staff đang tải controls unmount, PatientSearch/LoginForm submit
 * disabled khi loading; secret/mật khẩu không trim — không
 * residual chứng minh được khác trong phạm vi này. Không chạm
 * Shell.tsx/HO71/users.ts/or-api.ts/session.ts, Lưu mẫu phí/
 * BedCode, svcOrganizeId fallback, foldText trùng; không probe
 * GetNewFieldUniqueValueDB.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

const OPTIONS = [
  { value: '', label: 'Vui lòng chọn' },
  { value: 'KS01', label: 'Khoa Ngoại' },
  { value: 'KS02', label: 'Khoa Nội' },
];

describe('dot-1961 OR residual — select danh mục race + nhãn/lỗi raw', () => {
  it('mã gõ tay trước khi danh mục tải không bị giấu khi đổi thành select', () => {
    // Khớp chính xác: nguyên văn.
    expect(resolveSelectDisplay(OPTIONS, 'KS01')).toEqual({
      options: OPTIONS,
      displayValue: 'KS01',
    });
    // Khác hoa/thường/đệm khoảng trắng: hiện option danh mục thật,
    // không thêm option trùng (state/payload caller giữ nguyên).
    expect(resolveSelectDisplay(OPTIONS, 'ks01')).toEqual({
      options: OPTIONS,
      displayValue: 'KS01',
    });
    expect(resolveSelectDisplay(OPTIONS, ' KS02 ')).toEqual({
      options: OPTIONS,
      displayValue: 'KS02',
    });
    // Mã lạ: thêm option chưa xác minh mang đúng giá trị đang giữ
    // để người dùng thấy mã sẽ gửi đi và đổi được.
    const unknown = resolveSelectDisplay(OPTIONS, 'XYZ');
    expect(unknown.displayValue).toBe('XYZ');
    expect(unknown.options).toEqual([
      ...OPTIONS,
      { value: 'XYZ', label: 'Mã XYZ (chưa xác minh ý nghĩa)' },
    ]);
    const padded = resolveSelectDisplay(OPTIONS, ' XYZ ');
    expect(padded.displayValue).toBe(' XYZ ');
    expect(padded.options[padded.options.length - 1]).toEqual({
      value: ' XYZ ',
      label: 'Mã XYZ (chưa xác minh ý nghĩa)',
    });
  });

  it('rỗng/toàn khoảng trắng giữ nguyên, option trùng value dedupe mục đầu', () => {
    expect(resolveSelectDisplay(OPTIONS, '')).toEqual({
      options: OPTIONS,
      displayValue: '',
    });
    expect(resolveSelectDisplay(OPTIONS, '   ')).toEqual({
      options: OPTIONS,
      displayValue: '   ',
    });
    // Select không option rỗng (vd mzzybz 0/1/2) giá trị '' nguyên
    // như cũ, không tự thêm option rỗng.
    const noEmpty = [
      { value: '0', label: 'Chung' },
      { value: '1', label: 'Ngoại trú' },
    ];
    expect(resolveSelectDisplay(noEmpty, '')).toEqual({
      options: noEmpty,
      displayValue: '',
    });
    const dup = [...OPTIONS, { value: 'KS01', label: 'Khoa Ngoại (trùng)' }];
    expect(resolveSelectDisplay(dup, 'KS01').options).toEqual(OPTIONS);
  });

  it('needle FieldControl dùng resolveSelectDisplay, payload/state không đổi', () => {
    const parity = read('src/components/OrParity.tsx');
    expect(parity).toContain(
      'const { options, displayValue } = resolveSelectDisplay(f.options ?? [], value);',
    );
    expect(parity).toContain('value={displayValue}');
    expect(parity).toContain('onChange={(e) => onChange(e.target.value)}');
  });

  it('dashboard/connection-status không còn lỗi thô String(reason)', () => {
    const home = read('src/app/page.tsx');
    expect(home).not.toContain('String(orgRes.reason)');
    expect(home).not.toContain('String(patRes.reason)');
    expect(home).not.toContain('String(arrangeRes.reason)');
    expect(home).toContain("friendlyErrorMessage(orgRes.reason, 'Không rõ lỗi')");
    expect(home).toContain("friendlyErrorMessage(patRes.reason, 'Không rõ lỗi')");
    expect(home).toContain("friendlyErrorMessage(arrangeRes.reason, 'Không rõ lỗi')");
    const conn = read('src/app/api/connection-status/route.ts');
    expect(conn).not.toContain('String(r.reason)');
    expect(conn).toContain("friendlyErrorMessage(r.reason, 'Không rõ lỗi')");
  });

  it('nhãn raw yplx/yfCode/Account đổi tiếng Việt, value/filter giữ nguyên', () => {
    const drug = read('src/components/DrugUsageDictionary.tsx');
    expect(drug).not.toContain('Thuốc tây (yplx=1)');
    expect(drug).not.toContain('Thuốc đông y (yplx=2)');
    expect(drug).not.toContain('chép mã yfCode rồi');
    expect(drug).toContain('Thuốc tây');
    expect(drug).toContain('Thuốc đông y');
    expect(drug).toContain('chép mã cách dùng rồi dán');
    // Value lọc yplx 1/2 nguyên như cũ.
    expect(drug).toContain("onClick={() => onYplx('1')}");
    expect(drug).toContain("onClick={() => onYplx('2')}");
    const users = read('src/app/nguoi-dung/UsersClient.tsx');
    expect(users).not.toContain('Account: {order');
    expect(users).toContain('Tài khoản: {order');
    // Sort payload Account nguyên như cũ.
    expect(users).toContain("sort: 'Account'");
    const e2e = read('tests/e2e/dot39-drug-usage.spec.ts');
    expect(e2e).toContain("getByRole('button', { name: 'Thuốc đông y', exact: true })");
  });

  it('mật khẩu/secret không trim không nới', () => {
    const loginForm = read('src/components/LoginForm.tsx');
    expect(loginForm).toContain('body: JSON.stringify({ username: username.trim(), password }),');
    expect(loginForm).not.toContain('password.trim()');
    const env = read('src/lib/env.ts');
    expect(env).toContain('const v = process.env.SVC_NEXTJS_PASSWORD;');
    expect(env).not.toContain('SVC_NEXTJS_PASSWORD?.trim()');
    expect(env).not.toContain('REDIS_PASSWORD?.trim()');
    expect(env).not.toContain('BFF_SESSION_SECRET?.trim()');
  });
});
