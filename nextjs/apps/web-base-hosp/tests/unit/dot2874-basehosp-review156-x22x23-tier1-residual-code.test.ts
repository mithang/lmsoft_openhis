import { describe, expect, it } from 'vitest';
import { validateOpenMedicineSubmit } from '@/lib/open-medicine';
import { validateProductTypeSubmit } from '@/lib/product-type-submit';
import { validateRehabChargeItemComparisonSubmit } from '@/lib/rehab-charge-item-comparison';
import { validateSysChargeCategoryTypeRelationSubmit } from '@/lib/sys-charge-category-type-relation-submit';
import {
  validateSysMedicineAuthorityRelationUpdateAuthority,
  validateSysMedicineAuthoritySubmit,
} from '@/lib/sys-medicine-authority-submit';
import { validateSysMedicineStorageIOModeSubmit } from '@/lib/sys-medicine-storage-io-mode';
import { validateSysMedicineUnitSubmit } from '@/lib/sys-medicine-unit';

/**
 * dot-2874 review156 slice4 X-22/X-23 (base V2.2 52da9b6ec,
 * 452/461): hàng đợi residual dot-2847 còn lại sau giường/phòng
 * dot-2861 — quan hệ nhóm thu phí dlCode, mở thuốc yfbm/dl, ủy
 * quyền qx/gh, phương thức nhập-xuất/đơn vị thuốc, đối chiếu
 * phục hồi kf/xt, cây loại sản phẩm ParentId. Kiểm kê tier1:
 * 13 spec mã/FK chưa key-check isBadKeyText (relation dlCode
 * key:false 1; open yfbmCode/dlCode 2; authority qxCode/
 * rel_value-nhóm/rel_qxId/gh/AuthorityList-phần-tử 5; io
 * crkfsCode 1; unit ypdwCode 1; rehab kfsfxmCode/xtsfxmCode 2;
 * product parentId 1) nên mã rác whitespace nội bộ/phẩy/ẩn/
 * bidi/fullwidth/hỏng qua tier1, lệch strict fk/audit phía
 * trước. Product parentId tự-làm-cha tier1 còn so đúng
 * hoa/thường (audit strict đã CI dot-2650).
 *
 * Senior tự approve: key-check 13/13 đồng nhất các họ trước;
 * tên/ghi chú/memo khoảng trắng giữ nguyên; rel_qxId/parentId
 * rỗng explicit vẫn xóa/về gốc chủ đích; AuthorityList rỗng
 * vẫn xóa hết; mã hợp lệ '-'/'.'/'/' trim vẫn qua. Audit
 * client khai vẫn do strict cắt + backend đóng — ghi live
 * ZZFAKE đảo ngược thuộc web-checker, không khai từ test này.
 * X-22/X-23 vẫn PARTIAL, không tự promote.
 */
const BAD = [
  'MA 01',
  'MA,01',
  'MA\u206001',
  'ＭＡ０１',
  'MA\u202e01',
  'MA\u200b01',
  '&nbsp;',
  'MA\ufffd01',
  'MA\ud80001',
  'M'.repeat(257),
];

type Payload = { entity: Record<string, unknown> } & Record<string, unknown>;

const cases: Array<{
  label: string;
  make: () => Payload;
  fields: string[];
  validate: (p: Record<string, unknown>) => string | null;
}> = [
  {
    label: 'quan hệ loại phí dlCode',
    make: () => ({ entity: { Type: '1', dlCode: 'DL1', zt: '1' } }),
    fields: ['dlCode'],
    validate: validateSysChargeCategoryTypeRelationSubmit,
  },
  {
    label: 'mở thuốc yfbmCode/dlCode',
    make: () => ({
      entity: { yfbmCode: 'YF1', dlCode: 'DL1', zt: '1' },
    }),
    fields: ['yfbmCode', 'dlCode'],
    validate: validateOpenMedicineSubmit,
  },
  {
    label: 'phương thức nhập-xuất crkfsCode',
    make: () => ({
      entity: { crkfsmc: 'Nhập kho', crkfsCode: 'NK1', crkbz: '0', zt: '1' },
    }),
    fields: ['crkfsCode'],
    validate: validateSysMedicineStorageIOModeSubmit,
  },
  {
    label: 'đơn vị thuốc ypdwCode',
    make: () => ({
      entity: { ypdwmc: 'Viên', ypdwCode: 'VIEN', zt: '1' },
    }),
    fields: ['ypdwCode'],
    validate: validateSysMedicineUnitSubmit,
  },
  {
    label: 'đối chiếu phục hồi kfsfxmCode/xtsfxmCode',
    make: () => ({
      entity: { kfsfxmCode: 'KF1', xtsfxmCode: 'XT1', zt: '1' },
    }),
    fields: ['kfsfxmCode', 'xtsfxmCode'],
    validate: validateRehabChargeItemComparisonSubmit,
  },
  {
    label: 'loại sản phẩm parentId',
    make: () => ({
      entity: { name: 'Loại 1', parentId: 'P1', zt: '1' },
    }),
    fields: ['parentId'],
    validate: validateProductTypeSubmit,
  },
];

const authority = (): Payload => ({
  entity: {
    qxCode: 'QX1',
    qxmc: 'Quyền thuốc 1',
    rel_lxcode: '2',
    rel_value: 'DL1',
    rel_lxywcode: 'sfdlCode',
    rel_lxywdesc: 'Nhóm thu phí lớn',
    rel_qxId: 'QX0',
    memo: 'Ghi chú quyền',
    zt: '1',
  },
});

describe('dot2874 X-22/X-23 mã tier1 residual 13/13', () => {
  it.each(cases)('$label mã rác bị chặn, hợp lệ qua', ({ make, fields, validate }) => {
    expect(validate(make())).toBeNull();
    for (const field of fields) {
      for (const bad of BAD) {
        const p = make();
        p.entity[field] = bad;
        expect(validate(p), `${field}=${bad}`).not.toBeNull();
      }
      const ok = make();
      ok.entity[field] = ' MA-1.2/3 ';
      expect(validate(ok), field).toBeNull();
      expect(ok.entity[field]).toBe('MA-1.2/3');
    }
  });

  it('ủy quyền qxCode/rel_value nhóm/rel_qxId mã rác bị chặn', () => {
    expect(validateSysMedicineAuthoritySubmit(authority())).toBeNull();
    for (const field of ['qxCode', 'rel_value', 'rel_qxId']) {
      for (const bad of BAD) {
        const p = authority();
        p.entity[field] = bad;
        expect(
          validateSysMedicineAuthoritySubmit(p),
          `${field}=${bad}`,
        ).not.toBeNull();
      }
      const ok = authority();
      ok.entity[field] = ' QX-1.2/3 ';
      expect(validateSysMedicineAuthoritySubmit(ok), field).toBeNull();
    }
    // rel_qxId rỗng explicit = xóa liên kết chủ đích; tên/memo
    // khoảng trắng giữ nguyên.
    const clear = authority();
    clear.entity.rel_qxId = '';
    clear.entity.qxmc = 'Quyền thuốc đặc biệt';
    expect(validateSysMedicineAuthoritySubmit(clear)).toBeNull();
  });

  it('gán quyền gh/AuthorityList phần tử mã rác bị chặn', () => {
    const make = () => ({ gh: 'NV1', AuthorityList: 'QX1,QX2' });
    expect(
      validateSysMedicineAuthorityRelationUpdateAuthority(make()),
    ).toBeNull();
    for (const bad of BAD) {
      expect(
        validateSysMedicineAuthorityRelationUpdateAuthority({
          gh: bad,
          AuthorityList: 'QX1',
        }),
        `gh=${bad}`,
      ).not.toBeNull();
    }
    for (const bad of BAD.filter((b) => !b.includes(','))) {
      expect(
        validateSysMedicineAuthorityRelationUpdateAuthority({
          gh: 'NV1',
          AuthorityList: `QX1,${bad}`,
        }),
        `AuthorityList=${bad}`,
      ).not.toBeNull();
    }
    // Rỗng tường minh = xóa hết chủ đích như gốc.
    expect(
      validateSysMedicineAuthorityRelationUpdateAuthority({
        gh: ' NV-1.2/3 ',
        AuthorityList: '',
      }),
    ).toBeNull();
  });

  it('loại sản phẩm parentId tự-làm-cha khác hoa/thường bị chặn, về gốc qua', () => {
    expect(
      validateProductTypeSubmit({
        keyValue: 'abc',
        entity: { Id: 'abc', name: 'Loại 1', parentId: 'ABC', zt: '1' },
      }),
    ).not.toBeNull();
    expect(
      validateProductTypeSubmit({
        keyValue: 'abc',
        entity: {
          Id: 'abc',
          name: 'Loại 1',
          parentId: '',
          remark: 'Ghi chú loại',
          zt: '1',
        },
      }),
    ).toBeNull();
  });
});
