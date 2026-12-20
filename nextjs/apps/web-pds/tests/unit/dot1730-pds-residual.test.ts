import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1730 (stacked dot-1724 f2fee6891) — residual verify dot-1719 /
 * report dot-1724: panel syyy tu-dien còn h2/intro/deleteLabel
 * 'lý do lãi/lỗ' trong khi mọi chuỗi HIỂN THỊ gốc đều là
 * 'Nguyên nhân lãi/lỗ' (syyy.cshtml placeholder + header syyy,
 * syyyForm.cshtml label form; cả ReportLossAndProfit). 'Lý do lãi lỗ'
 * chỉ xuất hiện trong doc-comment backend (không hiển thị) nên không
 * lấy làm gốc hiển thị. Đồng bộ 3 chuỗi hiển thị còn lại; header/form/
 * placeholder đã đúng từ dot-1719, endpoint/key giữ nguyên.
 * Không đụng Shell/HO71/token #106/gys/backend.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1730 PDS tu-dien syyy Nguyên nhân lãi/lỗ đúng gốc', () => {
  it('gốc: syyy placeholder/header + syyyForm label đều Nguyên nhân, không Lý do', () => {
    const web = 'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/Dictionaries/';
    const list = readRepo(`${web}syyy.cshtml`);
    const form = readRepo(`${web}syyyForm.cshtml`);
    expect(list).toContain('placeholder="Nguyên nhân lãi/lỗ"');
    expect(list).toContain('{ label: "Nguyên nhân lãi/lỗ", name: "syyy"');
    expect(form).toContain('Nguyên nhân lãi/lỗ:</th>');
    expect(list).not.toContain('Lý do');
    expect(list).not.toContain('lý do');
    expect(form).not.toContain('Lý do');
    expect(form).not.toContain('lý do');
  });

  it('tu-dien: h2/intro/deleteLabel Nguyên nhân, không còn lý do lãi', () => {
    const tu = readApp('src/app/tu-dien/page.tsx');
    expect(tu).toContain('>Nguyên nhân lãi/lỗ thuốc</h2>');
    expect(tu).toContain('Danh mục nguyên nhân lãi/lỗ (gốc)');
    expect(tu).toContain(
      "deleteLabel: 'Xóa cứng nguyên nhân lãi/lỗ này như bản gốc?'",
    );
    expect(tu).not.toContain('Lý do lãi');
    expect(tu).not.toContain('lý do lãi');
  });

  it('giữ nguyên: header/form/placeholder dot-1719 + endpoint/key syyy', () => {
    const tu = readApp('src/app/tu-dien/page.tsx');
    expect(tu.split("'Nguyên nhân lãi/lỗ'")).toHaveLength(4);
    expect(tu).toContain("{ key: 'syyy', header: 'Nguyên nhân lãi/lỗ' }");
    expect(tu).toContain(
      "{ name: 'syyy', label: 'Nguyên nhân lãi/lỗ', required: true }",
    );
    expect(tu).toContain("searchPlaceholder: 'Nguyên nhân lãi/lỗ'");
    expect(tu).toContain(
      "listEndpoint: '/api/Dictionaries/GetPagintionGridJson', paged: true,",
    );
    expect(tu).toContain("rowKey: 'syyyId'");
    expect(tu).toContain(
      "submitEndpoint: '/api/Dictionaries/SubmitSyyyForm'",
    );
    expect(tu).toContain(
      "deleteEndpoint: '/api/Dictionaries/DeleteSyyyForm'",
    );
  });
});
