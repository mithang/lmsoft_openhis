import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1294 (W90, tiếp nối W78): cột Tài khoản section Nhật ký trống.
 * Backend ParityService.SysLogList select Id,Date,Account,NickName,Type,
 * ModuleName,Result,Description,CreateTime from Sys_Log qua Q() ->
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

describe('dot-1294 Nhật ký hệ thống cột Tài khoản', () => {
  it('cột Tài khoản đọc key Account của API, cấm key mã tài khoản', () => {
    const t = read('src/app/bao-mat/page.tsx');
    expect(t).toContain("{ key: 'Account', label: 'Tài khoản' }");
    expect(t).not.toContain("{ key: 'mã tài khoản', label: 'Tài khoản' }");
  });

  it('các cột còn lại khớp nguyên văn cột select của SysLogList', () => {
    const t = read('src/app/bao-mat/page.tsx');
    expect(t).toContain(
      "columns: [{ key: 'Date', label: 'Thời gian' }, { key: 'Account', label: 'Tài khoản' }, { key: 'NickName', label: 'Tên' }, { key: 'Type', label: 'Loại' }, { key: 'ModuleName', label: 'Mô-đun' }, { key: 'Result', label: 'Kết quả' }, { key: 'Description', label: 'Mô tả' }]",
    );
  });
});
