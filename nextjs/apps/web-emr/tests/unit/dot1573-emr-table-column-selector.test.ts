import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  STRUCTURE_DETAIL_FIELD_KINDS, applyEntityEdits,
  tableColumnSelectorEdits, tableColumnSelectorUrl,
} from '@/lib/emr-ui-helpers';

/**
 * dot-1573 residual chi tiết cấu trúc Bljgh (stacked dot-1555;
 * dot-1513 ctrlLevel BLOCKED không reopen, patient-scope D1-D5 và
 * template không chạm): Table_Column_Code nhập tay nên
 * Colunn_Name/Type/No trống/lệch với cột thật của bảng, trong khi
 * gốc gắn TabColumnFloatingSelector sau khi bấm nút cây
 * (TableName=Table_EnlishName của nút, keyword=chữ đang gõ,
 * GetTableColumnList -> repo GetTabColumnList sys.columns/sys.types)
 * và chọn dòng gán Code=Colunn_Name=columnName, No=column_id,
 * Type=columnType (varchar -> varchar(max_length)). dot-1573 bổ
 * sung EMR.API GetTableColumnList gọi đúng repo gốc nhưng chỉ cho
 * bảng đã cấu hình trong tổ chức (không liệt kê schema tùy ý như
 * gốc nhận TableName tự do), BFF action=table-columns, selector
 * thứ ba trong form chi tiết cạnh Element_Name/AreValuemc.
 */
const root = join(__dirname, '..', '..');
const repo = join(root, '..', '..', '..');
const admin = readFileSync(join(root, 'src/components/EmrAdminViews145.tsx'), 'utf8');
const view = admin.slice(
  admin.indexOf('export function StructureView'),
  admin.indexOf('/** /benh-an/cau-truc/them'),
);
const bff = readFileSync(join(root, 'src/app/api/emr/structure/route.ts'), 'utf8');
const api = readFileSync(join(root, 'src/lib/emr-api.ts'), 'utf8');
// Sparse checkout chỉ có web-emr: file backend đọc qua git show HEAD
// như dot-1439 (file đang sửa chưa commit thì đọc bản working tree).
function readRepo(rel: string): string {
  const p = join(repo, rel);
  if (existsSync(p)) return readFileSync(p, 'utf8');
  return execFileSync('git', ['-C', repo, 'show', `HEAD:${rel}`], { encoding: 'utf8' });
}
const ctrl = readRepo('Newtouch.HIS.EMR/Newtouch.EMR.API/Controllers/EmrController.Admin.cs');
const req = readRepo('Newtouch.HIS.EMR/Newtouch.EMR.API/Requests/EmrRequests.cs');

describe('dot-1573 — Table_Column_Code TabColumn selector', () => {
  it('chọn cột gán đúng handler gốc: varchar kèm max_length, kiểu khác nguyên', () => {
    expect(tableColumnSelectorEdits({
      column_id: 3, columnName: 'xm', columnType: 'varchar', max_length: 50, scale: 0,
    })).toEqual({
      Table_Column_Code: 'xm', Table_Colunn_Name: 'xm',
      Table_Column_Type: 'varchar(50)', Table_Column_No: '3',
    });
    expect(tableColumnSelectorEdits({
      column_id: 1, columnName: 'Id', columnType: 'int', max_length: 4,
    })).toEqual({
      Table_Column_Code: 'Id', Table_Colunn_Name: 'Id',
      Table_Column_Type: 'int', Table_Column_No: '1',
    });
    // nvarchar gốc không kèm độ dài; varchar thiếu max_length không bịa 'varchar()'.
    expect(tableColumnSelectorEdits({
      column_id: 2, columnName: 'diachi', columnType: 'nvarchar', max_length: 200,
    }).Table_Column_Type).toBe('nvarchar');
    expect(tableColumnSelectorEdits({
      columnName: 'x', columnType: 'varchar',
    }).Table_Column_Type).toBe('varchar');
    expect(tableColumnSelectorEdits({})).toEqual({
      Table_Column_Code: '', Table_Colunn_Name: '',
      Table_Column_Type: '', Table_Column_No: '',
    });
  });

  it('payload sau chọn: Table_Column_No int theo fieldKinds, chuỗi nguyên văn', () => {
    const entity = applyEntityEdits({ elementId: '3' }, {
      Element_Name: 'Họ tên', Element_Type: '0', Element_ID: '001',
      Sybz: '1', Px: '1',
      ...tableColumnSelectorEdits({
        column_id: 3, columnName: 'xm', columnType: 'varchar', max_length: 50,
      }),
    }, STRUCTURE_DETAIL_FIELD_KINDS);
    expect(entity).toMatchObject({
      Table_Column_Code: 'xm', Table_Colunn_Name: 'xm',
      Table_Column_Type: 'varchar(50)', Table_Column_No: 3,
      Element_ID: '001', Element_Type: 0,
    });
  });

  it('selector chỉ form chi tiết, caption/cột gốc, keyword chữ đang gõ', () => {
    expect(tableColumnSelectorUrl('bl_basy', 'x m&1')).toBe(
      '/api/emr/structure?action=table-columns&tableName=bl_basy&keyword=x+m%261');
    expect(view).toContain("field: 'Table_Column_Code'");
    expect(view).toContain("caption: 'Chọn trường'");
    expect(view).toContain("{ key: 'column_id', label: 'Số thứ tự' }");
    expect(view).toContain("{ key: 'columnName', label: 'Trường' }");
    expect(view).toContain("{ key: 'columnType', label: 'Kiểu trường' }");
    expect(view).toContain('apply: tableColumnSelectorEdits');
    // TableName từ nút cây đã bấm (Ex1 gốc), chưa bấm thì không fetch.
    expect(view).toContain("setSelectedTableEnglishName(fieldText(r, ['Table_EngLish_Name']))");
    expect(view).toContain('if (!selectedTableEnglishName.trim()) return [];');
    expect(view).toContain(
      'fetch(tableColumnSelectorUrl(selectedTableEnglishName, keyword))');
    // Hai selector cũ + required/payload giữ nguyên.
    expect(view).toContain("field: 'Element_Name'");
    expect(view).toContain("field: 'AreValuemc'");
    expect(view).toContain(
      "['Table_Column_Code','Table_Colunn_Name','Table_Column_Type','Table_Column_No','Element_Name','Sybz','Element_ID','Element_Type','Px']");
    expect(view).toContain(
      "{ action: editing.detail ? 'submit-detail' : 'submit', entity, keyValue: editing.keyValue }");
  });

  it('BFF allowlist table-columns -> EMR.API GetTableColumnList', () => {
    expect(bff).toContain("'table-columns': emrAction(");
    expect(bff).toContain('getTableColumnList(q.tableName, q.keyword, ctx)');
    expect(api).toContain("rows('GetTableColumnList', { tableName, keyword }, ctx)");
  });

  it('backend gọi repo gốc GetTabColumnList, gate bảng cấu hình đúng org', () => {
    expect(req).toContain('class GetTableColumnListRequest');
    expect(req).toContain('public string tableName');
    expect(ctrl).toContain('[Route("GetTableColumnList")]');
    expect(ctrl).toContain(
      '_elementDomainRepo.GetTabColumnList(tableName, req.keyword ?? "")');
    expect(ctrl).toContain('p.OrganizeId == orgId');
    expect(ctrl).toContain('p.Zt == 1 && p.Table_EngLish_Name == tableName');
    expect(ctrl).toContain('existing == null');
  });
});
