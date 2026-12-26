import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateDepartmentSubmit } from '@/lib/department-submit';
import { validateStaffSubmit } from '@/lib/staff-submit';
import { validateRegistorSubmit } from '@/lib/registor-submit';
import {
  validateChargeCategorySubmit,
  validateSysChargeItemSubmit,
  validateSysMedicineSubmit,
} from '@/lib/common-library-submit';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';
import { validateCatalogSubmitStrict } from '@/lib/catalog-submit-strict';

/**
 * dot-2800 review144 slice5 X-22/X-23 (audit mẫu số 101 action
 * ghi / 48 SubmitForm, strict 101/101): họ py/wb/pym mã tra cứu
 * còn sót — strict core/catalog khai 'text' cho cả 23 spec
 * py/wb/pym nên mã rác (whitespace nội bộ/phẩy/ẩn/bidi/
 * fullwidth/hỏng) qua strict; tier1 các họ dot-2728..2754 đã
 * key-check py/wb/pym nhưng 6 họ Department/Staff/Registor/
 * SysChargeItem/ChargeCategory/SysMedicine tier1 vẫn text
 * thường nên py rác qua CẢ hai lớp, tạo bản ghi lưới/selector
 * tìm theo Mã đầu chữ không tham chiếu nổi (cùng họ zdlx
 * dot-2760). Senior tự approve (Planning→Review): py/wb/pym là
 * mã tra cứu như FK nên strict đổi 'text'->'fk' (isBadKeyText,
 * rỗng explicit vẫn qua cho tier1 quyết required/xóa) + tier1
 * 6 họ còn sót key-check py; tên/ghi chú có khoảng trắng,
 * py hợp lệ trim, required rỗng giữ thông điệp cũ, không đổi
 * flow/nhãn/nghiệp vụ, không ép charset ASCII (py tiếng Việt/
 * CJK legacy vẫn qua như alias-guard).
 */
const BAD = [
  'KN 01',
  'KN,01',
  'KN\u206001',
  'ＫＮ０１',
  'KN\u202e01',
  'KN\u200b01',
  '&nbsp;',
  'KN\ufffd01',
  'KN\ud80001',
  'K'.repeat(257),
];
const MSG = 'Trường Mã đầu chữ không hợp lệ';

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2800 X-22/X-23 mẫu số + py/wb/pym mã tra cứu', () => {
  it('mẫu số con giữ nguyên: 101 action ghi (100 ack + 1 row), 48 SubmitForm, 68 page, auditShape 39', () => {
    const ba = read('src/lib/base-actions.ts');
    const block = /BASE_WRITE_ACTIONS[^=]*=\s*\{([\s\S]*?)\n\};/.exec(ba);
    expect(block).not.toBeNull();
    const entries = [...block![1].matchAll(/'([^']+)':\s*'([^']+)'/g)];
    expect(entries).toHaveLength(101);
    expect(entries.filter(([, , v]) => v === 'ack')).toHaveLength(100);
    expect(entries.filter(([, k]) => k.includes('SubmitForm'))).toHaveLength(48);
    expect(read('src/lib/base-api.ts').split('...auditShape')).toHaveLength(40);
    // 23 spec py/wb/pym strict đều fk sau vá, 0 còn text.
    const strict =
      read('src/lib/core-submit-strict.ts') +
      read('src/lib/catalog-submit-strict.ts');
    expect(strict.match(/\['(?:py|wb|pym)', 'fk',/g)).toHaveLength(23);
    expect(strict).not.toMatch(/\['(?:py|wb|pym)', 'text',/);
  });

  it('tier1 department/staff: py rác bị chặn mọi alias, tên khoảng trắng + py hợp lệ qua', () => {
    const dept = { Name: 'Khoa Nội Tổng Hợp', Code: 'KN01', py: 'KN', mzzybz: '1' };
    const staff = {
      gh: 'NV01',
      Name: 'Nguyễn Văn A',
      py: 'NVA',
      zjlx: '1',
      Gender: 'true',
    };
    for (const bad of BAD) {
      expect(validateDepartmentSubmit({ entity: { ...dept, py: bad } })).toBe(MSG);
      expect(validateStaffSubmit({ entity: { ...staff, py: bad } })).toBe(MSG);
    }
    expect(
      validateDepartmentSubmit({ keyValue: 'dept-1', entity: { PY: 'ＫＮ' } }),
    ).toBe(MSG);
    expect(
      validateStaffSubmit({ keyValue: 'staff-1', entity: { Py: 'NV A' } }),
    ).toBe(MSG);
    const okDept: Record<string, unknown> = { entity: { ...dept, py: ' KN ' } };
    expect(validateDepartmentSubmit(okDept)).toBeNull();
    expect((okDept.entity as Record<string, unknown>).py).toBe('KN');
    expect(validateStaffSubmit({ entity: { ...staff } })).toBeNull();
    // required rỗng giữ thông điệp cũ, không đổi thành lỗi mã.
    expect(validateDepartmentSubmit({ entity: { ...dept, py: ' ' } })).toBe(
      'Vui lòng nhập Mã đầu chữ',
    );
    expect(validateStaffSubmit({ entity: { ...staff, py: '' } })).toBe(
      'Vui lòng nhập Mã đầu chữ',
    );
  });

  it('tier1 registor: py rác bị chặn, tên/ghi chú khoảng trắng + py hợp lệ qua', () => {
    const base = {
      RegName: 'Ứng Dụng Mẫu',
      RegCode: 'APP01',
      AuthorizedLev: '1',
      AuthorizedPeriod: '0',
      py: 'UDA',
      Memo: 'ghi chú có khoảng trắng',
    };
    for (const bad of BAD) {
      expect(validateRegistorSubmit({ entity: { ...base, py: bad } })).toBe(MSG);
    }
    expect(
      validateRegistorSubmit({ keyValue: 'reg-1', entity: { PY: 'UD A' } }),
    ).toBe(MSG);
    const ok: Record<string, unknown> = { entity: { ...base, py: ' UDA ' } };
    expect(validateRegistorSubmit(ok)).toBeNull();
    expect((ok.entity as Record<string, unknown>).py).toBe('UDA');
    expect(validateRegistorSubmit({ entity: { ...base, py: '' } })).toBe(
      'Vui lòng nhập Mã đầu chữ',
    );
  });

  it('tier1 common-library charge-item/category/medicine: py rác bị chặn, tên khoảng trắng qua', () => {
    const chargeItem = {
      sfxmmc: 'Khám Bệnh Tổng Quát',
      sfxmCode: 'KB01',
      py: 'KB',
      zfxz: '1',
      jjcl: '2',
      dj: '50000',
      dw: 'Lần',
      sfdlCode: '01',
      ybbz: '1',
      mzzybz: '0',
    };
    const category = {
      dlmc: 'Phí Khám Bệnh',
      dlCode: '01',
      py: 'PK',
      dllb: '2',
      fjCode: '1002',
      mzzybz: '0',
    };
    const medicine = {
      ypmc: 'Paracetamol 500mg',
      py: 'PCM',
      dlCode: '01',
      ypCode: 'YP01',
      ypgg: '500mg',
      jldw: 'Viên',
      jl: '1',
      ybbz: '1',
      zfxz: '1',
      lsj: '1000',
      zycldw: 'Viên',
      mzcldw: 'Viên',
      bzdw: 'Hộp',
      jzlx: '1',
      jybz: '1',
      jx: '01',
      zycls: '1',
      mzcls: '1',
      bzs: '10',
      isKss: '0',
      kssId: '',
    };
    for (const bad of BAD) {
      expect(
        validateSysChargeItemSubmit({ entity: { ...chargeItem, py: bad } }),
      ).toBe(MSG);
      expect(
        validateChargeCategorySubmit({ entity: { ...category, py: bad } }),
      ).toBe(MSG);
      expect(
        validateSysMedicineSubmit({ entity: { ...medicine, py: bad } }),
      ).toBe(MSG);
    }
    expect(validateSysChargeItemSubmit({ entity: { ...chargeItem } })).toBeNull();
    expect(validateChargeCategorySubmit({ entity: { ...category } })).toBeNull();
    expect(validateSysMedicineSubmit({ entity: { ...medicine } })).toBeNull();
    expect(
      validateSysChargeItemSubmit({ entity: { ...chargeItem, py: '' } }),
    ).toBe('Vui lòng nhập Mã đầu chữ');
  });

  it('strict core/catalog: py/wb/pym rác bị chặn, rỗng explicit + mã hợp lệ qua', () => {
    for (const bad of BAD) {
      expect(
        validateCoreSubmitStrict('Department_SubmitForm', {
          entity: { Name: 'Khoa Nội', Code: 'KN01', py: bad },
        }),
      ).toBe(MSG);
      expect(
        validateCatalogSubmitStrict('SysDiagnosis_SubmitForm', {
          entity: { zdmc: 'Chẩn đoán mẫu', zdCode: 'CD01', wb: bad },
        }),
      ).toBe('Trường Mã Wubi không hợp lệ');
    }
    expect(
      validateCatalogSubmitStrict('SysDiagnosis_SubmitForm', {
        entity: { zdmc: 'Chẩn đoán mẫu', zdCode: 'CD01', py: 'CD M' },
      }),
    ).toBe(MSG);
    // py tùy chọn phân loại phí: rỗng explicit = xóa chủ đích, giữ qua strict.
    const optional: Record<string, unknown> = {
      entity: { flmc: 'Phân loại mẫu', flCode: 'PL01', py: '' },
    };
    expect(
      validateCatalogSubmitStrict('SysChargeClassification_SubmitForm', optional),
    ).toBeNull();
    const ok: Record<string, unknown> = {
      entity: { Name: 'Khoa Nội', Code: 'KN01', py: ' KN ' },
    };
    expect(validateCoreSubmitStrict('Department_SubmitForm', ok)).toBeNull();
    expect((ok.entity as Record<string, unknown>).py).toBe('KN');
  });
});
