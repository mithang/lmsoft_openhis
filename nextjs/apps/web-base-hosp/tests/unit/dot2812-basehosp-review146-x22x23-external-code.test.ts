import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  validateSysChargeItemSubmit,
  validateSysMedicineSubmit,
} from '@/lib/common-library-submit';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';

/**
 * dot-2812 review146 slice5 X-22/X-23 (base V2.2 8ca0cc5fe,
 * ma trận 437/461 còn 24 PARTIAL; mẫu số con strict 101/101,
 * py/wb/pym 23/23 dot-2800, mã khóa/FK/định danh 9/9
 * dot-2806): họ mã ngoài còn sót — mã BHYT/đăng ký/giá/đóng
 * gói/chuẩn quốc gia của thuốc + hạng mục thu phí khai
 * 'code' ở strict core (11 spec) và 'clearableText' không
 * key-check ở tier1 common-library (11 spec) nên mã rác
 * whitespace nội bộ/phẩy/ẩn/bidi/fullwidth/hỏng/'&nbsp;' qua
 * CẢ hai lớp, số JSON còn bị ép chuỗi lặng lẽ (strict 'code'
 * nhận safe-integer, tier1 clearableText nhận số hữu hạn) —
 * mã đối chiếu BHYT/đồng bộ/tìm kiếm (combination tra
 * gjybdm/pzwh) giả mạo không khớp hệ ngoài nào, cùng họ
 * py dot-2800/zjh-yszydm dot-2806/own-code dot-2675.
 * Thuốc 6: pzwh/gjybdm/ybdm/xnhybdm/ypbzdm/ypzsm; hạng mục
 * 5: pzwh/gjybdm/ybdm/wjdm/xnhybdm.
 *
 * Senior tự approve (Planning→Review, tiền lệ OpenMRS/Bahmni
 * identifier hệ thống + các họ FK/py trước): mã ngoài khai
 * đúng 'fk' ở strict (isBadKeyText, chỉ chuỗi, rỗng explicit
 * vẫn qua cho tier1 quyết xóa-chủ-đích) + tier1 key:true
 * (key-check + không ép số thành mã); tên/ghi chú/quy cách
 * khoảng trắng (gjybmc/bz/gg/sccj/ycmc/spm vẫn 'code'/
 * clearableText), enum 'code' số JSON (ybbz) và mã hợp lệ
 * chứa '-'/'.'/'/' trim vẫn qua, không đổi flow/nhãn/nghiệp
 * vụ, không ép charset ASCII (mã CJK legacy vẫn qua).
 * Residual: Yzbm/Khyh/Yhzh nhà cung cấp (nhãn gốc không rõ),
 * dict-code sqlx/zbbz/yptssx/tsypbz/fjCode + đơn vị
 * djdw/zxdw chưa audit trọn họ.
 */
const BAD = [
  'BH 01',
  'BH,01',
  'BH\u206001',
  'ＢＨ０１',
  'BH\u202e01',
  'BH\u200b01',
  '&nbsp;',
  'BH\ufffd01',
  'BH\ud80001',
  'B'.repeat(257),
];

const MEDICINE_CODES: Array<[string, string]> = [
  ['pzwh', 'Số đăng ký'],
  ['gjybdm', 'Mã BHYT quốc gia'],
  ['ybdm', 'Mã BHYT'],
  ['xnhybdm', 'Mã BHYT nông thôn mới'],
  ['ypbzdm', 'Mã đóng gói thuốc'],
  ['ypzsm', 'Số chuẩn thuốc quốc gia'],
];
const CHARGE_CODES: Array<[string, string]> = [
  ['pzwh', 'Số đăng ký'],
  ['gjybdm', 'Mã BHYT quốc gia'],
  ['ybdm', 'Mã BHYT tỉnh'],
  ['wjdm', 'Mã giá'],
  ['xnhybdm', 'Mã BHYT nông thôn mới'],
];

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

describe('dot-2812 X-22/X-23 mẫu số + mã ngoài BHYT/đăng ký còn sót', () => {
  it('mẫu số con giữ nguyên: 101 action ghi (100 ack + 1 row), 48 SubmitForm, auditShape 39; mã ngoài strict fk 11/11 + tier1 key 11/11', () => {
    const ba = read('src/lib/base-actions.ts');
    const block = /BASE_WRITE_ACTIONS[^=]*=\s*\{([\s\S]*?)\n\};/.exec(ba);
    expect(block).not.toBeNull();
    const entries = [...block![1].matchAll(/'([^']+)':\s*'([^']+)'/g)];
    expect(entries).toHaveLength(101);
    expect(entries.filter(([, , v]) => v === 'ack')).toHaveLength(100);
    expect(entries.filter(([, k]) => k.includes('SubmitForm'))).toHaveLength(48);
    expect(read('src/lib/base-api.ts').split('...auditShape')).toHaveLength(40);
    const strict = read('src/lib/core-submit-strict.ts');
    const names = 'pzwh|gjybdm|ybdm|xnhybdm|ypbzdm|ypzsm|wjdm';
    // 11 spec họ này + gjybdm nhân viên đã 'fk' từ trước.
    expect(strict.match(new RegExp(`\\['(?:${names})', 'fk',`, 'g'))).toHaveLength(12);
    expect(strict).not.toMatch(new RegExp(`\\['(?:${names})', 'code',`));
    const tier1 = read('src/lib/common-library-submit.ts');
    expect(
      tier1.match(new RegExp(`name: '(?:${names})'[^\\n]*key: true`, 'g')),
    ).toHaveLength(11);
  });

  it('tier1 thuốc: mã ngoài rác/số JSON bị chặn mọi alias, rỗng xóa + mã hợp lệ + tên khoảng trắng qua', () => {
    for (const [field, label] of MEDICINE_CODES) {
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
        entity: { PZWH: 'VD 12345' },
      }),
    ).toBe('Trường Số đăng ký không hợp lệ');
    const ok: Record<string, unknown> = {
      entity: {
        ...medicine,
        pzwh: ' VD-12345-16 ',
        gjybdm: 'BHYT/01.02',
        gjybmc: 'Tên BHYT Quốc Gia Mẫu',
        ycmc: 'Nhà Sản Xuất Mẫu',
        spm: 'Tên Thương Mại Mẫu',
        bz: 'ghi chú có khoảng trắng',
      },
    };
    expect(validateSysMedicineSubmit(ok)).toBeNull();
    expect((ok.entity as Record<string, unknown>).pzwh).toBe('VD-12345-16');
  });

  it('tier1 hạng mục thu phí: mã ngoài rác/số JSON bị chặn mọi alias, rỗng xóa + mã hợp lệ + tên khoảng trắng qua', () => {
    for (const [field, label] of CHARGE_CODES) {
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
        entity: { GJYBDM: 'BH 01' },
      }),
    ).toBe('Trường Mã BHYT quốc gia không hợp lệ');
    const ok: Record<string, unknown> = {
      entity: {
        ...chargeItem,
        pzwh: 'VD-12345-16',
        wjdm: ' GIA/01.02 ',
        gjybmc: 'Tên BHYT Quốc Gia Mẫu',
        gg: 'Quy Cách Mẫu',
        sccj: 'Nhà Sản Xuất Mẫu',
        bz: 'ghi chú có khoảng trắng',
      },
    };
    expect(validateSysChargeItemSubmit(ok)).toBeNull();
    expect((ok.entity as Record<string, unknown>).wjdm).toBe('GIA/01.02');
  });

  it('strict core: mã ngoài rác/số JSON bị chặn 11/11 spec, rỗng explicit + mã hợp lệ + enum số qua', () => {
    for (const [field, label] of MEDICINE_CODES) {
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
    for (const [field, label] of CHARGE_CODES) {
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
        pzwh: ' VD-12345-16 ',
        gjybdm: 'BHYT/01.02',
        gjybmc: 'Tên BHYT Quốc Gia Mẫu',
        // enum 'code' số JSON giữ nguyên ép chuỗi như cũ.
        ybbz: 1,
      },
    };
    expect(validateCoreSubmitStrict('SysMedicine_SubmitForm', ok)).toBeNull();
    expect((ok.entity as Record<string, unknown>).pzwh).toBe('VD-12345-16');
    expect((ok.entity as Record<string, unknown>).ybbz).toBe('1');
  });
});
