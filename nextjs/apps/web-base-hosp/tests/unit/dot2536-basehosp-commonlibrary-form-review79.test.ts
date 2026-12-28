// dot-2536 review79 slice3: residual CommonLibrary dot-2504 —
// thu tu/nhan form UI tab sfdl (A041 SysCommonChargeCategoryForm) +
// sfxm (A035 ChargeItemForm) + yzpc (A044
// SysMedicalOrderFrequencyForm) khop form goc, cot luoi khop
// Index.cshtml gridList2/gridList4/gridList5, bang field cot-only
// (hideInForm) / form-only (hideInTable) nhu tien le
// dot-2495/2500/2503/2506. Controller goc
// CommonLibraryController.cs: 3 action form chi return View().
// Khong doi validator nghiep vu (common-library-submit dot-2457/
// 2476/2504/2507), khong them field payload moi: tap ten form
// giu nguyen, chi tach ban cot-only/form-only cho field ma thu
// tu/nhan luoi khac form (sfdl mzzybz/px; sfxm gg/ybdm/gjybdm/
// gjybmc/sccj/cxjje/px; yzpc yzpcCode/yzpcmc). nbdlCode
// display:none trong ChargeItemForm goc -> khong render nhu cu.
// yp/hc (SysCommonMedicineAdd/SysCommonStuffAdd, form 2 tab +
// field hien thi ybdj/mryfmc) giu nguyen slice nay, residual rieng.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { formFields, tableFields } from '../../src/components/BaseCrudClient';
import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const hospWeb = (rel: string) =>
  readFileSync(
    join(repoRoot, 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot', rel),
    'utf8',
  );

const pairs = (fields: { name: string; label: string }[]) =>
  fields.map((f) => [f.name, f.label]);

describe('dot-2536 CommonLibrary form UI sfdl/sfxm/yzpc khop goc', () => {
  it('goc: controller 3 action form View + thu tu id trong 3 form goc', () => {
    const controller = hospWeb('Controllers/Sys/CommonLibraryController.cs');
    for (const action of [
      'ChargeItemForm()',
      'SysCommonChargeCategoryForm()',
      'SysMedicalOrderFrequencyForm()',
    ]) {
      expect(controller).toContain(action);
    }
    const orderIn = (src: string, ids: string[]) => {
      const at = ids.map((id) => src.indexOf(`id="${id}"`));
      expect(at.every((v) => v >= 0)).toBe(true);
      expect([...at].sort((a, b) => a - b)).toEqual(at);
    };
    orderIn(hospWeb('Views/CommonLibrary/SysCommonChargeCategoryForm.cshtml'), [
      'dlmc', 'dlCode', 'py', 'ParentId', 'mzprintreportcode',
      'mzprintbillcode', 'reportdlcode', 'mzzybz', 'px', 'sn', 'zt',
    ]);
    const chargeItem = hospWeb('Views/CommonLibrary/ChargeItemForm.cshtml');
    orderIn(chargeItem, [
      'sfxmmc', 'sfxmCode', 'py', 'ssdj', 'dj', 'dw', 'dwjls',
      'sfdlCode', 'badlCode', 'zxks', 'pzwh', 'gg', 'sccj', 'ybbz',
      'gjybdm', 'ybdm', 'mzzybz', 'cxjje', 'gjybmc', 'ssbz', 'tsbz',
      'sfbz', 'sqlx', 'wjdm', 'duration', 'px', 'zt', 'bz',
    ]);
    // Nhan form cxjje/ybdm khac nhan cot luoi gridList4.
    expect(chargeItem).toContain('Giá trần BHYT:');
    expect(chargeItem).toContain('Mã BHYT tỉnh:');
    expect(chargeItem).toContain('style="display:none">Nhóm thu phí lớn bảo hiểm nông nghiệp:');
    orderIn(hospWeb('Views/CommonLibrary/SysMedicalOrderFrequencyForm.cshtml'), [
      'yzpcmc', 'yzpcmcsm', 'yzpcCode', 'zxcs', 'zxzq', 'zxzqdw',
      'zbz', 'zxsj', 'zt',
    ]);
    const index = hospWeb('Views/CommonLibrary/Index.cshtml');
    expect(index).toContain("label: 'Số tiền vượt giá trần', name: 'cxjje'");
    expect(index).toContain('{ label: "Tên tần suất", name: "yzpcmc"');
  });

  it('sfdl A041: form dung SysCommonChargeCategoryForm, cot dung gridList2', () => {
    const cfg = commonLibraryTabConfigs.sfdl;
    expect(pairs(formFields(cfg.fields))).toEqual([
      ['dlmc', 'Tên'], ['dlCode', 'Mã'], ['py', 'Mã đầu chữ'],
      ['dllb', 'Loại nhóm lớn'], ['ParentId', 'Nhóm lớn cấp trên'],
      ['fjCode', 'Phân loại sở thuộc'],
      ['mzprintreportcode', 'Nhóm lớn báo cáo ngoại trú'],
      ['mzprintbillcode', 'Nhóm lớn quyết toán ngoại trú'],
      ['reportdlcode', 'Nhóm lớn báo cáo chung'],
      ['mzzybz', 'Cờ ngoại trú/nội trú'], ['px', 'Thứ tự'],
      ['sn', 'Thuế suất'], ['zt', 'Hiệu lực'],
    ]);
    expect(pairs(tableFields(cfg.fields))).toEqual([
      ['dlmc', 'Tên'], ['dlCode', 'Mã'],
      ['mzzybz', 'Cờ ngoại trú/nội trú'], ['dllb', 'Loại nhóm lớn'],
      ['fjmc', 'Phân loại sở thuộc'], ['sn', 'Thuế suất'],
      ['zt', 'Hiệu lực'], ['CreatorCode', 'Người tạo'],
      ['CreateTime', 'Thời gian tạo'], ['LastModifierCode', 'Sửa cuối'],
      ['LastModifyTime', 'Thời gian sửa cuối'], ['px', 'Thứ tự'],
    ]);
    expect(
      formFields(cfg.fields).filter((f) => f.required).map((f) => f.name),
    ).toEqual(['dlmc', 'dlCode', 'py', 'dllb', 'fjCode', 'mzzybz']);
  });

  it('sfxm A035: form dung ChargeItemForm, cot dung gridList4', () => {
    const cfg = commonLibraryTabConfigs.sfxm;
    expect(pairs(formFields(cfg.fields))).toEqual([
      ['sfxmmc', 'Tên'], ['sfxmCode', 'Mã'], ['py', 'Mã đầu chữ'],
      ['ssdj', 'Cấp phẫu thuật'], ['zfxz', 'Tính chất tự trả'],
      ['zfbl', 'Tỷ lệ tự trả'], ['jjcl', 'Chiến lược tính giá'],
      ['dj', 'Đơn giá'], ['dw', 'Đơn vị'],
      ['dwjls', 'Số lượng đơn vị tính'],
      ['sfdlCode', 'Nhóm thu phí lớn'],
      ['badlCode', 'Nhóm thu phí lớn của bệnh án'],
      ['zxks', 'Khoa thực hiện mặc định'], ['pzwh', 'Số đăng ký'],
      ['gg', 'Quy cách'], ['sccj', 'Nhà sản xuất'],
      ['ybbz', 'Cờ BHYT'], ['gjybdm', 'Mã BHYT quốc gia'],
      ['ybdm', 'Mã BHYT tỉnh'], ['mzzybz', 'Cờ ngoại trú/nội trú'],
      ['cxjje', 'Giá trần BHYT'], ['gjybmc', 'Tên BHYT quốc gia'],
      ['ssbz', 'Cờ thực hiện'], ['tsbz', 'Cờ đặc biệt'],
      ['sfbz', 'Cờ thu phí'], ['sqlx', 'Loại đăng ký'],
      ['wjdm', 'Mã giá'], ['duration', 'Thời lượng (phút)'],
      ['px', 'Thứ tự'], ['zt', 'Hiệu lực'], ['bz', 'Ghi chú'],
    ]);
    expect(pairs(tableFields(cfg.fields))).toEqual([
      ['sfxmmc', 'Tên'], ['gg', 'Quy cách'], ['sfxmCode', 'Mã'],
      ['ybdm', 'Mã BHYT'], ['gjybdm', 'Mã BHYT quốc gia'],
      ['gjybmc', 'Tên BHYT quốc gia'], ['sccj', 'Nhà sản xuất'],
      ['zfxz', 'Tính chất tự trả'], ['dj', 'Đơn giá'],
      ['sfdlmc', 'Nhóm thu phí lớn'],
      ['cxjje', 'Số tiền vượt giá trần'], ['zt', 'Hiệu lực'],
      ['CreatorCode', 'Người tạo'], ['CreateTime', 'Thời gian tạo'],
      ['LastModifierCode', 'Sửa cuối'],
      ['LastModifyTime', 'Thời gian sửa cuối'], ['px', 'Thứ tự'],
    ]);
    expect(
      formFields(cfg.fields).filter((f) => f.required).map((f) => f.name),
    ).toEqual([
      'sfxmmc', 'sfxmCode', 'py', 'zfxz', 'jjcl', 'dj', 'dw',
      'sfdlCode', 'ybbz', 'mzzybz',
    ]);
    expect(formFields(cfg.fields).map((f) => f.name)).not.toContain('nbdlCode');
  });

  it('yzpc A044: form dung SysMedicalOrderFrequencyForm, cot dung gridList5', () => {
    const cfg = commonLibraryTabConfigs.yzpc;
    expect(pairs(formFields(cfg.fields))).toEqual([
      ['yzpcmc', 'Tên'], ['yzpcmcsm', 'Mô tả tên'], ['yzpcCode', 'Mã'],
      ['zxcs', 'Số lần thực hiện'], ['zxzq', 'Chu kỳ thực hiện'],
      ['zxzqdw', 'Đơn vị thời gian chu kỳ thực hiện'],
      ['zbz', 'Cờ tuần'], ['zxsj', 'Thời gian thực hiện'],
      ['zt', 'Hiệu lực'],
    ]);
    expect(pairs(tableFields(cfg.fields))).toEqual([
      ['yzpcCode', 'Mã'], ['yzpcmc', 'Tên tần suất'],
      ['yzpcmcsm', 'Mô tả tên'], ['zxcs', 'Số lần thực hiện'],
      ['zxzq', 'Chu kỳ thực hiện'],
      ['zxzqdw', 'Đơn vị thời gian chu kỳ thực hiện'],
      ['zbz', 'Cờ tuần'], ['zxsj', 'Thời gian thực hiện'],
      ['zt', 'Hiệu lực'], ['CreatorCode', 'Người tạo'],
      ['CreateTime', 'Thời gian tạo'], ['LastModifierCode', 'Sửa cuối'],
      ['LastModifyTime', 'Thời gian sửa cuối'],
    ]);
    expect(
      formFields(cfg.fields).filter((f) => f.required).map((f) => f.name),
    ).toEqual([
      'yzpcmc', 'yzpcmcsm', 'yzpcCode', 'zxcs', 'zxzq', 'zxzqdw',
      'zbz', 'zxsj',
    ]);
  });

  it('field trung ten: dung 1 cot-only + 1 form-only, cot-only khong required, form/cot khong trung key', () => {
    const dup: Record<'sfdl' | 'sfxm' | 'yzpc', string[]> = {
      sfdl: ['mzzybz', 'px'],
      sfxm: ['gg', 'ybdm', 'gjybdm', 'gjybmc', 'sccj', 'cxjje', 'px'],
      yzpc: ['yzpcCode', 'yzpcmc'],
    };
    for (const [key, names] of Object.entries(dup) as [
      keyof typeof dup,
      string[],
    ][]) {
      const cfg = commonLibraryTabConfigs[key];
      for (const name of names) {
        const all = cfg.fields.filter((f) => f.name === name);
        expect(all, `${key}:${name}`).toHaveLength(2);
        expect(all.filter((f) => f.hideInForm)).toHaveLength(1);
        expect(all.filter((f) => f.hideInTable)).toHaveLength(1);
        expect(all.find((f) => f.hideInForm)?.required).toBeUndefined();
      }
      for (const list of [formFields(cfg.fields), tableFields(cfg.fields)]) {
        const listNames = list.map((f) => f.name);
        expect(new Set(listNames).size).toBe(listNames.length);
      }
    }
    // Cot mzzybz sfdl giu options de nhan o luoi Chung/Ngoai tru/Noi
    // tru nhu formatter gridList2, khong hien ma tho.
    const mzCol = tableFields(commonLibraryTabConfigs.sfdl.fields).find(
      (f) => f.name === 'mzzybz',
    );
    expect(mzCol?.options?.map((o) => o.label)).toEqual([
      '==Vui lòng chọn==', 'Chung', 'Ngoại trú', 'Nội trú',
    ]);
  });

  it('pham vi: hc/yp cot dot-2581, khong field payload moi o 3 tab', () => {
    expect(commonLibraryTabConfigs.hc.fields).toHaveLength(80); // dot-2581 A370: 63+22 cot-only gridList3-5 cot-only duoi cu
    const page = readFileSync(
      join(appRoot, 'src/app/he-thong/thu-vien-chung/page.tsx'),
      'utf8',
    );
    expect([...page.matchAll(/\{ name: '([^']+)'/g)]).toHaveLength(60); // dot-2581: 65-5, cot gridList1 o spread lib
    // Tap ten form (payload) tung tab = tap ten duy nhat truoc dot nay.
    expect(new Set(formFields(commonLibraryTabConfigs.sfdl.fields).map((f) => f.name))).toEqual(
      new Set([
        'dlmc', 'dlCode', 'mzzybz', 'dllb', 'fjCode',
        'mzprintreportcode', 'mzprintbillcode', 'reportdlcode', 'sn',
        'zt', 'px', 'py', 'ParentId',
      ]),
    );
    expect(new Set(formFields(commonLibraryTabConfigs.sfxm.fields).map((f) => f.name)).size).toBe(31);
    expect(new Set(formFields(commonLibraryTabConfigs.yzpc.fields).map((f) => f.name)).size).toBe(9);
  });
});
