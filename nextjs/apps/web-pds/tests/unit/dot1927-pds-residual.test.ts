import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1927 (stacked dot-1917 3584ee4a8, base V2.2 544f734ca) —
 * verify-1917 PASS (tĩnh) xuất hiện trong vòng, kiểm tra lại trước
 * commit — không fix-forward bắt buộc. Rà label/placeholder còn
 * lại từng view gốc, chỉ sửa lệch chắc chắn có bằng chứng
 * formTitle/colModel + endpoint:
 * - danh-muc-he-thong form/header đúng SysMedicineAdd/Index:
 *   zxdw 'Đơn vị nhỏ nhất', py 'Chữ đầu pinyin', ypgg 'Quy cách
 *   thuốc', ycmc 'Tên nhà máy dược', jl 'Hệ số chuyển đổi liều',
 *   zycldw/mzcldw 'Đơn vị lẻ nội/ngoại trú'.
 * - duyet-gia form gửi yêu cầu đúng PriceAdjustmentRequest
 *   (SubmitRequuest): pfj 'Giá bán buôn', lsj 'Giá bán lẻ', ypfj
 *   'Giá bán buôn gốc', ylsj 'Giá lẻ gốc', tzwj 'Tệp thực hiện',
 *   zxsj 'Thời gian thực hiện'; header lưới '…mới' giữ colModel.
 * - khang-sinh form/filter/placeholder đúng AntibioticType
 *   SettingForm/Query: typeName 'Tên phân loại', typelevel 'Cấp
 *   phân loại'; zt giữ nguyên chờ parent.
 * Rà giữ nguyên: tu-dien form đúng syyy/Fypz/KsFypz Form,
 * phuong-thuc-xuat-nhap không có lưới gốc (không bằng chứng),
 * placeholder 4 chỗ/fpzt/zt/#106/gys/UpdateFph/lsze không đụng;
 * money2 = 23. Khóa cũ cập nhật literal: dot231/dot1680/dot1694,
 * không nới assert.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (src: string, lit: string) => src.split(lit).length - 1;

describe('dot-1927 PDS label form/header/placeholder còn lại đúng gốc', () => {
  it('gốc: SysMedicineAdd/Index, PriceAdjustmentRequest, AntibioticType', () => {
    const add = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/SysMedicine/SysMedicineAdd.cshtml',
    );
    for (const lit of [
      'Chữ đầu pinyin:',
      'id="py" name="py"',
      'Tên nhà máy dược:',
      'id="ycmc" name="ycmc"',
      'Quy cách thuốc:',
      'id="ypgg" name="ypgg"',
      'Hệ số chuyển đổi liều:',
      'id="jl" name="jl"',
      'Đơn vị nhỏ nhất:',
      'id="zxdw" name="zxdw"',
    ]) expect(add).toContain(lit);

    const index = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/SysMedicine/Index.cshtml',
    );
    for (const lit of [
      "{ label: 'Đơn vị lẻ ngoại trú', name: 'mzcldw', width: 115, align: 'left' }",
      "{ label: 'Đơn vị lẻ nội trú', name: 'zycldw', width: 100, align: 'left' }",
    ]) expect(index).toContain(lit);

    const req = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/DrugStorage/PriceAdjustmentRequest.cshtml',
    );
    expect(req).toContain('url: "/DrugStorage/SubmitRequuest"');
    expect(req).toContain(
      'data: { ypCode: $("#hidden_ypCode").val(), pfj: $("#txtPFJ").val(), lsj: $("#txtLSJ").val(), ypfj: $("#txtYPFJ").val(), ylsj: $("#txtYLSJ").val(), tzwj: $("#txtZXWJ").val(), zxsj: $("#txtZXSJ").val() }',
    );
    for (const lit of [
      'formTitle"><span class="required">*</span>Giá bán buôn</th>',
      'formTitle"><span class="required">*</span>Giá bán lẻ</th>',
      'formTitle"><span class="required">*</span>Tệp thực hiện</th>',
      'formTitle"><span class="required">*</span>Thời gian thực hiện</th>',
      'formTitle">Giá bán buôn gốc</th>',
      'formTitle">Giá lẻ gốc</th>',
    ]) expect(req).toContain(lit);

    const ksForm = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/AntibioticType/AntibioticTypeSettingForm.cshtml',
    );
    expect(ksForm).toContain('formTitle">Cấp phân loại:</td>');
    expect(ksForm).toContain(
      'formTitle"><span class="required">*</span>Tên phân loại:</td>',
    );
    const ksQuery = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/AntibioticType/AntibioticTypeQuery.cshtml',
    );
    expect(count(ksQuery, "{ label: 'Tên phân loại', name: 'typeName', width: 150, align: 'left' }")).toBe(2);
    expect(count(ksQuery, "label: 'Cấp phân loại', name: 'typelevel', width: 100, align: 'left',")).toBe(2);
  });

  it('FE: 3 trang label mới, header lưới duyet-gia + zt khang-sinh giữ', () => {
    const dm = readApp('src/app/danh-muc-he-thong/page.tsx');
    for (const lit of [
      "{ key: 'zxdw', header: 'Đơn vị nhỏ nhất' }",
      "{ name: 'py', label: 'Chữ đầu phiên âm', required: true }",
      "{ name: 'ypgg', label: 'Quy cách thuốc', required: true }",
      "{ name: 'ycmc', label: 'Tên nhà máy dược', required: true }",
      "{ name: 'jl', label: 'Hệ số chuyển đổi liều', type: 'number', required: true }",
      "{ name: 'zycldw', label: 'Đơn vị lẻ nội trú', required: true, placeholder: 'Đơn vị nội trú' }",
      "{ name: 'mzcldw', label: 'Đơn vị lẻ ngoại trú', required: true, placeholder: 'Đơn vị ngoại trú' }",
      "submitEndpoint: '/api/SysMedicine/submitForm'",
    ]) expect(dm).toContain(lit);
    for (const stale of [
      "header: 'Đơn vị nhỏ' }",
      "label: 'Chữ đầu mã vần'",
      "label: 'Quy cách', required",
      "label: 'Nhà sản xuất', required",
      "label: 'Liều lượng'",
      "label: 'Đơn vị tháo lẻ",
    ]) expect(dm).not.toContain(stale);

    const dg = readApp('src/app/duyet-gia/page.tsx');
    for (const lit of [
      "endpoint: '/api/DrugStorage/SubmitRequuest'",
      "{ name: 'pfj', label: 'Giá bán buôn', type: 'number', step: 'any', required: true }",
      "{ name: 'lsj', label: 'Giá bán lẻ', type: 'number', step: 'any', required: true }",
      "{ name: 'ypfj', label: 'Giá bán buôn gốc', type: 'number', step: 'any', required: true }",
      "{ name: 'ylsj', label: 'Giá lẻ gốc', type: 'number', step: 'any', required: true }",
      "{ name: 'tzwj', label: 'Tệp thực hiện', required: true }", // dot-1942: required đúng gốc * + CheckData
      "{ name: 'zxsj', label: 'Thời gian thực hiện', type: 'date', required: true, defaultValue: tomorrow }",
      // Header lưới duyệt/lịch sử '…mới' đúng colModel — giữ nguyên.
      "{ key: 'pfj', header: 'Giá bán buôn mới' }",
      "{ key: 'lsj', header: 'Giá lẻ mới' }",
    ]) expect(dg).toContain(lit);
    for (const stale of [
      "label: 'Giá buôn mới'",
      "label: 'Giá lẻ mới', type: 'number'",
      "label: 'Giá buôn cũ'",
      "label: 'Giá lẻ cũ'",
      "label: 'Văn bản điều chỉnh'",
      "label: 'Thời gian hiệu lực'",
    ]) expect(dg).not.toContain(stale);

    const ks = readApp('src/app/khang-sinh/page.tsx');
    for (const lit of [
      "{ name: 'typeName', label: 'Tên phân loại', required: true }",
      "{ name: 'typelevel', label: 'Cấp phân loại', defaultValue: '1', options: [",
      "searchPlaceholder: 'Tên phân loại',",
      "listEndpoint: '/api/AntibioticType/SelectGridList'",
      // zt chờ parent — giữ nguyên, không đụng vòng này.
      "{ key: 'zt', header: 'Trạng thái', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } }",
    ]) expect(ks).toContain(lit);
    for (const stale of [
      "label: 'Tên loại kháng sinh'",
      "label: 'Cấp loại'",
      "searchPlaceholder: 'Tên nhóm kháng sinh'",
    ]) expect(ks).not.toContain(stale);
  });

  it('khóa cũ không stale; money2 tổng portal giữ 23', () => {
    const stale: Array<[string, string]> = [
      ['tests/unit/dot231-number-fields.test.ts', "label: 'Giá buôn mới'"],
      ['tests/unit/dot1680-pds-residual.test.ts', "label: 'Cấp loại'"],
      ['tests/unit/dot1694-pds-residual.test.ts', "label: 'Cấp loại'"],
    ];
    for (const [rel, lit] of stale) expect(readApp(rel), rel).not.toContain(lit);
    expect(readApp('tests/unit/dot231-number-fields.test.ts')).toContain(
      "{ name: 'pfj', label: 'Giá bán buôn', type: 'number', step: 'any', required: true }",
    );

    let money2 = 0;
    const walk = (dir: string) => {
      for (const entry of readdirSync(join(process.cwd(), dir), { withFileTypes: true })) {
        const rel = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(rel);
        else if (entry.name.endsWith('.tsx')) money2 += count(readApp(rel), `format: 'money2'`);
      }
    };
    walk('src/app');
    expect(money2).toBe(23);
  });
});
