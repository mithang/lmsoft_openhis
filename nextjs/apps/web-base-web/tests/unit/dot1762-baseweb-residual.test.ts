import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { editInitialValue } from '@/lib/edit-initial-value';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');
const hosp = 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/';

/**
 * dot-1762 — defaultValue chỉ là mặc định thêm mới, sửa bản ghi
 * null không tự điền/ghi đè + fix-forward dot1366 (verify dot-1752).
 * HTML gốc SysChargeItem/Form: jjcl DropDownList preselect
 * EnumSfxmJjcl.Amount (=2, required), dwjls value="1", ssbz/sfbz
 * checkbox checked (tsbz không); SysDiagnosis/Form: mxb checked.
 * Đó là trạng thái form thêm mới. Nạp sửa gốc formSerialize(data)
 * (framework-ui): checkbox chỉ checked khi "true"/"1" (null →
 * removeAttr checked), select chỉ set khi có option khớp (jjcl
 * null → option rỗng, required chặn), text null → rỗng. FE khai
 * đúng các mặc định đó bằng defaultValue (BaseField ghi rõ "mặc
 * định khi thêm mới") nhưng openEdit trước đây nạp null bằng
 * defaultValue: sửa bản ghi cũ jjcl/dwjls/ssbz/sfbz/mxb null mà
 * không đụng ô vẫn gửi 2/1/1/1/1 ghi đè. Nay editInitialValue:
 * null → rỗng (checkbox không tick, payload bỏ field nên backend
 * overlay/ApplyFlag khi sửa giữ null; jjcl required buộc chọn như
 * gốc), giá trị thật kể cả 0/"0" giữ nguyên, zt null giữ '1' như
 * cũ. openAdd vẫn áp defaultValue. Không mở
 * flCode/badlCode/nbdlCode/isKss/kssId, không sửa base-actions.
 */
describe('dot-1762 defaultValue chỉ khi thêm mới, sửa null không ghi đè', () => {
  it('provenance: HTML gốc preselect/value/checked + formSerialize nạp null rỗng/không tick', () => {
    const charge = readRepo(`${hosp}SysChargeItem/Form.cshtml`);
    expect(charge).toContain(
      '@Html.DropDownList("jjcl", Newtouch.Infrastructure.EnumSfxmJjcl.Amount.ToDescSelectList(((int)Newtouch.Infrastructure.EnumSfxmJjcl.Amount)), "==Vui lòng chọn==", new { @class = "form-control required" })',
    );
    expect(charge).toContain(
      '<input id="dwjls" name="dwjls" type="text" class="form-control" value="1" placeholder="" />',
    );
    expect(charge).toContain(
      '<input id="ssbz" name="ssbz" type="checkbox" checked="checked">',
    );
    expect(charge).toContain(
      '<input id="sfbz" name="sfbz" type="checkbox" checked="checked">',
    );
    expect(charge).toContain('<input id="tsbz" name="tsbz" type="checkbox">');
    expect(charge).toContain('$("#form1").formSerialize(data);');
    const diag = readRepo(`${hosp}SysDiagnosis/Form.cshtml`);
    expect(diag).toContain(
      '<input id="mxb" name="mxb" type="checkbox" checked="checked">',
    );
    const fw = readRepo('docker/static/js/framework-ui.source.js');
    expect(fw).toContain('if (value == "true" || value == "1") {');
    expect(fw).toContain('$id.removeAttr("checked");');
    expect(fw).toContain(
      "if ($id.find('option[value=\"' + value + '\"]').length > 0) {",
    );
  });

  it('helper: null → rỗng (trừ zt), giá trị thật kể cả 0 giữ nguyên', () => {
    for (const name of ['jjcl', 'dwjls', 'ssbz', 'sfbz', 'mxb', 'tsbz']) {
      expect(editInitialValue({ name }, null), name).toBe('');
      expect(editInitialValue({ name }, undefined), name).toBe('');
    }
    expect(editInitialValue({ name: 'zt' }, null)).toBe('1');
    expect(editInitialValue({ name: 'dwjls' }, 0)).toBe('0');
    expect(editInitialValue({ name: 'jjcl' }, 2)).toBe('2');
    expect(editInitialValue({ name: 'ssbz' }, '0')).toBe('0');
    expect(editInitialValue({ name: 'sfbz' }, '1')).toBe('1');
    expect(editInitialValue({ name: 'mxb', type: 'checkbox' }, false)).toBe('false'); // dot-2054: bool chỉ checkbox/zt/select true-false
    expect(editInitialValue({ name: 'zt' }, '0')).toBe('0');
  });

  it('FE: field default giữ nguyên, openAdd áp default, openEdit dùng helper, pin formFields=8', () => {
    const charge = read('src/app/danh-muc-thu-phi/page.tsx');
    expect(charge).toContain(
      "name: 'jjcl', label: 'Chiến lược tính giá', type: 'select', required: true, defaultValue: '2', hideInTable: true",
    );
    expect(charge).toContain(
      "{ name: 'dwjls', label: 'Số lượng đơn vị tính', type: 'number', step: '1', defaultValue: '1', hideInTable: true }",
    );
    expect(charge).toContain(
      "{ name: 'ssbz', label: 'Cờ thực hiện', type: 'checkbox', defaultValue: '1', hideInTable: true }",
    );
    expect(charge).toContain(
      "{ name: 'sfbz', label: 'Cờ thu phí', type: 'checkbox', defaultValue: '1', hideInTable: true }",
    );
    const diag = read('src/app/du-lieu-co-ban/chan-doan/page.tsx');
    expect(diag).toContain(
      "{ name: 'mxb', label: 'Bệnh mạn tính', type: 'checkbox', defaultValue: '1', hideInTable: true }",
    );
    for (const blocked of ['flCode', 'badlCode', 'nbdlCode', 'isKss', 'kssId']) {
      expect(charge, blocked).not.toContain(`name: '${blocked}'`);
      expect(diag, blocked).not.toContain(`name: '${blocked}'`);
    }
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain('Giá trị mặc định khi thêm mới');
    // Thêm mới vẫn mặc định như HTML gốc.
    expect(client).toContain(
      "init[f.name] = f.defaultValue ?? (f.name === 'zt' ? '1' : f.type === 'checkbox' ? '0' : '');",
    );
    // Sửa: helper, không còn fallback defaultValue khi null.
    expect(client).toContain('init[f.name] = editInitialValue(f, v);');
    expect(client).not.toContain('v == null ? (f.defaultValue');
    expect(client.match(/formFields\(config\.fields\)/g)).toHaveLength(8);
  });

  it('fix-forward verify dot-1752: dot1366 nhánh number tùy chọn có danh-muc-thuoc:cxjje', () => {
    const t1366 = read('tests/unit/dot1366-baseweb-issynch-locked.test.ts');
    const branch = t1366.slice(
      t1366.indexOf('// dot-1626: cxjje/sn'),
      t1366.indexOf('].includes(`${rel}:${f.name}`)', t1366.indexOf('// dot-1626: cxjje/sn')),
    );
    expect(branch).toContain('// dot-1752: cxjje SysMedicine vào form+cột');
    expect(branch).toContain("'danh-muc-thu-phi/page.tsx:cxjje',");
    expect(branch).toContain("'danh-muc-thuoc/page.tsx:cxjje',");
    expect(branch).toContain("'du-lieu-co-ban/nhom-thu-phi/page.tsx:sn',");
    // Expected list valueLabels không đổi: cxjje thuốc đúng 1 lần
    // trong list (cộng 1 lần ở nhánh trên = 2 toàn file).
    expect(t1366.match(/'danh-muc-thuoc\/page\.tsx:cxjje',/g)).toHaveLength(2);
  });
});
