import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  NURSING_CHECKBOX_FIELDS, applyEntityEdits, normalizeNursingCheckboxFields,
} from '@/lib/emr-ui-helpers';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

/**
 * dot-1446 — residual dot-1407, truy gốc lại:
 * 1. Checkbox điều dưỡng 6 trường string (bl_hljl_yb/wz/ss): web gốc
 *    formSerialize post boolean -> 'true'/'false' khi ghi, preload nhận
 *    cả 'true'/'1'. '1'/'0' không phải dạng ghi gốc nên KHÔNG map sang
 *    '1'/'0'; sửa lệch thật: tạo mới/gốc null không chạm checkbox trước
 *    đây bị bỏ field (null), '1'/'0' cũ không chạm giữ dạng cũ — gốc
 *    luôn post đủ 6 boolean mỗi lần lưu nên chuẩn hóa khi lưu phiếu.
 * 2. applyEntityEdits xóa trắng trường gốc số: bỏ field thay vì ''.
 *    Nullable (qx/ListSource/yslx/px/SSLX/SQZBSJT/BasyVO decimal?) bỏ =
 *    null insert/giữ cũ update skip-null; không-nullable (Id/Zt/detail
 *    int/ZDOrder/SSOrder/NL) '' lỗi deserialize (harness dot-1407),
 *    bỏ = mặc định 0. Không gửi null (chưa chứng minh bind số
 *    không-nullable, helper generic không biết DTO).
 */
describe('dot-1446 nursing checkbox + numeric clear', () => {
  it('6 trường checkbox đúng danh sách entity gốc', () => {
    expect([...NURSING_CHECKBOX_FIELDS]).toEqual([
      'zbdmbz', 'fcssaqb', 'shssaqb', 'fcssfxpgb', 'shssfxpgb', 'glbz',
    ]);
  });

  it('normalize: dạng cũ 1/0 và dạng gốc true/false đều về true/false khi lưu', () => {
    const out = normalizeNursingCheckboxFields({
      zyh: '01000', zbdmbz: '1', fcssaqb: '0', shssaqb: 'true',
      fcssfxpgb: 'false', shssfxpgb: true, glbz: 1,
    });
    expect(out).toEqual({
      zyh: '01000', zbdmbz: 'true', fcssaqb: 'false', shssaqb: 'true',
      fcssfxpgb: 'false', shssfxpgb: 'true', glbz: 'true',
    });
  });

  it('normalize: tạo mới/thiếu/null/rỗng không chạm checkbox -> false đủ 6 trường như gốc post boolean', () => {
    const out = normalizeNursingCheckboxFields({ zyh: '01000', zbdmbz: null, glbz: '' });
    for (const k of NURSING_CHECKBOX_FIELDS) expect(out[k]).toBe('false');
    expect(out.zyh).toBe('01000');
  });

  it('numeric gốc số xóa trắng -> bỏ field (không gửi \'\', không gửi null)', () => {
    // Không-nullable: ZDOrder/SSOrder/Zt/NL — '' lỗi deserialize backend.
    expect(applyEntityEdits({ ZDOrder: 2, JBMC: 'x' }, { ZDOrder: '', JBMC: 'x' }))
      .toEqual({ JBMC: 'x' });
    expect(applyEntityEdits({ Zt: 1 }, { Zt: '   ' })).toEqual({});
    expect(applyEntityEdits({ NL: 40.5 }, { NL: '' })).toEqual({});
    // Nullable: qx int?/px int?/SQZBSJT decimal? — bỏ = null/giữ cũ.
    expect(applyEntityEdits({ qx: 1 }, { qx: '' })).toEqual({});
    expect(applyEntityEdits({ px: 3 }, { px: '' })).toEqual({});
    expect(applyEntityEdits({ SQZBSJT: 1.5 }, { SQZBSJT: '' })).toEqual({});
    const out = applyEntityEdits({ px: 1 }, { px: '' });
    expect('px' in out).toBe(false);
  });

  it('numeric sửa giá trị thật vẫn ép số; chuỗi/bool gốc xóa trắng giữ nguyên chính sách cũ', () => {
    expect(applyEntityEdits({ px: 1 }, { px: '5' })).toEqual({ px: 5 });
    expect(applyEntityEdits({ px: 1 }, { px: '0' })).toEqual({ px: 0 });
    // Gốc chuỗi xóa trắng là xóa thật '' (vd trường text nursing).
    expect(applyEntityEdits({ xm: 'cũ' }, { xm: '' })).toEqual({ xm: '' });
    expect(applyEntityEdits({ zt: true }, { zt: 'false' })).toEqual({ zt: false });
    // Trường mới trống vẫn bỏ (dot-1407), chuỗi số mới giữ chuỗi
    // (Newtonsoft bind được; residual riêng, không đổi ở vòng này).
    expect(applyEntityEdits({}, { Zt: '', Px: '2' })).toEqual({ Px: '2' });
  });

  it('wiring: nursing lưu qua normalize, Field preload 1/true + toggle true/false', () => {
    const nursing = read('src/components/EmrNursingViews145.tsx');
    expect(nursing).toContain('entity: normalizeNursingCheckboxFields(entity)');
    expect(nursing).toContain('...NURSING_CHECKBOX_FIELDS');
    for (const k of NURSING_CHECKBOX_FIELDS) {
      expect(nursing).toContain(`${k}: 'checkbox'`);
    }
    const ui = read('src/components/EmrUi.tsx');
    expect(ui).toContain("checked={value === 'true' || value === '1'}");
    expect(ui).toContain("e.target.checked ? 'true' : 'false'");
    expect(ui).not.toContain("e.target.checked ? '1' : '0'");
  });
});
