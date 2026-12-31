import { describe, expect, it } from 'vitest';
import { stripClientIdentitySignature as stripBff } from '@/lib/base-bff';
import {
  identityPayloadHash,
  stripClientIdentitySignature as stripSig,
} from '@/lib/identity-sig';

/**
 * Vòng 78 S1 web-base-web, nền 57a925cce — residual vòng 77:
 * strip identitySig/identityNonce ở identity-sig.ts và
 * base-bff.ts còn fold hoa-thường thuần, trong khi chuẩn hóa
 * đầy đủ vòng 74/76/77 (NFKC/toàn chiều, ký tự vô hình, dấu
 * phân cách, đồng dạng Cyrillic/Hy Lạp, dấu tổ hợp, leet) đã
 * áp cho chốt phiên/secret. Biến thể ngụy trang như
 * `identity-sig`, `identityS1g`, `identityN0nce`, khóa toàn
 * chiều hay chèn ký tự vô hình sống sót qua cả hai lớp strip,
 * đi upstream cạnh chữ ký/nonce thật của BFF — mơ hồ khi
 * backend bind không phân biệt hoa-thường và là đường ngụy
 * trang trường chữ ký. Nay cả hai strip (và loại trừ khóa
 * chữ ký khi hash payload hiệu lực) so qua cùng chuẩn fold
 * đầy đủ, fail-closed; khóa nghiệp vụ gần giống
 * (identitySignature, nonce, identitySig2) và giá trị thật
 * []/false/null/0 của khóa khác giữ nguyên.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất src/lib/identity-sig.ts + src/lib/base-bff.ts + test
 * này + docs/round78-s1-session.md, không merge/push) →
 * Review (đọc fold đầy đủ vòng 77 must-change-password) →
 * Development (test đỏ trước, sửa tối thiểu) → Testing
 * (targeted vitest + hồi quy strip/hash, tsc nếu RAM đủ) →
 * Review (đọc lại diff, tiếng Việt đầy đủ dấu) → Publishing
 * (chỉ commit branch slice, parent tích hợp).
 */

const SIG_VARIANTS = [
  'identitySig',
  'IDENTITYSIG',
  'identity-sig', // dấu phân cách -
  'identity_sig', // dấu phân cách _
  'identity.sig', // dấu phân cách .
  'identity sig', // khoảng trắng
  'identity/sig', // dấu phân cách còn lại
  'identityS1g', // leet 1 -> i
  'identity$ig', // leet $ -> s
  'identity\u200bSig', // ký tự vô hình U+200B
  '\ufeffidentitySig', // BOM/vô hình đầu khóa
  'ｉｄｅｎｔｉｔｙＳｉｇ', // toàn chiều, NFKC gấp
  'identityS\u0456g', // і Cyrillic -> i
  'identity\u0455ig', // ѕ Cyrillic -> s
  'identityS\u00edg', // í dấu tổ hợp -> i
];

const NONCE_VARIANTS = [
  'identityNonce',
  'identity-nonce',
  'identity_nonce',
  'identityN0nce', // leet 0 -> o
  'identityN\u043ence', // о Cyrillic -> o
  'identityNon\u0441e', // с Cyrillic -> c
  'identityNonc\u0435', // е Cyrillic -> e
  'ｉｄｅｎｔｉｔｙＮｏｎｃｅ', // toàn chiều
  'identity\u200dNonce', // ký tự vô hình U+200D
];

describe('vòng 78 S1 — strip identitySig/Nonce fold mở rộng fail-closed', () => {
  it('identity-sig: mọi biến thể ngụy trang bị cắt ở mọi cấp lồng', () => {
    for (const variant of [...SIG_VARIANTS, ...NONCE_VARIANTS]) {
      const out = stripSig({
        [variant]: 'gia-mao',
        entity: { [variant]: 'gia-mao', name: 'Giữ nguyên' },
        rows: [{ [variant]: 'gia-mao' }],
      }) as Record<string, unknown>;
      expect(variant in out, variant).toBe(false);
      expect(variant in (out.entity as object), variant).toBe(false);
      expect(
        variant in ((out.rows as unknown[])[0] as object),
        variant,
      ).toBe(false);
      expect((out.entity as Record<string, unknown>).name).toBe('Giữ nguyên');
    }
  });

  it('base-bff: mọi biến thể ngụy trang bị cắt ở mọi cấp lồng', () => {
    for (const variant of [...SIG_VARIANTS, ...NONCE_VARIANTS]) {
      const out = stripBff({
        [variant]: 'gia-mao',
        entity: { [variant]: 'gia-mao', name: 'Giữ nguyên' },
        rows: [{ [variant]: 'gia-mao' }],
      }) as Record<string, unknown>;
      expect(variant in out, variant).toBe(false);
      expect(variant in (out.entity as object), variant).toBe(false);
      expect(
        variant in ((out.rows as unknown[])[0] as object),
        variant,
      ).toBe(false);
      expect((out.entity as Record<string, unknown>).name).toBe('Giữ nguyên');
    }
  });

  it('khóa gần giống và giá trị thật []/false/null/0 giữ nguyên', () => {
    const payload = {
      identitySignature: 'nghiep-vu',
      identitySig2: 'nghiep-vu',
      nonce: 'nghiep-vu',
      identity: 'nghiep-vu',
      emptyList: [] as unknown[],
      flag: false,
      nothing: null,
      zero: 0,
      entity: { parentId: null, checkstate: 0, active: false, items: [] },
    };
    for (const strip of [stripSig, stripBff]) {
      expect(strip({ ...payload })).toEqual(payload);
    }
  });

  it('hash payload: biến thể chữ ký cấp ngoài không đổi hash hiệu lực', () => {
    const base = identityPayloadHash({ keyword: 'abc', page: 1 });
    for (const variant of [...SIG_VARIANTS, ...NONCE_VARIANTS]) {
      expect(
        identityPayloadHash({ keyword: 'abc', page: 1, [variant]: 'gia-mao' }),
        variant,
      ).toBe(base);
    }
    // Khóa nghiệp vụ thật vẫn vào hash.
    expect(
      identityPayloadHash({ keyword: 'abc', page: 1, identitySignature: 'x' }),
    ).not.toBe(base);
    expect(identityPayloadHash({ keyword: 'abc', page: 0 })).not.toBe(base);
  });
});
