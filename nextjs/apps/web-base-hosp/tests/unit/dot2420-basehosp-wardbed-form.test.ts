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
 * cwlx*, cwdj* (dict BedGrade), jcbz checkbox checked,
 * cwf* + djyyjsf* + bszlf* + yymjkqjhf* (4 phí bắt buộc),
 * zt checkbox checked. Next cũ thiếu hẳn jcbz + 3 phí
 * djyyjsf/bszlf/yymjkqjhf (tạo mới ghi null, jcbz rơi mặc
 * định API "0" ngược checkbox gốc checked="1"), cwf không
 * required/không number, cwdj hiện cột lưới nhưng SQL lưới
 * GetPagintionList không select cwdj (cột luôn rỗng; lưới gốc
 * không có cwdj/cwf/px), px thừa (form/lưới gốc không có).
 */
const page = readFileSync(
  new URL('../../src/app/thanh-toan/giuong-benh/page.tsx', import.meta.url),
  'utf8',
);

describe('dot2420 SysWardBed form parity (A328/A332)', () => {
  it('đủ 4 phí bắt buộc gốc dạng number, ẩn cột lưới như Index gốc (cột phí comment-out)', () => {
    expect(page).toContain(
      "{ name: 'cwf', label: 'Phí giường bệnh', type: 'number', step: 'any', required: true, hideInTable: true }",
    );
    expect(page).toContain(
      "{ name: 'djyyjsf', label: 'Phụ thu bệnh viện theo hạng', type: 'number', step: 'any', required: true, hideInTable: true }",
    );
    expect(page).toContain(
      "{ name: 'bszlf', label: 'Phí điều trị phòng bệnh', type: 'number', step: 'any', required: true, hideInTable: true }",
    );
    expect(page).toContain(
      "{ name: 'yymjkqjhf', label: 'Phí lọc không khí tiệt khuẩn y tế', type: 'number', step: 'any', required: true, hideInTable: true }",
    );
  });

  it('jcbz checkbox mặc định tích như gốc, không hiện cột lưới', () => {
    expect(page).toContain(
      "{ name: 'jcbz', label: 'Cờ thêm giường', type: 'checkbox', defaultValue: '1', hideInTable: true }",
    );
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

  it('thứ tự fields: cột lưới Index gốc trước, rồi field form còn lại đúng Form gốc', () => {
    // fields dùng chung form+lưới: ưu tiên thứ tự cột lưới gốc
    // cwCode/cwmc/bqmc/bfNo/cwlx/zt nên mã/tên đứng trước
    // khu/phòng trong form (gốc bqCode/bfCode trước cwCode).
    const order = [
      'cwCode', 'cwmc', 'bqCode', 'bfCode', 'cwlx', 'cwdj',
      'jcbz', 'cwf', 'djyyjsf', 'bszlf', 'yymjkqjhf', 'zt',
    ];
    const idx = order.map((n) => page.indexOf(`name: '${n}'`));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
  });

  it('giữ action gốc: list/form/submit + select khu/phòng phụ thuộc', () => {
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
  });
});
