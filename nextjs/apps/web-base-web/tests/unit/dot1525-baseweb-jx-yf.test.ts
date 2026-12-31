import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  checkedCodesPayload,
  isUnknownChangedCode,
  parseCheckedCodeOptions,
  parseCodeSelectorOptions,
} from '@/lib/code-selector';
import { formulationLabel, linkedUsageItems } from '@/lib/drug-dictionary';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1525 — residual dot-1515: (1) jx required như gốc SysMedicineAdd
 * (jxmc class required + dấu *), (2) FormulationUsageLink + prompt
 * yfCode còn hiện/nhập mã -> panel checkbox CorrelationUsage gốc
 * (GetDosageTree checkstate, submitUsage yfCode chuỗi mã ngăn phẩy)
 * + tab đọc hiện tên. Action đều đã allowlist, không mở BFF mới;
 * flCode/ypcd/zhxz giữ nguyên (residual).
 */
describe('dot-1525 jx required + yf checkbox selector', () => {
  it('gốc: jxmc required; CorrelationUsage cây checkbox GetDosageTree -> submitUsage yfCode chuỗi', () => {
    const add = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysMedicine/SysMedicineAdd.cshtml',
    );
    expect(add).toContain('<span class="required">*</span>Dạng bào chế:');
    expect(add).toContain('id="jxmc" name="jxmc" autocomplete="off" class="form-control required"');
    const view = readRepo(
      'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/SysMedicineFormulation/CorrelationUsage.cshtml',
    );
    expect(view).toContain('showcheck: true');
    expect(view).toContain('url: "/SysMedicineFormulation/GetDosageTree"');
    expect(view).toContain('postData["yfCode"] = String($("#permissionTree").getCheckedValues())');
    const ctrl = readRepo(
      'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/PharmacyDrugStorage/SysMedicineFormulationController.cs',
    );
    expect(ctrl).toContain('tree.value = item.yfCode;');
    expect(ctrl).toContain('tree.text = item.yfmc;');
    expect(ctrl).toContain('tree.checkstate = yfCodeArr.Count(p => p == item.yfCode);');
  });

  it('parse GetDosageTree: value=yfCode (không id yfId), nhãn Tên (mã), checkstate>0 là đã liên hệ', () => {
    const opts = parseCheckedCodeOptions(
      [
        { id: '11', text: 'Uống', value: 'U', parentId: null, checkstate: 1 },
        { id: '12', text: 'Tiêm', value: 'T', parentId: null, checkstate: 0 },
        { id: '13', text: 'Uống', value: 'U', parentId: null, checkstate: 0 },
        { id: '14', text: 'Tên khác cùng mã', value: 'X', parentId: null, checkstate: 1 },
        { id: '15', text: 'Tên xung đột', value: 'X', parentId: null, checkstate: 0 },
        { id: '16', text: '', value: 'Y', parentId: null, checkstate: 1 },
        { id: '17', text: 'Thiếu mã', value: '', parentId: null, checkstate: 1 },
      ],
      { valueFields: ['value'], labelFields: ['text'] },
    );
    expect(opts).toEqual([
      { value: 'U', label: 'Uống (U)', name: 'Uống', checked: true },
      { value: 'T', label: 'Tiêm (T)', name: 'Tiêm', checked: false },
    ]);
    expect(parseCheckedCodeOptions(null, { valueFields: ['value'], labelFields: ['text'] })).toEqual([]);
    expect(parseCheckedCodeOptions({ rows: [] }, { valueFields: ['value'], labelFields: ['text'] })).toEqual([]);
  });

  it('payload yfCode: chuỗi mã ngăn phẩy theo thứ tự cây, mã lạ loại, rỗng = bỏ hết như gốc', () => {
    const opts = parseCheckedCodeOptions(
      [
        { text: 'Uống', value: 'U', checkstate: 1 },
        { text: 'Tiêm', value: 'T', checkstate: 0 },
        { text: 'Ngậm', value: 'PO', checkstate: 0 },
      ],
      { valueFields: ['value'], labelFields: ['text'] },
    );
    expect(checkedCodesPayload(opts, ['PO', 'U', 'XX', 'U'])).toBe('U,PO');
    expect(checkedCodesPayload(opts, [])).toBe('');
    expect(checkedCodesPayload(opts, ['XX'])).toBe('');
  });

  it('jx required không khóa bản ghi cũ mã ngoài danh sách zt=0 (cơ chế dot-1515)', () => {
    const opts = parseCodeSelectorOptions([{ jxCode: '1', jxmc: 'Viên nén' }], {
      valueFields: ['jxCode'],
      labelFields: ['jxmc'],
    });
    // Giữ nguyên mã cũ ngoài danh sách: required qua (có giá trị) + không chặn đổi lạ
    expect(isUnknownChangedCode(opts, '99', '99')).toBe(false);
    // Xóa trắng khi sửa / thêm mới thiếu jx: required chặn (giá trị rỗng)
    expect(isUnknownChangedCode(opts, '99', '')).toBe(false);
    const med = read('src/app/danh-muc-thuoc/page.tsx');
    expect(med).toContain(
      "{ name: 'jx', label: 'Dạng bào chế', type: 'select', required: true, codeSelector: { action: 'SysMedicineFormulation_GetListSelectJson', valueFields: ['jxCode'], labelFields: ['jxmc'] } }",
    );
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain("f.type === 'select' ? `Vui lòng chọn ${f.label}`");
    expect(client).toContain('aria-required={f.required || undefined}');
    expect(client).toContain('hiện tại của bản ghi (mã ${form[f.name]})');
  });

  it('nhãn tab đọc: jxLabel/yfLabels tên (mã), lookup lỗi giữ mã', () => {
    const jxNames = new Map([['1', 'Viên nén']]);
    expect(formulationLabel('1', jxNames)).toBe('Viên nén (1)');
    expect(formulationLabel('99', jxNames)).toBe('99');
    expect(formulationLabel('', jxNames)).toBe('—');
    expect(formulationLabel(null, new Map())).toBe('—');
    const yfNames = new Map([['U', 'Uống, sau ăn']]);
    expect(linkedUsageItems('U,T', yfNames)).toEqual([
      { code: 'U', label: 'Uống, sau ăn (U)' },
      { code: 'T', label: 'T' },
    ]);
    expect(linkedUsageItems('', yfNames)).toEqual([]);
  });

  it('wire: checkSelector thay prompt, action allowlist sẵn, fail-soft không lưu khi lỗi tải', () => {
    const actions = read('src/lib/base-actions.ts');
    expect(actions).toContain("'SysMedicineFormulation_GetDosageTree': 'rows'");
    expect(actions).toContain("'SysMedicineFormulation_SubmitUsage': 'ack'");
    expect(actions).toContain("'SysMedicineFormulation_GetListSelectJson': 'rows'");

    const page = read('src/app/du-lieu-co-ban/dang-bao-che/page.tsx');
    expect(page).not.toContain("promptField: { name: 'yfCode'");
    expect(page).toContain(
      "checkSelector: { name: 'yfCode', label: 'Cách dùng liên hệ', action: 'SysMedicineFormulation_GetDosageTree', valueFields: ['value'], labelFields: ['text'], rowTitleField: 'jxmc' }",
    );
    expect(page).toContain("params: { jxCode: 'jxCode' }");
    expect(page).toContain("{ key: 'jxLabel', header: 'Dạng bào chế' }");
    expect(page).not.toContain("header: 'Mã dạng bào chế'");

    const client = read('src/components/BaseCrudClient.tsx');
    // dot-1533: strict shape — hỏng là error khóa Lưu, [] thật ready
    expect(client).toContain('checkedCodeOptionsOrNull(data, spec)');
    expect(client).toContain('[spec.name]: checkedCodesPayload(checkPanel.options, checkPanel.selected)');
    expect(client).toContain("aria-disabled={checkState !== 'ready' || checkSaving || saving || actionBusy}");
    expect(client).toContain('Liên hệ hiện tại được giữ nguyên; tải lại được danh sách mới lưu được.');
    expect(client).toContain('bỏ chọn hết là bỏ hết liên hệ');
    // checkSelector xử lý trước window.prompt (prompt chỉ còn cho action khác)
    expect(client.indexOf('if (a.checkSelector)')).toBeGreaterThan(-1);
    expect(client.indexOf('if (a.checkSelector)')).toBeLessThan(client.indexOf('window.prompt'));

    const route = read('src/app/api/drug-formulations/route.ts');
    expect(route).toContain('fetchFormulationNameMap(operator)');
    expect(route).toContain('jxLabel: formulationLabel(r.jxCode, jxNames)');
    expect(route).toContain('yfLabels: linkedUsageItems(r.yfCode, yfNames).map((i) => i.label)');

    const link = read('src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx');
    expect(link).toContain("r['jxLabel']");
    expect(link).toContain("selectedRow['yfLabels']");
    expect(link).toContain('{o.label}');
    expect(link).not.toContain('Mã dạng bào chế');
    expect(link).not.toContain('mã cách dùng');
  });

  it('không đụng flCode/ypcd/zhxz (residual giữ nguyên)', () => {
    const detail = read('src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx');
    expect(detail).toContain("{ label: 'Mã phân loại', value: fmtDetail(row.flCode) }");
    const drug = read('src/app/danh-muc-thuoc/[ypCode]/page.tsx');
    expect(drug).toContain("{ label: 'Xuất xứ (mã)', value: fmtDetail(row.ypcd) }");
  });
});
