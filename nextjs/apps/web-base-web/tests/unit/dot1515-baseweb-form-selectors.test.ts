import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  codeDisplayLabel,
  isUnknownChangedCode,
  parseCodeSelectorOptions,
} from '@/lib/code-selector';
import { linkedUsageLabel } from '@/lib/drug-dictionary';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

/**
 * dot-1515 — form CRUD selector jx/dlCode/sfdlCode/sfflCode + cột
 * yfCode dạng bào chế (residual dot-1506). Shape mẫu đúng backend:
 * formulation entity {jxId,jxCode,jxmc}; ChargeCategory node
 * {id=dlCode,text=dlmc,value=dlCode,parentId=dlCode cha}; Rehab node
 * {id=Code,text=Name,value=Code,parentId="0"}. Payload giữ mã cũ.
 */
describe('dot-1515 BaseWeb form selector mã nghiệp vụ', () => {
  it('jx: khóa jxCode (không khớp jxId), nhãn Tên (mã); vòng51 payload hỏng ném lỗi', () => {
    const opts = parseCodeSelectorOptions(
      [
        { jxId: 7, jxCode: '1', jxmc: 'Viên nén' },
        { jxId: 8, jxCode: '2', jxmc: 'Viên nang' },
      ],
      { valueFields: ['jxCode'], labelFields: ['jxmc'] },
    );
    expect(opts.map((o) => [o.value, o.label])).toEqual([
      ['1', 'Viên nén (1)'],
      ['2', 'Viên nang (2)'],
    ]);
    expect(codeDisplayLabel(opts, '1')).toBe('Viên nén (1)');
    expect(codeDisplayLabel(opts, '7')).toBe('7');
    expect(codeDisplayLabel(opts, '')).toBe('—');
    // Vòng 51 S4: trùng mơ hồ/thiếu mã-tên/null không còn bỏ lặng.
    for (const bad of [
      [{ jxCode: '2', jxmc: 'Viên nang' }, { jxCode: '2', jxmc: 'Tên khác cùng mã' }],
      [{ jxCode: '', jxmc: 'Thiếu mã' }],
      [{ jxCode: '3', jxmc: '' }],
      null,
    ]) {
      expect(() =>
        parseCodeSelectorOptions(bad, { valueFields: ['jxCode'], labelFields: ['jxmc'] }),
      ).toThrow('Dữ liệu danh sách chọn mã không hợp lệ');
    }
  });

  it('dlCode/sfdlCode/sfflCode: node cây cha trước con, thụt cấp, parent lạ/chu trình không mất node', () => {
    const opts = parseCodeSelectorOptions(
      [
        { id: '0101', text: 'Thuốc kháng sinh', value: '0101', parentId: '01' },
        { id: '01', text: 'Thuốc', value: '01', parentId: null },
        { id: '02', text: 'Xét nghiệm', value: '02', parentId: '0' },
        { id: '03', text: 'Mồ côi cha', value: '03', parentId: '99' },
        { id: '04', text: 'Tự trỏ', value: '04', parentId: '04' },
      ],
      { valueFields: ['id', 'value'], labelFields: ['text'], tree: true },
    );
    expect(opts.map((o) => [o.value, o.depth])).toEqual([
      ['01', 0],
      ['0101', 1],
      ['02', 0],
      ['03', 0],
      ['04', 0],
    ]);
    expect(opts[1].label).toBe('— Thuốc kháng sinh (0101)');
    // Rehab parentId="0" là gốc, value=Code gửi nguyên sfflCode
    const rehab = parseCodeSelectorOptions(
      [{ id: 'PH01', text: 'Vật lý trị liệu', value: 'PH01', parentId: '0' }],
      { valueFields: ['id', 'value'], labelFields: ['text'], tree: true },
    );
    expect(rehab).toEqual([
      { value: 'PH01', label: 'Vật lý trị liệu (PH01)', name: 'Vật lý trị liệu', parentId: '', depth: 0 },
    ]);
  });

  it('fail-soft: giữ mã cũ ngoài danh sách qua, đổi sang mã lạ bị chặn, rỗng để required cũ xử lý', () => {
    const opts = parseCodeSelectorOptions(
      [{ id: '01', text: 'Thuốc', value: '01', parentId: null }],
      { valueFields: ['id', 'value'], labelFields: ['text'], tree: true },
    );
    expect(isUnknownChangedCode(opts, '99', '99')).toBe(false); // mã cũ zt=0 giữ nguyên
    expect(isUnknownChangedCode(opts, '99', '01')).toBe(false); // đổi sang mã thật
    expect(isUnknownChangedCode(opts, '01', '99')).toBe(true); // đổi sang mã lạ
    expect(isUnknownChangedCode([], '', '01')).toBe(true); // lookup lỗi mà đổi được vẫn chặn
    expect(isUnknownChangedCode(opts, '01', '')).toBe(false);
    expect(isUnknownChangedCode(opts, '', '')).toBe(false);
  });

  it('cột yfCode: tên cách dùng (mã) từng mã, lạ/lỗi giữ mã, rỗng —', () => {
    const names = new Map([['U', 'Uống'], ['T', 'Tiêm']]);
    expect(linkedUsageLabel('U,T,99', names)).toBe('Uống (U), Tiêm (T), 99');
    expect(linkedUsageLabel('U,T', new Map())).toBe('U, T');
    expect(linkedUsageLabel('', names)).toBe('—');
    expect(linkedUsageLabel(null, names)).toBe('—');
    expect(linkedUsageLabel('U,U', names)).toBe('Uống (U)');
  });

  it('wire đúng 3 trang/action allowlist sẵn; không mở rộng BFF, không đụng flCode/zhxz', () => {
    const actions = read('src/lib/base-actions.ts');
    for (const a of [
      'SysMedicineFormulation_GetListSelectJson',
      'ChargeCategory_GetTreeSelectJson',
      'RehabChargeItem_GetsfflBindSelect',
      'SysMedicine_GetUsageFloat',
    ]) {
      expect(actions).toContain(`'${a}':`);
    }
    const med = read('src/app/danh-muc-thuoc/page.tsx');
    expect(med).toContain(
      "{ name: 'jx', label: 'Dạng bào chế', type: 'select', required: true, codeSelector: { action: 'SysMedicineFormulation_GetListSelectJson', valueFields: ['jxCode'], labelFields: ['jxmc'] } }",
    );
    expect(med).toContain(
      "{ name: 'dlCode', label: 'Nhóm lớn', type: 'select', required: true, codeSelector: { action: 'ChargeCategory_GetTreeSelectJson', valueFields: ['id', 'value'], labelFields: ['text'], tree: true } }",
    );
    // không truyền treeidFieldName=dlId (đó là ParentId dot-1485, sai khóa dlCode)
    expect(med).not.toContain('treeidFieldName');
    const chg = read('src/app/danh-muc-thu-phi/page.tsx');
    expect(chg).toContain(
      "{ name: 'sfdlCode', label: 'Nhóm thu phí', type: 'select', required: true, codeSelector: { action: 'ChargeCategory_GetTreeSelectJson', valueFields: ['id', 'value'], labelFields: ['text'], tree: true } }",
    );
    const rehab = read('src/app/phuc-hoi/khoan-thu/page.tsx');
    expect(rehab).toContain(
      "{ name: 'sfflCode', label: 'Phân loại phí', type: 'select', required: true, codeSelector: { action: 'RehabChargeItem_GetsfflBindSelect', valueFields: ['id', 'value'], labelFields: ['text'], tree: true } }",
    );
    // nhãn nhập tay cũ hết ở 3 form này
    for (const src of [med, chg, rehab]) {
      expect(src).not.toContain('Mã dạng bào chế');
      expect(src).not.toContain('Nhóm lớn (mã)');
      expect(src).not.toContain('Mã nhóm phí');
      expect(src).not.toContain('Mã phân loại phí');
    }
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain('isUnknownChangedCode(codeOptions[f.name] ?? [], initialForm[f.name], form[f.name])');
    expect(client).toContain('hiện tại của bản ghi (mã ${form[f.name]})');
    expect(client).toContain('Tải lại danh sách chọn');
    const route = read('src/app/api/drug-formulations/route.ts');
    expect(route).toContain('fetchMedicineUsageNameMap(operator)');
    expect(route).toContain('yfLabel: linkedUsageLabel(r.yfCode, yfNames)');
    const formPage = read('src/app/du-lieu-co-ban/dang-bao-che/page.tsx');
    expect(formPage).toContain("{ key: 'yfLabel', header: 'Cách dùng liên hệ' }");
    expect(formPage).not.toContain("header: 'Cách dùng liên hệ (mã)'");
  });
});
