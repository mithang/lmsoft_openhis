import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1299 (W93, tiếp nối W90/dot-1294): cột Tài khoản section
 * "Người dùng hệ thống" (vai-tro) trống.
 * Backend ParityService.UserTree158 (action User_GetSysUserSelectorTree)
 * select u.Id,u.Account,u.LanguageType,u.px,u.CreateTime,s.gh,
 * s.Name staffName,s.DepartmentCode qua Q() ->
 * List<Dictionary<string,object>>, SettDb.Read lấy key = r.GetName(i)
 * nguyên văn; Sett.API AddNewtonsoftJson chỉ thêm converter ngày, không
 * camelCase dictionary key. Nên JSON giữ key 'Account' — cột phải đọc
 * 'Account', không phải 'mã tài khoản' (key không tồn tại, luôn trống).
 * SettParityPanel đọc row[key] đúng case; formatCellValue với key
 * 'Account' trả chuỗi nguyên văn nhờ dot-1300 thêm 'account' vào
 * CODE_KEY_RE (kiểm tra trước money/qty) — nếu không, QTY_KEY_RE khớp
 * chuỗi con 'count' trong 'account' và '000000' hiện thành '0'.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1299 Vai trò / Người dùng hệ thống cột Tài khoản', () => {
  it('cột Tài khoản đọc key Account của API, cấm key mã tài khoản', () => {
    const t = read('src/app/vai-tro/page.tsx');
    expect(t).toContain("{ key: 'Account', label: 'Tài khoản' }");
    expect(t).not.toContain("{ key: 'mã tài khoản', label: 'Tài khoản' }");
  });

  it('các cột còn lại khớp nguyên văn cột/alias select của UserTree158', () => {
    const t = read('src/app/vai-tro/page.tsx');
    expect(t).toContain(
      "columns: [{ key: 'Account', label: 'Tài khoản' }, { key: 'staffName', label: 'Họ tên' }, { key: 'DepartmentCode', label: 'Khoa' }]",
    );
  });
});
