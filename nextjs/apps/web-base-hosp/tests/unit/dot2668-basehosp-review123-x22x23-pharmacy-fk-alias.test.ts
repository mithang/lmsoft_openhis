import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validatePharmacyWriteStrict } from '@/lib/pharmacy-write-strict';

/**
 * dot-2668 review123 slice3: X-22/X-23 residual dot-2659/
 * 2662/2665 — họ pharmacy-write-strict (7 action ghi thuốc/
 * ủy quyền, dot-2635) chưa áp guard alias gấp/FK mã sạch.
 * matchingKeys chỉ lower-case nên alias padded/fullwidth/
 * zero-width bị cắt lặng lẽ khi rewrite allowlist ở 4 action
 * không hasUnknown (SubmitUsage/Empowerment/SubmitKssForm/
 * ChargeCategory_UpdateZt): ' yfCode' cạnh yfCode='' (xóa
 * hết chủ đích) thành xóa sạch liên kết cách dùng, ' p'
 * cạnh p lệch khoa dược ủy quyền, entity ' Id' lệch bị cắt
 * thành tạo mới kháng sinh, ' zt' cạnh zt lệch trạng thái
 * nhóm thu phí, ' CreatorCode' biến mất; tier1 phía sau chỉ
 * thấy payload đã cắt nên không cứu được. FK/chuỗi khóa
 * (jxCode/yfCode, ypCode/p, gh/AuthorityList, Id xóa loại
 * kháng sinh) nhận whitespace nội bộ/phẩy/zero-width/
 * '&nbsp;' thành FK không thể tồn tại (tiền lệ core/catalog
 * dot-2665, relation dot-2601); trùng mã khác hoa/thường
 * trong p/yfCode qua dù SQL collation CI coi là một.
 *
 * Chuẩn app HIS/EMR tương tự (OpenMRS/Bahmni: audit hệ
 * thống đóng, FK/selector validate phía server, tham số
 * mơ hồ chặn tường minh). Senior tự approve: không đổi
 * UI/flow/nhãn, lỗi tiếng Việt từng action giữ nguyên.
 * Hợp lệ giữ nguyên: alias hoa/thường thật, yfCode=''/
 * AuthorityList='' xóa hết chủ đích, mã sạch, zt 0/1,
 * entity.Id đơn độc kèm field thật. FK tồn tại thật vẫn
 * backend/DB; worker không tự promote X-22/X-23.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const BAD = ['KS 01', 'KS,01', 'KS\u200b01', 'KS\n01', '&nbsp;', '&NBSP;'];

describe('dot-2668 review123 X-22/X-23 pharmacy-write FK/alias', () => {
  it('alias gấp cạnh khóa thật bị chặn, không cắt lặng lẽ', () => {
    const cases: Array<[string, Record<string, unknown>]> = [
      // Xóa hết cách dùng chủ đích cạnh alias gấp mang giá trị.
      [
        'SysMedicineFormulation_SubmitUsage',
        { jxCode: 'JX1', yfCode: '', ' yfCode': 'YF1' },
      ],
      [
        'SysMedicineFormulation_SubmitUsage',
        { jxCode: 'JX1', 'ｊxCode': 'JX2', yfCode: [] },
      ],
      [
        'SysMedicine_SubmitEmpowermentPharmacyDepartment',
        { keyValue: 1, ypCode: 'YP1', p: ['YF1'], ' p': ['YF2'] },
      ],
      [
        'SysMedicine_SubmitEmpowermentPharmacyDepartment',
        { keyValue: 1, ' key\u200bValue': 2, ypCode: 'YP1', p: ['YF1'] },
      ],
      // entity ' Id' lệch bị cắt thành tạo mới.
      [
        'SysMedicine_SubmitKssForm',
        { entity: { Id: 5, ' Id': 9, kssLevel1TypeId: 1 } },
      ],
      [
        'SysMedicine_SubmitKssForm',
        { entity: { kssLevel1TypeId: 1 }, ' entity': { Id: 9 } },
      ],
      [
        'SysMedicine_SubmitKssForm',
        { entity: { kssLevel1TypeId: 1, ' CreatorCode': 'hacker' } },
      ],
      ['ChargeCategory_UpdateZt', { dlId: 5, zt: '1', ' zt': '0' }],
      ['ChargeCategory_UpdateZt', { dlId: 5, ' dlId': 6, zt: '1' }],
      [
        'SysMedicineFormulation_SubmitUsage',
        { jxCode: 'JX1', yfCode: [], ' CreatorCode': 'hacker' },
      ],
    ];
    for (const [action, payload] of cases) {
      expect(validatePharmacyWriteStrict(action, { ...payload }), action).not.toBeNull();
    }
  });

  it('FK/chuỗi khóa mã rác bị chặn, mã sạch qua', () => {
    for (const bad of BAD) {
      expect(
        validatePharmacyWriteStrict('SysMedicineFormulation_SubmitUsage', {
          jxCode: bad,
          yfCode: [],
        }),
        `jxCode ${bad}`,
      ).not.toBeNull();
      expect(
        validatePharmacyWriteStrict('SysMedicineFormulation_SubmitUsage', {
          jxCode: 'JX1',
          yfCode: [bad],
        }),
        `yfCode ${bad}`,
      ).not.toBeNull();
      expect(
        validatePharmacyWriteStrict(
          'SysMedicine_SubmitEmpowermentPharmacyDepartment',
          { keyValue: 1, ypCode: bad, p: ['YF1'] },
        ),
        `ypCode ${bad}`,
      ).not.toBeNull();
      expect(
        validatePharmacyWriteStrict(
          'SysMedicine_SubmitEmpowermentPharmacyDepartment',
          { keyValue: 1, ypCode: 'YP1', p: [bad] },
        ),
        `p ${bad}`,
      ).not.toBeNull();
      expect(
        validatePharmacyWriteStrict(
          'SysMedicineAuthorityRelation_UpdateAuthority',
          { gh: bad, AuthorityList: '' },
        ),
        `gh ${bad}`,
      ).not.toBeNull();
      // AuthorityList là csv: phẩy là dấu tách hợp lệ, phần
      // tử còn lại vẫn phải là mã sạch.
      if (bad !== 'KS,01') {
        expect(
          validatePharmacyWriteStrict(
            'SysMedicineAuthorityRelation_UpdateAuthority',
            { gh: 'NV01', AuthorityList: bad },
          ),
          `AuthorityList ${bad}`,
        ).not.toBeNull();
      }
      expect(
        validatePharmacyWriteStrict('AntibioticType_DeleteData', { Id: bad }),
        `delete Id ${bad}`,
      ).not.toBeNull();
    }
  });

  it('trùng mã khác hoa/thường trong danh sách FK bị chặn (CI)', () => {
    expect(
      validatePharmacyWriteStrict(
        'SysMedicine_SubmitEmpowermentPharmacyDepartment',
        { keyValue: 1, ypCode: 'YP1', p: ['YF01', 'yf01'] },
      ),
    ).not.toBeNull();
    expect(
      validatePharmacyWriteStrict('SysMedicineFormulation_SubmitUsage', {
        jxCode: 'JX1',
        yfCode: 'YF01,yf01',
      }),
    ).not.toBeNull();
  });

  it('hợp lệ giữ nguyên: xóa hết chủ đích, alias hoa/thường, mã sạch', () => {
    expect(
      validatePharmacyWriteStrict('SysMedicineFormulation_SubmitUsage', {
        jxCode: 'JX1',
        yfCode: '',
      }),
    ).toBeNull();
    expect(
      validatePharmacyWriteStrict(
        'SysMedicineAuthorityRelation_UpdateAuthority',
        { gh: 'NV01', AuthorityList: '' },
      ),
    ).toBeNull();
    expect(
      validatePharmacyWriteStrict(
        'SysMedicine_SubmitEmpowermentPharmacyDepartment',
        { KEYVALUE: 1, ypCode: 'YP1', p: ['YF01', 'YF02'] },
      ),
    ).toBeNull();
    expect(
      validatePharmacyWriteStrict('SysMedicine_SubmitKssForm', {
        entity: { Id: 5, kssLevel1TypeId: 1 },
      }),
    ).toBeNull();
    expect(
      validatePharmacyWriteStrict('ChargeCategory_UpdateZt', {
        dlId: 5,
        zt: 0,
      }),
    ).toBeNull();
    expect(
      validatePharmacyWriteStrict('AntibioticType_DeleteData', { Id: 'KS01' }),
    ).toBeNull();
  });

  it('docs ghi dot-2668 review123 pharmacy-write', () => {
    const docs = readFileSync(
      join(appRoot, 'docs/validation-audit-matrix.md'),
      'utf8',
    );
    expect(docs).toContain('dot-2668 review123');
    expect(docs).toContain('pharmacy-write');
  });
});
