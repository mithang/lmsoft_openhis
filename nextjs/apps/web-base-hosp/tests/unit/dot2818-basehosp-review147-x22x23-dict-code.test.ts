import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  validateChargeCategorySubmit,
  validateSysChargeItemSubmit,
  validateSysMedicineSubmit,
} from '@/lib/common-library-submit';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';

/**
 * dot-2818 review147 slice6 X-22/X-23 (base V2.2 7843335d2,
 * ma trận 437/461 còn 24 PARTIAL; mẫu số con strict 101/101,
 * py/wb/pym 23/23 dot-2800, mã khóa/FK/định danh 9/9
 * dot-2806, mã ngoài 11/11 dot-2812): họ residual dot-2812
 * để lại — mã từ điển (dict-code) sqlx/zbbz/yptssx/tsypbz +
 * fjCode chưa audit trọn họ. Audit gốc: sqlx select
 * ItemsData/GetSelectJson code=ExamTypeID (SysChargeItem/
 * Form + CommonLibrary/ChargeItemForm), zbbz
 * MedicineTenderMethod + yptssx XT_YP_TSSX + tsypbz tsypbz
 * (SysMedicine/SysMedicineAdd + SysCommonMedicineAdd/
 * SysCommonStuffAdd) — giá trị là Code mục từ điển, mà
 * ItemsData_SubmitForm strict đã khai Code 'fk' nên mã từ
 * điển tạo qua cổng không chứa whitespace/phẩy/ẩn/bidi/
 * fullwidth/hỏng; fjCode DropDownList EnumSffjdlCode
 * (ChargeCategory/Form) tier1 đã enum bắt buộc
 * 1001..1007 nên rác bị chặn tier1, số JSON 1001 ép chuỗi
 * như enum 'code' khác (ybbz) — phân loại đã phủ, không sửa.
 * Defect thật 4/4 dict-code: strict core khai 'code' và
 * tier1 common-library 'clearableText' không key-check nên
 * mã rác qua CẢ hai lớp + số JSON ép chuỗi lặng lẽ — mã
 * không khớp mục từ điển nào, riêng tsypbz là giá trị liên
 * hệ ủy quyền thuốc đặc biệt (rel_value) nên rác làm lệch
 * khớp quyền, cùng họ FK selector dot-2665/py dot-2800.
 *
 * Senior tự approve (Planning→Review, tiền lệ OpenMRS/
 * Bahmni identifier hệ thống + các họ FK/py/mã ngoài
 * trước): dict-code khai đúng 'fk' ở strict (isBadKeyText,
 * chỉ chuỗi, rỗng explicit vẫn qua cho tier1 quyết
 * xóa-chủ-đích) + tier1 key:true (key-check + không ép số
 * thành mã); fjCode enum giữ nguyên, tên/ghi chú/đơn vị
 * khoảng trắng (gjybmc/bz/zxdw/djdw) và mã hợp lệ chứa
 * '-'/'.'/'/' trim vẫn qua, không đổi flow/nhãn/nghiệp vụ,
 * không ép charset ASCII (mã CJK legacy vẫn qua).
 * Mẫu số con họ này: dict-code strict fk 0/4 -> 4/4, tier1
 * key 0/4 -> 4/4; fjCode tier1 enum 1/1 đã phủ từ trước.
 * Residual: Yzbm/Khyh/Yhzh nhà cung cấp (nhãn gốc không
 * rõ, Khyh tên ngân hàng khoảng trắng hợp lệ), đơn vị
 * djdw/zxdw (tên đơn vị gợi ý, khoảng trắng hợp lệ) chưa
 * audit trọn họ.
 */
const BAD = [
  'DC 01',
  'DC,01',
  'DC\u206001',
  'ＤＣ０１',
  'DC\u202e01',
  'DC\u200b01',
  '&nbsp;',
  'DC\ufffd01',
  'DC\ud80001',
  'D'.repeat(257),
];

const MEDICINE_DICT: Array<[string, string]> = [
  ['zbbz', 'Hình thức đấu thầu'],
  ['yptssx', 'Thuộc tính thuốc'],
  ['tsypbz', 'Cờ thuốc đặc biệt'],
];
const CHARGE_DICT: Array<[string, string]> = [['sqlx', 'Loại đăng ký']];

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

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2818 X-22/X-23 mẫu số + dict-code còn sót', () => {
  it('mẫu số con giữ nguyên: 101 action ghi (100 ack + 1 row), 48 SubmitForm, auditShape 39; dict-code strict fk 4/4 + tier1 key 4/4, fjCode enum tier1 1/1', () => {
    const ba = read('src/lib/base-actions.ts');
    const block = /BASE_WRITE_ACTIONS[^=]*=\s*\{([\s\S]*?)\n\};/.exec(ba);
    expect(block).not.toBeNull();
    const entries = [...block![1].matchAll(/'([^']+)':\s*'([^']+)'/g)];
    expect(entries).toHaveLength(101);
    expect(entries.filter(([, , v]) => v === 'ack')).toHaveLength(100);
    expect(entries.filter(([, k]) => k.includes('SubmitForm'))).toHaveLength(48);
    expect(read('src/lib/base-api.ts').split('...auditShape')).toHaveLength(40);
    const strict = read('src/lib/core-submit-strict.ts');
    const names = 'sqlx|zbbz|yptssx|tsypbz';
    expect(strict.match(new RegExp(`\\['(?:${names})', 'fk',`, 'g'))).toHaveLength(4);
    expect(strict).not.toMatch(new RegExp(`\\['(?:${names})', 'code',`));
    // fjCode giữ 'code' strict + enum bắt buộc tier1 (đã phủ).
    expect(strict).toMatch(/\['fjCode', 'code',/);
    const tier1 = read('src/lib/common-library-submit.ts');
    expect(
      tier1.match(new RegExp(`name: '(?:${names})'[^\\n]*key: true`, 'g')),
    ).toHaveLength(4);
    expect(tier1).toMatch(
      /name: 'fjCode',[\s\S]*?enum: \['1001', '1002', '1003', '1004', '1005', '1006', '1007'\][\s\S]*?required: true/,
    );
  });

  it('tier1 thuốc: dict-code rác/số JSON bị chặn mọi alias, rỗng xóa + mã hợp lệ + tên/đơn vị khoảng trắng qua', () => {
    for (const [field, label] of MEDICINE_DICT) {
      for (const bad of BAD) {
        expect(
          validateSysMedicineSubmit({ entity: { ...medicine, [field]: bad } }),
        ).toBe(`Trường ${label} không hợp lệ`);
      }
      expect(
        validateSysMedicineSubmit({ entity: { ...medicine, [field]: 12345 } }),
      ).toBe(`Trường ${label} không hợp lệ`);
      expect(
        validateSysMedicineSubmit({ entity: { ...medicine, [field]: '' } }),
      ).toBeNull();
    }
    expect(
      validateSysMedicineSubmit({
        keyValue: 7,
        entity: { TSYPBZ: 'DC 01' },
      }),
    ).toBe('Trường Cờ thuốc đặc biệt không hợp lệ');
    const ok: Record<string, unknown> = {
      entity: {
        ...medicine,
        zbbz: ' DT-01 ',
        yptssx: 'TS/01.02',
        tsypbz: '9',
        gjybmc: 'Tên BHYT Quốc Gia Mẫu',
        zxdw: 'Viên Nén',
        djdw: 'Hộp Nhỏ',
        bz: 'ghi chú có khoảng trắng',
      },
    };
    expect(validateSysMedicineSubmit(ok)).toBeNull();
    expect((ok.entity as Record<string, unknown>).zbbz).toBe('DT-01');
  });

  it('tier1 hạng mục thu phí: sqlx rác/số JSON bị chặn mọi alias, rỗng xóa + mã hợp lệ qua', () => {
    for (const [field, label] of CHARGE_DICT) {
      for (const bad of BAD) {
        expect(
          validateSysChargeItemSubmit({
            entity: { ...chargeItem, [field]: bad },
          }),
        ).toBe(`Trường ${label} không hợp lệ`);
      }
      expect(
        validateSysChargeItemSubmit({ entity: { ...chargeItem, [field]: 12345 } }),
      ).toBe(`Trường ${label} không hợp lệ`);
      expect(
        validateSysChargeItemSubmit({ entity: { ...chargeItem, [field]: '' } }),
      ).toBeNull();
    }
    expect(
      validateSysChargeItemSubmit({
        keyValue: 7,
        entity: { SQLX: 'DC 01' },
      }),
    ).toBe('Trường Loại đăng ký không hợp lệ');
    const ok: Record<string, unknown> = {
      entity: { ...chargeItem, sqlx: ' DK/01.02 ' },
    };
    expect(validateSysChargeItemSubmit(ok)).toBeNull();
    expect((ok.entity as Record<string, unknown>).sqlx).toBe('DK/01.02');
  });

  it('strict core: dict-code rác/số JSON bị chặn 4/4 spec, rỗng explicit + mã hợp lệ + enum số qua', () => {
    for (const [field, label] of MEDICINE_DICT) {
      for (const bad of BAD) {
        expect(
          validateCoreSubmitStrict('SysMedicine_SubmitForm', {
            entity: { ypmc: 'Thuốc Mẫu', ypCode: 'YP01', [field]: bad },
          }),
        ).toBe(`Trường ${label} không hợp lệ`);
      }
      expect(
        validateCoreSubmitStrict('SysMedicine_SubmitForm', {
          entity: { ypmc: 'Thuốc Mẫu', ypCode: 'YP01', [field]: 12345 },
        }),
      ).toBe(`Trường ${label} không hợp lệ`);
      expect(
        validateCoreSubmitStrict('SysMedicine_SubmitForm', {
          entity: { ypmc: 'Thuốc Mẫu', ypCode: 'YP01', [field]: '' },
        }),
      ).toBeNull();
    }
    for (const [field, label] of CHARGE_DICT) {
      for (const bad of BAD) {
        expect(
          validateCoreSubmitStrict('SysChargeItem_SubmitForm', {
            entity: { sfxmmc: 'Hạng Mục Mẫu', sfxmCode: 'KB01', [field]: bad },
          }),
        ).toBe(`Trường ${label} không hợp lệ`);
      }
      expect(
        validateCoreSubmitStrict('SysChargeItem_SubmitForm', {
          entity: { sfxmmc: 'Hạng Mục Mẫu', sfxmCode: 'KB01', [field]: 12345 },
        }),
      ).toBe(`Trường ${label} không hợp lệ`);
      expect(
        validateCoreSubmitStrict('SysChargeItem_SubmitForm', {
          entity: { sfxmmc: 'Hạng Mục Mẫu', sfxmCode: 'KB01', [field]: '' },
        }),
      ).toBeNull();
    }
    const ok: Record<string, unknown> = {
      entity: {
        ypmc: 'Thuốc Mẫu',
        ypCode: 'YP01',
        zbbz: ' DT-01 ',
        tsypbz: '9',
        gjybmc: 'Tên BHYT Quốc Gia Mẫu',
        zxdw: 'Viên Nén',
        // enum 'code' số JSON giữ nguyên ép chuỗi như cũ.
        ybbz: 1,
      },
    };
    expect(validateCoreSubmitStrict('SysMedicine_SubmitForm', ok)).toBeNull();
    expect((ok.entity as Record<string, unknown>).zbbz).toBe('DT-01');
    expect((ok.entity as Record<string, unknown>).ybbz).toBe('1');
  });

  it('fjCode đã phủ tier1 enum: rác/ngoài enum bị chặn, 1001 chuỗi/số qua như enum gốc', () => {
    const base = { dlmc: 'Nhóm Mẫu', dlCode: 'DL01', py: 'NM', dllb: '1', mzzybz: '0' };
    expect(
      validateChargeCategorySubmit({ entity: { ...base, fjCode: 'DC 01' } }),
    ).toBe('Vui lòng nhập Phân loại sở thuộc');
    expect(
      validateChargeCategorySubmit({ entity: { ...base, fjCode: '9999' } }),
    ).toBe('Vui lòng nhập Phân loại sở thuộc');
    expect(
      validateChargeCategorySubmit({ entity: { ...base, fjCode: '1001' } }),
    ).toBeNull();
    expect(
      validateChargeCategorySubmit({ entity: { ...base, fjCode: 1001 } }),
    ).toBeNull();
  });
});
