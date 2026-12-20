import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1765 (stacked dot-1757 70a60f79f) — residual kho-duoc thứ tự/
 * nhãn + form thiếu field gốc PharmacyDepartment Index/Form:
 * lưới đảo yfbmCode 'Mã bộ phận' trước yfbmmc 'Tên bộ phận' (gốc
 * yfbmmc 'Tên' trước yfbmCode 'Mã'); form thiếu ynwbz/fybz (checkbox
 * gốc checked 'Trong viện'/'Cho phép phát thuốc') nên không đặt
 * được 0, yjbmjb nhập number tự do (gốc select cấp 1/2, backend
 * chỉ nhận 1/2), nhãn ksCode/mzzybz/py lệch formTitle gốc, zt
 * không default (checkbox gốc checked). Backend submitForm đã
 * MapFlag fybz/ynwbz/zt (1/0/true/false), tạo mới mặc định '1',
 * sửa giữ giá trị cũ nếu vắng; VO có ynwbz/fybz + GetGridJson
 * select * nên sửa prefill giá trị thật từ row. ParityPanel không
 * có checkbox nên cờ gốc dùng select 1/0 default '1' như zt.
 * Không đụng Shell/HO71/#106/gys/backend.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1765 PDS kho-duoc thứ tự/nhãn lưới + form đúng gốc', () => {
  it('gốc: Index yfbmmc Tên trước yfbmCode Mã; Form đủ field/nhãn/options', () => {
    const index = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDepartment/Index.cshtml',
    );
    expect(index).toContain("{ label: 'Tên', name: 'yfbmmc'");
    expect(index).toContain('{ label: "Mã", name: "yfbmCode"');
    expect(index.indexOf("name: 'yfbmmc'")).toBeLessThan(
      index.indexOf('name: "yfbmCode"'),
    );
    const form = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDepartment/Form.cshtml',
    );
    expect(form).toContain('Mã khoa tương ứng:');
    expect(form).toContain('Cờ trong/ngoài viện:');
    expect(form).toContain(
      '<input id="ynwbz" name="ynwbz" type="checkbox" checked="checked"><label for="ynwbz">Trong viện</label>',
    );
    expect(form).toContain('Cấp khoa dược:');
    expect(form).toContain('<option value="1">Khoa dược cấp 1</option>');
    expect(form).toContain('<option value="2">Khoa dược cấp 2</option>');
    expect(form).toContain('Cờ phát thuốc:');
    expect(form).toContain(
      '<input id="fybz" name="fybz" type="checkbox" checked="checked"><label for="fybz">Cho phép phát thuốc</label>',
    );
    expect(form).toContain('Cờ ngoại trú/nội trú:');
    expect(form).toContain('Chữ đầu pinyin:');
    const api = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PharmacyDepartmentController.cs',
    );
    expect(api).toContain('var fybz = MapFlag(entity.fybz);');
    expect(api).toContain('var ynwbz = MapFlag(entity.ynwbz);');
    expect(api).toContain('entity.fybz = MapFlag(entity.fybz) ?? "1";');
    expect(api).toContain('entity.ynwbz = MapFlag(entity.ynwbz) ?? "1";');
    expect(api).toContain('if (entity.yjbmjb != 1 && entity.yjbmjb != 2)');
    const vo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/ValueObjects/PharmacyDrugStorage/SysPharmacyDepartmentVO.cs',
    );
    expect(vo).toContain('public string ynwbz');
    expect(vo).toContain('public string fybz');
  });

  it('kho-duoc: lưới Tên trước Mã; form đủ ynwbz/fybz, yjbmjb select, nhãn gốc', () => {
    const kd = readApp('src/app/kho-duoc/page.tsx');
    expect(kd).toContain("{ key: 'yfbmmc', header: 'Tên' }");
    expect(kd).toContain("{ key: 'yfbmCode', header: 'Mã' }");
    expect(kd.indexOf("{ key: 'yfbmmc'")).toBeLessThan(
      kd.indexOf("{ key: 'yfbmCode'"),
    );
    expect(kd).not.toContain("header: 'Mã bộ phận'");
    expect(kd).not.toContain("header: 'Tên bộ phận'");
    expect(kd).toContain("{ name: 'yfbmmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }");
    expect(kd).toContain("{ name: 'yfbmCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }");
    expect(kd).toContain(
      "{ name: 'ksCode', label: 'Mã khoa tương ứng', required: true, placeholder: 'Vui lòng nhập mã khoa' }",
    );
    expect(kd).toContain(
      "{ name: 'ynwbz', label: 'Cờ trong/ngoài viện', type: 'select', defaultValue: '1', options: [{ value: '1', label: 'Trong viện' }, { value: '0', label: 'Ngoài viện' }] }",
    );
    expect(kd).toContain(
      "{ name: 'yjbmjb', label: 'Cấp khoa dược', type: 'select', required: true, options: [",
    );
    expect(kd).toContain("{ value: '1', label: 'Khoa dược cấp 1' }");
    expect(kd).toContain("{ value: '2', label: 'Khoa dược cấp 2' }");
    expect(kd).not.toContain("{ name: 'yjbmjb', label: 'Cấp khoa dược', type: 'number'");
    expect(kd).toContain(
      "{ name: 'fybz', label: 'Cờ phát thuốc', type: 'select', defaultValue: '1', options: [{ value: '1', label: 'Cho phép phát thuốc' }, { value: '0', label: 'Không cho phép phát thuốc' }] }",
    );
    expect(kd).toContain(
      "{ name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, options: [",
    );
    expect(kd).toContain("{ name: 'py', label: 'Chữ đầu phiên âm', required: true }");
    expect(kd).not.toContain("label: 'Chữ đầu mã vần'");
    expect(kd).toContain(
      "{ name: 'zt', label: 'Trạng thái', type: 'select', defaultValue: '1', options: [{ value: '1', label: 'Đang dùng' }, { value: '0', label: 'Đã tắt' }] }",
    );
    const order = [
      'yfbmmc', 'yfbmCode', 'ksCode', 'ynwbz', 'yjbmjb',
      'fybz', 'mzzybz', 'py', 'px', 'zt',
    ];
    for (let i = 1; i < order.length; i++) {
      expect(kd.indexOf(`{ name: '${order[i - 1]}'`)).toBeLessThan(
        kd.indexOf(`{ name: '${order[i]}'`),
      );
    }
  });

  it('giữ nguyên: cột thêm/endpoint/key/placeholder', () => {
    const kd = readApp('src/app/kho-duoc/page.tsx');
    expect(kd).toContain("{ key: 'mzzybz', header: 'Cờ ngoại trú/nội trú'");
    expect(kd).toContain("{ key: 'yjbmjb', header: 'Cấp khoa dược', align: 'center' }");
    expect(kd).toContain(
      "listEndpoint: '/api/PharmacyDepartment/GetGridJson', paged: true,",
    );
    expect(kd).toContain("submitEndpoint: '/api/PharmacyDepartment/submitForm'");
    expect(kd).toContain("rowKey: 'yfbmId'");
    expect(kd).toContain("searchPlaceholder: 'Tên/Mã/Chữ đầu phiên âm'");
  });
});
