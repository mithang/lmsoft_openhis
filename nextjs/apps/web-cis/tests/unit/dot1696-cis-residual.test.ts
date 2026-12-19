import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hasUserInfoPayload } from '@/lib/baseapi';
import { sameDrgPatientIdentity } from '@/lib/drg-group';
import { unambiguousQueryValue } from '@/lib/text-normalize';
import type { CenterPatient } from '@/lib/manage-api';

const src = (p: string) =>
  readFileSync(join(process.cwd(), 'src', p), 'utf8');

describe('dot-1696 trang deep-link param lặp mâu thuẫn', () => {
  it('mâu thuẫn -> undefined (không tự tra sai người), giống hệt/đệm giữ', () => {
    // Cũ firstQueryValue: ['001','002'] -> '001' tự tra bệnh nhân 001.
    expect(unambiguousQueryValue(['001', '002'])).toBeUndefined();
    // Trắng che mã thật từng bị lấy '' bỏ '002' im lặng.
    expect(unambiguousQueryValue(['', '002'])).toBeUndefined();
    expect(unambiguousQueryValue(['001', ' 001 '])).toBe('001');
    expect(unambiguousQueryValue(['cq', 'cq'])).toBe('cq');
    expect(unambiguousQueryValue(' 001 ')).toBe(' 001 ');
    expect(unambiguousQueryValue('')).toBe('');
    expect(unambiguousQueryValue(undefined)).toBeUndefined();
    expect(unambiguousQueryValue([])).toBeUndefined();
  });

  it('5 trang đọc searchParams đều wiring unambiguous, hết firstQueryValue', () => {
    const pages = [
      'app/page.tsx',
      'app/ho-so-benh-nhan-360/page.tsx',
      'app/danh-sach-noi-tru/thong-tin-co-ban/page.tsx',
      'app/danh-sach-noi-tru/y-lenh/page.tsx',
      'app/tra-cuu-ngoai-tru/dieu-tri/page.tsx',
    ];
    for (const p of pages) {
      expect(src(p), p).toContain('unambiguousQueryValue(');
      expect(src(p), p).not.toContain('firstQueryValue(');
    }
    // yplx lặp mâu thuẫn cảnh báo như yplx lạ.
    expect(src('app/page.tsx')).toContain('Array.isArray(sp.yplx)');
  });
});

describe('dot-1696 GetUserInfo payload rỗng ngữ nghĩa', () => {
  it('true/null-string/[null]/{a:null} không phải thông tin user', () => {
    for (const raw of [
      true,
      false,
      null,
      undefined,
      0,
      NaN,
      '',
      '   ',
      'false',
      '0',
      'null',
      ' NULL ',
      'undefined',
      '[]',
      '{}',
      [],
      [null],
      [false, ''],
      {},
      { a: null },
      { a: { b: '' }, c: [null] },
    ]) {
      expect(hasUserInfoPayload(raw), JSON.stringify(raw)).toBe(false);
    }
  });

  it('payload user thật giữ nguyên hiệu lực', () => {
    expect(hasUserInfoPayload({ userId: '000000' })).toBe(true);
    expect(hasUserInfoPayload({ userId: '000000', role: null })).toBe(true);
    expect(hasUserInfoPayload([{ userId: '000000' }])).toBe(true);
    expect(hasUserInfoPayload('000000')).toBe(true);
    // Số 0 là mã trạng thái rỗng nhưng giá trị số khác vẫn tính.
    expect(hasUserInfoPayload({ zt: 1 })).toBe(true);
    expect(src('lib/baseapi.ts')).toContain('hasUserInfoPayload(raw)');
  });
});

describe('dot-1696 DRG trùng zyh khác đệm/kiểu', () => {
  const base = {
    Age: '25',
    Sex: '1',
    DeptCode: 'KS01',
    Ryrq: '2024-10-16',
  } as CenterPatient;

  it('đệm khoảng trắng + số-chuỗi + tuổi có hậu tố vẫn cùng hồ sơ', () => {
    // Cũ String() thô: ' KS01 ' !== 'KS01' -> mơ hồ, không nhóm được.
    expect(
      sameDrgPatientIdentity(base, {
        Age: '25 tuoi',
        Sex: 1,
        DeptCode: ' KS01 ',
        Ryrq: ' 2024-10-16 ',
      } as CenterPatient),
    ).toBe(true);
    expect(sameDrgPatientIdentity(base, { ...base })).toBe(true);
  });

  it('khác thật vẫn mơ hồ (không nới dot-1662)', () => {
    expect(
      sameDrgPatientIdentity(base, { ...base, DeptCode: 'KS02' }),
    ).toBe(false);
    expect(sameDrgPatientIdentity(base, { ...base, Age: '26' })).toBe(false);
    expect(sameDrgPatientIdentity(base, { ...base, Sex: '2' })).toBe(false);
    expect(
      sameDrgPatientIdentity(base, { ...base, Ryrq: '2024-10-17' }),
    ).toBe(false);
    expect(src('lib/drg-group.ts')).toContain('sameDrgPatientIdentity(p,');
  });
});

describe('dot-1696 y lệnh rỗng sau lọc nhưng total > 0', () => {
  it('cả 360 lẫn DoctorAdvice hiện tổng, không khẳng định rỗng thật', () => {
    const p360 = src('components/PatientRecord360Search.tsx');
    expect(p360).toContain('adviceTotal > 0');
    expect(p360).toContain('không có dòng nào đọc được');
    const da = src('components/DoctorAdviceSearch.tsx');
    expect(da).toContain('total > 0');
    expect(da).toContain('không có dòng nào đọc được');
  });
});
