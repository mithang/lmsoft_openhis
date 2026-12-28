// dot-2581 review94 slice3 A370 CommonLibrary/Index: cot luoi
// gridList1 (yp) + gridList3 (hc) goc HOSP.Web
// Views/CommonLibrary/Index.cshtml giong nhau tung cot/nhan/thu
// tu (ypId/isSynch/xnhybdm/spm/py hidden). Truoc dot nay Next
// dung chung fields luoi+form nen cot yp/hc thieu bzdw/mzcldw/
// zycldw/zfxz, thua py/ypflMc, sai thu tu + nhan (Ten thuoc
// truoc Ma thuoc, Gia ban thay Gia ban le, Quy cach thay Quy
// cach thuoc, Nha san xuat thay Ten nha san xuat, Trang thai
// thay Hieu luc) — residual dot-2536 ghi ro "yp/hc giu nguyen
// (form thuoc/vat tu 2 tab, residual rieng)". Sua bang cot-only
// hideInForm dung chung 2 tab (tien le dot-2536 sfdl/sfxm/yzpc),
// form giu nguyen thu tu/required/payload. A014/A183/A346 khong
// sua code dot nay (checklist trong report verify-r94 slice3):
// A346 RevisePassword la form dat lai MK nguoi khac -> A351
// BLOCKED, khoa o day de khong ai mo UI/BFF lech quyen.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';
import { commonLibraryMedicineGridColumns } from '../../src/lib/common-library-grid-columns';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const origin = read(
  join(
    repoRoot,
    'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/CommonLibrary/Index.cshtml',
  ),
);
const page = read(join(appRoot, 'src/app/he-thong/thu-vien-chung/page.tsx'));
const baseActions = read(join(appRoot, 'src/lib/base-actions.ts'));

// Cot hien gridList1/gridList3 goc theo thu tu (bo hidden
// ypId/isSynch/xnhybdm/spm/py), audit/px cuoi luoi.
const GRID_COLUMNS: Array<[string, string]> = [
  ['ypCode', 'Mã thuốc'],
  ['ypmc', 'Tên thuốc'],
  ['ybdm', 'Mã BHYT'],
  ['gjybmc', 'Tên BHYT quốc gia'],
  ['gjybdm', 'Mã BHYT quốc gia'],
  ['ypgg', 'Quy cách thuốc'],
  ['ypzsm', 'Số chuẩn thuốc quốc gia'],
  ['zfxz', 'Tính chất tự trả'],
  ['lsj', 'Giá bán lẻ'],
  ['bzdw', 'Đơn vị đóng gói'],
  ['mzcls', 'Số lượng lẻ ngoại trú'],
  ['mzcldw', 'Đơn vị lẻ ngoại trú'],
  ['zycls', 'Số lượng lẻ nội trú'],
  ['zycldw', 'Đơn vị lẻ nội trú'],
  ['djdw', 'Đơn vị định giá'],
  ['zfbl', 'Tỷ lệ tự trả'],
  ['sfdlMc', 'Nhóm lớn'],
  ['ycmc', 'Tên nhà sản xuất'],
  ['ypbzdm', 'Mã đóng gói thuốc'],
  ['mzzybz', 'Cờ ngoại trú/nội trú'],
  ['cxjje', 'Giá trần BHYT'],
  ['zt', 'Hiệu lực'],
  ['CreatorCode', 'Người tạo'],
  ['CreateTime', 'Thời gian tạo'],
  ['LastModifierCode', 'Sửa cuối'],
  ['LastModifyTime', 'Thời gian sửa cuối'],
  ['px', 'Thứ tự'],
];

describe('dot-2581 A370 CommonLibrary/Index cot yp/hc', () => {
  it('goc: gridList1+gridList3 cung colModel, 5 tab myTab', () => {
    for (const label of [
      'Thuốc cơ bản', 'Nhóm thu phí lớn cơ bản', 'Vật tư cơ bản',
      'Hạng mục thu phí cơ bản', 'Tần suất y lệnh',
    ]) {
      expect(origin).toContain(`data-toggle="tab">${label}</a>`);
    }
    // Moi nhan cot xuat hien it nhat 2 lan (gridList1 + gridList3).
    for (const [, label] of GRID_COLUMNS) {
      const occurrences = origin.split(label).length - 1;
      expect(occurrences, label).toBeGreaterThanOrEqual(2);
    }
  });

  it('cot-only dung chung: dung thu tu/nhan goc, hideInForm het', () => {
    expect(
      commonLibraryMedicineGridColumns.map((f) => [f.name, f.label]),
    ).toEqual(GRID_COLUMNS.slice(0, 22));
    expect(
      commonLibraryMedicineGridColumns.every((f) => f.hideInForm),
    ).toBe(true);
    // zfxz/mzzybz formatter goc theo options (dot-1566).
    const zfxz = commonLibraryMedicineGridColumns.find(
      (f) => f.name === 'zfxz',
    );
    expect(zfxz?.options?.map((o) => o.value)).toEqual([
      '', '1', '4', '5', '6',
    ]);
    const mzzybz = commonLibraryMedicineGridColumns.find(
      (f) => f.name === 'mzzybz',
    );
    expect(mzzybz?.options?.map((o) => o.value)).toEqual([
      '0', '1', '2',
    ]);
  });

  it('tab hc: cot hien dung gridList3, form giu thu tu cu', () => {
    const hc = commonLibraryTabConfigs.hc;
    expect(
      hc.fields
        .filter((f) => !f.hideInTable)
        .map((f) => [f.name, f.label]),
    ).toEqual(GRID_COLUMNS);
    // Form hc khong doi: field form dau tien van Ten vat tu,
    // khong cot-only nao lot vao form.
    const formNames = hc.fields
      .filter((f) => !f.hideInForm)
      .map((f) => f.name);
    expect(formNames.slice(0, 9)).toEqual([
      'ypmc', 'ypCode', 'py', 'ypgg', 'ycmc', 'sfdlMc', 'ypflMc',
      'lsj', 'zt',
    ]);
    expect(formNames).not.toContain('djdw');
    expect(formNames).not.toContain('ypzsm');
  });

  it('tab yp (page): dung cot-only dung chung, form field cu an cot', () => {
    expect(page).toContain('...commonLibraryMedicineGridColumns');
    // Field form yp tung hien cot sai goc nay hideInTable.
    for (const name of [
      'ypmc', 'ypCode', 'py', 'ypgg', 'ycmc', 'sfdlMc', 'ypflMc',
      'lsj', 'zt', 'gjybdm', 'gjybmc', 'ybdm', 'zfbl', 'zycls',
      'mzcls',
    ]) {
      const re = new RegExp(
        `\\{ name: '${name}', label: '[^']*'[^}]*hideInTable: true`,
      );
      expect(re.test(page), name).toBe(true);
    }
    // Duoi cot-only cu (djdw/ypbzdm/mzzybz/cxjje/ypzsm hideInForm
    // o cuoi fields) da bo de khong trung cot.
    expect(page).not.toContain(
      "{ name: 'djdw', label: 'Đơn vị định giá', hideInForm: true }",
    );
  });

  it('A346: RevisePassword goc la dat lai MK nguoi khac, Next khong mo', () => {
    const revise = read(
      join(
        repoRoot,
        'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/User/RevisePassword.cshtml',
      ),
    );
    expect(revise).toContain('url: "/User/SubmitRevisePassword"');
    expect(revise).toContain('postData["keyValue"] = keyValue');
    // A351 BLOCKED giu nguyen: khong allowlist/UI caller.
    expect(baseActions).toContain('User_SubmitRevisePassword (A351');
    expect(baseActions).not.toMatch(
      /'User_SubmitRevisePassword':/,
    );
  });
});
