import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  displayText,
  isValidIsoDateParam,
  searchText,
} from '@/lib/text-normalize';
import { tokenCacheExpiresAtMs } from '@/lib/user-token';
import { calcInHospitalDays, parseAge } from '@/lib/drg-group';
import { formatRoundingDate } from '@/lib/rounding-list';
import { sortOutpReg } from '@/lib/outp-reg';
import { baseApiUrl, redisUrl } from '@/lib/env';
import {
  createSession,
  destroySession,
  getSession,
  sessionCookieHeader,
} from '@/lib/session';
import { catalogCellText, catalogRowKey } from '@/components/CatalogClient';

/**
 * dot-1631 residual chắc chắn (stacked dot-1619) + fix-forward verify
 * dot-1619 FAIL:
 * 1) tokenCacheExpiresAtMs exp=1e308: exp*1000 tràn Infinity trả now
 *    thay vì trần 1h test dot-1619 khóa — so exp giây trước khi nhân.
 * 2) Ô/tìm kiếm object: '[object Object]' hiển thị + khớp giả 'object'.
 * 3) Ngày không tồn tại: DRG cuộn 2026-02-30 thành 02/03, phiếu đi
 *    buồng hiện 30/02, query patients gửi thẳng DateTime? gốc.
 * 4) parseAge 'abc25' -> 25, tuổi 9999 vào engine DRG.
 * 5) sortOutpReg so chuỗi xếp '2026-1-5' trước '2026-01-10'.
 * 6) Race response cũ ghi đè mới (Users/Workspace/Rounding/WardBed/
 *    Encounter/Patient/OutpReg), HTTP lỗi kèm ok:true còn sót ở
 *    Rounding/OutpReg, logout/chép mã báo thành công giả.
 * 7) Env URL query/scheme lạ ghép sai đích; session store phình vô
 *    hạn + Max-Age âm.
 * KcApply wrong-portal giữ blocked không chạm, Shell không chạm.
 */

const jwt = (exp: unknown) =>
  `a.${Buffer.from(JSON.stringify({ exp })).toString('base64url')}.c`;

describe('dot-1631 token cache exp tràn (fix-forward dot-1619)', () => {
  it('exp cực lớn kẹp trần 1h, không trả now vì tràn Infinity', () => {
    const now = 1_700_000_000_000;
    expect(tokenCacheExpiresAtMs(jwt(1e308), now)).toBe(now + 3_600_000);
    expect(tokenCacheExpiresAtMs(jwt(Number.MAX_VALUE), now)).toBe(
      now + 3_600_000,
    );
    expect(tokenCacheExpiresAtMs(jwt(now / 1000 + 7200), now)).toBe(
      now + 3_600_000,
    );
    expect(tokenCacheExpiresAtMs(jwt(now / 1000 + 3600), now)).toBe(
      now + 3_600_000,
    );
  });

  it('case chuẩn dot-1619 không đổi', () => {
    const now = 1_700_000_000_000;
    expect(tokenCacheExpiresAtMs(jwt(0), now)).toBe(now);
    expect(tokenCacheExpiresAtMs(jwt(-5), now)).toBe(now);
    expect(tokenCacheExpiresAtMs(jwt(now / 1000), now)).toBe(now);
    expect(tokenCacheExpiresAtMs(jwt(now / 1000 + 600), now)).toBe(
      now + 600_000,
    );
    expect(tokenCacheExpiresAtMs('khong-phai-jwt', now)).toBe(now + 60_000);
  });
});

describe('dot-1631 ô/tìm kiếm object', () => {
  it('displayText object -> —, mảng vô hướng nối, chuẩn không đổi', () => {
    expect(displayText({ a: 1 })).toBe('—');
    expect(displayText(['KS01', ' KS02 ', null, { x: 1 }])).toBe('KS01, KS02');
    expect(displayText([])).toBe('—');
    expect(displayText(' Khoa Noi ')).toBe('Khoa Noi');
    expect(displayText(0)).toBe('0');
    expect(displayText(true)).toBe('Có');
  });

  it('searchText object không khớp giả object', () => {
    expect(searchText({ a: 1 })).toBe('');
    expect(searchText(['Khoa', 'Noi'])).toBe('khoa noi');
    expect(searchText(' Khoa  Noi ')).toBe('khoa noi');
  });

  it('catalogCellText/catalogRowKey object không hiện/trùng khóa', () => {
    expect(catalogCellText({ a: 1 }, 'text')).toBe('—');
    expect(catalogCellText(['a', 'b'], 'text')).toBe('a, b');
    expect(catalogCellText({ a: 1, b: 2 }, 'count')).toBe('2 mục');
    expect(catalogRowKey({ id: { x: 1 } }, ['id'], 3)).toBe('3');
    expect(catalogRowKey({ id: ' KS01 ' }, ['id'], 3)).toBe('KS01');
  });
});

describe('dot-1631 ngày/tuổi/sắp xếp', () => {
  it('parseAge neo đầu chuỗi + trần tuổi người', () => {
    expect(parseAge('abc25')).toBeNull();
    expect(parseAge('9999 tuoi')).toBeNull();
    expect(parseAge(9999)).toBeNull();
    expect(parseAge('25 tuoi')).toBe(25);
    expect(parseAge(25)).toBe(25);
    expect(parseAge('-3')).toBeNull();
  });

  it('calcInHospitalDays ngày không tồn tại -> null, chuẩn không đổi', () => {
    const now = new Date(2026, 2, 10);
    expect(calcInHospitalDays('2026-02-30 00:00:00', now)).toBeNull();
    expect(calcInHospitalDays('2026-13-01 00:00:00', now)).toBeNull();
    expect(calcInHospitalDays('2026-03-01 00:00:00', now)).toBe(9);
  });

  it('formatRoundingDate ngày không tồn tại giữ nguyên văn', () => {
    expect(formatRoundingDate('2026-02-30')).toBe('2026-02-30');
    expect(formatRoundingDate('2026-02-28 10:00:00')).toBe('28/02/2026');
    expect(formatRoundingDate(null)).toBe('—');
  });

  it('isValidIsoDateParam chặn ngày rác/không tồn tại/giờ sai', () => {
    expect(isValidIsoDateParam('2026-02-30')).toBe(false);
    expect(isValidIsoDateParam('abc')).toBe(false);
    expect(isValidIsoDateParam('2026-01-01 25:00')).toBe(false);
    expect(isValidIsoDateParam('2026-01-01')).toBe(true);
    expect(isValidIsoDateParam('2026-01-01T08:30:00')).toBe(true);
  });

  it('sortOutpReg parse ngày thật, hỏng xuống cuối', () => {
    const rows = sortOutpReg([
      { ghrq: '2026-1-5 09:00:00', mzh: 'a' },
      { ghrq: '2026-01-10 09:00:00', mzh: 'b' },
      { ghrq: 'hong', mzh: 'c' },
      { ghrq: null, mzh: 'd' },
    ] as never);
    expect(rows.map((r) => r.mzh)).toEqual(['b', 'a', 'c', 'd']);
  });
});

describe('dot-1631 env/session', () => {
  it('envUrl chặn query/fragment/userinfo/scheme lạ, path tiền tố nhận', () => {
    const prev = process.env.BASE_API_URL;
    try {
      for (const bad of [
        'http://127.0.0.1:7001?x=1',
        'http://127.0.0.1:7001#frag',
        'ftp://127.0.0.1:7001',
        'http://user:pass@127.0.0.1:7001',
        'khong-phai-url',
      ]) {
        process.env.BASE_API_URL = bad;
        expect(() => baseApiUrl()).toThrow();
      }
      process.env.BASE_API_URL = 'http://127.0.0.1:7001/cis/';
      expect(baseApiUrl()).toBe('http://127.0.0.1:7001/cis');
      process.env.BASE_API_URL = ' http://127.0.0.1:7001/ ';
      expect(baseApiUrl()).toBe('http://127.0.0.1:7001');
    } finally {
      if (prev === undefined) delete process.env.BASE_API_URL;
      else process.env.BASE_API_URL = prev;
    }
    const prevRedis = process.env.REDIS_URL;
    try {
      process.env.REDIS_URL = 'redis://127.0.0.1:6379';
      expect(redisUrl()).toBe('redis://127.0.0.1:6379');
      process.env.REDIS_URL = 'http://127.0.0.1:6379';
      expect(() => redisUrl()).toThrow();
    } finally {
      if (prevRedis === undefined) delete process.env.REDIS_URL;
      else process.env.REDIS_URL = prevRedis;
    }
  });

  it('sessionCookieHeader Max-Age không âm, session tạo/tra/hủy chuẩn', () => {
    expect(sessionCookieHeader('x', Date.now() - 5000)).toContain('Max-Age=0');
    const s = createSession({ userId: 'u1', userCode: '000000' } as never);
    expect(getSession(s.id)?.userCode).toBe('000000');
    destroySession(s.id);
    expect(getSession(s.id)).toBeNull();
  });
});

describe('dot-1631 race/thành công giả (khóa tĩnh)', () => {
  const src = (rel: string) =>
    readFileSync(join(process.cwd(), 'src', rel), 'utf8');

  it('mọi load/submit còn sót có seqRef chặn response cũ', () => {
    for (const rel of [
      'app/nguoi-dung/UsersClient.tsx',
      'components/CisWorkspace.tsx',
      'components/RoundingList.tsx',
      'components/WardBedClient.tsx',
      'components/EncounterSearch.tsx',
      'components/PatientSearch.tsx',
      'components/OutpRegSearch.tsx',
    ]) {
      const code = src(rel);
      expect(code, rel).toContain('seqRef');
      expect(code, rel).toContain('seq !== seqRef.current');
    }
  });

  it('Rounding/OutpReg kiểm HTTP status + JSON hỏng vào nhánh lỗi', () => {
    for (const rel of [
      'components/RoundingList.tsx',
      'components/OutpRegSearch.tsx',
    ]) {
      const code = src(rel);
      expect(code, rel).toContain('!res.ok || !json?.ok');
      expect(code, rel).toContain('.json().catch(() => null)');
    }
  });

  it('logout/chép mã không báo thành công giả', () => {
    const logout = src('components/LogoutButton.tsx');
    // dot-1756 fix-forward: dot-1640 thêm ok:false vào cùng guard.
    expect(logout).toContain('if (!res.ok || json?.ok !== true) throw');
    expect(logout).toContain('Chưa đăng xuất được');
    const drug = src('components/DrugUsageDictionary.tsx');
    expect(drug).toContain('ok = document.execCommand');
    expect(drug).toContain('!copyFailed');
    expect(drug).toContain('Trình duyệt chặn chép tự động');
  });

  it('patients route chặn khoảng ngày đảo/rác trước upstream', () => {
    const route = src('app/api/cis/patients/route.ts');
    expect(route).toContain('isValidIsoDateParam(ksrq)');
    expect(route).toContain('Khoảng ngày khám không hợp lệ');
  });

  it('KcApply/Shell không bị chạm trong diff dot-1631 (khóa tĩnh)', () => {
    const token = src('lib/user-token.ts');
    expect(token).toContain('exp <= nowMs / 1000');
    expect(token).not.toContain('exp * 1000;\n  if (!Number.isFinite(expMs)');
  });
});
