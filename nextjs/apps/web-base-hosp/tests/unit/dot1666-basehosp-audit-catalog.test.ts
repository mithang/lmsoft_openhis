// dot-1666: BaseHosp residual cot audit catalog du-lieu-co-ban
// (residual dot-1660: audit entity khac chua ra). Goc HOSP.Web
// SysNation/SysNationality/SysMedicineUsage/SysMedicineFormulation/
// SysMedicineUnit/SysMedicineClassification/MedicineSupplier/
// PharmacyDepartment/PharmacyWindow Index deu co cot CreatorCode
// Nguoi tao, CreateTime Thoi gian tao, LastModifierCode Sua cuoi,
// LastModifyTime Thoi gian sua cuoi; form goc khong input audit
// -> cot-only hideInForm (khong vao payload, backend tu ghi).
// Backend: 8 list tra entity select * (repo GetList/GetPagintionList)
// va entity co du 4 prop audit; rieng PharmacyWindow list qua
// PharmacyWindowVO chi select CreatorCode/CreateTime -> bo sung
// LastModifierCode/LastModifyTime vao VO + SQL (entity xt_yfck co
// san 2 cot, luoi goc hien 2 cot nay).
// Residual: FK/catalog thuoc mrpc/mryf/ypflCode/jx/don vi,
// isKss/kssId + tab khang sinh, zxks tab sfxm, ypsxCode/kssCode,
// sslx Surgery, audit entity con lai ngoai nhom nay.
// Khong dung Shell/HO71/uploadYB/ReportUrl/role gate dot-1480.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));
const hosp = (rel: string) => read(join(repoRoot, 'Newtouch.HIS.Base', rel));

const AUDIT = [
  "{ name: 'CreatorCode', label: 'Người tạo', hideInForm: true }",
  "{ name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }",
  "{ name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }",
  "{ name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }",
];
const NAMES = ['CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime'];
const LABELS: Record<string, string> = {
  CreatorCode: 'Người tạo',
  CreateTime: 'Thời gian tạo',
  LastModifierCode: 'Sửa cuối',
  LastModifyTime: 'Thời gian sửa cuối',
};
// [trang FE, controller goc]
const PAGES: Array<[string, string]> = [
  ['du-lieu-co-ban/dan-toc', 'SysNation'],
  ['du-lieu-co-ban/quoc-tich', 'SysNationality'],
  ['du-lieu-co-ban/cach-dung-thuoc', 'SysMedicineUsage'],
  ['du-lieu-co-ban/dang-bao-che', 'SysMedicineFormulation'],
  ['du-lieu-co-ban/don-vi-thuoc', 'SysMedicineUnit'],
  ['du-lieu-co-ban/phan-loai-thuoc', 'SysMedicineClassification'],
  ['du-lieu-co-ban/nha-cung-cap-thuoc', 'MedicineSupplier'],
  ['du-lieu-co-ban/khoa-duoc', 'PharmacyDepartment'],
  ['du-lieu-co-ban/cua-so-phat-thuoc', 'PharmacyWindow'],
];

describe('dot-1666 cot audit catalog du-lieu-co-ban BaseHosp', () => {
  it('goc: 9 luoi co du 4 cot audit dung nhan, form khong input audit', () => {
    for (const [, ctrl] of PAGES) {
      const grid = hosp(`Newtouch.HIS.Base.HOSP.Web/Views/${ctrl}/Index.cshtml`);
      for (const name of NAMES) {
        expect(grid).toContain(`label: '${LABELS[name]}', name: '${name}'`);
        expect(grid).not.toContain(`name="${name}"`);
      }
    }
    for (const form of [
      'Newtouch.HIS.Base.HOSP.Web/Views/MedicineSupplier/Form.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/PharmacyDepartment/Form.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/PharmacyWindow/Form.cshtml',
    ]) {
      const src = hosp(form);
      for (const name of NAMES) expect(src).not.toContain(`name="${name}"`);
    }
  });

  it('FE: 9 trang them dung 1 lan 4 audit hideInForm o cuoi fields', () => {
    for (const [rel] of PAGES) {
      const src = page(rel);
      for (const snippet of AUDIT) {
        expect(src.split(snippet).length - 1).toBe(1);
      }
      const fieldsAt = src.indexOf('fields: [');
      const fieldsEnd = src.indexOf('], formAction', fieldsAt);
      const names = [...src.slice(fieldsAt, fieldsEnd).matchAll(/\{ name: '([^']+)'/g)].map(
        (m) => m[1],
      );
      if (rel === 'du-lieu-co-ban/dang-bao-che') {
        expect(names).toEqual(['jxmc','jxCode','py','px','zt',...NAMES,'px']);
      } else if (rel === 'du-lieu-co-ban/khoa-duoc') {
        // dot-2503: py/ksCode/px cột-only + form-only khớp Index/Form gốc.
        expect(names).toEqual(['yfbmmc','yfbmCode','py','ksCode','ksCode','ynwbz','yjbmjb','fybz','mzzybz','py','px','zt',...NAMES,'px']);
      } else {
        const tail = names[names.length - 1] === 'px' ? names.slice(0, -1) : names;
        expect(tail.slice(-4)).toEqual(NAMES);
        expect(new Set(names).size).toBe(names.length);
      }
    }
  });

  it('backend: 8 list entity select * + entity du prop audit', () => {
    const repos: Array<[string, string]> = [
      ['Newtouch.HIS.Base.Infrastructure/Repository/SystemManage/SysNationRepo.cs', 'select * from xt_mz'],
      ['Newtouch.HIS.Base.Infrastructure/Repository/SystemManage/SysNationalityRepo.cs', 'select * from xt_gj'],
      ['Newtouch.HIS.Base.Infrastructure/Repository/PharmacyDrugStorage/SysMedicineUsageRepo.cs', 'select * from xt_ypyf'],
      ['Newtouch.HIS.Base.Infrastructure/Repository/PharmacyDrugStorage/SysMedicineFormulationRepo.cs', 'select * from xt_ypjx'],
      ['Newtouch.HIS.Base.Infrastructure/Repository/PharmacyDrugStorage/SysMedicineUnitRepo.cs', 'select * from xt_ypdw'],
      ['Newtouch.HIS.Base.Infrastructure/Repository/PharmacyDrugStorage/SysMedicineClassificationRepo.cs', 'select * from xt_ypfl'],
      ['Newtouch.HIS.Base.Infrastructure/Repository/PharmacyDrugStorage/SysMedicineSupplierRepo.cs', 'select * from xt_ypgys'],
      ['Newtouch.HIS.Base.Infrastructure/Repository/PharmacyDrugStorage/SysPharmacyDepartmentRepo.cs', 'select * from xt_yfbm'],
    ];
    for (const [rel, sql] of repos) expect(hosp(rel)).toContain(sql);
    const entities = [
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/SystemManage/SysNationEntity.cs',
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/SystemManage/SysNationalityEntity.cs',
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysMedicineUsageEntity.cs',
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysMedicineFormulationEntity.cs',
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysMedicineUnitEntity.cs',
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysMedicineClassificationEntity.cs',
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysMedicineSupplierEntity.cs',
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysPharmacyDepartmentEntity.cs',
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysPharmacyWindowEntity.cs',
    ];
    for (const rel of entities) {
      const src = hosp(rel);
      for (const name of NAMES) expect(src).toContain(` ${name} { get; set; }`);
    }
  });

  it('backend PharmacyWindow: VO + SQL list co LastModifierCode/LastModifyTime', () => {
    const vo = hosp('Newtouch.HIS.Base.Infrastructure/Domain/ValueObjects/PharmacyWindowVO.cs');
    expect(vo).toContain('public string LastModifierCode { get; set; }');
    expect(vo).toContain('public DateTime? LastModifyTime { get; set; }');
    const svc = hosp(
      'Newtouch.HIS.Base.Infrastructure/DomainServices/PharmacyDrugStorage/PharmacyDmnService.cs',
    );
    expect(svc).toContain('yfck.CreatorCode,yfck.LastModifierCode,yfck.LastModifyTime');
    expect(svc.split('yfck.LastModifierCode').length - 1).toBe(1);
  });
});
