import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cellText } from '@/lib/emr-record';
import {
  STRUCTURE_DETAIL_COLS, STRUCTURE_DETAIL_FIELD_KINDS, applyEntityEdits,
  elementSelectorEdits, elementSelectorUrl, emrLocalLabel, pickColumns,
} from '@/lib/emr-ui-helpers';

/**
 * dot-1529 residual chi tiết cấu trúc Bljgh (dot-1513 ctrlLevel BLOCKED
 * không reopen): requiredFields ternary của form chi tiết bị quét nhãn
 * dot-1475 sót nên 8 trường bắt buộc + header lưới hiện 'Trường dữ
 * liệu' trùng lặp; lưới chi tiết không preferred tự lấp
 * Id/ElementId/Table_Name rồi cắt trước Element_Type/Sybz (gốc
 * Bljgh/Index.cshtml hiện 10 cột, ẩn Id/AreValue/ysmxId/Px);
 * Element_Name/Element_ID/Element_Type nhập mã tay trong khi gốc gắn
 * ElementFloatingSelector (GetYsList -> repo GetBlys = EMR.API
 * GetBlysList = BFF blys-list sẵn có) gán
 * Element_Name/Element_Type/Element_ID/ysmxId; Sybz/Element_Type
 * hiện mã thô (formatter gốc Sybz 1 Có/0 Không, EnumBlys -1..6).
 * Selector Table_Column_Code gốc (GetTableColumnList) chưa có trong
 * EMR.API/BFF và AreValuemc (GetElementMx theo ysmxId) cần selector
 * thứ hai — không wire vòng này, không đoán endpoint.
 */
const root = join(__dirname, '..', '..');
const admin = readFileSync(join(root, 'src/components/EmrAdminViews145.tsx'), 'utf8');
const view = admin.slice(
  admin.indexOf('export function StructureView'),
  admin.indexOf('/** /benh-an/cau-truc/them'),
);
const bff = readFileSync(join(root, 'src/app/api/emr/structure/route.ts'), 'utf8');
const api = readFileSync(join(root, 'src/lib/emr-api.ts'), 'utf8');

describe('dot-1529 — chi tiết cấu trúc Bljgh nhãn/cột/enum/selector', () => {
  it('nhãn chi tiết đúng Bljgh Index/Form gốc, không còn Trường dữ liệu', () => {
    const expected: Record<string, string> = {
      Table_Column_Code: 'Mã trường', Table_Colunn_Name: 'Tên trường',
      Table_Column_Type: 'Kiểu trường', Table_Column_No: 'Số thứ tự trường',
      Element_ID: 'Mã phần tử', Element_Name: 'Tên phần tử',
      Element_Type: 'Loại phần tử', Element_Type_Name: 'Tên loại phần tử',
      Sybz: 'Cờ sử dụng', AreValue: 'Giá trị mặc định (mã)',
      AreValuemc: 'Giá trị mặc định', ElementId: 'Mã yếu tố cấu trúc',
      ysmxId: 'Mã chi tiết yếu tố', ysdm: 'Mã phần tử', ysdl: 'Phần tử cha',
    };
    for (const [k, label] of Object.entries(expected)) {
      expect(emrLocalLabel(k), k).toBe(label);
    }
  });

  it('lưới chi tiết đúng 10 cột hiện gốc, không lấp Id/Table_Name/AreValue', () => {
    const row = {
      Id: 7, ElementId: 3, Table_Name: 'bl_rybl', Table_Column_No: 2,
      Table_Column_Code: 'xm', Table_Colunn_Name: 'Họ tên',
      Table_Column_Type: 'varchar(50)', Element_ID: '001',
      Element_Name: 'Họ tên', Element_Type: 0, Element_Type_Name: 'Văn bản',
      Sybz: 1, Px: 1, AreValue: 'x', ysmxId: 'guid-1', AreValuemc: 'X',
    };
    expect(pickColumns([row], STRUCTURE_DETAIL_COLS, 10)).toEqual(STRUCTURE_DETAIL_COLS);
    expect(view).toContain('preferred={STRUCTURE_DETAIL_COLS} maxCols={10}');
  });

  it('cellText Sybz/Element_Type theo EnumSybz/EnumBlys, lạ giữ mã, rỗng —', () => {
    expect(cellText(1, 'Sybz')).toBe('1 — Có');
    expect(cellText('0', 'Sybz')).toBe('0 — Không');
    expect(cellText(2, 'Sybz')).toBe('2');
    expect(cellText(-1, 'Element_Type')).toBe('-1 — Danh mục');
    expect(cellText(0, 'Element_Type')).toBe('0 — Văn bản');
    expect(cellText('1', 'Element_Type')).toBe('1 — Danh sách thả xuống');
    expect(cellText(6, 'Element_Type')).toBe('6 — Số');
    expect(cellText(9, 'Element_Type')).toBe('9');
    expect(cellText('', 'Sybz')).toBe('—');
    expect(cellText(null, 'Element_Type')).toBe('—');
  });

  it('chọn phần tử gán Element_Name/Type/ID/ysmxId nguyên văn 001', () => {
    expect(elementSelectorEdits({
      ysId: 'guid-1', ysdm: 'xm', ysmc: 'Họ tên', yslx: 1,
      yslxmc: 'Danh sách thả xuống', ysdl: 'Thông tin chung', BindingPath: '001',
    })).toEqual({
      Element_Name: 'Họ tên', Element_Type: '1', Element_ID: '001', ysmxId: 'guid-1',
    });
    // BindingPath rỗng không bịa mã — required Element_ID chặn như gốc.
    expect(elementSelectorEdits({ ysmc: 'X', yslx: 0, BindingPath: null, ysId: 'g' }))
      .toEqual({ Element_Name: 'X', Element_Type: '0', Element_ID: '', ysmxId: 'g' });
    expect(elementSelectorEdits({}))
      .toEqual({ Element_Name: '', Element_Type: '', Element_ID: '', ysmxId: '' });
  });

  it('payload sau chọn: Element_Type int, Element_ID chuỗi 001, submit không đổi', () => {
    const entity = applyEntityEdits({ elementId: '3' }, {
      Table_Column_Code: 'xm', Table_Colunn_Name: 'Họ tên',
      Table_Column_Type: 'varchar(50)', Table_Column_No: '2',
      ...elementSelectorEdits({ ysmc: 'Họ tên', yslx: 1, BindingPath: '001', ysId: 'guid-1' }),
      Sybz: '1', Px: '1',
    }, STRUCTURE_DETAIL_FIELD_KINDS);
    expect(entity).toMatchObject({
      elementId: '3', Element_Name: 'Họ tên', Element_Type: 1,
      Element_ID: '001', ysmxId: 'guid-1', Sybz: 1, Table_Column_No: 2,
    });
    expect(view).toContain(
      "{ action: editing.detail ? 'submit-detail' : 'submit', entity, keyValue: editing.keyValue }");
    // required chi tiết/yếu tố giữ nguyên, không nới.
    expect(view).toContain(
      "['Table_Column_Code','Table_Colunn_Name','Table_Column_Type','Table_Column_No','Element_Name','Sybz','Element_ID','Element_Type','Px']");
  });

  it('selector chỉ form chi tiết, qua BFF blys-list sẵn có, cột gốc', () => {
    expect(elementSelectorUrl('họ tên & 1')).toBe(
      '/api/emr/structure?action=blys-list&keyword=h%E1%BB%8D+t%C3%AAn+%26+1');
    expect(bff).toContain(
      "'blys-list': emrAction(z.object({ keyword: emrStr }), (q, ctx) => getBlysList(q.keyword, ctx))");
    expect(api).toContain("rows('GetBlysList', { keyword }, ctx)");
    expect(view).toContain('floatingSelector={editing.detail ? {');
    expect(view).toContain("field: 'Element_Name'");
    expect(view).toContain("{ key: 'ysdm', label: 'Mã phần tử' }");
    expect(view).toContain("{ key: 'ysmc', label: 'Tên phần tử' }");
    expect(view).toContain("{ key: 'yslxmc', label: 'Tên loại phần tử' }");
    expect(view).toContain("{ key: 'ysdl', label: 'Phần tử cha' }");
    expect(view).toContain('fetch(elementSelectorUrl(keyword))');
    expect(view).toContain('apply: elementSelectorEdits');
    expect(view).toContain("if (j.ok !== true) throw new Error(typeof j.error === 'string' && j.error.trim() ? j.error.trim() : 'không rõ')");
  });

  it('fieldOptions Sybz/Element_Type chỉ chi tiết, placeholder giữ required', () => {
    expect(view).toContain('fieldOptions={editing.detail ? {');
    expect(view).toContain(
      "Sybz: [{ value: '', label: '— Chọn cờ sử dụng —' }, { value: '1', label: '1 — Có' }, { value: '0', label: '0 — Không' }]");
    expect(view).toContain("{ value: '-1', label: '-1 — Danh mục' }");
    expect(view).toContain("{ value: '6', label: '6 — Số' }");
  });
});
