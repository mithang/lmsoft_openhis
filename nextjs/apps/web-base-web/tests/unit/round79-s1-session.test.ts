import { describe, expect, it } from 'vitest';
import { sanitizeBasePayload } from '@/lib/base-actions';

/**
 * Vòng 79 S1 web-base-web, nền c7f544ffd — residual vòng 78:
 * strip identitySig/identityNonce ở identity-sig.ts/base-bff.ts
 * đã fold mở rộng, nhưng lớp đầu tiên sanitizeBasePayload
 * (base-actions.ts) vẫn so BASE_FORBIDDEN_FIELDS bằng
 * toLowerCase thuần. Biến thể ngụy trang của mọi trường cấm
 * (app-id, t0ken, organize_id, user_code, creatorC0de,
 * identity-sig...) sống sót qua sanitize; các lớp strip sau
 * chỉ cắt chữ ký/nonce nên trường identity/tổ chức/người tạo
 * ngụy trang còn lại đi upstream cạnh giá trị thật BFF tự
 * truyền từ phiên — mơ hồ khi backend bind không phân biệt
 * hoa-thường và là đường giả mạo danh tính. Nay sanitize so
 * khóa qua cùng chuẩn fold đầy đủ vòng 74/76/77/78 (NFKC/toàn
 * chiều, ký tự vô hình, dấu phân cách, đồng dạng Cyrillic/Hy
 * Lạp, dấu tổ hợp, leet), fail-closed ở mọi cấp lồng.
 * Ngoại lệ appid nghiệp vụ của Organize_GetAuthOrganizeList
 * giữ nguyên hẹp: chỉ appid/appId đúng chính tả (mọi
 * hoa-thường) ở cấp cao nhất mới được giữ, biến thể ngụy
 * trang vẫn bị cắt. Khóa nghiệp vụ gần giống (tokenId,
 * organizeIds, identitySignature, nonce...) và giá trị thật
 * []/false/null/0 giữ nguyên.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất src/lib/base-actions.ts + test này, không merge/push)
 * → Review (đọc fold đầy đủ vòng 78 identity-sig, ngoại lệ
 * appid vòng 14) → Development (test đỏ trước, sửa tối
 * thiểu) → Testing (targeted vitest + hồi quy sanitize/appid,
 * tsc nếu RAM đủ) → Review (đọc lại diff, tiếng Việt đầy đủ
 * dấu) → Publishing (chỉ commit branch slice, parent tích
 * hợp).
 */

const FORBIDDEN_VARIANTS = [
  // appid / token / tokentype / timestamp
  'app-id', 'app1d', 'ＡＰＰＩＤ', 'app\u200bid',
  't0ken', 't\u043eken', 'tóken', ' token ',
  'token_type', 'token-type', 't1mestamp', 'time-stamp',
  // organizeid / toporganizeid
  'organize_id', '0rganizeId', 'organize\u0456d', 'organize/id',
  'top-organize-id', 'topOrganize1d',
  // usercode / rygh / username / creatorcode / lastmodifiercode / orgscope
  'user_code', 'userC\u043ede', 'ry-gh', 'user_name', 'userN\u0430me',
  'creatorC0de', 'creator-code', 'last_modifier_code',
  'lastModifierC0de', 'org-scope', 'orgsc0pe',
  // identitysig / identitynonce (đồng bộ vòng 78 ngay ở lớp đầu)
  'identity-sig', 'identityS1g', 'identityN0nce', 'identity_nonce',
];

describe('vòng 79 S1 — BASE_FORBIDDEN_FIELDS fold mở rộng fail-closed', () => {
  it('mọi biến thể ngụy trang bị cắt ở cấp ngoài, entity và mảng lồng', () => {
    for (const variant of FORBIDDEN_VARIANTS) {
      const out = sanitizeBasePayload({
        [variant]: 'gia-mao',
        keyword: 'Giữ nguyên',
        entity: { [variant]: 'gia-mao', name: 'Giữ nguyên' },
        rows: [[{ [variant]: 'gia-mao' }]],
      }) as Record<string, unknown>;
      expect(variant in out, variant).toBe(false);
      expect(variant in (out.entity as object), variant).toBe(false);
      const row = ((out.rows as unknown[][])[0] as unknown[])[0] as object;
      expect(variant in row, variant).toBe(false);
      expect(out.keyword).toBe('Giữ nguyên');
      expect((out.entity as Record<string, unknown>).name).toBe('Giữ nguyên');
    }
  });

  it('ngoại lệ appid nghiệp vụ giữ hẹp: đúng chính tả giữ, ngụy trang cắt', () => {
    const action = 'Organize_GetAuthOrganizeList';
    expect(sanitizeBasePayload({ appid: 'app-1' }, action)).toEqual({
      appid: 'app-1',
    });
    expect(sanitizeBasePayload({ appId: 'app-1' }, action)).toEqual({
      appId: 'app-1',
    });
    for (const variant of ['app-id', 'app1d', 'ＡＰＰＩＤ', 'app\u200bid']) {
      expect(
        sanitizeBasePayload({ [variant]: 'app-1' }, action),
        variant,
      ).toEqual({});
    }
    // Lồng entity và action khác vẫn cắt như cũ.
    expect(
      sanitizeBasePayload({ entity: { appid: 'app-1' } }, action),
    ).toEqual({ entity: {} });
    expect(sanitizeBasePayload({ appid: 'app-1' })).toEqual({});
  });

  it('khóa gần giống và giá trị thật []/false/null/0 giữ nguyên', () => {
    const payload = {
      tokenId: 'nghiep-vu',
      appIds: 'nghiep-vu',
      organizeIds: 'nghiep-vu',
      userCodes: 'nghiep-vu',
      username2: 'nghiep-vu',
      creator: 'nghiep-vu',
      orgScopeId: 'nghiep-vu',
      identitySignature: 'nghiep-vu',
      nonce: 'nghiep-vu',
      timestamp2: 'nghiep-vu',
      emptyList: [] as unknown[],
      flag: false,
      zero: 0,
      entity: { parentId: null, checkstate: 0, active: false, items: [] },
    };
    expect(sanitizeBasePayload({ ...payload })).toEqual(payload);
  });
});
