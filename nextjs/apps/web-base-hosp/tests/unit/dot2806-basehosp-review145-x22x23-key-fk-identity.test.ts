import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateOrganizeSubmit } from '@/lib/organize-submit';
import { validateDepartmentSubmit } from '@/lib/department-submit';
import { validateModuleSubmit } from '@/lib/module-submit';
import { validateItemsDataSubmit } from '@/lib/items-data-submit';
import { validateItemsTypeSubmit } from '@/lib/items-type-submit';
import { validateAntibioticTypeSubmit } from '@/lib/antibiotic-type-submit';
import { validateSysChargeClassificationSubmit } from '@/lib/sys-charge-classification-submit';
import { validateStaffSubmit } from '@/lib/staff-submit';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';
import { validateCatalogSubmitStrict } from '@/lib/catalog-submit-strict';

/**
 * dot-2806 review145 slice5 X-22/X-23 (ma trận 433/461, còn 28
 * PARTIAL; mẫu số con strict 101/101, py/wb/pym 23/23 dot-2800):
 * họ mã khóa/FK/định danh khai 'text' còn sót trong strict
 * core/catalog = 9 spec: ParentId/parentId 7 (Organize/
 * Department/Module/ItemsData/AntibioticType core + ItemsType/
 * SysChargeClassification catalog; ChargeCategory ParentId đã
 * 'int') + zjh Số giấy tờ/yszydm Mã chứng chỉ hành nghề của
 * Staff. Audit thật: ParentId rác đã bị strict chặn qua guard
 * selfParent isBadKeyText dot-2656 (spec kind 'text' chỉ là khai
 * sai loại, tier1 6/7 họ chỉ chặn tự-làm-cha, Organize thêm
 * '&nbsp;', SysChargeClassification tier1 đã int32) nhưng
 * zjh/yszydm rác (whitespace nội bộ/phẩy/ẩn/bidi/fullwidth/
 * hỏng/'&nbsp;') qua CẢ strict lẫn tier1 staff (TEXT_OPTIONAL
 * text thường) — số giấy tờ/mã chứng chỉ giả mạo không tra cứu
 * nổi, cùng họ py dot-2800/own-code dot-2675. rel_lxywcode
 * loại trừ có lý do: tier1 khớp đúng spec.ywcode dẫn xuất.
 *
 * Senior tự approve (Planning→Review, tiền lệ OpenMRS/Bahmni
 * creator/identifier hệ thống + các họ FK/py trước): mã khóa/
 * FK/định danh khai đúng 'fk' ở strict (isBadKeyText, rỗng
 * explicit vẫn qua cho tier1 quyết required/về gốc/xóa) +
 * tier1 key-check ParentId 6 họ còn sót và zjh/yszydm; tên/ghi
 * chú khoảng trắng, mã hợp lệ trim (yszydm chứa '/' như
 * 001234/HCM-CCHN vẫn qua), rỗng/'0' về gốc ItemsType,
 * '&nbsp;' Organize giữ thông điệp cũ, không đổi flow/nhãn/
 * nghiệp vụ, không ép charset ASCII (mã CJK legacy vẫn qua).
 */
const BAD = [
  'CHA 01',
  'CHA,01',
  'CHA\u206001',
  'ＣＨＡ０１',
  'CHA\u202e01',
  'CHA\u200b01',
  '&nbsp;',
  'CHA\ufffd01',
  'CHA\ud80001',
  'C'.repeat(257),
];

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2806 X-22/X-23 mẫu số + mã khóa/FK/định danh text còn sót', () => {
  it('mẫu số con giữ nguyên: 101 action ghi (100 ack + 1 row), 48 SubmitForm, 68 page, auditShape 39; mã khóa/FK/định danh strict fk 9/9', () => {
    const ba = read('src/lib/base-actions.ts');
    const block = /BASE_WRITE_ACTIONS[^=]*=\s*\{([\s\S]*?)\n\};/.exec(ba);
    expect(block).not.toBeNull();
    const entries = [...block![1].matchAll(/'([^']+)':\s*'([^']+)'/g)];
    expect(entries).toHaveLength(101);
    expect(entries.filter(([, , v]) => v === 'ack')).toHaveLength(100);
    expect(entries.filter(([, k]) => k.includes('SubmitForm'))).toHaveLength(48);
    expect(read('src/lib/base-api.ts').split('...auditShape')).toHaveLength(40);
    const strict =
      read('src/lib/core-submit-strict.ts') +
      read('src/lib/catalog-submit-strict.ts');
    expect(strict.match(/\['[Pp]arentId', 'fk',/g)).toHaveLength(7);
    expect(strict).not.toMatch(/\['[Pp]arentId', 'text',/);
    expect(strict.match(/\['(?:zjh|yszydm)', 'fk',/g)).toHaveLength(2);
    expect(strict).not.toMatch(/\['(?:zjh|yszydm)', 'text',/);
    // ChargeCategory ParentId int giữ nguyên (không đếm vào 7).
    expect(strict.match(/\['ParentId', 'int',/g)).toHaveLength(1);
  });

  it('tier1 organize/department/module: cha rác bị chặn mọi alias, tên khoảng trắng + cha hợp lệ qua', () => {
    const org = {
      ParentId: 'org-cha',
      Name: 'Cơ Sở Mẫu',
      Code: 'CS01',
      CategoryCode: '1',
      TelePhone: '0900000000',
      Address: 'Địa chỉ mẫu',
    };
    const dept = {
      Name: 'Khoa Nội Tổng Hợp',
      Code: 'KN01',
      py: 'KN',
      mzzybz: '1',
      ParentId: 'dept-cha',
    };
    const mod = { Name: 'Menu Mẫu', Target: 'expand', ParentId: 'menu-cha' };
    for (const bad of BAD) {
      expect(validateOrganizeSubmit({ entity: { ...org, ParentId: bad } })).toBe(
        bad === '&nbsp;'
          ? 'Vui lòng chọn cơ sở cấp trên'
          : 'Trường Cơ sở cấp trên không hợp lệ',
      );
      expect(validateDepartmentSubmit({ entity: { ...dept, ParentId: bad } })).toBe(
        'Trường Khoa cha không hợp lệ',
      );
      expect(validateModuleSubmit({ entity: { ...mod, ParentId: bad } })).toBe(
        'Trường Menu cha không hợp lệ',
      );
    }
    expect(
      validateDepartmentSubmit({ keyValue: 'dept-1', entity: { PARENTID: 'CHA 01' } }),
    ).toBe('Trường Khoa cha không hợp lệ');
    expect(validateModuleSubmit({ entity: { ...mod, parentid: 'ＣＨＡ' } })).toBe(
      'Trường Menu cha không hợp lệ',
    );
    const okOrg: Record<string, unknown> = {
      entity: { ...org, ParentId: ' org-cha ' },
    };
    expect(validateOrganizeSubmit(okOrg)).toBeNull();
    expect((okOrg.entity as Record<string, unknown>).ParentId).toBe('org-cha');
    expect(validateDepartmentSubmit({ entity: { ...dept } })).toBeNull();
    expect(validateModuleSubmit({ entity: { ...mod } })).toBeNull();
    // Rỗng giữ ngữ nghĩa cũ: Organize required, Department/Module tùy chọn.
    expect(validateOrganizeSubmit({ entity: { ...org, ParentId: ' ' } })).toBe(
      'Vui lòng nhập Cơ sở cấp trên',
    );
    expect(validateDepartmentSubmit({ entity: { ...dept, ParentId: '' } })).toBeNull();
    expect(validateModuleSubmit({ entity: { ...mod, ParentId: '' } })).toBeNull();
  });

  it('tier1 items-data/items-type/antibiotic: cha rác bị chặn, rỗng/0 về gốc + cha hợp lệ qua', () => {
    const data = {
      Name: 'Mục Mẫu',
      Code: 'M01',
      ItemId: 'Loai01',
      ParentId: 'muc-cha',
    };
    const type = { Name: 'Loại Mẫu', Code: 'L01', ParentId: 'loai-cha' };
    const anti = {
      typeName: 'Nhóm Con Mẫu',
      typelevel: '2',
      qxjb: '1',
      parentId: 'nhom-cha',
    };
    for (const bad of BAD) {
      expect(validateItemsDataSubmit({ entity: { ...data, ParentId: bad } })).toBe(
        'Trường Mục cha không hợp lệ',
      );
      expect(validateItemsTypeSubmit({ entity: { ...type, ParentId: bad } })).toBe(
        'Trường Cấp trên không hợp lệ',
      );
      expect(
        validateAntibioticTypeSubmit({ entity: { ...anti, parentId: bad } }),
      ).toBe('Trường Nhóm lớn không hợp lệ');
    }
    expect(validateItemsDataSubmit({ entity: { ...data } })).toBeNull();
    expect(validateItemsTypeSubmit({ entity: { ...type } })).toBeNull();
    expect(validateAntibioticTypeSubmit({ entity: { ...anti } })).toBeNull();
    expect(validateItemsDataSubmit({ entity: { ...data, ParentId: '' } })).toBeNull();
    expect(validateItemsTypeSubmit({ entity: { ...type, ParentId: '' } })).toBeNull();
    expect(validateItemsTypeSubmit({ entity: { ...type, ParentId: '0' } })).toBeNull();
    // SysChargeClassification tier1 đã int32: cha rác/chữ chặn từ trước, giữ nguyên.
    const cls = { flCode: 'PL01', flmc: 'Phân Loại Mẫu', ParentId: '7' };
    expect(validateSysChargeClassificationSubmit({ entity: { ...cls } })).toBeNull();
    expect(
      validateSysChargeClassificationSubmit({ entity: { ...cls, ParentId: 'CHA 01' } }),
    ).not.toBeNull();
  });

  it('strict core/catalog: cha rác bị chặn 7/7 họ, rỗng explicit + cha hợp lệ qua', () => {
    const cases: Array<
      [
        (action: string, payload: Record<string, unknown>) => string | null,
        string,
        Record<string, unknown>,
        string,
        string,
        string,
      ]
    > = [
      [
        validateCoreSubmitStrict,
        'Organize_SubmitForm',
        { Name: 'Cơ Sở Mẫu', Code: 'CS01' },
        'ParentId',
        'Trường Cơ sở cấp trên không hợp lệ',
      'cha-01',
      ],
      [
        validateCoreSubmitStrict,
        'Department_SubmitForm',
        { Name: 'Khoa Nội', Code: 'KN01' },
        'ParentId',
        'Trường Khoa cha không hợp lệ',
      'cha-01',
      ],
      [
        validateCoreSubmitStrict,
        'Module_SubmitForm',
        { Name: 'Menu Mẫu', Target: 'expand' },
        'ParentId',
        'Trường Menu cha không hợp lệ',
      'cha-01',
      ],
      [
        validateCoreSubmitStrict,
        'ItemsData_SubmitForm',
        { Name: 'Mục Mẫu', Code: 'M01', ItemId: 'Loai01' },
        'ParentId',
        'Trường Mục cha không hợp lệ',
      'cha-01',
      ],
      [
        validateCoreSubmitStrict,
        'AntibioticType_SubmitForm_AntibioticType',
        { typeName: 'Nhóm Con Mẫu', typelevel: '2', qxjb: '1' },
        'parentId',
        'Trường Nhóm lớn không hợp lệ',
      'cha-01',
      ],
      [
        validateCatalogSubmitStrict,
        'ItemsType_SubmitForm',
        { Name: 'Loại Mẫu', Code: 'L01' },
        'ParentId',
        'Trường Cấp trên không hợp lệ',
      'cha-01',
      ],
      [
        validateCatalogSubmitStrict,
        'SysChargeClassification_SubmitForm',
        { flCode: 'PL01', flmc: 'Phân Loại Mẫu' },
        'ParentId',
        'Trường Phân loại cấp trên không hợp lệ',
        '7',
      ],
    ];
    for (const [validate, action, base, field, msg, valid] of cases) {
      for (const bad of BAD) {
        expect(validate(action, { entity: { ...base, [field]: bad } })).toBe(msg);
      }
      // Rỗng explicit qua strict cho tier1 quyết required/về gốc/xóa.
      expect(validate(action, { entity: { ...base, [field]: '' } })).toBeNull();
      const ok: Record<string, unknown> = {
        entity: { ...base, [field]: ` ${valid} ` },
      };
      expect(validate(action, ok)).toBeNull();
      expect((ok.entity as Record<string, unknown>)[field]).toBe(valid);
    }
  });

  it('tier1 + strict staff: zjh/yszydm rác bị chặn mọi alias, mã hợp lệ/rỗng qua', () => {
    const staff = {
      gh: 'NV01',
      Name: 'Nguyễn Văn A',
      py: 'NVA',
      zjlx: '1',
      Gender: 'true',
      zjh: '001234567890',
      yszydm: '001234/HCM-CCHN',
    };
    for (const bad of BAD) {
      expect(validateStaffSubmit({ entity: { ...staff, zjh: bad } })).toBe(
        'Trường Số giấy tờ không hợp lệ',
      );
      expect(validateStaffSubmit({ entity: { ...staff, yszydm: bad } })).toBe(
        'Trường Mã chứng chỉ hành nghề bác sĩ không hợp lệ',
      );
      expect(
        validateCoreSubmitStrict('Staff_SubmitForm', {
          entity: { Name: 'Nguyễn Văn A', gh: 'NV01', zjh: bad },
        }),
      ).toBe('Trường Số giấy tờ không hợp lệ');
      expect(
        validateCoreSubmitStrict('Staff_SubmitForm', {
          entity: { Name: 'Nguyễn Văn A', gh: 'NV01', yszydm: bad },
        }),
      ).toBe('Trường Mã chứng chỉ hành nghề bác sĩ không hợp lệ');
    }
    expect(
      validateStaffSubmit({ keyValue: 'staff-1', entity: { ZJH: '001 234' } }),
    ).toBe('Trường Số giấy tờ không hợp lệ');
    expect(validateStaffSubmit({ entity: { ...staff } })).toBeNull();
    // Tùy chọn: rỗng explicit = xóa chủ đích, giữ qua cả hai lớp.
    expect(
      validateStaffSubmit({ entity: { ...staff, zjh: '', yszydm: '' } }),
    ).toBeNull();
    expect(
      validateCoreSubmitStrict('Staff_SubmitForm', {
        entity: { Name: 'Nguyễn Văn A', gh: 'NV01', zjh: '', yszydm: '' },
      }),
    ).toBeNull();
  });
});
