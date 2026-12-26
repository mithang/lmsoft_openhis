import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  validateChargeCategorySubmit,
  validateSysChargeItemSubmit,
  validateSysMedicalOrderFrequencySubmit,
  validateSysMedicineSubmit,
} from '@/lib/common-library-submit';

/**
 * dot-2841 review151 slice5 X-22/X-23 (base V2.2 6f23022a4,
 * ma trận 440/461): họ mã chính/FK thư viện chung còn sót sau
 * dot-2835 nhà cung cấp. Kiểm kê strict text/code + tier1
 * không key toàn portal để không bỏ họ rõ hơn Mcsx/Srm1/Srm2
 * (không nhãn gốc): họ rõ nhất là 15 spec mã/FK trong
 * common-library-submit — hạng mục thu phí sfxmCode/sfdlCode
 * (bắt buộc) + badlCode/zxks/nbdlCode (tùy chọn), nhóm thu
 * phí dlCode + mzprintreportcode/mzprintbillcode/
 * reportdlcode, tần suất yzpcCode, thuốc dlCode/ypCode (bắt
 * buộc) + ypflCode/mrpc/mryf (tùy chọn). Strict core/catalog
 * đã khai 'fk' 15/15 (isBadKeyText, chỉ chuỗi) nhưng tier1
 * khai 'text'/'clearableText' không key-check 0/15 nên mã
 * rác whitespace nội bộ/phẩy/ẩn/bidi/fullwidth/hỏng qua
 * tier1, số JSON ở trường tùy chọn bị ép chuỗi lặng lẽ —
 * phòng thủ hai lớp lệch nhau (py/mã ngoài/dict-code/jx/
 * Yhzh-Yzbm các vòng trước đã đồng nhất cả hai lớp), mã
 * chính/FK giả mạo không khớp danh mục/khoa/tần suất/cách
 * dùng nào.
 *
 * Senior tự approve (Planning→Review): tier1 key:true 15/15
 * (key-check + không ép số thành mã ở trường tùy chọn; mã
 * bắt buộc số JSON giữ thông điệp required cũ như jx
 * dot-2829; rỗng explicit trường tùy chọn vẫn xóa chủ đích;
 * mã hợp lệ chứa '-'/'.'/'/' trim vẫn qua). Tên/đơn vị/quy
 * cách khoảng trắng và zxsj thời gian thực hiện (danh sách
 * giờ '8,12,16' hợp lệ) giữ nguyên không fk. Residual:
 * Mcsx/Srm1/Srm2 không rõ nghĩa gốc; mã chính tier1 các họ
 * ngoài common-library (Organize/Department/Registor/
 * ModuleButton...) strict đã fk, tier1 chưa key — hàng đợi
 * vòng sau; FK live/rule từng field/ghi live đảo ngược
 * chưa đo, X-22/X-23 vẫn PARTIAL.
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
const frequency = {
  yzpcmc: 'Mỗi Ngày Ba Lần',
  yzpcmcsm: 'mỗi ngày ba lần',
  yzpcCode: 'QD3',
  zxcs: '3',
  zxzq: '1',
  zxzqdw: '1',
  zbz: '1',
  zxsj: '8,12,16',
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

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2841 X-22/X-23 mã chính/FK thư viện chung tier1 key', () => {
  it('kiểm kê họ 15/15: strict fk 15/15, tier1 key 15/15; mẫu số 101/48/39 giữ nguyên', () => {
    const ba = read('src/lib/base-actions.ts');
    const entries = [
      .../BASE_WRITE_ACTIONS[^=]*=\s*\{([\s\S]*?)\n\};/.exec(ba)![1].matchAll(
        /'([^']+)':\s*'([^']+)'/g,
      ),
    ];
    expect(entries).toHaveLength(101);
    expect(entries.filter(([, k]) => k.includes('SubmitForm'))).toHaveLength(48);
    expect(read('src/lib/base-api.ts').split('...auditShape')).toHaveLength(40);
    const strict =
      read('src/lib/core-submit-strict.ts') +
      read('src/lib/catalog-submit-strict.ts');
    for (const f of [
      'sfxmCode',
      'sfdlCode',
      'badlCode',
      'zxks',
      'nbdlCode',
      'dlCode',
      'mzprintreportcode',
      'mzprintbillcode',
      'reportdlcode',
      'yzpcCode',
      'ypCode',
      'ypflCode',
      'mrpc',
      'mryf',
    ]) {
      expect(strict, f).toMatch(new RegExp(`\\['${f}', 'fk',`));
    }
    const tier1 = read('src/lib/common-library-submit.ts');
    const names =
      'sfxmCode|sfdlCode|badlCode|zxks|nbdlCode|dlCode|mzprintreportcode|mzprintbillcode|reportdlcode|yzpcCode|ypCode|ypflCode|mrpc|mryf';
    // dlCode có 2 spec (nhóm thu phí + thuốc) nên tổng 15.
    expect(
      tier1.match(new RegExp(`name: '(?:${names})'[^\\n]*key: true`, 'g')),
    ).toHaveLength(15);
  });

  it('tier1 hạng mục thu phí: sfxmCode/sfdlCode + badlCode/zxks/nbdlCode rác/số chặn, rỗng tùy chọn + mã hợp lệ qua', () => {
    const required: Array<[string, string]> = [
      ['sfxmCode', 'Mã'],
      ['sfdlCode', 'Nhóm thu phí lớn'],
    ];
    const optional: Array<[string, string]> = [
      ['badlCode', 'Nhóm thu phí lớn của bệnh án'],
      ['zxks', 'Khoa thực hiện mặc định'],
      ['nbdlCode', 'Nhóm thu phí lớn bảo hiểm nông nghiệp'],
    ];
    for (const [field, label] of [...required, ...optional]) {
      for (const bad of BAD) {
        expect(
          validateSysChargeItemSubmit({
            entity: { ...chargeItem, [field]: bad },
          }),
          `${field}=${JSON.stringify(bad)}`,
        ).toBe(`Trường ${label} không hợp lệ`);
      }
    }
    for (const [field, label] of optional) {
      expect(
        validateSysChargeItemSubmit({
          entity: { ...chargeItem, [field]: 12345 },
        }),
      ).toBe(`Trường ${label} không hợp lệ`);
      expect(
        validateSysChargeItemSubmit({
          entity: { ...chargeItem, [field]: '' },
        }),
      ).toBeNull();
    }
    // Mã bắt buộc số JSON giữ thông điệp required cũ.
    expect(
      validateSysChargeItemSubmit({ entity: { ...chargeItem, sfxmCode: 123 } }),
    ).toBe('Vui lòng nhập Mã');
    expect(
      validateSysChargeItemSubmit({
        keyValue: 7,
        entity: { BADLCODE: 'DL 01' },
      }),
    ).toBe('Trường Nhóm thu phí lớn của bệnh án không hợp lệ');
    const ok: Record<string, unknown> = {
      entity: {
        ...chargeItem,
        sfxmCode: ' KB-01.02 ',
        sfdlCode: '01',
        badlCode: 'BA/01',
        zxks: 'K01',
        nbdlCode: 'NB01',
      },
    };
    expect(validateSysChargeItemSubmit(ok)).toBeNull();
    expect((ok.entity as Record<string, unknown>).sfxmCode).toBe('KB-01.02');
  });

  it('tier1 nhóm thu phí + tần suất: dlCode/print-code/yzpcCode rác/số chặn, zxsj danh sách giờ + tên khoảng trắng qua', () => {
    const optional: Array<[string, string]> = [
      ['mzprintreportcode', 'Nhóm lớn báo cáo ngoại trú'],
      ['mzprintbillcode', 'Nhóm lớn quyết toán ngoại trú'],
      ['reportdlcode', 'Nhóm lớn báo cáo chung'],
    ];
    for (const bad of BAD) {
      expect(
        validateChargeCategorySubmit({ entity: { ...category, dlCode: bad } }),
      ).toBe('Trường Mã không hợp lệ');
      expect(
        validateSysMedicalOrderFrequencySubmit({
          entity: { ...frequency, yzpcCode: bad },
        }),
      ).toBe('Trường Mã không hợp lệ');
      for (const [field, label] of optional) {
        expect(
          validateChargeCategorySubmit({
            entity: { ...category, [field]: bad },
          }),
        ).toBe(`Trường ${label} không hợp lệ`);
      }
    }
    for (const [field, label] of optional) {
      expect(
        validateChargeCategorySubmit({
          entity: { ...category, [field]: 12345 },
        }),
      ).toBe(`Trường ${label} không hợp lệ`);
      expect(
        validateChargeCategorySubmit({
          entity: { ...category, [field]: '' },
        }),
      ).toBeNull();
    }
    expect(
      validateChargeCategorySubmit({ entity: { ...category, dlCode: 123 } }),
    ).toBe('Vui lòng nhập Mã');
    expect(
      validateSysMedicalOrderFrequencySubmit({
        entity: { ...frequency, yzpcCode: 123 },
      }),
    ).toBe('Vui lòng nhập Mã');
    // zxsj là danh sách giờ thực hiện, phẩy hợp lệ — không fk.
    expect(
      validateSysMedicalOrderFrequencySubmit({ entity: { ...frequency } }),
    ).toBeNull();
    expect(
      validateChargeCategorySubmit({
        entity: { ...category, mzprintreportcode: ' RP-01 ' },
      }),
    ).toBeNull();
  });

  it('tier1 thuốc: dlCode/ypCode + ypflCode/mrpc/mryf rác/số chặn, rỗng tùy chọn + mã hợp lệ + đơn vị khoảng trắng qua', () => {
    const required: Array<[string, string]> = [
      ['dlCode', 'Nhóm lớn'],
      ['ypCode', 'Mã thuốc'],
    ];
    const optional: Array<[string, string]> = [
      ['ypflCode', 'Phân loại thuốc'],
      ['mrpc', 'Tần suất mặc định'],
      ['mryf', 'Cách dùng mặc định'],
    ];
    for (const [field, label] of [...required, ...optional]) {
      for (const bad of BAD) {
        expect(
          validateSysMedicineSubmit({ entity: { ...medicine, [field]: bad } }),
          `${field}=${JSON.stringify(bad)}`,
        ).toBe(`Trường ${label} không hợp lệ`);
      }
    }
    for (const [field, label] of optional) {
      expect(
        validateSysMedicineSubmit({ entity: { ...medicine, [field]: 12345 } }),
      ).toBe(`Trường ${label} không hợp lệ`);
      expect(
        validateSysMedicineSubmit({ entity: { ...medicine, [field]: '' } }),
      ).toBeNull();
    }
    expect(
      validateSysMedicineSubmit({ entity: { ...medicine, ypCode: 123 } }),
    ).toBe('Vui lòng nhập Mã thuốc');
    expect(
      validateSysMedicineSubmit({ keyValue: 7, entity: { MRPC: 'QD 3' } }),
    ).toBe('Trường Tần suất mặc định không hợp lệ');
    const ok: Record<string, unknown> = {
      entity: {
        ...medicine,
        dlCode: '01',
        ypCode: ' YP-01.02 ',
        ypflCode: 'PL/01',
        mrpc: 'QD3',
        mryf: 'UONG',
        jldw: 'Viên Nén',
        ycmc: 'Nhà Sản Xuất Mẫu',
      },
    };
    expect(validateSysMedicineSubmit(ok)).toBeNull();
    expect((ok.entity as Record<string, unknown>).ypCode).toBe('YP-01.02');
  });
});
