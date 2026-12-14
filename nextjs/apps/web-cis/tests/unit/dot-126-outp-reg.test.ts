import { describe, expect, it } from 'vitest';
import { GHZT_LABELS, OutpRegSchema, ghztLabel } from '@/lib/manage-api';
import { formatFee, outpRegTotalFee, sortOutpReg, validateOutpRegInput } from '@/lib/outp-reg';

/**
 * Unit dot-126 #139 — tra cứu đăng ký khám CIS (OutpRegQuery).
 * Fixture = dòng thật probe research-16 16f / probe-gate dot-126
 * (kh demo 4 dòng, mzh demo 1 dòng). kh/mzh demo CHỈ ở fixture test,
 * không có trong code sản phẩm.
 */
const REAL_ROW = {
  ghnm: 1000002,
  mzh: '2410221410001',
  kh: '10000',
  patid: 100000,
  ks: 'KS01',
  ys: '000000',
  ghly: '0',
  mjzbz: '1',
  ghzt: '1',
  ghf: 0.0,
  zlf: 15.0,
  ckf: 0.0,
  gbf: 0.0,
  xm: 'A Binh',
  xb: '1',
  blh: '11000',
  ghrq: '2024-10-22 11:25:35',
  jsrq: '2024-10-22 11:25:35',
  ScheduId: 141.0,
  brxz: '0',
};

describe('OutpRegSchema (8016 OutpRegQuery)', () => {
  it('parse đúng dòng đăng ký thật 16f', () => {
    const parsed = OutpRegSchema.parse(REAL_ROW);
    expect(parsed.mzh).toBe('2410221410001');
    expect(parsed.ks).toBe('KS01');
    expect(parsed.ghzt).toBe('1');
    expect(parsed.zlf).toBe(15);
    expect(parsed.brxz).toBe('0');
  });

  it('chấp nhận field null/thiếu, giữ field lạ (passthrough)', () => {
    const parsed = OutpRegSchema.parse({ mzh: 'X1', ghf: null, extraField: 'y' });
    expect(parsed.ghf).toBeNull();
    expect((parsed as Record<string, unknown>).extraField).toBe('y');
  });
});

describe('ghztLabel (nhãn vendor OutpatientRegistEntity)', () => {
  it('map đúng 0/1/2', () => {
    expect(GHZT_LABELS).toEqual({ '0': 'Chờ quyết toán', '1': 'Đã quyết toán', '2': 'Đã trả' });
    expect(ghztLabel('1')).toBe('Đã quyết toán');
  });

  it('mã lạ/rỗng không suy diễn', () => {
    expect(ghztLabel('9')).toBe('Không rõ (9)');
    expect(ghztLabel('')).toBe('Không rõ');
    expect(ghztLabel(null)).toBe('Không rõ');
    expect(ghztLabel(undefined)).toBe('Không rõ');
  });
});

describe('validateOutpRegInput', () => {
  it('bắt buộc ít nhất 1 trong kh/mzh (đúng controller vendor)', () => {
    expect(validateOutpRegInput('', '').ok).toBe(false);
    expect(validateOutpRegInput(null, undefined).ok).toBe(false);
    expect(validateOutpRegInput('  ', ' ').ok).toBe(false);
  });

  it('trim và chỉ giữ field có giá trị', () => {
    expect(validateOutpRegInput(' 10000 ', '')).toEqual({ ok: true, query: { kh: '10000' } });
    expect(validateOutpRegInput('', '2410221410001')).toEqual({
      ok: true,
      query: { mzh: '2410221410001' },
    });
    expect(validateOutpRegInput('10000', '2410221410001')).toEqual({
      ok: true,
      query: { kh: '10000', mzh: '2410221410001' },
    });
  });

  it('chặn ký tự lạ và quá dài', () => {
    expect(validateOutpRegInput('10 000', '').ok).toBe(false);
    expect(validateOutpRegInput("'; DROP", '').ok).toBe(false);
    expect(validateOutpRegInput('a'.repeat(33), '').ok).toBe(false);
  });
});

describe('phí + sắp xếp', () => {
  it('tổng phí = ghf+zlf+ckf+gbf, null coi như 0', () => {
    expect(outpRegTotalFee(REAL_ROW)).toBe(15);
    expect(outpRegTotalFee({ ghf: 1.5, zlf: null, ckf: 2, gbf: undefined })).toBe(3.5);
  });

  it('formatFee vi-VN, null → —', () => {
    expect(formatFee(15)).toBe('15');
    expect(formatFee(0)).toBe('0');
    expect(formatFee(null)).toBe('—');
    expect(formatFee(undefined)).toBe('—');
  });

  it('sortOutpReg mới nhất trước, không sửa mảng gốc', () => {
    const rows = [
      OutpRegSchema.parse({ ...REAL_ROW, mzh: 'A', ghrq: '2024-10-15 16:38:49' }),
      OutpRegSchema.parse({ ...REAL_ROW, mzh: 'B', ghrq: '2024-10-22 17:33:16' }),
      OutpRegSchema.parse({ ...REAL_ROW, mzh: 'C', ghrq: '2024-10-22 11:25:35' }),
    ];
    expect(sortOutpReg(rows).map((r) => r.mzh)).toEqual(['B', 'C', 'A']);
    expect(rows.map((r) => r.mzh)).toEqual(['A', 'B', 'C']);
  });
});
