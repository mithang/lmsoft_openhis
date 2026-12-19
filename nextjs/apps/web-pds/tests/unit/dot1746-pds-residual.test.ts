import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1746 (stacked dot-1740 a3aa17a75) — residual verify-1736: lưới
 * kho-duoc thiếu cột px so gốc PharmacyDepartment/Index
 * ({ label: 'Sắp xếp', name: 'px' } cuối colModel), trước đây FE chỉ
 * có form px (label 'Sắp xếp' từ dot-1736) nên không đối chiếu được
 * thứ tự sắp xếp trên lưới. Kiểm gốc trước khi thêm: GetGridJson ->
 * SysPharmacyDepartmentBaseDmnService.GetPagintionList select *
 * xt_yfbm và SysPharmacyDepartmentVO có px (int?) nên cột hiện dữ
 * liệu thật, không cần sửa backend. Đặt cuối lưới như gốc, align
 * right như cột px quay-thuoc/tu-dien. Endpoint/key/form giữ nguyên.
 * Không đụng Shell/HO71/token #106/gys/backend.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1746 PDS lưới kho-duoc cột px Sắp xếp đúng gốc', () => {
  it('gốc: Index có cột px Sắp xếp cuối colModel; SQL select * + VO px', () => {
    const index = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDepartment/Index.cshtml',
    );
    expect(index).toContain("{ label: 'Sắp xếp', name: 'px'");
    expect(index.indexOf("name: 'px'")).toBeGreaterThan(
      index.indexOf("name: \"zt\""),
    );
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/SysPharmacyDepartmentBaseDmnService.cs',
    );
    expect(svc).toContain('select * from [NewtouchHIS_Base].dbo.xt_yfbm');
    const vo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/ValueObjects/PharmacyDrugStorage/SysPharmacyDepartmentVO.cs',
    );
    expect(vo).toContain('public int? px');
  });

  it('kho-duoc: cột px Sắp xếp cuối lưới, sau zt', () => {
    const kd = readApp('src/app/kho-duoc/page.tsx');
    expect(kd).toContain("{ key: 'px', header: 'Sắp xếp', align: 'right' }");
    expect(kd.indexOf("{ key: 'px'")).toBeGreaterThan(
      kd.indexOf("{ key: 'zt'"),
    );
  });

  it('giữ nguyên: form px/zt, header zt, endpoint/key; precedent quay-thuoc', () => {
    const kd = readApp('src/app/kho-duoc/page.tsx');
    expect(kd).toContain("{ name: 'px', label: 'Sắp xếp', type: 'number' }");
    expect(kd).toContain("{ key: 'zt', header: 'Hiệu lực'");
    expect(kd).toContain("{ name: 'zt', label: 'Trạng thái', type: 'select'");
    expect(kd).toContain(
      "listEndpoint: '/api/PharmacyDepartment/GetGridJson', paged: true,",
    );
    expect(kd).toContain("submitEndpoint: '/api/PharmacyDepartment/submitForm'");
    expect(kd).toContain("rowKey: 'yfbmId'");
    const qt = readApp('src/app/quay-thuoc/page.tsx');
    expect(qt).toContain("{ key: 'px', header: 'Sắp xếp', align: 'right' }");
  });
});
