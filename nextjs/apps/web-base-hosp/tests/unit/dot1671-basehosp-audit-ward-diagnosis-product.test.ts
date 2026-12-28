// dot-1671: BaseHosp residual cot audit entity con lai (residual
// dot-1666: to-chuc/Ward/WardRoom/WardBed/chan-doan/san-pham).
// Goc HOSP.Web SysDiagnosis/SysTCMSyndrome/ProductUnit/ProductType/
// ProductCrkfs/SysWardBed/Ward/SysWardRoom Index deu co cot
// CreatorCode Nguoi tao, CreateTime Thoi gian tao, LastModifierCode
// Sua cuoi, LastModifyTime Thoi gian sua cuoi; rieng
// SysMedicineStorageIOMode Index chi co CreateTime + LastModifyTime
// (khong CreatorCode/LastModifierCode) -> them dung 2 cot do.
// Form goc khong input audit -> cot-only hideInForm (khong vao
// payload, backend tu ghi). Backend list da tra san audit, khong sua:
// Diagnosis/TCM/StorageIOMode repo select * entity; Ward/WardBed/
// WardRoom SQL tuong minh 4 cot audit; WzUnit/WzType/WzCrkfs entity
// FindList/IQueryable; 9 entity du 4 prop audit.
// Residual: FK/catalog thuoc mrpc/mryf/ypflCode/jx/don vi,
// isKss/kssId + tab khang sinh, zxks tab sfxm, ypsxCode/kssCode,
// sslx Surgery, audit to-chuc/tu-dien/he-thong con lai.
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
const hosp = (rel: string) => read(
    rel.startsWith('Newtouch.')
      ? join(repoRoot, 'Newtouch.HIS.Base', rel)
      : join(appRoot, 'fixtures/x34-web-snapshot', rel),
  );

const SNIPPET: Record<string, string> = {
  CreatorCode: "{ name: 'CreatorCode', label: 'Người tạo', hideInForm: true }",
  CreateTime: "{ name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }",
  LastModifierCode: "{ name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }",
  LastModifyTime: "{ name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }",
};
const LABELS: Record<string, string> = {
  CreatorCode: 'Người tạo',
  CreateTime: 'Thời gian tạo',
  LastModifierCode: 'Sửa cuối',
  LastModifyTime: 'Thời gian sửa cuối',
};
const NAMES4 = ['CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime'];
const NAMES2 = ['CreateTime', 'LastModifyTime'];
// [trang FE, thu muc view goc, ten audit dung luoi goc]
const PAGES: Array<[string, string, string[]]> = [
  ['du-lieu-co-ban/chan-doan', 'Views/SysDiagnosis', NAMES4],
  ['du-lieu-co-ban/chung-hau-dong-y', 'Views/SysTCMSyndrome', NAMES4],
  [
    'du-lieu-co-ban/phuong-thuc-nhap-xuat',
    'Areas/PharmacyDrugStorage/Views/SysMedicineStorageIOMode',
    NAMES2,
  ],
  ['san-pham/don-vi-san-pham', 'Areas/ProductManage/Views/ProductUnit', NAMES4],
  ['san-pham/loai-san-pham', 'Areas/ProductManage/Views/ProductType', NAMES4],
  ['san-pham/phuong-thuc-nhap-xuat', 'Areas/ProductManage/Views/ProductCrkfs', NAMES4],
  ['thanh-toan/giuong-benh', 'Views/SysWardBed', NAMES4],
  ['thanh-toan/khu-phong', 'Views/Ward', NAMES4],
  ['thanh-toan/phong-benh', 'Views/SysWardRoom', NAMES4],
];

describe('dot-1671 cot audit Ward/chan-doan/san-pham BaseHosp', () => {
  it('goc: luoi co cot audit dung nhan (crkfs thuoc chi 2 cot thoi gian), form khong input audit', () => {
    for (const [, view, names] of PAGES) {
      const grid = hosp(`${view}/Index.cshtml`);
      for (const name of names) {
        expect(grid).toContain(`label: '${LABELS[name]}', name: '${name}'`);
      }
      const form = hosp(`${view}/Form.cshtml`);
      for (const name of NAMES4) {
        expect(form).not.toContain(`name="${name}"`);
        expect(grid).not.toContain(`name="${name}"`);
      }
    }
    // crkfs thuoc: luoi goc KHONG co CreatorCode/LastModifierCode
    const crkfs = hosp(
      'Areas/PharmacyDrugStorage/Views/SysMedicineStorageIOMode/Index.cshtml',
    );
    expect(crkfs).not.toContain("name: 'CreatorCode'");
    expect(crkfs).not.toContain("name: 'LastModifierCode'");
  });

  it('FE: 9 trang them dung 1 lan audit hideInForm o cuoi fields, khong trung ten', () => {
    for (const [rel, , names] of PAGES) {
      const src = page(rel);
      for (const name of names) {
        expect(src.split(SNIPPET[name]).length - 1).toBe(1);
      }
      const fieldsAt = src.indexOf('fields: [');
      const fieldsEnd = src.indexOf('], formAction', fieldsAt);
      const fieldNames = [...src.slice(fieldsAt, fieldsEnd).matchAll(/\{ name: '([^']+)'/g)].map(
        (m) => m[1],
      );
      // dot-2502 (review 68): px cột cuối lưới sau audit đúng
      // Index gốc (SysTCMSyndrome/SysWardRoom) + px form
      // hideInTable trước zt (dot-2495) nên px có thể đứng sau
      // audit và trùng 2 lần có chủ đích; audit vẫn đúng 1 lần
      // và là các cột cuối trước px (nếu có).
      const tail = fieldNames[fieldNames.length - 1] === 'px'
        ? fieldNames.slice(-(names.length + 1), -1)
        : fieldNames.slice(-names.length);
      expect(tail).toEqual(names);
      const dupes = fieldNames.filter(
        (n, i) => fieldNames.indexOf(n) !== i,
      );
      expect(dupes.every((n) => n === 'px')).toBe(true);
    }
    const crkfsPage = page('du-lieu-co-ban/phuong-thuc-nhap-xuat');
    expect(crkfsPage).not.toContain('CreatorCode');
    expect(crkfsPage).not.toContain('LastModifierCode');
  });

  it('backend: list da tra audit (select */SQL tuong minh/entity), 9 entity du prop', () => {
    const infra = 'Newtouch.HIS.Base.Infrastructure';
    const selectStar: Array<[string, string]> = [
      [`${infra}/Repository/Settlement/SysDiagnosisRepo.cs`, 'select * from xt_zd'],
      [`${infra}/Repository/Settlement/SysTCMSyndromeRepo.cs`, 'select * from xt_zyzh'],
      [
        `${infra}/Repository/PharmacyDrugStorage/SysMedicineStorageIOModeRepo.cs`,
        'select * from xt_ypcrkfs',
      ],
    ];
    for (const [rel, sql] of selectStar) expect(hosp(rel)).toContain(sql);
    const ward = hosp(`${infra}/Repository/Settlement/SysWardRepo.cs`);
    for (const col of ['bq.CreatorCode', 'bq.CreateTime', 'bq.LastModifyTime', 'bq.LastModifierCode']) {
      expect(ward).toContain(col);
    }
    const bed = hosp(`${infra}/DomainServices/Settlement/SysWardBedDmnService.cs`);
    for (const col of ['cw.[CreatorCode]', 'cw.[CreateTime]', 'cw.[LastModifyTime]', 'cw.[LastModifierCode]']) {
      expect(bed).toContain(col);
    }
    const room = hosp(`${infra}/DomainServices/Settlement/SysWardRoomDmnService.cs`);
    for (const col of ['a.[CreatorCode]', 'a.[CreateTime]', 'a.[LastModifyTime]', 'a.[LastModifierCode]']) {
      expect(room).toContain(col);
    }
    const entities = [
      `${infra}/Domain/Entity/Settlement/SysDiagnosisEntity.cs`,
      `${infra}/Domain/Entity/Settlement/SysTCMSyndromeEntity.cs`,
      `${infra}/Domain/Entity/PharmacyDrugStorage/SysMedicineStorageIOModeEntity.cs`,
      `${infra}/Domain/Entity/Product/WzUnitEntity.cs`,
      `${infra}/Domain/Entity/Product/WzTypeEntity.cs`,
      `${infra}/Domain/Entity/Product/WzCrkfsEntity.cs`,
      `${infra}/Domain/Entity/Settlement/SysWardBedEntity.cs`,
      `${infra}/Domain/Entity/Settlement/SysWardEntity.cs`,
      `${infra}/Domain/Entity/Settlement/SysWardRoomEntity.cs`,
    ];
    for (const rel of entities) {
      const src = hosp(rel);
      for (const name of NAMES4) expect(src).toContain(` ${name} { get; set; }`);
    }
  });
});
