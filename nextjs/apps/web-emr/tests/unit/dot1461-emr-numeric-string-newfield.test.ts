import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BASY_BASIC_FIELD_KINDS, BASY_DIAG_FIELD_KINDS, BASY_OP_FIELD_KINDS, BLCTGL_FIELD_KINDS,
  BLYS_FIELD_KINDS, HLJL_FIELD_KINDS, NURSING_FIELD_KINDS, RULES_FIELD_KINDS,
  STRUCTURE_DETAIL_FIELD_KINDS, STRUCTURE_ELEMENT_FIELD_KINDS, TEMPLATE_DUTY_FIELD_KINDS,
  applyEntityEdits, entityFieldKindError,
} from '@/lib/emr-ui-helpers';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

/**
 * dot-1461 — residual dot-1453: trường MỚI nhập '2.5' giữ chuỗi vì helper
 * không biết DTO đích int/decimal/string, ép Number phá mã '001'.
 * Audit DTO đích từng EntityForm (EmrRequests.cs + entity/VO/DTO): tên
 * trùng nhau khác kiểu giữa DTO (Px string bl_ElementDomain / int detail,
 * Id int structure / string Blys, Zt int structure / zt string Blctgl,
 * qx int? Blctgl / QX decimal? BasyVO, NL decimal BasyVO / nl string
 * Hljl) nên metadata khai theo form/DTO, không map toàn cục. Form khai
 * fieldKinds: int chặn '2.5' tiếng Việt + convert Number, decimal nhận
 * '2.5', mã string giữ '001'. Không khai -> hành vi cũ (không đoán).
 */
describe('dot-1461 chuỗi số trường mới theo metadata DTO đích', () => {
  it('map theo DTO phân biệt tên trùng khác kiểu (không map toàn cục)', () => {
    expect(STRUCTURE_ELEMENT_FIELD_KINDS.Px).toBe('string');
    expect(STRUCTURE_DETAIL_FIELD_KINDS.Px).toBe('int');
    expect(STRUCTURE_ELEMENT_FIELD_KINDS.Id).toBe('int');
    expect(BLYS_FIELD_KINDS.Id).toBe('string');
    expect(STRUCTURE_ELEMENT_FIELD_KINDS.Zt).toBe('int');
    expect(BLCTGL_FIELD_KINDS.zt).toBe('string');
    expect(BLCTGL_FIELD_KINDS.qx).toBe('int');
    expect(BASY_BASIC_FIELD_KINDS.QX).toBe('decimal');
    expect(BASY_BASIC_FIELD_KINDS.NL).toBe('decimal');
    expect(HLJL_FIELD_KINDS.nl).toBe('string');
    expect(NURSING_FIELD_KINDS.tw).toBe('string');
    expect(RULES_FIELD_KINDS.rulesDay).toBe('int');
    expect(BASY_DIAG_FIELD_KINDS.ZDOrder).toBe('int');
    expect(BASY_OP_FIELD_KINDS.SQZBSJT).toBe('decimal');
    expect(TEMPLATE_DUTY_FIELD_KINDS.ctrlLevel).toBe('int');
  });

  it("'2.5' vào int trường mới -> lỗi validate; vào decimal/string -> không lỗi", () => {
    expect(entityFieldKindError({ ZDOrder: '2.5' }, BASY_DIAG_FIELD_KINDS))
      .toEqual({ key: 'ZDOrder', kind: 'int' });
    expect(entityFieldKindError({ rulesDay: '2.5' }, RULES_FIELD_KINDS))
      .toEqual({ key: 'rulesDay', kind: 'int' });
    expect(entityFieldKindError({ SQZBSJT: '2.5' }, BASY_OP_FIELD_KINDS)).toBeNull();
    expect(entityFieldKindError({ NL: '2.5' }, BASY_BASIC_FIELD_KINDS)).toBeNull();
    expect(entityFieldKindError({ Px: '2.5' }, STRUCTURE_ELEMENT_FIELD_KINDS)).toBeNull();
    expect(entityFieldKindError({ Px: '2.5' }, STRUCTURE_DETAIL_FIELD_KINDS))
      .toEqual({ key: 'Px', kind: 'int' });
    // Sinh hiệu điều dưỡng là string DTO: nhiệt độ 36.5 không bị chặn.
    expect(entityFieldKindError({ tw: '36.5', ml: '001' }, NURSING_FIELD_KINDS)).toBeNull();
    // Dạng sai khác: chữ/hex/dấu phẩy/tràn/ngoài Int32 đều lỗi, rỗng không lỗi.
    expect(entityFieldKindError({ ZDOrder: 'abc' }, BASY_DIAG_FIELD_KINDS)?.kind).toBe('int');
    expect(entityFieldKindError({ ZDOrder: '2.0' }, BASY_DIAG_FIELD_KINDS)?.kind).toBe('int');
    expect(entityFieldKindError({ ZDOrder: '2147483648' }, BASY_DIAG_FIELD_KINDS)?.kind).toBe('int');
    expect(entityFieldKindError({ NL: '2,5' }, BASY_BASIC_FIELD_KINDS)?.kind).toBe('decimal');
    expect(entityFieldKindError({ NL: '0x10' }, BASY_BASIC_FIELD_KINDS)?.kind).toBe('decimal');
    expect(entityFieldKindError({ NL: '1e999' }, BASY_BASIC_FIELD_KINDS)?.kind).toBe('decimal');
    expect(entityFieldKindError({ ZDOrder: '', NL: '  ' }, BASY_DIAG_FIELD_KINDS)).toBeNull();
    // Không khai metadata: không đoán, không lỗi (hành vi cũ).
    expect(entityFieldKindError({ Px: '2.5' })).toBeNull();
    expect(entityFieldKindError({ unknownField: '2.5' }, BASY_DIAG_FIELD_KINDS)).toBeNull();
  });

  it('convert int/decimal trường mới + gốc null thành Number, mã 001 giữ nguyên', () => {
    expect(applyEntityEdits({}, { ZDOrder: '2', JBDM: '001', zt: '001' }, BASY_DIAG_FIELD_KINDS))
      .toEqual({ ZDOrder: 2, JBDM: '001', zt: '001' });
    expect(applyEntityEdits({ NL: null, XZZYB: null }, { NL: '2.5', XZZYB: '001' }, BASY_BASIC_FIELD_KINDS))
      .toEqual({ NL: 2.5, XZZYB: '001' });
    expect(applyEntityEdits({}, { Px: '001' }, STRUCTURE_ELEMENT_FIELD_KINDS)).toEqual({ Px: '001' });
    expect(applyEntityEdits({}, { Px: '001' }, STRUCTURE_DETAIL_FIELD_KINDS)).toEqual({ Px: 1 });
    expect(applyEntityEdits({}, { tw: '36.5', zyh: '001' }, NURSING_FIELD_KINDS))
      .toEqual({ tw: '36.5', zyh: '001' });
    // Gốc số nhưng DTO string (dòng mẫu trả số): gửi lại chuỗi đúng DTO.
    expect(applyEntityEdits({ zt: 1 }, { zt: '001' }, BLCTGL_FIELD_KINDS)).toEqual({ zt: '001' });
    expect(applyEntityEdits({ zt: 1 }, { zt: '' }, BLCTGL_FIELD_KINDS)).toEqual({ zt: '' });
    // Sai dạng giữ chuỗi tại helper (EntityForm đã chặn) — không tự sửa.
    expect(applyEntityEdits({}, { ZDOrder: '2.5' }, BASY_DIAG_FIELD_KINDS)).toEqual({ ZDOrder: '2.5' });
    // Không khai kinds: khóa hành vi cũ dot-1453 nguyên vẹn.
    expect(applyEntityEdits({}, { Px: '2.5', code: '001' })).toEqual({ Px: '2.5', code: '001' });
  });

  it('xóa trắng int/decimal bỏ field kể cả gốc null/string; string giữ xóa thật', () => {
    expect(applyEntityEdits({ ZDOrder: null }, { ZDOrder: '   ' }, BASY_DIAG_FIELD_KINDS)).toEqual({});
    expect(applyEntityEdits({ NL: '40' }, { NL: '' }, BASY_BASIC_FIELD_KINDS)).toEqual({});
    expect(applyEntityEdits({ JBDM: '001' }, { JBDM: '' }, BASY_DIAG_FIELD_KINDS)).toEqual({ JBDM: '' });
    expect(applyEntityEdits({}, { ZDOrder: '', JBDM: '' }, BASY_DIAG_FIELD_KINDS)).toEqual({});
  });

  it('mọi EntityForm khai fieldKinds đúng DTO; EntityForm chặn tiếng Việt', () => {
    const ui = read('src/components/EmrUi.tsx');
    expect(ui).toContain('entityFieldKindError(edits, fieldKinds)');
    expect(ui).toContain('phải là số nguyên');
    expect(ui).toContain('applyEntityEdits(initial, edits, fieldKinds)');
    const admin = read('src/components/EmrAdminViews145.tsx');
    expect(admin).toContain('editing.detail ? STRUCTURE_DETAIL_FIELD_KINDS : STRUCTURE_ELEMENT_FIELD_KINDS');
    expect(admin).toContain('fieldKinds={RULES_FIELD_KINDS}');
    expect(admin).toContain('fieldKinds={BLCTGL_FIELD_KINDS}');
    expect(admin).toContain('fieldKinds={TEMPLATE_DUTY_FIELD_KINDS}');
    const nursing = read('src/components/EmrNursingViews145.tsx');
    expect(nursing).toContain('fieldKinds={NURSING_FIELD_KINDS}');
    expect(nursing).toContain('fieldKinds={HLJL_FIELD_KINDS}');
    const record = read('src/components/EmrRecordViews145.tsx');
    expect(record).toContain('fieldKinds={BLYS_FIELD_KINDS}');
    expect(record).toContain('fieldKinds={BASY_BASIC_FIELD_KINDS}');
    expect(record).toContain('fieldKinds={BASY_DIAG_FIELD_KINDS}');
    expect(record.match(/fieldKinds=\{BASY_OP_FIELD_KINDS\}/g)).toHaveLength(2);
    expect(record).toContain('fieldKinds={fieldKinds}');
  });
});
