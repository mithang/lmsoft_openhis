import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fieldLabel } from '@his-next/i18n';
import {
  STRUCTURE_ADD_FIELDS, STRUCTURE_ELEMENT_FIELD_KINDS,
  applyEntityEdits, emrFieldLabel,
} from '@/lib/emr-ui-helpers';

/**
 * dot-1489 residual dot-1475: fallback fields StructureAddView (cây rỗng)
 * cũ là trường Blys lạc Id/ysmc/ysbm/parentId/px/zt/remark + required
 * Table_EngLish_Name/Table_Name/Regex bị EntityForm nối thêm. Gốc
 * BlmlAdd.cshtml: hiện Table_EngLish_Name/Table_Name/Regex (bắt buộc) + Px, ẩn
 * Id/Bllx (Bllx do floating selector Table_Name gán), submit
 * BljgMainSubmitForm?keyValue= với postData đủ 6 trường đó vào
 * bl_ElementDomainEntity. Next chưa có selector nên Bllx hiện thành
 * trường nhập; Id ẩn không hiện.
 */
const root = join(__dirname, '..', '..');
const admin = readFileSync(join(root, 'src/components/EmrAdminViews145.tsx'), 'utf8');
const view = admin.slice(
  admin.indexOf('export function StructureAddView'),
  admin.indexOf('/** /quy-tac'),
);

describe('dot-1489 — StructureAddView fallback đúng BlmlAdd gốc', () => {
  it('fallback đúng trường gốc theo thứ tự, không còn trường lạc', () => {
    expect(STRUCTURE_ADD_FIELDS).toEqual(
      ['Table_EngLish_Name', 'Table_Name', 'Regex', 'Px', 'Bllx']);
    for (const junk of ['Id', 'ysmc', 'ysbm', 'parentId', 'px', 'zt', 'remark']) {
      expect(STRUCTURE_ADD_FIELDS, junk).not.toContain(junk);
    }
    expect(view).toContain('fields={sampleFieldsOf(rows) ?? STRUCTURE_ADD_FIELDS}');
    expect(view).not.toContain('ysmc');
  });

  it('required giữ nguyên 3 trường * gốc và đều nằm trong fallback', () => {
    expect(view).toContain(
      "requiredFields={['Table_EngLish_Name','Table_Name','Regex']}");
    for (const k of ['Table_EngLish_Name', 'Table_Name', 'Regex']) {
      expect(STRUCTURE_ADD_FIELDS).toContain(k);
    }
    // Px/Bllx không bắt buộc như gốc (Px không *, Bllx ẩn).
    expect(view).not.toMatch(/requiredFields=\{\[[^\]]*'(Px|Bllx)'/);
  });

  it('mọi trường fallback có nhãn thật', () => {
    const labels = Object.fromEntries(
      STRUCTURE_ADD_FIELDS.map((k) => [k, emrFieldLabel(k, fieldLabel)]));
    expect(labels).toEqual({
      Table_EngLish_Name: 'Tên bảng (tiếng Anh)',
      Table_Name: 'Tên bảng',
      Regex: 'Khớp biểu thức chính quy',
      Px: 'Thứ tự',
      Bllx: 'Loại văn bản',
    });
  });

  it('payload hợp lệ không đổi: Px/Bllx chuỗi giữ nguyên văn kể cả 001', () => {
    const entity = applyEntityEdits({}, {
      Table_EngLish_Name: 'bl_test', Table_Name: 'Bảng kiểm',
      Regex: '.*', Px: '001', Bllx: '001',
    }, STRUCTURE_ELEMENT_FIELD_KINDS);
    expect(entity).toEqual({
      Table_EngLish_Name: 'bl_test', Table_Name: 'Bảng kiểm',
      Regex: '.*', Px: '001', Bllx: '001',
    });
  });

  it('Px/Bllx trống bị bỏ khỏi payload như gốc gửi rỗng, submit giữ nguyên', () => {
    const entity = applyEntityEdits({}, {
      Table_EngLish_Name: 'bl_test', Table_Name: 'Bảng kiểm',
      Regex: '.*', Px: '', Bllx: '',
    }, STRUCTURE_ELEMENT_FIELD_KINDS);
    expect(entity).toEqual({
      Table_EngLish_Name: 'bl_test', Table_Name: 'Bảng kiểm', Regex: '.*',
    });
    expect(view).toContain(
      "submit('/api/emr/structure', { action: 'submit', entity, keyValue: '' }");
  });
});
