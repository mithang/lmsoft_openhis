import { describe, expect, it } from 'vitest';
import { sanitizeBasePayload } from '@/lib/base-actions';

/**
 * Vòng 94 S1 web-base-web, nền af8878aa0 — residual vòng
 * 92/93 S1: bốn fold khóa phiên/danh tính (session,
 * must-change-password, sso-adopt, identity-sig) và fold
 * thứ năm ở base-bff.ts đã gấp đồng dạng Cyrillic/Hy Lạp/
 * chữ nhỏ-caps/script (ɑ/ɡ), leet mở rộng 6/9 thành g và
 * 1/!/| như l bên cạnh i, nhưng fold thứ sáu ở lớp đầu
 * tiên sanitizeBasePayload (lib/base-actions.ts, vòng 79
 * S1) vẫn dừng ở bản vòng 79. Biến thể nhìn như trường
 * cấm danh tính vì thế sống sót qua sanitize: các lớp
 * strip sau chỉ cắt identitySig/identityNonce nên
 * 'or6anizeId'/'ᴏrganizeId'/'orɡanizeId' (tổ chức),
 * 'or9Scope' (phạm vi tổ chức), '1astModifierCode'/
 * '!astModifierCode'/'ʟastModifierCode' (người sửa cuối)
 * và 'ᴛoken'/'ᴜserCode' đi nguyên lên upstream cạnh giá
 * trị thật BFF tự truyền từ phiên — hai lớp hiểu payload
 * khác nhau và là đường giả mạo danh tính còn sót. Nay
 * fold base-actions gấp cùng họ đồng dạng/leet mở rộng
 * vòng 92/93 (1/!/| khớp cả i lẫn l tại từng vị trí, như
 * 'identityS1g' và '1astModifierCode' cùng qua một fold).
 * Ngoại lệ appid nghiệp vụ vòng 14 giữ nguyên hẹp: chỉ
 * appid/appId đúng chính tả ở cấp cao nhất của
 * Organize_GetAuthOrganizeList mới được giữ, biến thể
 * nhỏ-caps/script vẫn bị cắt. Khóa gần giống không gấp
 * trùng (tokenId, organizeIds, or6anizeIds,
 * identitySignature, nonce) và giá trị thật []/0/false/
 * null giữ nguyên.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất lib/base-actions.ts + test này, không merge/push,
 * không HO71, không login, không build) → Review (đối
 * chiếu vòng 79/92/93 S1, ngoại lệ appid vòng 14) →
 * Development (test đỏ trước, sửa tối thiểu fail-closed)
 * → Testing (targeted vitest + hồi quy sanitize vòng
 * 79/14, tsc heap768 nếu RAM cho phép) → Review (đọc lại
 * diff, tiếng Việt đầy đủ dấu) → Publishing (chỉ commit
 * branch slice, parent tích hợp).
 */
const FORBIDDEN_VARIANTS = [
  // Nhỏ-caps/script: ᴏ/ᴛ/ᴜ/ɪ/ʟ/ɑ/ɡ nhìn như o/t/u/i/l/a/g.
  '\u1d0frganizeId',
  'or\u0261anizeId',
  'org\u0251nizeId',
  '\u1d1boken',
  '\u1d1cserCode',
  '\u026adentitySig',
  '\u029fastModifierCode',
  // Leet mở rộng 6/9 thành g.
  'or6anizeId',
  'or9anizeId',
  'topOr6anizeId',
  'or9Scope',
  'identitySi9',
  'identitySi6',
  // Leet 1/!/| như l (vẫn khớp i ở identityS1g vòng 79).
  '1astModifierCode',
  '!astModifierCode',
  '|astModifierCode',
];

describe('vòng 94 S1 — fold base-actions gấp đồng dạng/leet mở rộng như vòng 92/93', () => {
  it('mọi biến thể nhỏ-caps/script/leet bị cắt ở cấp ngoài, entity và mảng lồng', () => {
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

  it('ngoại lệ appid giữ hẹp: đúng chính tả giữ, biến thể nhỏ-caps/script cắt', () => {
    const action = 'Organize_GetAuthOrganizeList';
    expect(sanitizeBasePayload({ appid: 'app-1' }, action)).toEqual({
      appid: 'app-1',
    });
    expect(sanitizeBasePayload({ appId: 'app-1' }, action)).toEqual({
      appId: 'app-1',
    });
    for (const variant of ['\u1d00ppid', '\u0251ppid', 'app\u026ad']) {
      expect(
        sanitizeBasePayload({ [variant]: 'app-1' }, action),
        variant,
      ).toEqual({});
    }
  });

  it('khóa gần giống và giá trị thật []/0/false/null giữ nguyên', () => {
    const payload = {
      tokenId: 'nghiep-vu',
      organizeIds: 'nghiep-vu',
      or6anizeIds: 'nghiep-vu',
      identitySignature: 'nghiep-vu',
      identitySi9nature: 'nghiep-vu',
      nonce: 'nghiep-vu',
      lastModifierCodes: 'nghiep-vu',
      emptyList: [] as unknown[],
      flag: false,
      zero: 0,
      entity: { parentId: null, checkstate: 0, active: false, items: [] },
    };
    expect(sanitizeBasePayload({ ...payload })).toEqual(payload);
  });
});
