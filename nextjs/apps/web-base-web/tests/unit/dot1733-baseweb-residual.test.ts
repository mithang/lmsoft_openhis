import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { applyConditionalClear, isFieldVisible } from '../../src/lib/conditional-field';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1733 — ssdj SysChargeItem chỉ hiện/bắt buộc khi sfdlCode == "13"
 * (residual sau dot-1722 py; verify-1722 CONDITIONAL code PASS, không
 * fix-forward). Form gốc bind `$("#sfdlCode").change(...)`: nhóm "13"
 * thì hiện hàng trSSDJ + ssdj thêm class required, khác "13" thì bỏ
 * required + `$("#ssdj").val("")` + ẩn hàng. FE trước đây khai ssdj
 * required vô điều kiện nên hạng mục không phải phẫu thuật cũng bị
 * ép chọn cấp phẫu thuật mới lưu được. Nay ssdj khai
 * `visibleWhen: { field: 'sfdlCode', value: '13' }`, client ẩn khỏi
 * form + xóa giá trị khi điều kiện không thỏa (kể cả nạp sửa bản ghi
 * còn ssdj cũ), submit gửi `ssdj: ''` tường minh như formSerialize
 * gốc post rỗng. Chỉ ẩn ssdj, không ẩn py cùng hàng gốc (py required
 * + tự sinh dot-1722). Không mở flCode/badlCode/nbdlCode/isKss/kssId.
 */
const FORM =
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysChargeItem/Form.cshtml';

describe('dot-1733 ssdj điều kiện sfdlCode=13 như Form gốc', () => {
  it('provenance: handler gốc hiện+required khi 13, ẩn+xóa khi khác', () => {
    const orig = readRepo(FORM);
    expect(orig).toContain('$("#sfdlCode").change(function ()');
    expect(orig).toContain('if ($("#sfdlCode").val() == "13")');
    expect(orig).toContain('$("#ssdj").addClass("form-control required")');
    expect(orig).toContain('$("#trSSDJ").css("display", "")');
    expect(orig).toContain('$("#ssdj").removeClass("required")');
    expect(orig).toContain('$("#ssdj").val("")');
    expect(orig).toContain('$("#trSSDJ").css("display", "none")');
  });

  it('FE: ssdj khai visibleWhen đúng 1 lần, required/select giữ, blocked vắng mặt', () => {
    const page = read('src/app/danh-muc-thu-phi/page.tsx');
    expect(page.match(/visibleWhen/g)).toHaveLength(1);
    expect(page).toContain(
      "{ name: 'ssdj', label: 'Cấp phẫu thuật', type: 'select', required: true, visibleWhen: { field: 'sfdlCode', value: '13' }, options:",
    );
    expect(page).toContain("name: 'sfdlCode'");
    expect(page).toContain("name: 'py'");
    for (const blocked of ['flCode', 'badlCode', 'nbdlCode', 'isKss', 'kssId']) {
      expect(page, blocked).not.toContain(`name: '${blocked}'`);
    }
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain('visibleWhen?: { field: string; value: string }');
    expect(client).toContain(
      'formFields(config.fields).filter((f) => isFieldVisible(f, form))',
    );
    expect(client).toContain('if (!isFieldVisible(f, form)) {');
    expect(client).toContain("entity[f.name] = '';");
    expect(client.match(/applyConditionalClear\(config\.fields, init\)/g)).toHaveLength(2);
    expect(
      client.match(/applyConditionalClear\(config\.fields, applyAutoInitials/g),
    ).toHaveLength(3);
  });

  it('helper: chỉ hiện khi đúng 13, ẩn thì xóa ssdj giữ field khác', () => {
    const fields = [
      { name: 'sfdlCode' },
      { name: 'ssdj', visibleWhen: { field: 'sfdlCode', value: '13' } },
      { name: 'py' },
    ];
    expect(isFieldVisible(fields[1], { sfdlCode: '13' })).toBe(true);
    expect(isFieldVisible(fields[1], { sfdlCode: '01' })).toBe(false);
    expect(isFieldVisible(fields[1], {})).toBe(false);
    expect(isFieldVisible(fields[2], {})).toBe(true);
    expect(applyConditionalClear(fields, { sfdlCode: '01', ssdj: '2', py: 'KN' })).toEqual({
      sfdlCode: '01',
      ssdj: '',
      py: 'KN',
    });
    expect(applyConditionalClear(fields, { sfdlCode: '13', ssdj: '2', py: 'KN' })).toEqual({
      sfdlCode: '13',
      ssdj: '2',
      py: 'KN',
    });
  });

  it('guard: trang khác không khai visibleWhen', () => {
    for (const page of [
      'danh-muc-thuoc',
      'du-lieu-co-ban/khoa',
      'du-lieu-co-ban/chan-doan',
      'cau-hinh-toan-cuc',
      'quan-tri/nguoi-dung',
    ]) {
      expect(read(`src/app/${page}/page.tsx`), page).not.toContain('visibleWhen');
    }
  });
});
