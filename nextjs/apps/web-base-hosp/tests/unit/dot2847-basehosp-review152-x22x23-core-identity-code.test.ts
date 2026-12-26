import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateDepartmentSubmit } from '@/lib/department-submit';
import { validateModuleButtonSubmit } from '@/lib/module-submit';
import { validateOrganizeSubmit } from '@/lib/organize-submit';
import { validateRegistorSubmit } from '@/lib/registor-submit';
import { validateRoleSubmit } from '@/lib/role-submit';
import { validateStaffSubmit } from '@/lib/staff-submit';

/**
 * dot-2847 review152 slice5 X-22/X-23 (base V2.2 465512dd9):
 * residual dot-2841 để lại "mã chính tier1 các họ ngoài
 * common-library (Organize/Department/Registor/ModuleButton...)
 * strict đã fk, tier1 chưa key". Kiểm kê toàn portal strict
 * 'fk' đối chiếu tier1: họ lõi tổ chức/nhân sự/phân quyền còn
 * sót trọn vẹn 12 spec — Organize Code/CategoryCode/gjjgdm/
 * ybxzqhCode (4), Department Code/ybksbm (2), Staff gh/
 * DepartmentCode/gjybdm (3), Role Code (1), ModuleButton Code
 * (1), Registor RegCode (1). Strict core đã 'fk' 12/12 nhưng
 * tier1 'text'/key:false không key-check 0/12 nên mã rác
 * whitespace nội bộ/phẩy/ẩn/bidi/fullwidth/hỏng qua tier1 —
 * hai lớp lệch nhau (common-library dot-2841 và các họ trước
 * đã đồng nhất), mã cơ sở/khoa/nhân viên/vai trò/nút/đăng ký
 * giả mạo không khớp danh mục/FK nào, CategoryCode/
 * DepartmentCode là FK chọn từ điển/khoa thật.
 *
 * Senior tự approve (Planning→Review): tier1 key-check
 * isBadKeyText 12/12 (rỗng explicit trường tùy chọn vẫn xóa
 * chủ đích; mã bắt buộc số JSON giữ thông điệp required cũ;
 * mã hợp lệ chứa '-'/'.'/'/' trim vẫn qua). Tên/địa chỉ/ghi
 * chú khoảng trắng giữ nguyên không fk. Residual: Mcsx/Srm1/
 * Srm2 không rõ nghĩa gốc; mã tier1 họ giường/phòng
 * (bq/bf/cw/ks), quan hệ nhóm thu phí dlCode, mở thuốc
 * yfbm/dl, ủy quyền qx/gh, phương thức nhập xuất/đơn vị
 * thuốc, đối chiếu phục hồi xtsfxm, cây loại sản phẩm
 * ParentId — hàng đợi vòng sau; FK live/rule từng field/ghi
 * live đảo ngược chưa đo, X-22/X-23 vẫn PARTIAL.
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

const organize = {
  ParentId: 'ORG0',
  Name: 'Bệnh Viện Mẫu',
  Code: 'BV01',
  CategoryCode: '1',
  TelePhone: '0900000000',
  Address: 'Số 1 Đường Mẫu',
};
const dept = { Name: 'Khoa Nội Tổng Hợp', Code: 'KN01', py: 'KN', mzzybz: '1' };
const staff = {
  gh: 'NV01',
  Name: 'Nguyễn Văn A',
  py: 'NVA',
  zjlx: '1',
  Gender: 'true',
};
const registor = {
  RegName: 'Ứng Dụng Mẫu',
  RegCode: 'APP01',
  AuthorizedLev: '1',
  AuthorizedPeriod: '0',
  py: 'UDA',
};

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2847 X-22/X-23 mã chính/FK lõi tổ chức-nhân sự tier1 key', () => {
  it('kiểm kê họ 12/12: strict fk 12/12, tier1 key 12/12; mẫu số 101/48/39 giữ nguyên', () => {
    const ba = read('src/lib/base-actions.ts');
    const entries = [
      .../BASE_WRITE_ACTIONS[^=]*=\s*\{([\s\S]*?)\n\};/.exec(ba)![1].matchAll(
        /'([^']+)':\s*'([^']+)'/g,
      ),
    ];
    expect(entries).toHaveLength(101);
    expect(entries.filter(([, k]) => k.includes('SubmitForm'))).toHaveLength(48);
    expect(read('src/lib/base-api.ts').split('...auditShape')).toHaveLength(40);
    const strict = read('src/lib/core-submit-strict.ts');
    for (const f of [
      'Code',
      'CategoryCode',
      'gjjgdm',
      'ybxzqhCode',
      'ybksbm',
      'gh',
      'DepartmentCode',
      'gjybdm',
      'RegCode',
    ]) {
      expect(strict, f).toMatch(new RegExp(`\\['${f}', 'fk',`));
    }
    // Code có 4 spec trong họ (Organize/Department/Role/
    // ModuleButton) + các họ khác; đếm tier1 theo từng file.
    expect(read('src/lib/organize-submit.ts')).toMatch(
      /name: 'code'[^}]*key: true/,
    );
    expect(read('src/lib/organize-submit.ts')).toMatch(
      /name: 'categorycode'[^}]*key: true/,
    );
    expect(read('src/lib/organize-submit.ts')).toMatch(
      /name: 'gjjgdm'[^}]*key: true/,
    );
    expect(read('src/lib/organize-submit.ts')).toMatch(
      /name: 'ybxzqhcode'[^}]*key: true/,
    );
    expect(read('src/lib/department-submit.ts')).toMatch(
      /name: 'code'[^}]*key: true/,
    );
    expect(read('src/lib/department-submit.ts')).toMatch(
      /name: 'ybksbm'[^}]*key: true/,
    );
    expect(read('src/lib/staff-submit.ts')).toMatch(
      /name: 'gh'[^}]*key: true/,
    );
    expect(read('src/lib/staff-submit.ts')).toMatch(
      /name: 'departmentcode'[^}]*key: true/,
    );
    expect(read('src/lib/staff-submit.ts')).toMatch(
      /name: 'gjybdm'[^}]*key: true/,
    );
    expect(read('src/lib/role-submit.ts')).toMatch(
      /name: 'code'[^}]*key: true/,
    );
    expect(read('src/lib/module-submit.ts')).toMatch(
      /name: 'code'[^}]*keyText: true/,
    );
    expect(read('src/lib/registor-submit.ts')).toMatch(
      /name: 'regcode'[^}]*key: true/,
    );
  });

  it('tier1 Organize: Code/CategoryCode + gjjgdm/ybxzqhCode rác chặn, rỗng tùy chọn + tên/địa chỉ khoảng trắng qua', () => {
    const required: Array<[string, string]> = [
      ['Code', 'Mã cơ sở'],
      ['CategoryCode', 'Phân loại cơ sở'],
    ];
    const optional: Array<[string, string]> = [
      ['gjjgdm', 'Mã quốc gia'],
      ['ybxzqhCode', 'Mã vùng BHYT'],
    ];
    for (const [field, label] of [...required, ...optional]) {
      for (const bad of BAD) {
        expect(
          validateOrganizeSubmit({ entity: { ...organize, [field]: bad } }),
          `${field}=${JSON.stringify(bad)}`,
        ).toBe(`Trường ${label} không hợp lệ`);
      }
    }
    for (const [field, label] of optional) {
      expect(
        validateOrganizeSubmit({ entity: { ...organize, [field]: 12345 } }),
      ).toBe(`Trường ${label} không hợp lệ`);
      expect(
        validateOrganizeSubmit({ entity: { ...organize, [field]: '' } }),
      ).toBeNull();
    }
    expect(
      validateOrganizeSubmit({ entity: { ...organize, Code: 123 } }),
    ).toBe('Vui lòng nhập Mã cơ sở');
    expect(
      validateOrganizeSubmit({ keyValue: 'org-1', entity: { CODE: 'BV 01' } }),
    ).toBe('Trường Mã cơ sở không hợp lệ');
    const ok: Record<string, unknown> = {
      entity: { ...organize, Code: ' BV-01.02 ', gjjgdm: 'VN/01' },
    };
    expect(validateOrganizeSubmit(ok)).toBeNull();
    expect((ok.entity as Record<string, unknown>).Code).toBe('BV-01.02');
  });

  it('tier1 Department/Staff: Code/ybksbm + gh/DepartmentCode/gjybdm rác chặn, rỗng tùy chọn + tên khoảng trắng qua', () => {
    for (const bad of BAD) {
      expect(
        validateDepartmentSubmit({ entity: { ...dept, Code: bad } }),
      ).toBe('Trường Mã khoa không hợp lệ');
      expect(
        validateDepartmentSubmit({ entity: { ...dept, ybksbm: bad } }),
      ).toBe('Trường Mã khoa quốc gia không hợp lệ');
      expect(validateStaffSubmit({ entity: { ...staff, gh: bad } })).toBe(
        'Trường Mã nhân viên không hợp lệ',
      );
      expect(
        validateStaffSubmit({ entity: { ...staff, DepartmentCode: bad } }),
      ).toBe('Trường Khoa không hợp lệ');
      expect(
        validateStaffSubmit({ entity: { ...staff, gjybdm: bad } }),
      ).toBe('Trường Mã bác sĩ quốc gia không hợp lệ');
    }
    expect(
      validateDepartmentSubmit({ entity: { ...dept, ybksbm: '' } }),
    ).toBeNull();
    expect(
      validateDepartmentSubmit({ entity: { ...dept, ybksbm: 123 } }),
    ).toBe('Trường Mã khoa quốc gia không hợp lệ');
    expect(
      validateDepartmentSubmit({ entity: { ...dept, Code: 123 } }),
    ).toBe('Vui lòng nhập Mã khoa');
    expect(
      validateStaffSubmit({ entity: { ...staff, DepartmentCode: '' } }),
    ).toBeNull();
    expect(
      validateStaffSubmit({ entity: { ...staff, gjybdm: '' } }),
    ).toBeNull();
    expect(
      validateStaffSubmit({ entity: { ...staff, DepartmentCode: 123 } }),
    ).toBe('Trường Khoa không hợp lệ');
    expect(validateStaffSubmit({ entity: { ...staff, gh: 123 } })).toBe(
      'Vui lòng nhập Mã nhân viên',
    );
    expect(
      validateStaffSubmit({ keyValue: 'staff-1', entity: { GH: 'NV 01' } }),
    ).toBe('Trường Mã nhân viên không hợp lệ');
    const ok: Record<string, unknown> = {
      entity: { ...staff, gh: ' NV-01 ', DepartmentCode: 'KN01' },
    };
    expect(validateStaffSubmit(ok)).toBeNull();
    expect((ok.entity as Record<string, unknown>).gh).toBe('NV-01');
    expect(validateDepartmentSubmit({ entity: { ...dept } })).toBeNull();
  });

  it('tier1 Role/ModuleButton/Registor: Code/RegCode rác chặn, rỗng Role + tên/ghi chú khoảng trắng qua', () => {
    for (const bad of BAD) {
      expect(
        validateRoleSubmit({
          entity: { Name: 'Vai Trò Mẫu', Code: bad },
          permissionIds: '',
        }),
      ).toBe('Trường Mã không hợp lệ');
      expect(
        validateModuleButtonSubmit({
          entity: { ModuleId: 'menu-1', Name: 'Nút Mẫu', Code: bad },
        }),
      ).toBe('Trường Mã không hợp lệ');
      expect(
        validateRegistorSubmit({ entity: { ...registor, RegCode: bad } }),
      ).toBe('Trường Mã không hợp lệ');
    }
    expect(
      validateRoleSubmit({
        entity: { Name: 'Vai Trò Mẫu', Code: '', Description: 'ghi chú mẫu' },
        permissionIds: '',
      }),
    ).toBeNull();
    expect(
      validateRoleSubmit({
        entity: { Name: 'Vai Trò Mẫu', Code: 123 },
        permissionIds: '',
      }),
    ).toBe('Trường Mã không hợp lệ');
    expect(
      validateModuleButtonSubmit({
        entity: { ModuleId: 'menu-1', Name: 'Nút Mẫu', Code: 123 },
      }),
    ).toBe('Vui lòng nhập Mã');
    expect(
      validateRegistorSubmit({ entity: { ...registor, RegCode: 123 } }),
    ).toBe('Vui lòng nhập Mã');
    expect(
      validateRegistorSubmit({
        keyValue: 'reg-1',
        entity: { REGCODE: 'APP 01' },
      }),
    ).toBe('Trường Mã không hợp lệ');
    const ok: Record<string, unknown> = {
      entity: { Name: 'Vai Trò Mẫu', Code: ' VT-01 ' },
      permissionIds: '',
    };
    expect(validateRoleSubmit(ok)).toBeNull();
    expect(
      validateModuleButtonSubmit({
        entity: { ModuleId: 'menu-1', Name: 'Nút Mẫu', Code: 'BTN.01' },
      }),
    ).toBeNull();
    expect(validateRegistorSubmit({ entity: { ...registor } })).toBeNull();
  });
});
