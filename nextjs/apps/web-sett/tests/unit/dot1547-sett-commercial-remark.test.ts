import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SETT_PARITY_ACTIONS, sanitizeParityParams } from '@/lib/sett-parity';

/**
 * dot-1547 (xếp chồng dot-1545) Sett residual bảo hiểm thương mại —
 * chỉ phần chắc chắn gốc + schema backend, không bịa:
 * - Cột danh mục đúng CommercialInsurance/Index.cshtml:60-65:
 *   bxCode 'Mã', Name 'Tên công ty', EnglishName 'Tiếng Anh',
 *   bxbl 'Tỷ lệ thanh toán', remark 'Ghi chú'. Trước đây nhãn lệch
 *   ('Tên'/'Tên tiếng Anh'/'Tỷ lệ', residual dot-1486) và thiếu cột
 *   remark dù backend SybxList đã select remark.
 * - Field remark 'Ghi chú' tùy chọn đúng Form.cshtml:112 (không
 *   required), sau bxbl như thứ tự gốc; backend SybxSubmit đã đọc
 *   remark tùy chọn (insert mặc định rỗng), cả hai action đã trong
 *   allowlist sẵn — không mở allowlist mới. Để trống thì sanitize
 *   BFF bỏ chuỗi rỗng nên payload cũ giữ nguyên.
 * - KHÔNG thêm cột kbxmmc 'có thể báo Khoản mục' (Index:64) hay
 *   selector sfxmList/kbxm (Form:57/118-119): SybxList không select
 *   kbxmmc và SybxSubmit không đọc/ghi kbxm — schema/selector ghi
 *   không chắc chắn, thêm là bịa cột luôn rỗng/nút giả. zt checkbox
 *   (backend ghi cứng zt='1') + CreatorCode/CreateTime readonly
 *   (backend tự ghi) cũng không thêm field.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');

function sectionOf(page: string, action: string): string {
  const start = page.indexOf(`action: '${action}'`);
  const next = page.indexOf('{ title:', start + 10);
  return page.slice(start, next === -1 ? undefined : next);
}

describe('dot-1547 Sett bảo hiểm thương mại remark + nhãn cột đúng gốc', () => {
  it('gốc + backend: Index/Form có remark, SybxList select + SybxSubmit đọc remark, không kbxm', () => {
    const index = readRepo(
      'Newtouch.Sett.Web/Areas/InsuranceManage/Views/CommercialInsurance/Index.cshtml',
    );
    const cols = [
      "{ label: 'Mã', name: 'bxCode'",
      "{ label: 'Tên công ty', name: 'Name'",
      "{ label: 'Tiếng Anh', name: 'EnglishName'",
      "{ label: 'Tỷ lệ thanh toán', name: 'bxbl'",
      "{ label: 'Ghi chú', name: 'remark'",
    ];
    const order = cols.map((s) => index.indexOf(s));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    const form = readRepo(
      'Newtouch.Sett.Web/Areas/InsuranceManage/Views/CommercialInsurance/Form.cshtml',
    );
    expect(form).toContain('Ghi chú:</th>');
    expect(form).toContain('id="remark" />');
    expect(form).not.toContain('id="remark" required');
    const cs = readRepo('Newtouch.HIS.Sett/Newtouch.Sett.API/Services/ParityService.cs');
    expect(cs).toContain(
      'select top 100 Id,bxCode,Name,EnglishName,bxbl,remark,CreatorCode,CreateTime,zt',
    );
    expect(cs).toContain('S(para, "remark")');
    // Selector/cột kbxm gốc không có backend ghi/select — không bịa.
    expect(cs).not.toContain('kbxm');
    expect(SETT_PARITY_ACTIONS).toContain('CommercialInsurance_GetListJson');
    expect(SETT_PARITY_ACTIONS).toContain('CommercialInsurance_SubmitForm');
  });

  it('FE danh mục: cột đúng gốc + remark, nhãn cũ mất, không cột kbxmmc bịa', () => {
    const page = read('src/app/bao-hiem/page.tsx');
    const list = sectionOf(page, 'CommercialInsurance_GetListJson');
    expect(list).toContain(
      "columns: [{ key: 'bxCode', label: 'Mã' }, { key: 'Name', label: 'Tên công ty' }, { key: 'EnglishName', label: 'Tiếng Anh' }, { key: 'bxbl', label: 'Tỷ lệ thanh toán' }, { key: 'remark', label: 'Ghi chú' }]",
    );
    expect(list).not.toContain("key: 'kbxmmc'");
    expect(list).not.toContain("label: 'Tên tiếng Anh'");
    expect(list).toContain(
      "rowAction: { label: 'Xóa', action: 'CommercialInsurance_DeleteForm', paramKey: 'Id', rowKey: 'Id'",
    );
  });

  it('FE form: remark tùy chọn cuối form, field cũ nguyên, không field giả', () => {
    const page = read('src/app/bao-hiem/page.tsx');
    const submit = sectionOf(page, 'CommercialInsurance_SubmitForm');
    const fields = submit.slice(submit.indexOf('fields:'), submit.indexOf('columns:'));
    expect([...fields.matchAll(/name: '(\w+)'/g)].map((m) => m[1])).toEqual([
      'bxCode', 'Name', 'EnglishName', 'bxbl', 'remark',
    ]);
    expect(fields).toContain("{ name: 'remark', label: 'Ghi chú'}");
    expect(fields).not.toContain("name: 'remark', label: 'Ghi chú', required");
    for (const name of ['sfxmList', 'kbxm', 'zt', 'CreatorCode', 'CreateTime']) {
      expect(fields).not.toContain(`name: '${name}'`);
    }
  });

  it('payload: remark rỗng bị sanitize bỏ (payload cũ nguyên), có ghi chú thì giữ', () => {
    expect(
      sanitizeParityParams({ bxCode: 'BH01', Name: 'Công ty A', remark: '' }),
    ).toEqual({ bxCode: 'BH01', Name: 'Công ty A' });
    expect(
      sanitizeParityParams({ bxCode: 'BH01', Name: 'Công ty A', remark: 'Ưu tiên' }),
    ).toEqual({ bxCode: 'BH01', Name: 'Công ty A', remark: 'Ưu tiên' });
  });
});
