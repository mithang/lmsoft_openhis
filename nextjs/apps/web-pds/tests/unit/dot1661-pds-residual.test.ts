import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1661 (stacked dot-1653): PDS residual chắc chắn so .NET gốc.
 * /danh-muc-he-thong thiếu hẳn 2 filter gốc SysMedicine/Index:
 * zt (Tất cả/Không hiệu lực/Hiệu lực) + phân loại thuốc ypflCode
 * (floating selector GetListSelectJson) — API GridRequest và SQL
 * GetPaginationList đều đọc zt/ypflCode (rỗng bỏ lọc) nên trước đây
 * không lọc được thuốc đã tắt/theo phân loại. Placeholder 2 trang
 * danh-muc-he-thong/kho-duoc thiếu "Chữ đầu pinyin" dù SQL keyword
 * LIKE py và placeholder gốc ghi rõ. Không đụng Shell/HO71/token #106.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1661 PDS SysMedicine zt/ypflCode filters + placeholder py', () => {
  it('gốc SysMedicine/Index có zt Tất cả/0/1 + ypflCode selector + postData cả hai', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/SysMedicine/Index.cshtml',
    );
    expect(view).toContain('<option value="" selected="selected">Tất cả</option>');
    expect(view).toContain('<option value="0">Không hiệu lực</option>');
    expect(view).toContain('<option value="1">Hiệu lực</option>');
    expect(view).toContain("url: '/SysMedicine/GetListSelectJson'");
    expect(view).toContain(
      'postData: { keyword: $("#txt_keyword").val(), organizeId: $("#OrganizeId").val(), zt: $("#zt").val(), ypflCode: $("#ypflMc").val() == "" ? "" : $("#ypflCode").val()}',
    );
    expect(view).toContain('placeholder="Tên/Mã/Chữ đầu pinyin"');
  });

  it('API GridRequest + SQL đọc zt/ypflCode, rỗng bỏ lọc; GetListSelectJson đã allowlist', () => {
    const api = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/SysMedicineController.cs',
    );
    expect(api).toContain('public string zt { get; set; }');
    expect(api).toContain('public string ypflCode { get; set; }');
    expect(api).toContain(
      '_medicineSvc.GetPaginationList(req.OrganizeId, p, req.zt, req.ypflCode, req.keyword)',
    );
    expect(api).toContain('resp.data = _baseSvc.GetValidList(req.keyword);');
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/SysMedicineDmnService.cs',
    );
    expect(svc).toContain('sql += " and x.zt=@zt";');
    expect(svc).toContain('sql += " and d.ypflCode=@ypflCode";');
    expect(svc).toContain(
      'and (x.ypCode like @keyword or x.ypmc like @keyword or d.gjybdm like @keyword or d.ybdm like @keyword or x.py like @keyword)',
    );
    const base = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/SysMedicineBaseDmnService.cs',
    );
    expect(base).toContain("where zt = '1' and (ypflCode like @searchKeyword or ypflmc like @searchKeyword or py like @searchKeyword)");
    const allow = readApp('src/lib/pds-parity-allowlist.ts');
    expect(allow).toContain("{ path: '/api/SysMedicine/GetListSelectJson' }");
  });

  it('FE danh-muc-he-thong gắn zt mặc định Tất cả + ypflCode động rỗng bỏ lọc', () => {
    const page = readApp('src/app/danh-muc-he-thong/page.tsx');
    expect(page).toContain("{ name: 'zt', label: 'Trạng thái hiệu lực', options: [");
    expect(page).toContain("{ value: '', label: 'Tất cả' }, { value: '0', label: 'Không hiệu lực' },");
    expect(page).toContain("{ value: '1', label: 'Hiệu lực' },");
    expect(page).toContain("{ name: 'ypflCode', label: 'Phân loại thuốc',");
    expect(page).toContain("optionsEndpoint: '/api/SysMedicine/GetListSelectJson',");
    expect(page).toContain("idField: 'ypflCode', textField: 'ypflmc',");
    expect(page).toContain(
      "emptyOptionLabel: 'Tất cả phân loại', emptyOptionsLabel: 'Chưa có phân loại thuốc'",
    );
    // Rỗng = không lọc như gốc (ypflMc trống gửi ypflCode=''), không
    // mặc định phần tử đầu làm hẹp danh sách ngay khi mở trang.
    expect(page).not.toContain('defaultFirstOption');
    expect(page).toContain("searchPlaceholder: 'Tên/Mã/Chữ đầu phiên âm',");
    expect(page).not.toContain("searchPlaceholder: 'Mã/tên thuốc',");
  });

  it('kho-duoc placeholder khớp gốc + SQL LIKE py', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDepartment/Index.cshtml',
    );
    expect(view).toContain('placeholder="Tên/Mã/Chữ đầu pinyin"');
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/SysPharmacyDepartmentBaseDmnService.cs',
    );
    expect(svc).toContain(
      'yfbmCode like @searchkeyword or yfbmmc like @searchkeyword or py like @searchkeyword',
    );
    const page = readApp('src/app/kho-duoc/page.tsx');
    expect(page).toContain("searchPlaceholder: 'Tên/Mã/Chữ đầu phiên âm',");
    expect(page).not.toContain("searchPlaceholder: 'Mã/tên bộ phận',");
  });
});
