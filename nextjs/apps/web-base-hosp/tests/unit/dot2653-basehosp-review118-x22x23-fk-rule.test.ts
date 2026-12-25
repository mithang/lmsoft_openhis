import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateCatalogSubmitStrict } from '@/lib/catalog-submit-strict';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';

/**
 * dot-2653 review118 slice3: X-22/X-23 FK/rule residual sau
 * self-parent CI + FK số cha dot-2647/2650. Audit họ strict
 * còn lại thấy ba lỗ fail-closed thật (chỉ tier1 phía sau
 * chặn, strict cho qua):
 *
 * 1. Core kind posInt (hệ số chuyển đổi zycls/mzcls/bzs
 *    SysMedicine, tier1 posInt required) dùng chung nhánh
 *    int không kiểm > 0: 0/âm qua strict.
 * 2. Core kind idText (kssId FK kháng sinh, tier1 Id nguyên
 *    dương int32) nhận mọi chuỗi: '-5'/'abc'/'5.5'/'0'/vượt
 *    int32 là FK không thể tồn tại qua strict; alias '07'
 *    cạnh 7 lại bị chặn mơ hồ dù cùng một FK.
 * 3. Catalog zxcs/zxzq tần suất y lệnh (tier1 nonNegInt
 *    required) khai kind int: số âm qua strict.
 *
 * Giá trị hợp lệ (posInt dương, kssId rỗng xóa liên kết/
 * nguyên dương, zxcs/zxzq 0/dương) giữ nguyên; required/
 * tồn tại thật vẫn tier1/backend/DB (residual PARTIAL).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('dot-2653 review118 X-22/X-23 FK/rule', () => {
  it('core posInt: hệ số chuyển đổi 0/âm bị chặn ở strict', () => {
    for (const field of ['zycls', 'mzcls', 'bzs']) {
      for (const value of [0, -1, '-2']) {
        expect(
          validateCoreSubmitStrict('SysMedicine_SubmitForm', {
            entity: { ypmc: 'Thuốc', [field]: value },
          }),
        ).toMatch(/^Trường .* không hợp lệ$/);
      }
      for (const value of [1, '2']) {
        expect(
          validateCoreSubmitStrict('SysMedicine_SubmitForm', {
            entity: { ypmc: 'Thuốc', [field]: value },
          }),
        ).toBeNull();
      }
    }
  });

  it('core idText kssId: FK không thể tồn tại bị chặn ở strict', () => {
    for (const kssId of ['-5', 'abc', '5.5', '0', '+5', '2147483648']) {
      expect(
        validateCoreSubmitStrict('SysMedicine_SubmitForm', {
          entity: { ypmc: 'Thuốc', kssId },
        }),
      ).toBe('Trường Kháng sinh không hợp lệ');
    }
    // Rỗng explicit = xóa liên kết như UI/gốc; nguyên dương
    // chuỗi/số qua; alias '07' + 7 là cùng một FK, gộp được.
    for (const kssId of ['', '7', 7, '07']) {
      expect(
        validateCoreSubmitStrict('SysMedicine_SubmitForm', {
          entity: { ypmc: 'Thuốc', kssId },
        }),
      ).toBeNull();
    }
    expect(
      validateCoreSubmitStrict('SysMedicine_SubmitForm', {
        entity: { ypmc: 'Thuốc', kssId: '07', KSSID: 7 },
      }),
    ).toBeNull();
    expect(
      validateCoreSubmitStrict('SysMedicine_SubmitForm', {
        entity: { ypmc: 'Thuốc', kssId: '7', KSSID: 8 },
      }),
    ).toBe('Trường Kháng sinh không hợp lệ');
  });

  it('catalog nonNegInt: zxcs/zxzq âm bị chặn, 0/dương qua', () => {
    for (const field of ['zxcs', 'zxzq']) {
      for (const value of [-1, '-3']) {
        expect(
          validateCatalogSubmitStrict('SysMedicalOrderFrequency_SubmitForm', {
            entity: { yzpcCode: 'QD', yzpcmc: 'Mỗi ngày', [field]: value },
          }),
        ).toMatch(/^Trường .* không hợp lệ$/);
      }
      for (const value of [0, 1, '2']) {
        expect(
          validateCatalogSubmitStrict('SysMedicalOrderFrequency_SubmitForm', {
            entity: { yzpcCode: 'QD', yzpcmc: 'Mỗi ngày', [field]: value },
          }),
        ).toBeNull();
      }
    }
  });

  it('docs validation-audit ghi mục dot-2653 review118', () => {
    const doc = readFileSync(
      join(appRoot, 'docs/validation-audit-matrix.md'),
      'utf8',
    );
    expect(doc).toContain('dot-2653 review118');
  });
});
