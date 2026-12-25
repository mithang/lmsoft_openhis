import { describe, expect, it } from 'vitest';
import { validateDutySubmit } from '@/lib/duty-submit';
import { validatePharmacyWindowSubmit } from '@/lib/pharmacy-window';
import { validateSysGlobalConfigSubmit } from '@/lib/sys-global-config-submit';
import { validateWardSubmit } from '@/lib/ward-submit';

/**
 * dot-2728 review133 slice2 X-22 (respawn dot-2719/dot-2723 blocked):
 * own-code/FK mã rác ở duty/ward/sys-global-config/pharmacy-window
 * chưa gọi isBadKeyText (alias-guard, mở rộng dot-2706/2713) — mã
 * whitespace nội bộ/phẩy/ẩn/bidi/fullwidth qua tier1 tạo bản ghi
 * không selector/FK nào tham chiếu nổi. Senior tự approve: chỉ
 * fail-closed trường mã/FK, tên/giá trị cấu hình có khoảng trắng
 * giữ nguyên, FK rỗng = xóa chủ đích giữ nguyên.
 */
const BAD = [
  'CV 01',
  'CV,01',
  'CV\u206001',
  'ＣＶ０１',
  'CV\u202e01',
  'CV\u200b01',
  '&nbsp;',
  'CV\ufffd01',
  'CV\ud80001',
];

describe('dot-2728 X-22 own-code/FK duty/ward/sgc/pharmacy-window', () => {
  it('duty: code mã rác bị chặn, name có khoảng trắng + code sạch qua', () => {
    for (const bad of BAD) {
      expect(
        validateDutySubmit({ entity: { name: 'Bác sĩ trưởng', code: bad } }),
      ).toBe('Trường Mã không hợp lệ');
    }
    expect(
      validateDutySubmit({ entity: { name: 'Bác sĩ trưởng', code: 'BS-01_2.3' } }),
    ).toBeNull();
    expect(
      validateDutySubmit({
        keyValue: 'id-1',
        entity: { code: 'ＣＶ０１' },
      }),
    ).toBe('Trường Mã không hợp lệ');
  });

  it('ward: bqcode/py + *_gh non-empty mã rác bị chặn, gh rỗng xóa chủ đích', () => {
    const base = { bqmc: 'Khu Nội tổng hợp', bqcode: 'BQ01', py: 'BQ' };
    for (const bad of BAD) {
      expect(validateWardSubmit({ entity: { ...base, bqcode: bad } })).toBe(
        'Trường Mã không hợp lệ',
      );
      expect(validateWardSubmit({ entity: { ...base, py: bad } })).toBe(
        'Trường Mã đầu chữ không hợp lệ',
      );
      expect(validateWardSubmit({ entity: { ...base, kzr_gh: bad } })).toBe(
        'Trường Trưởng khoa không hợp lệ',
      );
      expect(validateWardSubmit({ entity: { ...base, hsz_gh: bad } })).toBe(
        'Trường Y tá trưởng không hợp lệ',
      );
      expect(
        validateWardSubmit({ entity: { ...base, kfzlsz_gh: bad } }),
      ).toBe(
        'Trường Trưởng kỹ thuật viên phục hồi chức năng không hợp lệ',
      );
    }
    expect(
      validateWardSubmit({
        entity: { ...base, kzr_gh: '', hsz_gh: '  ', kfzlsz_gh: 'GH01' },
      }),
    ).toBeNull();
  });

  it('sys-global-config: code mã rác bị chặn, value có khoảng trắng/JSON qua', () => {
    for (const bad of BAD) {
      expect(
        validateSysGlobalConfigSubmit({
          entity: { name: 'Cấu hình mẫu', code: bad, value: 'a b, c' },
        }),
      ).toBe('Trường Mã không hợp lệ');
    }
    expect(
      validateSysGlobalConfigSubmit({
        entity: {
          name: 'Cấu hình mẫu',
          code: 'CFG-01',
          value: '{"a": 1, "b": "x y"}',
        },
      }),
    ).toBeNull();
  });

  it('pharmacy-window: yfckcode mã rác bị chặn, yfckmc có khoảng trắng qua', () => {
    for (const bad of BAD) {
      expect(
        validatePharmacyWindowSubmit({
          entity: { yfckmc: 'Cửa sổ phát thuốc 1', yfckcode: bad },
        }),
      ).toBe('Trường Mã không hợp lệ');
    }
    expect(
      validatePharmacyWindowSubmit({
        entity: { yfckmc: 'Cửa sổ phát thuốc 1', yfckcode: 'YFCK01' },
      }),
    ).toBeNull();
  });
});
