import { describe, expect, it } from 'vitest';
import {
  cisEnvelope,
  CIS_TOKEN_TYPE,
  formatCisTimestamp,
  getInpatientBaseInfo,
  getTreatmentInfo,
  InpatientBaseInfoSchema,
  publicInpatientBaseInfo,
  publicTreatmentInfo,
  TreatmentInfoSchema,
} from '@/lib/cis-api';
import { sexLabel } from '@/components/InpatientInfoSearch';
import { INPATIENT_ROW, TREATMENT_ROWS } from '../fixtures/dot-76/cis-fixtures';

/**
 * dot-76 — tra cứu CIS.API 5334 (E4 PatientTreatmentInfoQuery + E5 InpatientBaseInfo).
 * Fixture = dòng thật từ probe (probe-results.json E4a/E4b/E5a); test KHÔNG
 * đọc /tmp, KHÔNG gọi mạng. Chỉ khóa schema, strip số giấy tờ, mapping sex
 * và format envelope/token (token thật chỉ có ở runtime, không có trong test).
 */
describe('dot-76 schema — parse đúng fixture thật', () => {
  it('E4 parse đủ 2 lượt khám, đúng field probe', () => {
    const rows = TreatmentInfoSchema.array().parse(TREATMENT_ROWS);
    expect(rows).toHaveLength(2);
    expect(rows[0]?.mzh).toBe('2410221410001');
    expect(rows[0]?.xm).toBe('A Binh');
    expect(rows[0]?.ghksmc).toBe('Khoa Noi');
    expect(rows[0]?.brxzmc).toBe('Tu chi tra');
    expect(rows[1]?.mzh).toBe('2410150920001');
  });

  it('E5 parse đúng 1 BN nội trú demo', () => {
    const row = InpatientBaseInfoSchema.parse(INPATIENT_ROW);
    expect(row.zyh).toBe('01000');
    expect(row.xm).toBe('A Binh');
    expect(row.blh).toBe('11000');
    expect(row.sex).toBe('1');
    expect(row.zybz).toBe('2');
  });

  it('E5 data null vẫn parse được (xm sai → không tìm thấy, không phải lỗi)', () => {
    expect(InpatientBaseInfoSchema.nullable().parse(null)).toBeNull();
  });

  it('kiểu thật là số vẫn parse: mjzbz/zjlx/zybz number → string "1"/"2"', () => {
    const rows = TreatmentInfoSchema.array().parse(TREATMENT_ROWS);
    expect(rows[0]?.mjzbz).toBe('1');
    expect(rows[0]?.zjlx).toBe('1');
    expect(rows[0]?.ghsj).toBe('2024-10-22 00:00:00');
    expect(rows[0]?.zyzdmc).toBe('Benh Thai am');
    const row = InpatientBaseInfoSchema.parse(INPATIENT_ROW);
    expect(row.zybz).toBe('2');
    expect(row.sex).toBe('1');
    expect(row.BedCode).toBe('0537');
    expect(row.ryrq).toBe('2024-10-16 16:28:56');
  });

  it('nullable đúng dữ liệu thật: sfqj null, wb rỗng vẫn parse được', () => {
    const row = InpatientBaseInfoSchema.parse(INPATIENT_ROW);
    expect(row.sfqj).toBeNull();
    expect(row.wb).toBe('');
  });
});

describe('dot-76 strip số giấy tờ — không lọt ra browser', () => {
  it('E4 strip zjh + kh, giữ đủ field còn lại', () => {
    const pub = publicTreatmentInfo(TreatmentInfoSchema.parse(TREATMENT_ROWS[0]));
    expect('zjh' in pub).toBe(false);
    expect('kh' in pub).toBe(false);
    expect(pub.mzh).toBe('2410221410001');
    expect(pub.xm).toBe('A Binh');
    expect(pub.ghksmc).toBe('Khoa Noi');
  });

  it('E5 strip sfzh + cardno, giữ đủ field còn lại', () => {
    const pub = publicInpatientBaseInfo(InpatientBaseInfoSchema.parse(INPATIENT_ROW));
    expect('sfzh' in pub).toBe(false);
    expect('cardno' in pub).toBe(false);
    expect(pub.zyh).toBe('01000');
    expect(pub.xm).toBe('A Binh');
    expect(pub.BedCode).toBe('0537');
  });
});

describe('dot-76 sex mapping — đúng SQL gốc vendor', () => {
  it('1 → Nam, 2 → Nữ, khác → Không rõ, rỗng → —', () => {
    expect(sexLabel('1')).toBe('Nam');
    expect(sexLabel('2')).toBe('Nữ');
    expect(sexLabel('9')).toBe('Không rõ');
    expect(sexLabel('')).toBe('—');
    expect(sexLabel(null)).toBe('—');
    expect(sexLabel(undefined)).toBe('—');
  });
});

describe('dot-76 envelope CIS.API', () => {
  it('TokenType luôn "CIS", Timestamp ISO local có giây', () => {
    expect(CIS_TOKEN_TYPE).toBe('CIS');
    const ts = formatCisTimestamp(new Date('2026-12-12T23:52:11Z')); // dot-2050: instant UTC -> 06:52 ICT
    expect(ts).toBe('2026-12-13T06:52:11');
    const env = cisEnvelope({ mzh: '2410221410001', OrganizeId: 'x' }, 'guid-token');
    expect(env.Token).toBe('guid-token');
    expect(env.TokenType).toBe('CIS');
    expect(env.Timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
    expect(env.mzh).toBe('2410221410001');
  });

  it('export đúng 2 hàm đọc E4/E5 (không export hàm ghi)', () => {
    expect(typeof getTreatmentInfo).toBe('function');
    expect(typeof getInpatientBaseInfo).toBe('function');
  });
});
