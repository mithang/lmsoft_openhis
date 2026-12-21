import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  STRUCTURE_ELEMENT_FIELD_KINDS, applyEntityEdits,
  blTableSelectorEdits, blTableSelectorUrl,
} from '@/lib/emr-ui-helpers';

/**
 * dot-1498 residual dot-1489: BlmlAdd.cshtml gốc gắn
 * BindBlTableFloatingSelector lên Table_Name (page.common.js:
 * url GetBlTable, clickautotrigger, keyword = giá trị Table_Name, cột
 * bllx ẩn/bllxmc 'Tên bệnh án'/relTB 'Tên bảng'); chọn dòng gán
 * Table_Name=bllxmc, Bllx=bllx (ẩn), Table_EngLish_Name=relTB.
 * Endpoint/BFF đã có thật: EMR.API GetBlTable (bl_bllx zt='1', đúng org,
 * IsRoot='0', bllxmc chứa keyword) + BFF /api/emr/structure
 * action=bl-table -> getBlTable. Không tự tải lúc mount, payload
 * Bllx/Table_Name giữ nguyên.
 */
const root = join(__dirname, '..', '..');
const admin = readFileSync(join(root, 'src/components/EmrAdminViews145.tsx'), 'utf8');
const view = admin.slice(
  admin.indexOf('export function StructureAddView'),
  admin.indexOf('/** /quy-tac'),
);
const ui = readFileSync(join(root, 'src/components/EmrUi.tsx'), 'utf8');
const bff = readFileSync(join(root, 'src/app/api/emr/structure/route.ts'), 'utf8');
const api = readFileSync(join(root, 'src/lib/emr-api.ts'), 'utf8');

describe('dot-1498 — Table_Name floating selector đúng BlmlAdd gốc', () => {
  it('chọn dòng gán Table_Name/Bllx/Table_EngLish_Name nguyên văn', () => {
    expect(blTableSelectorEdits({ bllx: '001', bllxmc: 'Bệnh án vào viện', relTB: 'bl_rybl' }))
      .toEqual({ Table_Name: 'Bệnh án vào viện', Bllx: '001', Table_EngLish_Name: 'bl_rybl' });
    // relTB null/rỗng không bịa tên bảng — required chặn như gốc.
    expect(blTableSelectorEdits({ bllx: '2', bllxmc: 'X', relTB: null }))
      .toEqual({ Table_Name: 'X', Bllx: '2', Table_EngLish_Name: '' });
    expect(blTableSelectorEdits({})).toEqual({ Table_Name: '', Bllx: '', Table_EngLish_Name: '' });
  });

  it('payload sau chọn giữ Bllx/Table_Name chuỗi nguyên, submit không đổi', () => {
    const entity = applyEntityEdits({}, {
      ...blTableSelectorEdits({ bllx: '001', bllxmc: 'Bệnh án vào viện', relTB: 'bl_rybl' }),
      Regex: '.*', Px: '001',
    }, STRUCTURE_ELEMENT_FIELD_KINDS);
    expect(entity).toEqual({
      Table_Name: 'Bệnh án vào viện', Bllx: '001',
      Table_EngLish_Name: 'bl_rybl', Regex: '.*', Px: '001',
    });
    expect(view).toContain(
      "submit('/api/emr/structure', { action: 'submit', entity, keyValue: '' }");
  });

  it('tải qua BFF allowlist bl-table sẵn có, keyword encode, không endpoint bịa', () => {
    expect(blTableSelectorUrl('bệnh án & 1')).toBe(
      '/api/emr/structure?action=bl-table&keyword=b%E1%BB%87nh+%C3%A1n+%26+1');
    expect(blTableSelectorUrl('')).toBe('/api/emr/structure?action=bl-table&keyword=');
    expect(bff).toContain("'bl-table': emrAction(z.object({ keyword: emrStr }), (q, ctx) => getBlTable(q.keyword, ctx))");
    expect(api).toContain("rows('GetBlTable', { keyword }, ctx)");
    expect(view).toContain('fetch(blTableSelectorUrl(keyword))');
    expect(view).toContain('apply: blTableSelectorEdits');
  });

  it('selector gắn Table_Name, cột gốc bllxmc/relTB, lỗi BFF hiện thật', () => {
    expect(view).toContain("field: 'Table_Name'");
    expect(view).toContain("{ key: 'bllxmc', label: 'Tên bệnh án' }");
    expect(view).toContain("{ key: 'relTB', label: 'Tên bảng' }");
    expect(view).toContain("if (j.ok !== true) throw new Error(typeof j.error === 'string' && j.error.trim() ? j.error.trim() : 'không rõ')");
    // dot-1489 khóa cũ giữ nguyên: fields/required không nới.
    expect(view).toContain('fields={sampleFieldsOf(rows) ?? STRUCTURE_ADD_FIELDS}');
    expect(view).toContain("requiredFields={['Table_EngLish_Name','Table_Name','Regex']}");
  });

  it('không tự tải lúc mount: chỉ click/gõ mới load, chọn mới gán', () => {
    // EntityForm: loadSelector chỉ gọi từ onClick/onChange của trường
    // selector, không useEffect tải selector.
    expect(ui).toContain('onClick={floatingSelector');
    // dot-1555: loadSelector nhận thêm config + edits (selector phụ
    // thuộc ysmxId), vẫn chỉ gọi từ onClick/onChange như khóa gốc.
    expect(ui).toContain('void loadSelector(floatingSelector, edits[k] ?? \'\', edits)');
    expect(ui).toContain('void loadSelector(floatingSelector, v, { ...edits, [k]: v })');
    expect(ui).not.toMatch(/useEffect\([^)]*loadSelector/);
    expect(ui).toContain('const patch = floatingSelector.apply(row)');
    expect(ui).toContain('next[canon(k)] = v');
    // StructureAddView không fetch bl-table ngoài load của selector.
    expect(view.match(/blTableSelectorUrl/g)).toHaveLength(1);
  });
});
