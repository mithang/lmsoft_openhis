import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sanitizeBasePayload } from '@/lib/base-actions';

/**
 * dot-2398 (verify388 mục 5): panel Ủy quyền cơ sở luôn rỗng giả.
 * Spec gốc Areas: Organizes.cshtml treeview param {appid: keyValue} ->
 * OrganizeController.GetAuthOrganizeList(string appid) trả mọi tổ chức
 * zt=1 + checkstate theo GetAuthedOrgListByAppId(appid); submit
 * Application/UpdateAuthOrganizeList(keyValue, orgList). HOSP.API
 * Organize_GetAuthOrganizeList đọc P(r,"appid","appId"): có appid đi
 * nhánh Areas, thiếu appid rơi nhánh non-Areas (top org + module auth)
 * trả [] trên demo. Nhưng BASE_FORBIDDEN_FIELDS chứa 'appid' nên BFF
 * strip mất param nghiệp vụ duy nhất của action này.
 * Fix hẹp: chỉ action đó được giữ appid/appId ở cấp cao nhất; appid ở
 * action khác + lồng trong entity/mảng và mọi field cấm còn lại vẫn bị
 * bỏ (appid là identity envelope ở nơi khác, BFF tự truyền).
 */
describe('dot2398 appid chỉ cho Organize_GetAuthOrganizeList', () => {
  it('giữ appid cấp cao nhất cho đúng action cần (cả biến thể appId API nhận)', () => {
    expect(
      sanitizeBasePayload({ appid: '1' }, 'Organize_GetAuthOrganizeList'),
    ).toEqual({ appid: '1' });
    expect(
      sanitizeBasePayload({ appId: '1' }, 'Organize_GetAuthOrganizeList'),
    ).toEqual({ appId: '1' });
  });

  it('cùng action vẫn bỏ field cấm khác và appid lồng entity/mảng', () => {
    const out = sanitizeBasePayload(
      {
        appid: '1',
        token: 'x',
        OrganizeId: 'org-khac',
        userCode: 'hacker',
        entity: { appid: '2', name: 'Cơ sở' },
        items: [{ AppId: '3', px: 1 }],
      },
      'Organize_GetAuthOrganizeList',
    );
    expect(out).toEqual({
      appid: '1',
      entity: { name: 'Cơ sở' },
      items: [{ px: 1 }],
    });
  });

  it('action khác / không khai action: appid vẫn bị strip như cũ', () => {
    expect(
      sanitizeBasePayload({ appid: '1', keyword: 'a' }, 'Organize_GetGridJson'),
    ).toEqual({ keyword: 'a' });
    expect(
      sanitizeBasePayload(
        { appId: '1', keyValue: '1', orgList: ['org-1'] },
        'Application_UpdateAuthOrganizeList',
      ),
    ).toEqual({ keyValue: '1', orgList: ['org-1'] });
    expect(sanitizeBasePayload({ appid: '1' })).toEqual({});
  });

  it('BFF dispatch truyền action vào sanitize (không thì fix không có hiệu lực live)', () => {
    const bff = readFileSync(
      new URL('../../src/lib/base-bff.ts', import.meta.url),
      'utf8',
    );
    expect(bff).toContain('sanitizeBasePayload(rawInput, action)');
  });
});
