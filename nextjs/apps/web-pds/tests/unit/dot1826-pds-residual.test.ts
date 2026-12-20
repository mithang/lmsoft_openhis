import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1826 (stacked dot-1820 b30bbdcf7; verify-1820 PASS tĩnh xuất hiện
 * trong vòng, không fix-forward bắt buộc — lsze money2 là parent-quyết
 * nên không đụng) — quay-thuoc bổ sung cột audit gốc còn thiếu
 * CreatorCode 'Người tạo'/CreateTime 'Thời gian tạo' sau zt đúng
 * colModel PharmacyWindow/Index. Trước FE chỉ yfckCode/yfckmc/px/zt
 * nên không đối chiếu được người/thời gian tạo cửa sổ phát thuốc.
 * SQL GetPagintionList select yfck.CreateTime/yfck.CreatorCode và
 * PharmacyWindowVO đủ field nên dữ liệu thật, không sửa backend.
 * LastModifierCode 'Sửa cuối'/LastModifyTime 'Thời gian sửa cuối' gốc
 * chưa thêm: SQL danh sách không select và PharmacyWindowVO không có
 * 2 field này (chỉ SysPharmacyWindowVO của form có) — cần sửa backend
 * riêng, không bịa cột rỗng. Không đụng Shell/HO71/#106/gys/zsm-sfcl
 * inline/UpdateFph/shzt-mặc-định/lsze-money2.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1826 PDS cột audit CreatorCode/CreateTime quay-thuoc gốc PharmacyWindow', () => {
  it('gốc: colModel có CreatorCode/CreateTime sau zt, rồi LastModifierCode/LastModifyTime', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyWindow/Index.cshtml',
    );
    let at = -1;
    for (const lit of [
      `{ label: "Hiệu lực", name: "zt"`,
      `{ label: 'Người tạo', name: 'CreatorCode', width: 60, align: 'left' }`,
      `{ label: 'Thời gian tạo', name: 'CreateTime', width: 80, align: 'left', formatter: "date", formatoptions: { srcformat: 'Y-m-d', newformat: 'Y-m-d' } }`,
      `{ label: 'Sửa cuối', name: 'LastModifierCode', width: 60, align: 'left' }`,
      `{ label: 'Thời gian sửa cuối', name: 'LastModifyTime', width: 80, align: 'left', formatter: "date", formatoptions: { srcformat: 'Y-m-d', newformat: 'Y-m-d' } }`,
    ]) {
      const idx = view.indexOf(lit);
      expect(idx, lit).toBeGreaterThan(at);
      at = idx;
    }
  });

  it('SQL/VO: GetPagintionList select CreateTime/CreatorCode, VO đủ field, không LastModifier', () => {
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/SysPharmacyWindowDmnService.cs',
    );
    const start = svc.indexOf('public IList<PharmacyWindowVO> GetPagintionList');
    const sql = svc.slice(start);
    expect(sql).toContain(
      'select yfck.yfckId,yfck.yfckCode,yfck.yfckmc,yfck.zt,yfck.px,yfck.CreateTime,yfck.CreatorCode',
    );
    expect(sql).not.toContain('LastModifierCode');
    expect(sql).not.toContain('LastModifyTime');

    const vo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/ValueObjects/PharmacyDrugStorage/PharmacyWindowVO.cs',
    );
    expect(vo).toContain('public string CreatorCode { get; set; }');
    expect(vo).toContain('public DateTime CreateTime { get; set; }');
    expect(vo).not.toContain('LastModifierCode');
    expect(vo).not.toContain('LastModifyTime');
  });

  it('FE: quay-thuoc 6 cột đúng thứ tự, không cột LastModifier bịa, endpoint/form giữ nguyên', () => {
    const src = readApp('src/app/quay-thuoc/page.tsx');
    let at = -1;
    for (const lit of [
      // dot-1846: yfckmc trước yfckCode đúng thứ tự gốc Index/Form.
      "{ key: 'yfckmc', header: 'Tên cửa sổ' }",
      "{ key: 'yfckCode', header: 'Mã cửa sổ' }",
      "{ key: 'px', header: 'Sắp xếp', align: 'right' }",
      "{ key: 'zt', header: 'Hiệu lực', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } }",
      "{ key: 'CreatorCode', header: 'Người tạo' }",
      "{ key: 'CreateTime', header: 'Thời gian tạo' }",
    ]) {
      const idx = src.indexOf(lit);
      expect(idx, lit).toBeGreaterThan(at);
      at = idx;
    }
    // Không thêm cột audit sửa cuối khi backend danh sách chưa trả.
    expect(src).not.toContain("{ key: 'LastModifierCode',");
    expect(src).not.toContain("{ key: 'LastModifyTime',");
    expect(src).toContain(
      "listEndpoint: '/api/PharmacyWindow/GetWindowsInformation', paged: true,",
    );
    expect(src).toContain("rowKey: 'yfckId'");
    expect(src).toContain("submitEndpoint: '/api/PharmacyWindow/submitForm'");
    expect(src).toContain("keyParam: 'keyValue', keyField: 'yfckId'");
    expect(src).toContain("searchPlaceholder: 'Mã/tên cửa sổ'");
    // Form không đổi: audit là cột đọc, không thành field sửa.
    expect(src).not.toContain("{ name: 'CreatorCode',");
    expect(src).not.toContain("{ name: 'CreateTime',");
  });
});
