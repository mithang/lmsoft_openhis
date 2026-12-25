import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * dot-2420 (review vòng 20, ma trận A328 SysWardBed/Form +
 * A332 SysWardBed/Index PARTIAL): đối chiếu trực tiếp
 * Views/SysWardBed/Form.cshtml + Index.cshtml +
 * SysWardBedController.SubmitForm (jcbz/zt "true"->"1" else "0")
 * + HOSP.API BaseController.Settlement SysWardBed_SubmitForm
 * (ApplyFlag jcbz mặc định "0" khi vắng, Ent merge old).
 * Form gốc: OrganizeId*, bqCode*, bfCode*, cwCode*, cwmc*,
 * cwlx*, cwdj* (dict BedGrade), zt checkbox checked; khối
 * jcbz + 4 phí cwf/djyyjsf/bszlf/yymjkqjhf nằm trong comment
 * Razor @*...*@ (không render/không required — dot-2420 từng
 * đọc nhầm thành field bắt buộc, dot-2506 review69 sửa lại:
 * bỏ khỏi UI, tạo mới jcbz vắng rơi ApplyFlag API mặc định
 * "0" đúng controller gốc ép "0"). cwdj chỉ ở form (SQL lưới
 * GetPagintionList không select cwdj), px thừa bỏ.
 */
const page = readFileSync(
  new URL('../../src/app/thanh-toan/giuong-benh/page.tsx', import.meta.url),
  'utf8',
);

describe('dot2420 SysWardBed form parity (A328/A332, dot-2506 sửa)', () => {
  it('không jcbz, 4 phí chỉ cột lưới hideInForm (dot-2606 review103)', () => {
    const fieldsSeg = page.slice(
      page.indexOf('fields: ['),
      page.indexOf('], formAction'),
    );
    expect(fieldsSeg).not.toContain("name: 'jcbz'");
    for (const n of ['cwf', 'djyyjsf', 'bszlf', 'yymjkqjhf']) {
      expect(fieldsSeg).toMatch(new RegExp(`name: '${n}'[^}]*hideInForm: true`));
    }
  });

  it('cwdj chỉ ở form (dict BedGrade), lưới gốc/SQL lưới không có cwdj', () => {
    expect(page).toContain(
      "{ name: 'cwdj', label: 'Cấp giường bệnh', type: 'select', required: true, hideInTable: true, dictCode: 'BedGrade' }",
    );
  });

  it('bỏ px thừa (form/lưới gốc không có), zt nhãn Hiệu lực như gốc', () => {
    expect(page).not.toContain("name: 'px'");
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
  });

  it('thứ tự form gốc khu/phòng/mã/tên/loại/cấp/hiệu lực, nhãn Mã/Tên', () => {
    const order = ['bqCode', 'bfCode', 'cwCode', 'cwmc', 'cwlx', 'cwdj', 'zt'];
    const idx = order.map((n) => page.indexOf(`name: '${n}'`));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
    expect(page).toContain("{ name: 'cwCode', label: 'Mã', required: true, placeholder: '' }");
    expect(page).toContain("{ name: 'cwmc', label: 'Tên', required: true, placeholder: '' }");
  });

  it('giữ action gốc list/form/submit + select khu/phòng, không Xóa', () => {
    for (const a of [
      'SysWardBed_GetGridJson',
      'SysWardBed_GetFormJson',
      'SysWardBed_SubmitForm',
      'SysWardBed_GetWardBindSelect',
      'SysWardRoom_GetWardRoomValidSelect',
    ]) {
      expect(page).toContain(a);
    }
    expect(page).toContain("optionsDependsOn: 'bqCode'");
    expect(page).not.toContain('deleteAction:');
  });
});
