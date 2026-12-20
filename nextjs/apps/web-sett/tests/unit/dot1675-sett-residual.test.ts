import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatDateTimeVi, hasRollingSettDateTime, intParamOf, parseSettDateTimeMs } from '@/lib/money';
import { parsePageParams } from '@/lib/manage-api';
import { baseApiUrl, redisUrl, settApiUrl } from '@/lib/env';
import { formatSnapshotTimeVi } from '@/lib/offline-snapshot';
import { isRecentLookup } from '@/lib/recent-lookups';
import { genericRowsToSection } from '@/lib/csv-export';

/**
 * dot-1675 Sett residual (stacked dot-1664 898c447b9, base V2.2 544f734ca):
 * 1) Steer verify dot-1664 CONDITIONAL: Ops feeLoading kẹt true khi load
 *    cũ đang pha phí mà load mới nhất lỗi pha 1/mất mạng.
 * 2) Pagination query hex/exponent (page=0x10 -> 16, pageSize=1e2 -> 100)
 *    qua Number() ở drug/booking/registration/manage/dashboard.
 * 3) Parity form number "1e3"/"0x10" qua validate rồi gửi chuỗi thô
 *    xuống ghi tiền/BHYT; date 31/02 gửi xuống gốc lăn tháng.
 * 4) Env URL toàn "/" strip thành '' / scheme lạ / thiếu host; SSO link
 *    tương đối sai origin.
 * 5) Ngày/giờ lăn: 24:00 -> hôm sau, yyyy/MM/dd 31/02 lăn tháng,
 *    dd/MM/yyyy bị parse kiểu Mỹ đổi ngày/tháng.
 * 6) Race thủ công còn sót: Làm mới Discharge/InHos/Shift (nút không
 *    disabled), selector Enter bỏ qua nút disabled (chọn nhầm
 *    patId/bxCode), PatientLookup recent/chi tiết chồng tra cứu BN khác.
 * 7) BFF booking ksrq/jsrq không tồn tại gửi xuống gốc.
 * Không đổi payload tiền/ghi: giá trị thật giữ nguyên.
 * Residual chỉ ghi: schema allowlist, manual selector existence/readonly,
 * formatCellValue package, svcOrganizeId fallback org demo.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1675 pagination query chỉ nguyên thập phân thuần', () => {
  it('intParamOf: hex/exponent/lẻ/chữ về fallback, nguyên thật giữ', () => {
    expect(intParamOf('0x10', 1)).toBe(1);
    expect(intParamOf('1e2', 20)).toBe(20);
    expect(intParamOf('1.5', 1)).toBe(1);
    expect(intParamOf('abc', 1)).toBe(1);
    expect(intParamOf('', 1)).toBe(1);
    expect(intParamOf(null, 1)).toBe(1);
    expect(intParamOf('99999999999999999999', 1)).toBe(1);
    expect(intParamOf('2', 1)).toBe(2);
    expect(intParamOf(' 007 ', 1)).toBe(7);
    expect(intParamOf('0', 1)).toBe(0);
    expect(intParamOf('-3', 1)).toBe(-3);
  });
  it('parsePageParams manage: hex/exponent throw 400 như trang hỏng, thật giữ', () => {
    expect(() => parsePageParams(new URLSearchParams('page=0x10'))).toThrow();
    expect(() => parsePageParams(new URLSearchParams('pageSize=1e2'))).toThrow();
    expect(parsePageParams(new URLSearchParams('page=2&pageSize=50'))).toEqual({ page: 2, pageSize: 50 });
    expect(parsePageParams(new URLSearchParams(''))).toEqual({ page: 1, pageSize: 20 });
  });
  it('route drug/booking/registration + dashboard dùng intParamOf', () => {
    for (const f of [
      'src/app/api/drug-usage/route.ts',
      'src/app/api/drug-formulations/route.ts',
      'src/app/api/sett/booking-schedule/route.ts',
      'src/app/api/sett/registration/route.ts',
      'src/app/page.tsx',
    ]) {
      expect(src(f)).toContain('intParamOf(');
      expect(src(f)).not.toMatch(/Number\(sp\.get\('(page|rows)'\)/);
    }
  });
});

describe('dot-1675 ngày/giờ lăn 24:00 + slash không thành ngày giả', () => {
  it('hasRollingSettDateTime discriminating', () => {
    expect(hasRollingSettDateTime('2026-01-01T24:00:00+07:00')).toBe(true);
    expect(hasRollingSettDateTime('2026-01-01 24:00')).toBe(true);
    expect(hasRollingSettDateTime('2026/02/31')).toBe(true);
    expect(hasRollingSettDateTime('12/10/2024')).toBe(true);
    expect(hasRollingSettDateTime('2026-01-01T23:59:59+07:00')).toBe(false);
    expect(hasRollingSettDateTime('2026/02/28')).toBe(false);
    expect(hasRollingSettDateTime('2026-01-01')).toBe(false);
  });
  it('parse/format giữ thô/null, giờ thật nguyên', () => {
    expect(parseSettDateTimeMs('2026-01-01T24:00:00+07:00')).toBeNull();
    expect(parseSettDateTimeMs('2026/02/31')).toBeNull();
    expect(parseSettDateTimeMs('12/10/2024')).toBeNull();
    expect(parseSettDateTimeMs('2024-10-12 17:08:11')).not.toBeNull();
    expect(formatDateTimeVi('2026-01-01T24:00:00+07:00')).toBe('2026-01-01T24:00:00+07:00');
    expect(formatDateTimeVi('12/10/2024')).toBe('12/10/2024');
    expect(formatDateTimeVi('2024-10-12 17:08:11')).toContain('12/10/2024');
  });
  it('snapshot/recent/CSV generic chặn 24:00', () => {
    expect(formatSnapshotTimeVi('2026-01-01T24:00:00+07:00')).toBe('2026-01-01T24:00:00+07:00');
    expect(isRecentLookup({ code: '10000', name: null, at: '2026-01-01T24:00:00+07:00' })).toBe(false);
    expect(isRecentLookup({ code: '10000', name: null, at: '2026-01-01T10:00:00+07:00' })).toBe(true);
    const section = genericRowsToSection('x', [{ ghrq: '2026-01-01T24:00:00' }]);
    expect(JSON.stringify(section.rows)).toContain('2026-01-01T24:00:00');
  });
});

describe('dot-1675 env URL hỏng fail-closed, URL thật giữ nguyên', () => {
  it('required/optional/redis', () => {
    const old = { ...process.env };
    try {
      process.env.BASE_API_URL = '///';
      expect(() => baseApiUrl()).toThrow(/BASE_API_URL/);
      process.env.BASE_API_URL = '127.0.0.1:7001';
      expect(() => baseApiUrl()).toThrow(/BASE_API_URL/);
      process.env.BASE_API_URL = ' http://127.0.0.1:7001/ ';
      expect(baseApiUrl()).toBe('http://127.0.0.1:7001');
      process.env.SETT_API_URL = '/';
      expect(settApiUrl()).toBe('http://127.0.0.1:7002');
      process.env.SETT_API_URL = 'https://sett.example:7002/api/';
      expect(settApiUrl()).toBe('https://sett.example:7002/api');
      process.env.REDIS_URL = 'redis://127.0.0.1:6379/';
      expect(redisUrl()).toBe('redis://127.0.0.1:6379');
    } finally {
      process.env = old;
    }
  });
  it('LoginForm SSO_URL validate http/https + host, mặc định khi hỏng', () => {
    const s = src('src/components/LoginForm.tsx');
    expect(s).toContain("u.protocol === 'http:'");
    expect(s).toContain('u.hostname');
    expect(s).toContain("'http://127.0.0.1:5208'");
  });
});

describe('dot-1675 parity number/date + selector race', () => {
  it('number qua guard thập phân thuần (dot-2096 settNumberFieldErrorKind thay decimalValueOf), date kiểm tồn tại, không Number() validate', () => {
    const s = src('src/components/SettParityPanel.tsx');
    expect(s).toContain('settNumberFieldErrorKind(f.step, values[f.name] ?? \'\')');
    expect(s).not.toContain('Number(values[f.name])');
    expect(s).toContain('hasNonexistentIsoDate((values[f.name]');
    expect(s).toContain('phải là ngày hợp lệ');
  });
  it('selector seqRef guard sau await + catch + finally', () => {
    const s = src('src/components/SettParityPanel.tsx');
    expect(s).toContain('const seq = ++seqRef.current;');
    expect(s).toContain('if (seq !== seqRef.current) return;\n      setRows(found);');
    expect(s).toContain('if (seq === seqRef.current) setLoading(false);');
  });
});

describe('dot-1675 race thủ công + steer Ops feeLoading', () => {
  it('Ops: reset feeLoading đầu load mới nhất + outer finally có seq guard', () => {
    const s = src('src/components/OpsDashboard.tsx');
    const loadStart = s.indexOf('const seq = ++seqRef.current;');
    const reset = s.indexOf('setFeeLoading(false);', loadStart);
    const firstFetch = s.indexOf("fetch('/api/sett/registration", loadStart);
    expect(reset).toBeGreaterThan(loadStart);
    expect(reset).toBeLessThan(firstFetch);
    expect(s).toContain('setFeeLoading(false); // dot-1675: load mới nhất lỗi pha 1/catch không kẹt spinner phí');
    // guard chống ghi đè cũ không bị phá
    expect(s).toContain('if (seq !== seqRef.current) return;');
  });
  it('Discharge/InHos/Shift/PatientLookup seqRef guard', () => {
    for (const f of [
      'src/components/DischargeList.tsx',
      'src/components/InHosList.tsx',
      'src/components/ShiftHandoverBoard.tsx',
      'src/components/PatientLookup.tsx',
    ]) {
      const s = src(f);
      expect(s).toContain('seqRef');
      expect(s).toContain('if (seq !== seqRef.current) return;');
      expect(s).toContain('seq === seqRef.current');
    }
  });
  it('BFF booking ksrq/jsrq không tồn tại -> 400', () => {
    for (const f of ['src/app/api/sett/booking-schedule/route.ts', 'src/app/api/sett/book-record/route.ts']) {
      const s = src(f);
      expect(s).toContain('hasNonexistentIsoDate(v)');
      expect(s).toContain("status: 400");
    }
  });
});
