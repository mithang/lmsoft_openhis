// dot-1677: BaseHosp residual cot audit to-chuc/tu-dien/he-thong/
// thanh-toan con lai (residual dot-1671). Luoi goc HOSP.Web co cot
// audit -> them dung cot do hideInForm o cuoi fields (form goc khong
// input audit, khong vao payload, backend tu ghi):
// - 4 cot CreatorCode/CreateTime/LastModifierCode/LastModifyTime:
//   Duty/Department/Module/User/ModuleButton/Organize/Role/ItemsType/
//   Registor/SysAgriInsuranceChargeCategory/
//   SysMedicalRecordChargeCategory/SysChargeCategoryTypeRelation/
//   SysMedicineAuthority.
// - Chi CreateTime/LastModifyTime: Application, SysGlobalConfig.
// - Consult: CreateTime + CreatorCode (dung thu tu luoi goc).
// - SysChargeClassification: CreatorCode nhan Next 'Nguoi tao'
//   (goc 'Sua nguoi dung' sai nghia, label-s1 sua dong bo portal,
//   khong doi field) + CreateTime (dung thu tu luoi goc).
// Backend list da tra san audit, khong sua .cs: select */dept.*/a.*/
// CTE select * entity/VO ke thua entity, SQL tuong minh User +
// quan-he-phan-loai (GetSfDlMc du prop), IQueryable/FindList entity.
// Residual: nhan-vien Staff luoi co audit nhung list qua stored proc
// vendor wj_xtrycx khong co dinh nghia trong repo -> khong chung minh
// duoc cot tra ve; don-thuoc-dien-tu/quan-he-uy-quyen/bao-cao/co-so-
// bao-hiem luoi goc khong cot audit; FK/catalog thuoc mrpc/mryf/
// ypflCode/jx/don vi, isKss/kssId + tab khang sinh, zxks tab sfxm,
// ypsxCode/kssCode, sslx Surgery.
// Khong dung Shell/HO71/uploadYB/ReportUrl/role gate dot-1480.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));
const hosp = (rel: string) => read(
    rel.startsWith('Newtouch.')
      ? join(repoRoot, 'Newtouch.HIS.Base', rel)
      : join(appRoot, 'fixtures/x34-web-snapshot', rel),
  );

const SNIPPET: Record<string, string> = {
  'CreatorCode|Người tạo': "{ name: 'CreatorCode', label: 'Người tạo', hideInForm: true }",
  'CreateTime|Thời gian tạo': "{ name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }",
  'LastModifierCode|Sửa cuối': "{ name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }",
  'LastModifyTime|Thời gian sửa cuối':
    "{ name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }",
};
const NAMES4 = ['CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime'];
// Col: [field, nhan Next, nhan goc neu khac nhan Next (label-s1)].
type Col = [string, string, string?];
const COLS4: Col[] = [
  ['CreatorCode', 'Người tạo'],
  ['CreateTime', 'Thời gian tạo'],
  ['LastModifierCode', 'Sửa cuối'],
  ['LastModifyTime', 'Thời gian sửa cuối'],
];
const COLS_TIME: Col[] = [
  ['CreateTime', 'Thời gian tạo'],
  ['LastModifyTime', 'Thời gian sửa cuối'],
];
// [trang FE, thu muc view goc, cot audit dung luoi goc]
const PAGES: Array<[string, string, Col[]]> = [
  ['to-chuc/chuc-vu', 'Views/Duty', COLS4],
  ['to-chuc/khoa-phong', 'Views/Department', COLS4],
  ['to-chuc/menu', 'Views/Module', COLS4],
  ['to-chuc/nguoi-dung', 'Views/User', COLS4],
  // dot-2400: nut-chuc-nang client riêng, cột audit khóa ở dot2400.
  ['to-chuc', 'Views/Organize', COLS4],
  ['to-chuc/ung-dung', 'Areas/Sys/Views/Application', COLS_TIME],
  // dot-2414: vai-tro RoleClient rieng, cot audit khoa o test dot2414/RoleClient (khong con fields generic).
  ['tu-dien/loai-tu-dien', 'Views/ItemsType', COLS4],
  ['he-thong/cau-hinh-toan-cuc', 'Areas/Sys/Views/SysGlobalConfig', COLS_TIME],
  ['he-thong/dang-ky-truy-cap', 'Areas/AccessManage/Views/Registor', COLS4],
  [
    'thanh-toan/danh-muc-phan-loai-phi',
    'Views/SysChargeClassification',
    [
      ['CreatorCode', 'Người tạo', 'Sửa người dùng'],
      ['CreateTime', 'Thời gian tạo'],
    ],
  ],
  ['thanh-toan/phan-loai-bao-hiem-nong-nghiep', 'Views/SysAgriInsuranceChargeCategory', COLS4],
  ['thanh-toan/phan-loai-phi-benh-an', 'Views/SysMedicalRecordChargeCategory', COLS4],
  ['thanh-toan/quan-he-phan-loai-phi', 'Views/SysChargeCategoryTypeRelation', COLS4],
  ['thanh-toan/uy-quyen-thuoc', 'Views/SysMedicineAuthority', COLS4],
];

describe('dot-1677 cot audit to-chuc/tu-dien/he-thong/thanh-toan BaseHosp', () => {
  it('goc: luoi co cot audit dung nhan/thu tu, form khong input audit', () => {
    for (const [, view, cols] of PAGES) {
      const grid = hosp(`${view}/Index.cshtml`);
      let at = -1;
      for (const [name, label, origLabel] of cols) {
        const needle = `label: '${origLabel ?? label}', name: '${name}'`;
        const idx = grid.indexOf(needle);
        expect(idx, `${view}:${name}`).toBeGreaterThan(at);
        at = idx;
      }
      for (const name of NAMES4) {
        expect(grid).not.toContain(`name="${name}"`);
        if (!cols.some(([n]) => n === name)) {
          expect(grid).not.toContain(`name: '${name}'`);
        }
      }
      const formPath = join(
        repoRoot,
        'Newtouch.HIS.Base',
        `${view}/Form.cshtml`,
      );
      if (existsSync(formPath)) {
        const form = read(formPath);
        for (const name of NAMES4) expect(form).not.toContain(`name="${name}"`);
      }
    }
    // Residual khong them: luoi goc khong co cot audit nao.
    for (const view of [
      'Views/SysMedicineElectronicPrescription',
      'Views/SysMedicineAuthorityRelation',
      'Views/ReportManagement',
      'Areas/Settlement/Views/GzybBaseInfo',
    ]) {
      const grid = hosp(`${view}/Index.cshtml`);
      for (const name of NAMES4) expect(grid).not.toContain(`name: '${name}'`);
    }
  });

  it('FE: 15 trang them dung 1 lan audit hideInForm o cuoi fields, khong trung/thua (dot-2399 tu-van ConsultClient rieng)', () => {
    for (const [rel, , cols] of PAGES) {
      const src = page(rel);
      for (const [name, label] of cols) {
        expect(src.split(SNIPPET[`${name}|${label}`]).length - 1, `${rel}:${name}`).toBe(1);
      }
      const fieldsAt = src.indexOf('fields: [');
      const ends = [src.indexOf('], formAction', fieldsAt), src.indexOf('], submitAction', fieldsAt)]
        .filter((i) => i > 0);
      const fieldNames = [...src.slice(fieldsAt, Math.min(...ends)).matchAll(/\{ name: '([^']+)'/g)].map(
        (m) => m[1],
      );
      // dot-2587: dang-ky-truy-cap tach cot Index/form Form nen
      // audit nam trong khoi cot (truoc px cuoi luoi goc), field
      // form trung ten ban cot la chu dich.
      if (rel === 'he-thong/dang-ky-truy-cap') {
        expect(fieldNames.slice(6, 10)).toEqual(cols.map(([n]) => n));
        continue;
      }
      expect(fieldNames.slice(-cols.length)).toEqual(cols.map(([n]) => n));
      expect(new Set(fieldNames).size).toBe(fieldNames.length);
      for (const name of NAMES4) {
        if (!cols.some(([n]) => n === name)) expect(fieldNames).not.toContain(name);
      }
    }
  });

  it('dot-2399 tu-van: luoi ConsultClient cot Thoi gian tao/Nguoi tao dung luoi goc', () => {
    const grid = hosp('Views/Consult/Index.cshtml');
    const atTime = grid.indexOf("label: 'Thời gian tạo', name: 'CreateTime'");
    const atCreator = grid.indexOf("label: 'Người tạo', name: 'CreatorCode'");
    expect(atTime).toBeGreaterThan(-1);
    expect(atCreator).toBeGreaterThan(atTime);
    const client = read(join(appRoot, 'src/app/he-thong/tu-van/ConsultClient.tsx'));
    expect(client.indexOf('Thời gian tạo')).toBeGreaterThan(-1);
    expect(client.indexOf('Người tạo')).toBeGreaterThan(client.indexOf('Thời gian tạo'));
    const logic = read(join(appRoot, 'src/app/he-thong/tu-van/consult.ts'));
    expect(logic).toContain('r.CreateTime');
    expect(logic).toContain('r.CreatorCode');
  });

  it('backend: list da tra audit (select */SQL tuong minh/IQueryable/entity/VO)', () => {
    const infra = 'Newtouch.HIS.Base.Infrastructure';
    const contains: Array<[string, string]> = [
      [`${infra}/Repository/SystemManage/SysDutyRepo.cs`, 'select * from Sys_Duty(nolock)'],
      [`${infra}/DomainServices/SystemManage/SysOrganizeDmnService.cs`, 'dept.*'],
      [`${infra}/DomainServices/SystemManage/SysOrganizeDmnService.cs`, 'FindList<SysDepartmentVO>'],
      [`${infra}/DomainServices/SystemManage/SysModuleDmnService.cs`, 'select * from Sys_Module(nolock)'],
      [`${infra}/DomainServices/SystemManage/SysModuleDmnService.cs`, 'select a.*, cast(1 as bit) IsOpenToOrg'],
      [`${infra}/DomainServices/SystemManage/SysModuleDmnService.cs`, 'from Sys_ModuleButton a'],
      [`${infra}/Repository/SystemManage/SysOrganizeRepo.cs`, 'FindList<SysOrganizeVO>'],
      [`${infra}/Repository/SystemManage/SysApplicationRepo.cs`, 'return this.IQueryable().ToList();'],
      [`${infra}/Application/Implementation/SystemManage/RoleApp.cs`, '_roleRepository.FindList(expression, pagination)'],
      [`${infra}/Repository/SystemManage/SysItemsRepo.cs`, 'var query = this.IQueryable();'],
      [`${infra}/Repository/SystemManage/SysGlobalConfigRepo.cs`, 'select * from Sys_GlobalConfig(nolock)'],
      [`${infra}/Repository/AccessManage/AccessAuthRepo.cs`, 'select * from xt_accessregistor'],
      [`${infra}/Repository/SystemManage/SysConsultRepo.cs`, 'p.ksCode==ksCode'],
      [`${infra}/Repository/Settlement/SysChargeClassificationRepo.cs`, 'this.IQueryable().Where(a => a.OrganizeId == orgId)'],
      [`${infra}/Repository/Settlement/SysAgriInsuranceChargeCategoryRepo.cs`, 'select * from xt_nbsfdl(nolock)'],
      [`${infra}/Repository/Settlement/SysMedicalRecordChargeCategoryRepo.cs`, 'select * from xt_basfdl(nolock)'],
      [
        `${infra}/Repository/Settlement/SysChargeCategoryTypeRelationRepo.cs`,
        'lx.CreatorCode,lx.CreateTime,lx.LastModifierCode,lx.LastModifyTime',
      ],
      [`${infra}/Repository/Settlement/SysChargeCategoryTypeRelationRepo.cs`, 'FindList<GetSfDlMc>'],
      [`${infra}/Repository/Settlement/SysMedicineAuthorityRepo.cs`, 'select * from xt_qxkz(nolock)'],
      // VO ke thua entity -> audit prop co san tren duong list.
      [`${infra}/Domain/ValueObjects/SysDepartmentVO.cs`, 'class SysDepartmentVO : SysDepartmentEntity'],
      [`${infra}/Domain/ValueObjects/SysModuleButtonVO.cs`, 'class SysModuleButtonVO : SysModuleButtonEntity'],
      [`${infra}/Domain/ValueObjects/SysOrganizeVO.cs`, 'class SysOrganizeVO : SysOrganizeEntity'],
      [`${infra}/Domain/ValueObjects/SysUserVO.cs`, 'class SysUserVO : SysUserEntity'],
      [`${infra}/Domain/ValueObjects/SysMedicineAuthorityVO.cs`, 'class SysMedicineAuthorityVO : SysMedicineAuthorityEntity'],
    ];
    for (const [rel, needle] of contains) expect(hosp(rel), rel).toContain(needle);
    // User: SQL tuong minh du 4 cot audit tu Sys_User a.
    const user = hosp(`${infra}/DomainServices/SystemManage/SysUserDmnService.cs`);
    for (const col of ['a.CreateTime', 'a.CreatorCode', 'a.LastModifyTime', 'a.LastModifierCode']) {
      expect(user).toContain(col);
    }
    const entities = [
      'Domain/Entity/SystemManage/SysDutyEntity.cs',
      'Domain/Entity/SystemManage/SysDepartmentEntity.cs',
      'Domain/Entity/SystemManage/SysModuleEntity.cs',
      'Domain/Entity/SystemManage/SysUserEntity.cs',
      'Domain/Entity/SystemManage/SysModuleButtonEntity.cs',
      'Domain/Entity/SystemManage/SysOrganizeEntity.cs',
      'Domain/Entity/SystemManage/SysApplicationEntity.cs',
      'Domain/Entity/SystemManage/SysRoleEntity.cs',
      'Domain/Entity/SystemManage/SysItemsEntity.cs',
      'Domain/Entity/SystemManage/SysGlobalConfigEntity.cs',
      'Domain/Entity/AccessManage/AccessAuthEntity.cs',
      'Domain/Entity/SystemManage/SysConsultEntity.cs',
      'Domain/Entity/Settlement/SysChargeClassificationEntity.cs',
      'Domain/Entity/Settlement/SysAgriInsuranceChargeCategoryEntity.cs',
      'Domain/Entity/Settlement/SysMedicalRecordChargeCategoryEntity.cs',
      'Domain/Entity/Settlement/SysMedicineAuthorityEntity.cs',
      'Domain/Entity/Settlement/GetSfDlMc.cs',
    ];
    for (const rel of entities) {
      const src = hosp(`${infra}/${rel}`);
      for (const name of NAMES4) expect(src, rel).toContain(` ${name} { get; set; }`);
    }
  });
});
