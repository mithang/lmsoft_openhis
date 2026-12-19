import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1317 (W168, theo sett-case-key-scan.md W157, kiểm độc lập):
 * Sett.API AddNewtonsoftJson không đặt ContractResolver -> property của
 * anonymous object bị camelCase, dictionary SQL giữ nguyên case cột.
 * 1) HospiterRes_SubmitCard trả Ok(new { CardId, CardNo, patid })
 *    (ParityService.cs:1535) -> JSON {cardId, cardNo, patid}: cột submit
 *    phải đọc 'cardNo'. Section grid HospiterRes_GetCardNoInfo là
 *    dictionary SQL nên 'CardNo' ở đó vẫn đúng, giữ nguyên.
 * 2) SysRole_SubmitForm nhánh insert trả Ok(new { Id, Code })
 *    (ParityService.cs:2175) -> JSON {id, code}: cột submit đọc 'code'.
 *    Grid SysRole_GetGridJson dictionary giữ 'Name/Code/Description'.
 *    (Nhánh update trả {id, updated}, không có code — cột Mã trống khi
 *    sửa là đúng theo backend hiện tại.)
 * 3) OrderSearch qua OrderService.OrderQuery select * from order_info
 *    (dictionary): cột tiền thật là 'OrderAmt' (insert/đọc trong
 *    OrderService.cs), 'TotalAmount' không tồn tại trong Sett backend.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1317 Sett case keys', () => {
  it('cấp thẻ: cột submit đọc cardNo, grid thẻ giữ CardNo', () => {
    const t = read('src/app/ho-so-benh-nhan/page.tsx');
    expect(t).toContain(
      "columns: [{ key: 'cardNo', label: 'Số thẻ' }, { key: 'patid', label: 'Mã bệnh nhân' }], submitLabel: 'Cấp thẻ'",
    );
    expect(t).toContain("{ key: 'CardNo', label: 'Số thẻ' }, { key: 'CardTypeName'");
  });

  it('thêm vai trò: cột submit đọc code, grid giữ Code, Account dot-1299 còn nguyên', () => {
    const t = read('src/app/vai-tro/page.tsx');
    expect(t).toContain("columns: [{ key: 'code', label: 'Mã' }], submitLabel: 'Thêm vai trò'");
    expect(t).toContain("{ key: 'Name', label: 'Tên vai trò' }, { key: 'Code', label: 'Mã' }");
    expect(t).toContain("{ key: 'Account', label: 'Tài khoản' }");
  });

  it('đơn hàng: cột tiền đọc OrderAmt, cấm TotalAmount', () => {
    const t = read('src/components/OrderSearch.tsx');
    expect(t).toContain("{ key: 'OrderAmt', header: 'Tổng tiền', render: (r) => val(r, 'OrderAmt') }");
    expect(t).toContain("key === 'OrderAmt'");
    expect(t).not.toContain('TotalAmount');
  });
});
