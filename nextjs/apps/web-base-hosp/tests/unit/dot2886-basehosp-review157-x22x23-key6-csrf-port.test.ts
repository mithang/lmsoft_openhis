import { describe, expect, it, vi } from 'vitest';
import { isBadKeyText } from '@/lib/alias-guard';
import { auditCodeDisplay } from '@/lib/audit-display';
import { validateCatalogSubmitStrict } from '@/lib/catalog-submit-strict';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';
import { auditCsrfForbidden, checkSameOrigin } from '@/lib/csrf';
import { validateProductTypeSubmit } from '@/lib/product-type-submit';
import { validateSysMedicineStorageIOModeSubmit } from '@/lib/sys-medicine-storage-io-mode';
import { validateSysMedicineUnitSubmit } from '@/lib/sys-medicine-unit';

/**
 * dot-2886 review157 slice5b X-22/X-23 (respawn dot-2884 blocked
 * execution-risk, base eb2ec8e7a, kế hoạch §2 senior approve):
 * auditCodeDisplay (dot-2733/2739/2745/2751) đã coi 6 họ ký tự
 * là identity giả mạo hiện '—' nhưng isBadKeyText phía ghi (3
 * bản alias-guard/core/catalog) chưa chặn họ nào: vẫn tạo/sửa
 * được mã/FK nhìn như thật, SQL CI không khớp FK thật, và khi
 * thành CreatorCode thì cột audit hiện '—' — ghi/đọc lệch lớp.
 * Đồng bộ đúng 6 họ audit-display, không chế tập mới.
 *
 * CSRF residual sau dot-2869: (a) X-Forwarded-Port chưa xét —
 * proxy đặt XFH không cổng + XFP 8443 thì Origin thật :8443
 * mismatch 403 chặn oan mọi ghi; ghép XFP khi XFH có giá trị
 * và chưa mang cổng, port hỏng fail-closed, XFH đã có cổng
 * không ghép, chuẩn hóa cổng mặc định dot-2869 áp sau ghép.
 * (b) auditCsrfForbidden chỉ gỡ C0/DEL khỏi pathname —
 * U+2028/U+2029/bidi/\p{C} còn nguyên trong dòng JSON stdout
 * (log injection qua pathname client kiểm soát).
 * X-22/X-23 vẫn PARTIAL, không tự promote.
 */
const BAD6: Array<[string, string[]]> = [
  [
    'default-ignorable còn sót',
    ['ZZ\u180bFAKE', 'ZZ\ufff0FAKE', 'ZZ\ufffcFAKE', 'ZZ\u{1bca0}FAKE', 'ZZ\u{1d173}FAKE'],
  ],
  [
    'dạng gấp NFKC',
    ['\u{1d419}\u{1d419}FAKE', '\u24e9\u24e9FAKE', 'ZZ\ufb01', 'ZZ\u2160'],
  ],
  [
    'Other \\p{C} + braille blank',
    ['ZZ\u2800FAKE', 'ZZ\u0600FAKE', 'ZZ\ue000FAKE', 'ZZ\u0378FAKE'],
  ],
  [
    'homoglyph 7 script',
    [
      'ZZ\u0430FAKE', // Cyrillic а
      'ZZ\u03bfFAKE', // Greek ο
      'ZZ\u0585FAKE', // Armenian օ
      'ZZ\u13aaFAKE', // Cherokee Ꭺ
      'ZZ\u2c81FAKE', // Coptic ⲁ
      'ZZ\ua4eeFAKE', // Lisu ꓮ
      'ZZ\u140aFAKE', // Canadian Aboriginal ᐊ
    ],
  ],
  [
    'dấu phân cách giả mạo',
    [
      'ZZ\u2010FAKE',
      'ZZ\u2014FAKE',
      'ZZ\u2212FAKE',
      'ZZ\u3002FAKE',
      'ZZ\u00b7FAKE',
      'ZZ\u0387FAKE',
      'ZZ\u2027FAKE',
      'ZZ\u22c5FAKE',
      'ZZ\u2044FAKE',
      'ZZ\u2215FAKE',
      'ZZ\u29f5FAKE',
      'ZZ\u02cdFAKE',
    ],
  ],
  ['combining mark đứng đầu', ['\u0301ZZFAKE']],
];
const ALL_BAD = BAD6.flatMap(([, codes]) => codes);
const OK_CODES = [
  'MA-1.2/3',
  'MA_01',
  'MÃ01', // tiếng Việt dạng dựng sẵn
  'MA\u0303', // tiếng Việt dạng tổ hợp (NFKC = NFC)
  '科01', // CJK legacy
  '*',
];

describe('dot2886 X-22/X-23 isBadKeyText đồng bộ 6 họ audit-display', () => {
  it.each(BAD6)('họ %s: ghi chặn như audit đọc hiện —', (_label, codes) => {
    for (const bad of codes) {
      expect(isBadKeyText(bad), JSON.stringify(bad)).toBe(true);
      expect(auditCodeDisplay(bad), JSON.stringify(bad)).toBe('—');
    }
  });

  it('mã hợp lệ Latin/-_./tiếng Việt tổ hợp/CJK/* vẫn qua cả hai lớp', () => {
    for (const ok of OK_CODES) {
      expect(isBadKeyText(ok), ok).toBe(false);
      expect(auditCodeDisplay(ok), ok).toBe(ok);
    }
  });

  it('tier1 đại diện dot-2874: đơn vị/nhập-xuất/loại sản phẩm chặn 6 họ', () => {
    const unit = () => ({
      entity: { ypdwmc: 'Viên nén', ypdwCode: 'VIEN', zt: '1' },
    });
    const io = () => ({
      entity: { crkfsmc: 'Nhập kho', crkfsCode: 'NK1', crkbz: '0', zt: '1' },
    });
    const product = () => ({
      entity: { name: 'Loại sản phẩm 1', parentId: 'P1', zt: '1' },
    });
    expect(validateSysMedicineUnitSubmit(unit())).toBeNull();
    expect(validateSysMedicineStorageIOModeSubmit(io())).toBeNull();
    expect(validateProductTypeSubmit(product())).toBeNull();
    for (const bad of ALL_BAD) {
      const u = unit();
      u.entity.ypdwCode = bad;
      expect(validateSysMedicineUnitSubmit(u), `ypdwCode=${bad}`).not.toBeNull();
      const m = io();
      m.entity.crkfsCode = bad;
      expect(
        validateSysMedicineStorageIOModeSubmit(m),
        `crkfsCode=${bad}`,
      ).not.toBeNull();
      const p = product();
      p.entity.parentId = bad;
      expect(validateProductTypeSubmit(p), `parentId=${bad}`).not.toBeNull();
    }
    // Tên khoảng trắng + mã hợp lệ giữ nguyên.
    const okUnit = unit();
    okUnit.entity.ypdwCode = ' VIEN-1.2/3 ';
    expect(validateSysMedicineUnitSubmit(okUnit)).toBeNull();
  });

  it('strict core Organize Code + strict catalog icd10 chặn 6 họ', () => {
    for (const bad of ALL_BAD) {
      expect(
        validateCoreSubmitStrict('Organize_SubmitForm', {
          entity: { Name: 'Bệnh Viện Mẫu', Code: bad },
        }),
        `core Code=${bad}`,
      ).not.toBeNull();
      expect(
        validateCatalogSubmitStrict('SysDiagnosis_SubmitForm', {
          entity: { zdmc: 'Chẩn đoán mẫu', icd10: bad },
        }),
        `catalog icd10=${bad}`,
      ).not.toBeNull();
    }
    expect(
      validateCoreSubmitStrict('Organize_SubmitForm', {
        entity: { Name: 'Bệnh Viện Mẫu', Code: 'BV-1.2/3' },
      }),
    ).toBeNull();
    expect(
      validateCatalogSubmitStrict('SysDiagnosis_SubmitForm', {
        entity: { zdmc: 'Chẩn đoán mẫu', icd10: 'A01.2' },
      }),
    ).toBeNull();
  });
});

describe('dot2886 CSRF X-Forwarded-Port khi XFH chưa cổng', () => {
  const base = { host: '127.0.0.1:3533', 'x-forwarded-host': 'his.example' };

  it('XFH không cổng + XFP khớp Origin qua; sai cổng chặn', () => {
    expect(
      checkSameOrigin(
        new Headers({
          ...base,
          'x-forwarded-port': '8443',
          origin: 'https://his.example:8443',
        }),
      ).ok,
    ).toBe(true);
    // Dạng danh sách proxy chain: phần tử đầu như XFH.
    expect(
      checkSameOrigin(
        new Headers({
          ...base,
          'x-forwarded-port': '8443, 443',
          origin: 'https://his.example:8443',
        }),
      ).ok,
    ).toBe(true);
    // Số 0 đầu chuẩn hóa thành cổng thật.
    expect(
      checkSameOrigin(
        new Headers({
          ...base,
          'x-forwarded-port': '08443',
          origin: 'https://his.example:8443',
        }),
      ).ok,
    ).toBe(true);
    for (const origin of ['https://his.example:9443', 'https://his.example']) {
      expect(
        checkSameOrigin(
          new Headers({ ...base, 'x-forwarded-port': '8443', origin }),
        ).ok,
        origin,
      ).toBe(false);
    }
  });

  it('cổng mặc định sau ghép chuẩn hóa như dot-2869, sai scheme chặn', () => {
    expect(
      checkSameOrigin(
        new Headers({
          ...base,
          'x-forwarded-port': '443',
          origin: 'https://his.example',
        }),
      ).ok,
    ).toBe(true);
    expect(
      checkSameOrigin(
        new Headers({
          ...base,
          'x-forwarded-port': '80',
          origin: 'http://his.example',
        }),
      ).ok,
    ).toBe(true);
    expect(
      checkSameOrigin(
        new Headers({
          ...base,
          'x-forwarded-port': '80',
          origin: 'https://his.example',
        }),
      ).ok,
    ).toBe(false);
  });

  it('port hỏng fail-closed missing-host; XFP trống coi như vắng', () => {
    for (const port of ['abc', '0', '65536', '-1', '+8443', '8443.5', '84 43', ', 8443']) {
      const verdict = checkSameOrigin(
        new Headers({
          ...base,
          'x-forwarded-port': port,
          origin: 'https://his.example:8443',
        }),
      );
      expect(verdict.ok, port).toBe(false);
      if (!verdict.ok) expect(verdict.reason, port).toBe('missing-host');
    }
    expect(
      checkSameOrigin(
        new Headers({
          ...base,
          'x-forwarded-port': '   ',
          origin: 'https://his.example',
        }),
      ).ok,
    ).toBe(true);
  });

  it('XFH đã có cổng không ghép; không XFH thì XFP không quyết', () => {
    expect(
      checkSameOrigin(
        new Headers({
          host: '127.0.0.1:3533',
          'x-forwarded-host': 'his.example:8443',
          'x-forwarded-port': '9443',
          origin: 'https://his.example:8443',
        }),
      ).ok,
    ).toBe(true);
    expect(
      checkSameOrigin(
        new Headers({
          host: '127.0.0.1:3533',
          'x-forwarded-host': 'his.example:8443',
          'x-forwarded-port': '9443',
          origin: 'https://his.example:9443',
        }),
      ).ok,
    ).toBe(false);
    // IPv6 XFH chưa cổng ghép sau dấu ngoặc.
    expect(
      checkSameOrigin(
        new Headers({
          host: '127.0.0.1:3533',
          'x-forwarded-host': '[::1]',
          'x-forwarded-port': '8443',
          origin: 'http://[::1]:8443',
        }),
      ).ok,
    ).toBe(true);
    expect(
      checkSameOrigin(
        new Headers({
          host: 'his.example',
          'x-forwarded-port': '8443',
          origin: 'https://his.example',
        }),
      ).ok,
    ).toBe(true);
    expect(
      checkSameOrigin(
        new Headers({
          host: 'his.example',
          'x-forwarded-port': '8443',
          origin: 'https://his.example:8443',
        }),
      ).ok,
    ).toBe(false);
  });
});

describe('dot2886 X-23 audit CSRF pathname sạch U+2028/2029/bidi/C', () => {
  it('gỡ separator/bidi/format/private-use/control, không echo header', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    try {
      auditCsrfForbidden(
        'POST',
        '/api/base\u2028{"type":"fake"}\u2029\u202e\u2066\u061c\u0600\ue000\u0007x',
        'origin-mismatch',
      );
      expect(spy).toHaveBeenCalledTimes(1);
      const line = String(spy.mock.calls[0][0]);
      for (const ch of ['\u2028', '\u2029', '\u202e', '\u2066', '\u061c', '\u0600', '\ue000', '\u0007']) {
        expect(line).not.toContain(ch);
      }
      const parsed = JSON.parse(line) as Record<string, string>;
      expect(parsed.type).toBe('csrf_audit');
      expect(parsed.pathname).toBe('/api/base{"type":"fake"}x');
      expect(parsed.reason).toBe('origin-mismatch');
      expect(line).not.toContain('evil.example');
      expect(line).not.toContain('session-id-secret');
    } finally {
      spy.mockRestore();
    }
  });

  it('pathname hợp lệ giữ nguyên, cắt 200 sau khi làm sạch', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    try {
      auditCsrfForbidden('POST', '/api/co-so', 'missing-origin');
      const parsed = JSON.parse(String(spy.mock.calls[0][0])) as Record<
        string,
        string
      >;
      expect(parsed.pathname).toBe('/api/co-so');
      spy.mockClear();
      auditCsrfForbidden('POST', `/api/${'\u2028'.repeat(50)}${'a'.repeat(250)}`, 'missing-origin');
      const long = JSON.parse(String(spy.mock.calls[0][0])) as Record<
        string,
        string
      >;
      expect(long.pathname).toHaveLength(200);
      expect(long.pathname.startsWith('/api/aaa')).toBe(true);
    } finally {
      spy.mockRestore();
    }
  });
});
