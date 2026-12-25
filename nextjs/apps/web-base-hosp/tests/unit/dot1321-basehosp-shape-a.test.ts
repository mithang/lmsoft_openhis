import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// dot-1321 (BaseHosp shape dot A, FE-only): cột phải khớp shape thật của
// list endpoint (Node / VO / entity), không khai field ma (id <tr> form gốc,
// param tạo, property của type khác) — cột trống + form/submit sai.
// Nguồn: basehosp-node-shape-scan.md (W170), kiểm độc lập tại base 8663b8879.
const appDir = join(dirname(fileURLToPath(import.meta.url)), '../../src/app');
const page = (rel: string) => readFileSync(join(appDir, rel, 'page.tsx'), 'utf8');
const fieldsOf = (src: string) =>
  [...src.matchAll(/\{ name: '([^']+)'/g)].map((m) => m[1]);

describe('dot-1321 BaseHosp shape A', () => {
  it('phan-quyen: Node text/value/checkstate/parentId, không Name/Code (dot-2414 cay quyen rieng)', () => {
    const src = page('to-chuc/phan-quyen');
    // RoleAuthorize_GetPermissionTree trả Node(id, Name->text, Code->value,
    // ParentId->parentId, checkstate=số quyền đã gán); Code của Node = null.
    // dot-2414: PermissionTreeClient + parser lib/role-permission doc dung
    // shape Node nay, khong con bang generic fields/idField.
    expect(src).toContain('PermissionTreeClient');
    expect(src).not.toContain('components/BaseCrudClient');
    const lib = readFileSync(join(appDir, '../../src/lib/role-permission.ts'), 'utf8');
    for (const f of ['row.id', 'row.text', 'row.value', 'row.parentId', 'row.checkstate'])
      expect(lib).toContain(f);
  });

  it('thu-vien-chung: cột SysMedicineVO, bỏ Name/Code (dot-1480 thêm field form hideInTable + formAction gốc)', () => {
    const src = page('he-thong/thu-vien-chung');
    expect(fieldsOf(src)).toEqual([
      'ypmc', 'ypCode', 'py', 'ypgg', 'ycmc', 'sfdlMc', 'ypflMc', 'ypflCode', 'lsj', // dot-1705 fix-forward dot-1684: ypflCode sau ypflMc
      'jzlx', 'jybz', 'zt', 'dlCode', 'bzdw', 'jldw', 'jl', 'ybbz', 'zfxz',
      'zycldw', 'mzcldw', 'jx', 'zbbz', 'yptssx', 'tsypbz', // dot-1601 jzlx/jybz, dot-1627 dict
      'spm', 'pzwh', 'mrjl', 'mrpc', 'mryf', 'gjybdm', 'gjybmc', 'ybdm', 'ybgg', 'zfbl', 'bz', 'pfj', 'zxdw', 'zycls', 'mzcls', 'bzs', 'dcxl', 'mbxl', // dot-2581 A370: 5 cot-only duoi cu chuyen vao commonLibraryMedicineGridColumns (spread, khong name: inline)
      'isKss', 'kssType1', 'kssType2', 'qxjb', 'jlfwks', 'jlfwjs', 'pcfwks', 'pcfwjs', 'DDDnum', 'DDDdw', 'kssjldw', 'xj', 'kp', // dot-1759 tab khang sinh yp, exact 52->65 co chu dich
      'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime', 'px', // dot-1647 field thuốc, dot-1656 audit/px
    ]);
    expect(src).toContain("idField: 'ypId'");
    // dot-1480: preload sửa đúng gốc SysCommonMedicineAdd
    // /CommonLibrary/GetFormJson (xt_yp_base), không còn formAction chết.
    expect(src).toContain("formAction: 'CommonLibrary_GetFormJson'");
    // Sync chọn dòng là dot C — toolbar giữ nguyên, không tự wiring.
    expect(src).toContain('CommonLibrary_Sync');
  });

  it('hang-muc-phi: xóa trSSDJ (id <tr> form gốc), giữ dj/ssdj thật', () => {
    const src = page('thanh-toan/hang-muc-phi');
    expect(src).not.toContain('trSSDJ');
    expect(fieldsOf(src)).toContain('dj');
    expect(fieldsOf(src)).toContain('ssdj');
  });

  it('uy-quyen-thuoc: xóa 3 field ma div_*, 3 field dieu kien that dot-1726', () => {
    const src = page('thanh-toan/uy-quyen-thuoc');
    for (const ghost of ['div_ypsx', 'div_sfdl', 'div_kss']) {
      expect(src).not.toContain(ghost);
    }
    // dot-1726: sfdlCode/ypsxCode/kssCode la field dieu kien that cua
    // form goc (showWhen rel_lxcode), rel_value cot-only hideInForm.
    expect(src).toContain("{ name: 'rel_value', label: 'Giá trị liên hệ', hideInForm: true, hideInTable: true }");
    expect(fieldsOf(src)).toEqual(['qxCode', 'qxmc', 'rel_lxcode', 'rel_lxname', 'ypsxCode', 'sfdlCode', 'kssCode', 'rel_value', 'rel_name', 'zt', 'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime']); // +rel_*name hideInForm dot-1329, +audit hideInForm dot-1677, +ypsx/sfdl/kss dieu kien dot-1726
  });

  it('quan-he-uy-quyen-thuoc: phần cột nhân viên SysStaffVO, bỏ qxCode', () => {
    const src = page('thanh-toan/quan-he-uy-quyen-thuoc');
    expect(fieldsOf(src)).toEqual(['gh', 'Name', 'DepartmentName', 'DepartmentCode', 'zt']); // dot-2493: thứ tự cột đầu đúng lưới gốc Index gh/Name/DepartmentName
    expect(src).not.toContain("{ name: 'qxCode'");
    // Wiring gán quyền: dot-1501 assignment cây checkbox gốc, không
    // form/submit quan hệ trên dòng nhân viên, không prompt GUID raw.
    expect(src).toContain('medicineAuthorityAssignment: true');
    expect(src).not.toContain('SysMedicineAuthorityRelation_SubmitForm');
    expect(src).not.toContain('promptField');
  });

  it('cach-dung-thuoc: catalog bỏ cột zt, quản trị SysMedicineUsage giữ zt', () => {
    const src = page('du-lieu-co-ban/cach-dung-thuoc');
    expect(src).not.toContain("{ key: 'zt'");
    expect(src).not.toContain('trạng thái “1”');
    // dot-2432 review31: nhãn zt đúng Index/Form gốc 'Hiệu lực'.
    expect(src).toContain("{ name: 'zt', label: 'Hiệu lực' }");
  });

  it('doi-chieu-hang-muc: cột Index + form Form tách bản, zt checkbox chung (dot-2513)', () => {
    const src = page('phuc-hoi/doi-chieu-hang-muc');
    // dot-2513: bản cột-only hideInForm thứ tự Index + bản form-only
    // hideInTable thứ tự Form (tên trước mã) + zt dùng chung cuối.
    expect(fieldsOf(src)).toEqual([
      'kfsfxmCode', 'kfsfxmName', 'xtsfxmCode', 'xtsfxmName', 'dj',
      'xtsfxm_duration', 'kfsfxmName', 'xtsfxmName', 'kfsfxmCode',
      'xtsfxmCode', 'zt',
    ]);
    expect(src).toContain("{ name: 'xtsfxm_duration', label: 'HIS Thời lượng hạng mục', type: 'number', hideInForm: true }");
    expect(src).toContain("{ name: 'dj', label: 'HIS Đơn giá hạng mục', type: 'number', step: 'any', hideInForm: true }");
    expect(src).toContain("{ name: 'zt', label: 'Hiệu lực' }");
  });
});
