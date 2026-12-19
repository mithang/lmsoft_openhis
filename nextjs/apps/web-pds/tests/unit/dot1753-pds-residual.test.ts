import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1753 (stacked dot-1746 2d4771808) — residual dot-1746: lưới
 * kho-duoc vẫn thiếu cột gốc py/CreatorCode/CreateTime/
 * LastModifierCode/LastModifyTime của PharmacyDepartment/Index
 * (colModel: yfbmmc/yfbmCode/py/ksCode/zt/CreatorCode/CreateTime/
 * LastModifierCode/LastModifyTime/px) nên không đối chiếu được chữ
 * đầu pinyin + audit trên lưới. Kiểm gốc trước khi thêm: GetGridJson
 * -> GetPagintionList select * xt_yfbm và SysPharmacyDepartmentVO có
 * đủ py/CreatorCode/CreateTime/LastModifyTime/LastModifierCode nên
 * cột hiện dữ liệu thật, không cần sửa backend. py đặt trước ksCode,
 * audit giữa zt và px đúng thứ tự gốc; cột thêm mzzybz/yjbmjb +
 * endpoint/key/form giữ nguyên. Không đụng Shell/HO71/#106/gys.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1753 PDS lưới kho-duoc cột py + audit đúng gốc', () => {
  it('gốc: Index có py/audit đúng thứ tự; SQL select * + VO đủ 5 field', () => {
    const index = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDepartment/Index.cshtml',
    );
    expect(index).toContain("{ label: 'Chữ đầu pinyin', name: 'py'");
    expect(index).toContain("{ label: 'Người tạo', name: 'CreatorCode'");
    expect(index).toContain("{ label: 'Thời gian tạo', name: 'CreateTime'");
    expect(index).toContain("{ label: 'Sửa cuối', name: 'LastModifierCode'");
    expect(index).toContain(
      "{ label: 'Thời gian sửa cuối', name: 'LastModifyTime'",
    );
    expect(index.indexOf("name: 'py'")).toBeLessThan(
      index.indexOf("name: 'ksCode'"),
    );
    expect(index.indexOf("name: 'CreatorCode'")).toBeGreaterThan(
      index.indexOf('name: "zt"'),
    );
    expect(index.indexOf("name: 'LastModifyTime'")).toBeLessThan(
      index.indexOf("name: 'px'"),
    );
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/SysPharmacyDepartmentBaseDmnService.cs',
    );
    expect(svc).toContain('select * from [NewtouchHIS_Base].dbo.xt_yfbm');
    const vo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/ValueObjects/PharmacyDrugStorage/SysPharmacyDepartmentVO.cs',
    );
    expect(vo).toContain('public string py');
    expect(vo).toContain('public string CreatorCode');
    expect(vo).toContain('public DateTime CreateTime');
    expect(vo).toContain('public DateTime? LastModifyTime');
    expect(vo).toContain('public string LastModifierCode');
  });

  it('kho-duoc: cột py trước ksCode, audit giữa zt và px', () => {
    const kd = readApp('src/app/kho-duoc/page.tsx');
    expect(kd).toContain("{ key: 'py', header: 'Chữ đầu pinyin' }");
    expect(kd).toContain("{ key: 'CreatorCode', header: 'Người tạo' }");
    expect(kd).toContain("{ key: 'CreateTime', header: 'Thời gian tạo' }");
    expect(kd).toContain(
      "{ key: 'LastModifierCode', header: 'Sửa cuối', align: 'center' }",
    );
    expect(kd).toContain(
      "{ key: 'LastModifyTime', header: 'Thời gian sửa cuối', align: 'center' }",
    );
    expect(kd.indexOf("{ key: 'py'")).toBeLessThan(
      kd.indexOf("{ key: 'ksCode'"),
    );
    expect(kd.indexOf("{ key: 'CreatorCode'")).toBeGreaterThan(
      kd.indexOf("{ key: 'zt'"),
    );
    expect(kd.indexOf("{ key: 'LastModifyTime'")).toBeLessThan(
      kd.indexOf("{ key: 'px'"),
    );
  });

  it('giữ nguyên: cột thêm/form/endpoint/key; precedent danh-muc-he-thong', () => {
    const kd = readApp('src/app/kho-duoc/page.tsx');
    expect(kd).toContain("{ key: 'mzzybz', header: 'Loại phát'");
    expect(kd).toContain("{ key: 'yjbmjb', header: 'Cấp', align: 'center' }");
    expect(kd).toContain("{ key: 'px', header: 'Sắp xếp', align: 'right' }");
    // dot-1765: nhãn form py đúng gốc Form 'Chữ đầu pinyin'.
    expect(kd).toContain("{ name: 'py', label: 'Chữ đầu pinyin', required: true }");
    expect(kd).toContain(
      "listEndpoint: '/api/PharmacyDepartment/GetGridJson', paged: true,",
    );
    expect(kd).toContain("submitEndpoint: '/api/PharmacyDepartment/submitForm'");
    expect(kd).toContain("rowKey: 'yfbmId'");
    const dm = readApp('src/app/danh-muc-he-thong/page.tsx');
    expect(dm).toContain("{ key: 'CreatorCode', header: 'Người tạo' }");
    expect(dm).toContain(
      "{ key: 'LastModifyTime', header: 'Thời gian sửa cuối', align: 'center' }",
    );
  });
});
