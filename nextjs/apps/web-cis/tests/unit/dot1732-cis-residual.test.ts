import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hasUserInfoPayload } from '@/lib/baseapi';
import {
  calcInHospitalDays,
  parseRyrqCalendarDate,
  sameDrgPatientIdentity,
} from '@/lib/drg-group';
import type { CenterPatient } from '@/lib/manage-api';
import { hasConflictingQueryValue } from '@/lib/text-normalize';

const src = (p: string) =>
  readFileSync(join(process.cwd(), 'src', p), 'utf8');

describe('dot-1732 GetUserInfo envelope lỗi/kết quả dạng khác', () => {
  it('object chỉ khóa lỗi/trạng thái dạng khác không tự là danh tính', () => {
    // Cũ (sau dot-1727): tất cả đều true vì khóa ngoài danh sách
    // trạng thái nguyên văn.
    expect(hasUserInfoPayload({ error: 'invalid token' })).toBe(false);
    expect(hasUserInfoPayload({ result: 'ok' })).toBe(false);
    expect(hasUserInfoPayload({ ok: 'true' })).toBe(false);
    expect(hasUserInfoPayload({ authenticated: 1 })).toBe(false);
    expect(hasUserInfoPayload({ is_success: 'true' })).toBe(false);
    expect(
      hasUserInfoPayload({ error_code: 0, error_message: 'ok' }),
    ).toBe(false);
    expect(hasUserInfoPayload({ ' code ': 0, ' msg ': 'ok' })).toBe(false);
    expect(
      hasUserInfoPayload({ retCode: 0, retMsg: 'ok' }),
    ).toBe(false);
    expect(hasUserInfoPayload({ statusCode: 200 })).toBe(false);
    // Khóa lưỡng nghĩa chứa object trạng thái vẫn không danh tính.
    expect(
      hasUserInfoPayload({ result: { code: 0, msg: 'ok' } }),
    ).toBe(false);
  });

  it('chuỗi trạng thái trần không phải danh tính', () => {
    expect(hasUserInfoPayload('ok')).toBe(false);
    expect(hasUserInfoPayload('success')).toBe(false);
    expect(hasUserInfoPayload('"success"')).toBe(false);
  });

  it('payload user thật kèm envelope vẫn hiệu lực', () => {
    expect(hasUserInfoPayload({ userId: '000000' })).toBe(true);
    expect(
      hasUserInfoPayload({ error: null, userId: '000000' }),
    ).toBe(true);
    // result lồng object danh tính thật không bị lọc như trạng thái.
    expect(
      hasUserInfoPayload({ result: { userId: '000000' } }),
    ).toBe(true);
    expect(
      hasUserInfoPayload({ result: 'ok', data: { userId: '000000' } }),
    ).toBe(true);
    expect(hasUserInfoPayload('000000')).toBe(true);
    expect(hasUserInfoPayload({ zt: 1 })).toBe(true);
  });
});

describe('dot-1732 DRG Ryrq biến thể + Sex 1.', () => {
  const base = {
    Age: '25',
    Sex: '1',
    DeptCode: 'KS01',
    Ryrq: '2024-10-16',
  } as CenterPatient;
  const now = new Date(2026, 11, 13);

  it('Ryrq biến thể cùng ngày dương lịch là cùng hồ sơ + calc đọc được', () => {
    // Cũ: identity mơ hồ oan và/hoặc calc null với các dạng này.
    for (const ryrq of [
      '2024-10-16t08:30:00z',
      '2024-10-16T8:30',
      '10/16/2024 8:30:00 AM',
      '2024/10/16 8:30 PM',
      '2024/10/16 08:30:00+07:00',
      '2024.10.16',
      '2024.10.16 08:30:00',
    ]) {
      expect(
        sameDrgPatientIdentity(base, { ...base, Ryrq: ryrq }),
        ryrq,
      ).toBe(true);
      expect(calcInHospitalDays(ryrq, now), ryrq).toBe(788);
    }
    // ISO 1 chữ số tháng/ngày: cùng ngày 2024-10-06.
    expect(
      sameDrgPatientIdentity(
        { ...base, Ryrq: '2024-10-06' },
        { ...base, Ryrq: '2024-10-6' },
      ),
    ).toBe(true);
    expect(
      sameDrgPatientIdentity(
        { ...base, Ryrq: '2024-01-16' },
        { ...base, Ryrq: '2024-1-16 8:30' },
      ),
    ).toBe(true);
    expect(calcInHospitalDays('2024-10-6', now)).toBe(798);
    expect(parseRyrqCalendarDate('2024-10-16')).toEqual({
      year: 2024,
      month: 10,
      day: 16,
    });
  });

  it("Sex '1.'/'01.' bằng 1 như '1.0'", () => {
    expect(sameDrgPatientIdentity(base, { ...base, Sex: '1.' })).toBe(
      true,
    );
    expect(
      sameDrgPatientIdentity({ ...base, Sex: 1 }, { ...base, Sex: '01.' }),
    ).toBe(true);
  });

  it('khác ngày/giờ hỏng/ngày không tồn tại vẫn fail-closed', () => {
    expect(
      sameDrgPatientIdentity(base, { ...base, Ryrq: '2024.10.17' }),
    ).toBe(false);
    expect(
      sameDrgPatientIdentity(
        { ...base, Ryrq: '2024-02-29' },
        { ...base, Ryrq: '2024-2-30' },
      ),
    ).toBe(false);
    // AM/PM giờ ngoài 1–12 không chuẩn hoá.
    expect(
      sameDrgPatientIdentity(base, {
        ...base,
        Ryrq: '10/16/2024 25:30 AM',
      }),
    ).toBe(false);
    expect(
      sameDrgPatientIdentity(base, {
        ...base,
        Ryrq: '10/16/2024 13:30 PM',
      }),
    ).toBe(false);
    expect(
      sameDrgPatientIdentity(base, {
        ...base,
        Ryrq: '2024-10-16t25:00z',
      }),
    ).toBe(false);
    expect(sameDrgPatientIdentity(base, { ...base, Sex: '2.' })).toBe(
      false,
    );
    expect(calcInHospitalDays('2024-2-30', now)).toBeNull();
    expect(calcInHospitalDays('10/16/2024 25:30 AM', now)).toBeNull();
    expect(calcInHospitalDays('2024.02.30', now)).toBeNull();
    // Chuẩn cũ không đổi.
    expect(calcInHospitalDays('2024-10-16 16:28:56.000', now)).toBe(788);
    expect(calcInHospitalDays('2026-01-05abc', now)).toBeNull();
  });
});

describe('dot-1732 cảnh báo param lặp mâu thuẫn 4 trang deep-link', () => {
  it('hasConflictingQueryValue chỉ true khi lặp mâu thuẫn', () => {
    expect(hasConflictingQueryValue(['001', '002'])).toBe(true);
    expect(hasConflictingQueryValue(['', '002'])).toBe(true);
    expect(hasConflictingQueryValue(['001', ' 001 '])).toBe(false);
    expect(hasConflictingQueryValue('001')).toBe(false);
    expect(hasConflictingQueryValue(undefined)).toBe(false);
  });

  it('4 trang gắn DuplicateParamWarning đúng nhãn, y-lenh cảnh báo yzlx lạ', () => {
    // Cũ: 0/4 trang cảnh báo — param mâu thuẫn bị bỏ im lặng.
    const pages: Array<[string, string[]]> = [
      [
        'app/danh-sach-noi-tru/thong-tin-co-ban/page.tsx',
        ['số nhập viện', 'họ tên'],
      ],
      ['app/ho-so-benh-nhan-360/page.tsx', ['số nhập viện', 'họ tên']],
      ['app/tra-cuu-ngoai-tru/dieu-tri/page.tsx', ['số khám bệnh']],
      [
        'app/danh-sach-noi-tru/y-lenh/page.tsx',
        ['số nhập viện', 'loại y lệnh'],
      ],
    ];
    for (const [page, labels] of pages) {
      const text = src(page);
      expect(text, page).toContain('DuplicateParamWarning');
      expect(text, page).toContain('hasConflictingQueryValue');
      for (const label of labels) {
        expect(text, `${page} ${label}`).toContain(`'${label}'`);
      }
    }
    expect(src('app/danh-sach-noi-tru/y-lenh/page.tsx')).toContain(
      'Tham số loại y lệnh không hợp lệ — đang hiển thị loại mặc định.',
    );
    const warning = src('components/DuplicateParamWarning.tsx');
    expect(warning).toContain('bị lặp với giá trị khác nhau');
    expect(warning).toContain('tránh tra cứu sai bệnh nhân');
    expect(warning).toContain('role="alert"');
  });
});
