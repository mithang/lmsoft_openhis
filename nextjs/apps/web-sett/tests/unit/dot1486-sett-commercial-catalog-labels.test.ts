import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1486 (xếp chồng dot-1481) Sett — nhãn form danh mục 'Thêm bảo
 * hiểm thương mại' đúng gốc CommercialInsurance/Form.cshtml, label-only:
 * Name 'Tên công ty' (98, required 100), EnglishName 'Tiếng Anh' (102,
 * required 104), bxbl 'Tỷ lệ thanh toán' (108, required 110), thứ tự
 * gốc Name -> EnglishName -> bxbl. bxCode không có trong form gốc
 * nhưng backend SybxSubmit bắt buộc bxCode/Name nên vẫn hiện nhập tay
 * đầu form, nhãn 'Mã' đúng cột Index.cshtml:60 — không ẩn field bắt
 * buộc của payload. Nhãn cũ 'Tên'/'Tên tiếng Anh'/'Tỷ lệ' biến mất
 * khỏi form thêm (cột danh mục section trên ngoài scope dot này);
 * name/thứ tự field, required/type/step, cột kết quả, submitLabel/
 * confirm, keyword + xóa theo Id giữ nguyên — không đổi payload/ghi
 * tiền/BHYT/backend. Residual: remark 'Ghi chú' (112), selector
 * sfxmList 'có thể báo Khoản mục' (118-119, payload kbxm), zt 'Hiệu
 * lực' (120-123), CreatorCode/CreateTime readonly (127-133) chưa có
 * field ở Next — không thêm field bịa ở dot label-only.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');

function sectionOf(page: string, action: string): string {
  const start = page.indexOf(`action: '${action}'`);
  const next = page.indexOf('{ title:', start + 10);
  return page.slice(start, next === -1 ? undefined : next);
}

describe('dot-1486 Sett nhãn form danh mục bảo hiểm thương mại đúng gốc Form.cshtml', () => {
  it('gốc: Name/EnglishName/bxbl đúng nhãn+required+thứ tự, bxCode không ở form, residual field gốc', () => {
    const form = readRepo(
      'Newtouch.Sett.Web/Areas/InsuranceManage/Views/CommercialInsurance/Form.cshtml',
    );
    const tokens = [
      '<span class="required">*</span>Tên công ty:</th>',
      'id="Name" required',
      '<span class="required">*</span>Tiếng Anh:</th>',
      'id="EnglishName" required',
      '<span class="required">*</span>Tỷ lệ thanh toán:</th>',
      'id="bxbl" required',
      // Residual ngoài scope label-only, khóa để không bịa field:
      'Ghi chú:</th>',
      'id="remark"',
      'có thể báo Khoản mục:</td>',
      'id="sfxmList"',
      'Hiệu lực</th>',
      'id="zt" type="checkbox" checked="checked"',
      'id="CreatorCode"',
      'id="CreateTime"',
    ];
    const order = tokens.map((s) => form.indexOf(s));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // Selector sfxmList gửi payload kbxm (script đầu file, ngoài thứ tự bảng form).
    expect(form).toContain('data["kbxm"] = initIdSelected');
    // bxCode không xuất hiện trong form gốc (chỉ cột Index 'Mã').
    expect(form).not.toContain('bxCode');
    const index = readRepo(
      'Newtouch.Sett.Web/Areas/InsuranceManage/Views/CommercialInsurance/Index.cshtml',
    );
    expect(index).toContain("{ label: 'Mã', name: 'bxCode'");
  });

  it('FE: nhãn form đúng gốc, nhãn cũ mất khỏi form, payload/thứ tự/required nguyên', () => {
    const page = read('src/app/bao-hiem/page.tsx');
    const submit = sectionOf(page, 'CommercialInsurance_SubmitForm');
    const expected = [
      "{ name: 'bxCode', label: 'Mã' , required: true}",
      "{ name: 'Name', label: 'Tên công ty' , required: true}",
      "{ name: 'EnglishName', label: 'Tiếng Anh' , required: true}",
      "{ name: 'bxbl', label: 'Tỷ lệ thanh toán', type: 'number', step: 'any' , required: true}",
      "columns: [{ key: 'bxCode', label: 'Mã' }]",
      "submitLabel: 'Thêm', confirm: 'Thêm bảo hiểm thương mại?'",
    ];
    const order = expected.map((s) => submit.indexOf(s));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    for (const old of [
      "label: 'Tên' ,",
      "label: 'Tên tiếng Anh'",
      "label: 'Tỷ lệ',",
    ]) {
      expect(submit).not.toContain(old);
    }
    const fields = submit.slice(submit.indexOf('fields:'), submit.indexOf('columns:'));
    // dot-1547 fix-forward: remark 'Ghi chú' tùy chọn đã thêm đúng gốc
    // Form:112 + backend SybxSubmit đọc remark (xem test dot1547).
    expect([...fields.matchAll(/name: '(\w+)'/g)].map((m) => m[1])).toEqual([
      'bxCode', 'Name', 'EnglishName', 'bxbl', 'remark',
    ]);
    // Không thêm field residual/bịa còn lại (backend không ghi kbxm/zt).
    for (const name of ['sfxmList', 'kbxm', 'zt', 'CreatorCode', 'CreateTime']) {
      expect(submit).not.toContain(`name: '${name}'`);
    }
    // Danh sách danh mục giữ nguyên keyword + xóa theo Id.
    const list = sectionOf(page, 'CommercialInsurance_GetListJson');
    expect(list).toContain("{ name: 'keyword', label: 'Từ khóa (mã/tên)'}");
    expect(list).toContain(
      "rowAction: { label: 'Xóa', action: 'CommercialInsurance_DeleteForm', paramKey: 'Id', rowKey: 'Id'",
    );
  });
});
