import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  STRUCTURE_DETAIL_FIELD_KINDS, applyEntityEdits, elementMxSelectorEdits,
  elementMxSelectorUrl, structureDetailDefaultValueError,
} from '@/lib/emr-ui-helpers';

/**
 * dot-1555 residual chi tiết cấu trúc Bljgh (stacked dot-1529;
 * dot-1513 ctrlLevel BLOCKED không reopen, patient-scope D1-D5 và
 * template không chạm): AreValuemc nhập tay nên AreValue (mã lưu)
 * trống/lệch với tên hiển thị, trong khi gốc gắn
 * ElementMxFloatingSelector (GetElementMx -> repo GetBlysmx
 * bl_ysmx where ysId=@keyword, đúng EMR.API GetBlysmx = BFF
 * blysmx sẵn có) với keyword=ysmxId hiện tại, chọn gán
 * AreValuemc=ysmxName/AreValue=ysmxcode; btn_edit gốc chặn lưu khi
 * Element_Type=1 mà AreValue trống. Selector Table_Column_Code
 * gốc vẫn chưa có EMR.API/BFF — không đoán endpoint.
 */
const root = join(__dirname, '..', '..');
const admin = readFileSync(join(root, 'src/components/EmrAdminViews145.tsx'), 'utf8');
const view = admin.slice(
  admin.indexOf('export function StructureView'),
  admin.indexOf('/** /benh-an/cau-truc/them'),
);
const ui = readFileSync(join(root, 'src/components/EmrUi.tsx'), 'utf8');
const bff = readFileSync(join(root, 'src/app/api/emr/structure/route.ts'), 'utf8');
const api = readFileSync(join(root, 'src/lib/emr-api.ts'), 'utf8');

describe('dot-1555 — AreValuemc ElementMx selector + chặn Element_Type=1', () => {
  it('chọn giá trị gán AreValuemc/AreValue nguyên văn 001, rỗng không bịa', () => {
    expect(elementMxSelectorEdits({ ysId: 'guid-1', ysmxcode: '001', ysmxName: 'Nam' }))
      .toEqual({ AreValuemc: 'Nam', AreValue: '001' });
    expect(elementMxSelectorEdits({ ysmxcode: null, ysmxName: 'X' }))
      .toEqual({ AreValuemc: 'X', AreValue: '' });
    expect(elementMxSelectorEdits({})).toEqual({ AreValuemc: '', AreValue: '' });
  });

  it('payload sau chọn giữ AreValue chuỗi 001 + Element_Type int', () => {
    const entity = applyEntityEdits({ elementId: '3' }, {
      Element_Name: 'Giới tính', Element_Type: '1', Element_ID: '001',
      ysmxId: 'guid-1', Sybz: '1', Px: '1',
      ...elementMxSelectorEdits({ ysmxcode: '001', ysmxName: 'Nam' }),
    }, STRUCTURE_DETAIL_FIELD_KINDS);
    expect(entity).toMatchObject({
      Element_Type: 1, Element_ID: '001', ysmxId: 'guid-1',
      AreValue: '001', AreValuemc: 'Nam',
    });
  });

  it('chặn lưu đúng btn_edit gốc: type 1 thiếu AreValue, còn lại qua', () => {
    const msg = 'Vui lòng chọn phần tử giá trị mặc định';
    expect(structureDetailDefaultValueError({ Element_Type: 1 })).toBe(msg);
    expect(structureDetailDefaultValueError({ Element_Type: '1', AreValue: ' ' })).toBe(msg);
    expect(structureDetailDefaultValueError({ element_type: '1', arevalue: '' })).toBe(msg);
    expect(structureDetailDefaultValueError({ Element_Type: 1, AreValue: '001' })).toBeNull();
    expect(structureDetailDefaultValueError({ Element_Type: 0 })).toBeNull();
    expect(structureDetailDefaultValueError({ Element_Type: -1 })).toBeNull();
    expect(structureDetailDefaultValueError({})).toBeNull();
  });

  it('selector chỉ form chi tiết, qua BFF blysmx sẵn có, cột/caption gốc', () => {
    expect(elementMxSelectorUrl('guid 1&2')).toBe(
      '/api/emr/structure?action=blysmx&keyword=guid+1%262');
    expect(bff).toContain(
      'blysmx: emrAction(z.object({ keyword: emrStr }), (q, ctx) => getBlysmx(q.keyword, ctx))');
    expect(api).toContain("rows('GetBlysmx', { keyword }, ctx)");
    // selector Element_Name dot-1529 giữ nguyên, AreValuemc là selector thứ hai.
    expect(view).toContain('floatingSelector={editing.detail ? {');
    expect(view).toContain("field: 'Element_Name'");
    expect(view).toContain('floatingSelectors={editing.detail ? [{');
    expect(view).toContain("field: 'AreValuemc'");
    expect(view).toContain("caption: 'Chọn giá trị phần tử'");
    expect(view).toContain("{ key: 'ysmxcode', label: 'Mã' }");
    expect(view).toContain("{ key: 'ysmxName', label: 'Giá trị' }");
    expect(view).toContain('apply: elementMxSelectorEdits');
    expect(view).toContain("ensureFields={editing.detail ? ['AreValuemc'] : undefined}");
  });

  it('tải theo ysmxId trong edits (không chữ đang gõ), rỗng không fetch, lỗi hiện thật', () => {
    expect(view).toContain("find(([k]) => k.toLowerCase() === 'ysmxid')");
    expect(view).toContain('if (!ysmxId.trim()) return [];');
    expect(view).toContain('fetch(elementMxSelectorUrl(ysmxId))');
    expect(view.split("if (j.ok !== true) throw new Error(typeof j.error === 'string' && j.error.trim() ? j.error.trim() : 'không rõ')").length)
      .toBeGreaterThanOrEqual(3);
  });

  it('EntityForm đa selector tương thích ngược, state theo trường, không tự tải mount', () => {
    expect(ui).toContain('floatingSelectors?: FloatingSelectorConfig[];');
    expect(ui).toContain(
      'load: (keyword: string, edits: Record<string, string>) => Promise<Row[]>;');
    expect(ui).toContain('selectorStates');
    expect(ui).toContain('onClick={floatingSelector');
    expect(ui).toContain('const patch = floatingSelector.apply(row)');
    const form = ui.slice(ui.indexOf('export function EntityForm'), ui.indexOf('ConfirmDelete'));
    expect(form).not.toContain('useEffect');
  });

  it('guard trước submit, payload/required giữ nguyên', () => {
    expect(view).toContain('structureDetailDefaultValueError(entity)');
    expect(view).toContain(
      "{ action: editing.detail ? 'submit-detail' : 'submit', entity, keyValue: editing.keyValue }");
    expect(view).toContain(
      "['Table_Column_Code','Table_Colunn_Name','Table_Column_Type','Table_Column_No','Element_Name','Sybz','Element_ID','Element_Type','Px']");
  });
});
