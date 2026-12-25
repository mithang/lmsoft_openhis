import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateCatalogSubmitStrict } from '@/lib/catalog-submit-strict';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';

/**
 * dot-2665 review122 slice3: X-22/X-23 FK selector còn sót
 * sau dot-2656/2659/2662. dot-2656 chỉ chặn khóa sửa +
 * ParentId whitespace/phẩy/control/zero-width/'&nbsp;' ở
 * core/catalog strict; FK selector khác (khoa của nhân
 * viên, menu của nút, loại của mục từ điển, nhóm/phân
 * loại thuốc, khoa dược/khoa tương ứng, nhóm thu phí,
 * khoa thực hiện, phân loại/phục hồi, khu/phòng/khoa
 * giường bệnh, quan hệ phân loại phí) vẫn kind text/code
 * nên 'KS 01'/'KS,01'/'KS\u200b01'/'&nbsp;' qua strict và
 * tier1 (không kiểm dạng mã) thành FK không thể tồn tại
 * ghi xuống backend. Top-level danh sách FK cũng vậy:
 * permissionIds/dutyList phần tử 'a b'/zero-width và số
 * thập phân/mũ (1.5/1e21, csv chỉ kiểm Number.isFinite)
 * ép chuỗi; p/yfbmList phần tử chứa phẩy/trắng/zero-width
 * thành một mã khoa dược không thể tồn tại; ypCode top
 * trắng nội bộ không khớp entity được.
 *
 * Chuẩn app HIS/EMR tương tự (OpenMRS/Bahmni: FK/selector
 * validate phía server, mã mơ hồ chặn tường minh thay vì
 * ghi FK rác). Senior tự approve: không đổi UI/flow/nhãn,
 * lỗi tiếng Việt từng trường giữ nguyên. Giá trị hợp lệ
 * giữ nguyên: mã sạch, FK rỗng explicit (xóa liên kết/
 * tier1 quyết required), permissionIds='' xóa quyền chủ
 * đích, csv số nguyên, codeList mã sạch. FK tồn tại thật
 * vẫn backend/DB; worker không tự promote X-22/X-23.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const BAD = ['KS 01', 'KS,01', 'KS\u200b01', 'KS\n01', '&nbsp;', '&NBSP;'];

describe('dot-2665 review122 X-22/X-23 FK selector strict', () => {
  it('core: FK selector entity mã rác bị chặn, mã sạch/rỗng qua', () => {
    const cases: Array<[string, Record<string, unknown>]> = [
      ['Staff_SubmitForm', { Name: 'NV', DepartmentCode: 'BAD' }],
      ['ModuleButton_SubmitForm', { Name: 'Nút', ModuleId: 'BAD' }],
      ['ItemsData_SubmitForm', { Name: 'Mục', ItemId: 'BAD' }],
      ['SysMedicine_SubmitForm', { ypmc: 'Thuốc', dlCode: 'BAD' }],
      ['SysMedicine_SubmitForm', { ypmc: 'Thuốc', ypflCode: 'BAD' }],
      [
        'PharmacyDepartment_OpenMedicineSubmitForm',
        { yfbmCode: 'BAD', dlCode: 'DL1' },
      ],
      [
        'PharmacyDepartment_OpenMedicineSubmitForm',
        { yfbmCode: 'YF1', dlCode: 'BAD' },
      ],
      ['PharmacyDepartment_SubmitForm', { yfbmmc: 'KD', ksCode: 'BAD' }],
      ['SysChargeItem_SubmitForm', { sfxmmc: 'HM', sfdlCode: 'BAD' }],
      ['SysChargeItem_SubmitForm', { sfxmmc: 'HM', zxks: 'BAD' }],
      ['RehabChargeItem_SubmitForm', { Name: 'HM', sfflCode: 'BAD' }],
      [
        'RehabChargeItemComparison_SubmitForm',
        { kfsfxmCode: 'BAD', xtsfxmCode: 'XT1' },
      ],
      [
        'RehabChargeItemComparison_SubmitForm',
        { kfsfxmCode: 'KF1', xtsfxmCode: 'BAD' },
      ],
    ];
    for (const [action, entity] of cases) {
      for (const bad of BAD) {
        const badEntity = Object.fromEntries(
          Object.entries(entity).map(([k, v]) => [k, v === 'BAD' ? bad : v]),
        );
        expect(
          validateCoreSubmitStrict(action, { entity: badEntity }),
          `${action} ${bad}`,
        ).not.toBeNull();
      }
      const cleanEntity = Object.fromEntries(
        Object.entries(entity).map(([k, v]) => [k, v === 'BAD' ? 'KS01' : v]),
      );
      expect(validateCoreSubmitStrict(action, { entity: cleanEntity })).toBeNull();
    }
    // FK rỗng explicit giữ nguyên cho tier1 quyết required/xóa.
    expect(
      validateCoreSubmitStrict('Staff_SubmitForm', {
        entity: { Name: 'NV', DepartmentCode: '' },
      }),
    ).toBeNull();
  });

  it('catalog: FK khu/phòng/khoa + quan hệ phân loại mã rác bị chặn', () => {
    const cases: Array<[string, Record<string, unknown>]> = [
      ['SysWardRoom_SubmitForm', { bfCode: 'P1', bqCode: 'BAD' }],
      ['SysWardRoom_SubmitForm', { bfCode: 'P1', ksCode: 'BAD' }],
      ['SysWardBed_SubmitForm', { cwCode: 'G1', bqCode: 'BAD' }],
      ['SysWardBed_SubmitForm', { cwCode: 'G1', bfCode: 'BAD' }],
      ['SysChargeCategoryTypeRelation_SubmitForm', { Type: '1', dlCode: 'BAD' }],
    ];
    for (const [action, entity] of cases) {
      for (const bad of BAD) {
        const badEntity = Object.fromEntries(
          Object.entries(entity).map(([k, v]) => [k, v === 'BAD' ? bad : v]),
        );
        expect(
          validateCatalogSubmitStrict(action, { entity: badEntity }),
          `${action} ${bad}`,
        ).not.toBeNull();
      }
      const cleanEntity = Object.fromEntries(
        Object.entries(entity).map(([k, v]) => [k, v === 'BAD' ? 'BQ01' : v]),
      );
      expect(
        validateCatalogSubmitStrict(action, { entity: cleanEntity }),
      ).toBeNull();
    }
  });

  it('core top-level: csv/codeList/ypCode phần tử FK rác + số thập phân bị chặn', () => {
    for (const permissionIds of ['a b,c', 'a\u200bb', '&nbsp;', ['a b'], [1.5], [1e21]]) {
      expect(
        validateCoreSubmitStrict('Role_SubmitForm', {
          entity: { Name: 'Vai trò' },
          permissionIds,
        }),
        String(permissionIds),
      ).not.toBeNull();
    }
    for (const dutyList of ['d 1,d2', [2.5]]) {
      expect(
        validateCoreSubmitStrict('Staff_SubmitForm', {
          entity: { Name: 'NV' },
          dutyList,
        }),
      ).not.toBeNull();
    }
    for (const p of [['yf,1'], ['yf 1'], ['yf\u200b1'], ['&nbsp;']]) {
      expect(
        validateCoreSubmitStrict('SysMedicine_SubmitForm', {
          entity: { ypmc: 'Thuốc' },
          p,
        }),
      ).not.toBeNull();
    }
    expect(
      validateCoreSubmitStrict('SysMedicine_SubmitForm', {
        entity: { ypmc: 'Thuốc' },
        ypCode: 'YP 01',
      }),
    ).not.toBeNull();
    // Hợp lệ: xóa quyền chủ đích, csv số nguyên, mã sạch.
    expect(
      validateCoreSubmitStrict('Role_SubmitForm', {
        entity: { Name: 'Vai trò' },
        permissionIds: '',
      }),
    ).toBeNull();
    expect(
      validateCoreSubmitStrict('Role_SubmitForm', {
        entity: { Name: 'Vai trò' },
        permissionIds: ['1', '2'],
      }),
    ).toBeNull();
    expect(
      validateCoreSubmitStrict('Staff_SubmitForm', {
        entity: { Name: 'NV' },
        dutyList: [1, 2],
      }),
    ).toBeNull();
    expect(
      validateCoreSubmitStrict('SysMedicine_SubmitForm', {
        entity: { ypmc: 'Thuốc', ypCode: 'YP01' },
        ypCode: 'YP01',
        p: ['YF01', 'YF02'],
      }),
    ).toBeNull();
  });

  it('docs ghi dot-2665 review122 FK selector', () => {
    const docs = readFileSync(
      join(appRoot, 'docs/validation-audit-matrix.md'),
      'utf8',
    );
    expect(docs).toContain('dot-2665 review122');
    expect(docs).toContain('FK selector');
  });
});
