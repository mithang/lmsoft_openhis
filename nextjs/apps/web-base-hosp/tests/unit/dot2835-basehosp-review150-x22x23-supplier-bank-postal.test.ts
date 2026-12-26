import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';
import { validateMedicineSupplierSubmit } from '@/lib/medicine-supplier-submit';

/**
 * dot-2835 review150 slice5 X-22/X-23 (base V2.2 b6ebf34aa):
 * họ residual dot-2812/2818/2829 để lại — định danh thanh
 * toán/bưu chính nhà cung cấp thuốc. Audit gốc: entity
 * SysMedicineSupplierEntity (xt_ypgys) cạnh Dz (địa chỉ)/
 * Lxr (người liên hệ)/Lxdh (điện thoại)/py (mã đầu chữ) là
 * Khyh/Yhzh/Yzbm — pinyin chuẩn: Khyh = ngân hàng mở tài
 * khoản (TÊN, khoảng trắng hợp lệ), Yhzh = số tài khoản
 * ngân hàng, Yzbm = mã bưu chính (MÃ định danh, không
 * khoảng trắng nội bộ). Form gốc/UI Next không lộ 3 trường
 * này nhưng strict allowlist + tier1 nhận qua entity trực
 * tiếp, cả hai lớp khai 'text' không key-check nên mã rác
 * whitespace nội bộ/phẩy/ẩn/bidi/fullwidth/hỏng qua — số
 * tài khoản/mã bưu chính giả mạo không đối chiếu thanh
 * toán/giao hàng được. Đơn vị djdw/zxdw residual cùng đợt
 * đã audit: zxdw gợi ý SysMedicineUnit theo ypdwmc (TÊN đơn
 * vị), djdw hideInForm cùng họ tên đơn vị — khoảng trắng
 * hợp lệ, phân loại đóng không fk.
 * Senior tự approve: Yhzh/Yzbm strict 'text'->'fk' + tier1
 * key:true (rỗng explicit vẫn qua cho tier1 quyết xóa-chủ-
 * đích, mã '-'/'.' hợp lệ qua, số JSON chặn không ép chuỗi,
 * nhãn lỗi tiếng Việt thay nhãn pinyin thô); Khyh giữ text
 * đổi nhãn tiếng Việt; Mcsx/Srm1/Srm2 không nơi dùng/nhãn
 * gốc nên giữ residual, không bịa nghĩa. Mẫu số: họ
 * Khyh/Yhzh/Yzbm phân loại 3/3, strict fk + tier1 key
 * 0/2 -> 2/2; mẫu số con 101/48/auditShape 39 giữ nguyên.
 * X-22/X-23 vẫn PARTIAL (FK live/rule từng field/ghi live
 * đảo ngược chưa đo, worker không tự promote).
 */
const BAD = [
  '0123 4567',
  '0123,4567',
  '0123\u20604567',
  '０１２３４５６７',
  '0123\u202e4567',
  '0123\u200b4567',
  '&nbsp;',
  '0123\ufffd4567',
  '0123\ud8004567',
  '0'.repeat(257),
];
const supplier = {
  gysmc: 'Công Ty Dược Mẫu',
  gysCode: 'NCC01',
  Dz: 'Số 1 Đường Mẫu',
  Lxdh: '0900 000 000',
  py: 'CTDM',
};
const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2835 X-22/X-23 nhà cung cấp Yhzh/Yzbm fk + Khyh tên', () => {
  it('kiểm kê họ 3/3: Yhzh/Yzbm strict fk, Khyh text; mẫu số 101/48/39 giữ nguyên', () => {
    const strict = read('src/lib/core-submit-strict.ts');
    expect(strict).toMatch(/\['Yhzh', 'fk', 'Số tài khoản ngân hàng'\]/);
    expect(strict).toMatch(/\['Yzbm', 'fk', 'Mã bưu chính'\]/);
    expect(strict).toMatch(/\['Khyh', 'text', 'Ngân hàng mở tài khoản'\]/);
    expect(strict).not.toMatch(/\['(Yhzh|Yzbm)', 'text',/);
    // Residual trung thực: Mcsx/Srm1/Srm2 chưa rõ nghĩa gốc.
    for (const f of ['Mcsx', 'Srm1', 'Srm2']) {
      expect(strict, f).toMatch(new RegExp(`\\['${f}', 'text', '${f}'\\]`));
    }
    const ba = read('src/lib/base-actions.ts');
    const entries = [
      .../BASE_WRITE_ACTIONS[^=]*=\s*\{([\s\S]*?)\n\};/.exec(ba)![1].matchAll(
        /'([^']+)':\s*'([^']+)'/g,
      ),
    ];
    expect(entries).toHaveLength(101);
    expect(entries.filter(([, k]) => k.includes('SubmitForm'))).toHaveLength(48);
    expect(read('src/lib/base-api.ts').split('...auditShape')).toHaveLength(40);
  });

  it('tier1 nhà cung cấp: Yhzh/Yzbm rác/số chặn mọi alias, Khyh tên khoảng trắng + mã hợp lệ/rỗng qua', () => {
    for (const bad of BAD) {
      expect(
        validateMedicineSupplierSubmit({ entity: { ...supplier, Yhzh: bad } }),
      ).toBe('Trường Số tài khoản ngân hàng không hợp lệ');
      expect(
        validateMedicineSupplierSubmit({ entity: { ...supplier, yzbm: bad } }),
      ).toBe('Trường Mã bưu chính không hợp lệ');
    }
    expect(
      validateMedicineSupplierSubmit({ entity: { ...supplier, Yhzh: 123456 } }),
    ).toBe('Trường Số tài khoản ngân hàng không hợp lệ');
    expect(
      validateMedicineSupplierSubmit({
        keyValue: 7,
        entity: { YZBm: '700 000' },
      }),
    ).toBe('Trường Mã bưu chính không hợp lệ');
    const ok: Record<string, unknown> = {
      entity: {
        ...supplier,
        Khyh: 'Ngân Hàng Thương Mại Mẫu',
        Yhzh: ' 0123-4567.89 ',
        Yzbm: '700000',
      },
    };
    expect(validateMedicineSupplierSubmit(ok)).toBeNull();
    expect((ok.entity as Record<string, unknown>).Yhzh).toBe('0123-4567.89');
    // Rỗng explicit = xóa chủ đích trường tùy chọn như cũ.
    expect(
      validateMedicineSupplierSubmit({
        keyValue: 7,
        entity: { Yhzh: '', Yzbm: '', Khyh: '' },
      }),
    ).toBeNull();
  });

  it('strict core: Yhzh/Yzbm rác/số chặn, rỗng explicit + mã hợp lệ + Khyh khoảng trắng qua', () => {
    for (const bad of BAD) {
      expect(
        validateCoreSubmitStrict('MedicineSupplier_SubmitForm', {
          entity: { ...supplier, Yhzh: bad },
        }),
      ).toBe('Trường Số tài khoản ngân hàng không hợp lệ');
      expect(
        validateCoreSubmitStrict('MedicineSupplier_SubmitForm', {
          entity: { ...supplier, Yzbm: bad },
        }),
      ).toBe('Trường Mã bưu chính không hợp lệ');
    }
    expect(
      validateCoreSubmitStrict('MedicineSupplier_SubmitForm', {
        entity: { ...supplier, Yzbm: 700000 },
      }),
    ).toBe('Trường Mã bưu chính không hợp lệ');
    const ok: Record<string, unknown> = {
      entity: {
        ...supplier,
        Khyh: 'Ngân Hàng Thương Mại Mẫu',
        Yhzh: ' 0123-4567.89 ',
        Yzbm: '',
      },
    };
    expect(validateCoreSubmitStrict('MedicineSupplier_SubmitForm', ok)).toBeNull();
    expect((ok.entity as Record<string, unknown>).Yhzh).toBe('0123-4567.89');
  });
});
