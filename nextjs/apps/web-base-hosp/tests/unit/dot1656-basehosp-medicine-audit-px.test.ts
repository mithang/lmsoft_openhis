// dot-1656: BaseHosp residual cot audit + px luoi thuoc (residual
// dot-1647). Goc HOSP.Web SysMedicine/Index + CommonLibrary/Index
// (tab yp/hc) deu co cot CreatorCode Nguoi tao, CreateTime Thoi
// gian tao, LastModifierCode Sua cuoi, LastModifyTime Thoi gian
// sua cuoi, px Thu tu; 3 form SysMedicineAdd/SysCommon* khong co
// input audit/px -> cot-only hideInForm (khong vao payload, backend
// tu ghi audit; px tab chung giu goc khong sua qua form).
// - 2 trang thuoc thuong: them 4 audit hideInForm (px da co san
//   dang number form, giu nguyen).
// - Tab yp (thu-vien-chung inline) + hc (CommonLibraryTabs): them
//   4 audit + px hideInForm.
// - Backend: list SysMedicine/CommonLibrary truoc chi select
//   CreateTime (cot px thuoc thuong + audit trong rong) -> select
//   them x.CreatorCode/x.LastModifierCode/x.LastModifyTime/x.px
//   (xt_yp/xt_yp_base + SysMedicineVO deu co prop). GetFormJson ca
//   2 ban select them x.px de form thuoc thuong preload px (truoc
//   trong, sua ghi null de px cu qua modelyp.px = model.px).
//   GetPaginationListdm (Combination) khong sua.
// Residual: mrpc/mryf/ypflCode/jx FK catalog, isKss/kssId + tab
// khang sinh, audit/px tab sfdl/sfxm/yzpc thu vien chung.
// Khong dung Shell/HO71/uploadYB/ReportUrl/role gate dot-1480.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';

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
const PX_HIDE =
  "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInForm: true }";
const NAMES = ['CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime'];

describe('dot-1656 cot audit/px thuoc BaseHosp', () => {
  it('goc: luoi co audit/px, form khong input audit/px', () => {
    for (const grid of [
      'Newtouch.HIS.Base.HOSP.Web/Views/SysMedicine/Index.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/Index.cshtml',
    ]) {
      const src = hosp(grid);
      for (const name of [...NAMES, 'px']) {
        expect(src).toContain(`name: '${name}'`);
      }
    }
    for (const form of [
      'Newtouch.HIS.Base.HOSP.Web/Views/SysMedicine/SysMedicineAdd.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/SysCommonMedicineAdd.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/SysCommonStuffAdd.cshtml',
    ]) {
      const src = hosp(form);
      for (const name of [...NAMES, 'px']) {
        expect(src).not.toContain(`name="${name}"`);
      }
    }
  });

  it('FE 2 trang thuoc: audit hideInForm dung 1 lan, px form cu giu', () => {
    for (const rel of ['du-lieu-co-ban/thuoc', 'du-lieu-co-ban/danh-muc-thuoc']) {
      const src = page(rel);
      for (const f of AUDIT) expect(src).toContain(f);
      for (const name of NAMES) {
        expect(src.split(`name: '${name}'`).length - 1).toBe(1);
      }
      expect(src).toContain(
        "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1' }",
      );
      expect(src).not.toContain(PX_HIDE);
    }
  });

  it('FE tab yp inline + hc: audit + px hideInForm dung 1 lan', () => {
    const src = page('he-thong/thu-vien-chung');
    for (const f of [...AUDIT, PX_HIDE]) expect(src).toContain(f);
    for (const name of [...NAMES, 'px']) {
      expect(src.split(`name: '${name}'`).length - 1).toBe(1);
    }
    const hc = commonLibraryTabConfigs.hc.fields;
    const byName = new Map(hc.map((f) => [f.name, f]));
    for (const name of [...NAMES, 'px']) {
      expect(hc.filter((f) => f.name === name)).toHaveLength(1);
      expect(byName.get(name)?.hideInForm).toBe(true);
      expect(byName.get(name)?.hideInTable).toBeUndefined();
      expect(byName.get(name)?.required).toBeUndefined();
    }
    expect(byName.get('px')?.type).toBe('number');
  });

  it('backend: list select audit/px, form select px, VO/entity co prop', () => {
    const vo = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/ValueObjects/SysMedicineVO.cs',
    );
    for (const prop of NAMES) expect(vo).toContain(` ${prop} { get; set; }`);
    expect(vo).toContain('int? px { get; set; }');
    for (const ent of ['SysMedicineEntity.cs', 'SysMedicineBaseEntity.cs']) {
      const src = hosp(
        `Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/${ent}`,
      );
      for (const prop of [...NAMES, 'px']) {
        expect(src).toContain(` ${prop} { get; set; }`);
      }
    }
    const dmn = hosp(
      'Newtouch.HIS.Base.Infrastructure/DomainServices/PharmacyDrugStorage/SysMedicineDmnService.cs',
    );
    const common = hosp(
      'Newtouch.HIS.Base.Infrastructure/DomainServices/SystemManage/CommonLibrayDmnService.cs',
    );
    // Merge verify5 (base 63256022c): V2.2 dot-1598/1372 da select audit
    // o cum nbdl + jx/jl/jldw/px/ybbz o cuoi list; union giu 1 lan moi cot
    // (khong trung cot audit/px), van du audit/px cho FE.
    expect(dmn).toContain(
      'x.nbdl,x.mzzybz,x.CreatorCode,x.CreateTime,x.LastModifierCode,x.LastModifyTime,d.pzwh',
    );
    expect(dmn).toContain('d.gjybmc,x.jx,x.jl,x.jldw,x.px,d.ybbz');
    expect(common).toContain(
      'd.gjybmc,d.ypzsm,x.CreatorCode,x.LastModifierCode,x.LastModifyTime,x.px',
    );
    // Cum audit o ca GetPaginationList + GetPaginationListdm (dot-1598)
    expect(
      dmn.split(
        'x.CreatorCode,x.CreateTime,x.LastModifierCode,x.LastModifyTime',
      ).length - 1,
    ).toBe(2);
    // form preload px ca 2 ban (ban thuong px sau jldw, dot-1372)
    expect(dmn).toContain('x.jx,x.jl,x.jldw,x.px,x.OrganizeId');
    expect(common).toContain('d.ybgg ybgg,x.px');
  });

  it('excluded giu nguyen: uploadYB/ReportUrl', () => {
    expect(page('to-chuc/khoa-phong')).toContain("promptField: { name: 'uploadYB'");
    expect(page('he-thong/bao-cao')).toContain('cấu hình ReportUrl');
  });
});
