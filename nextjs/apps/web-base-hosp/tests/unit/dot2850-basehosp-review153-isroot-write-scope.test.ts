import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  resolveAdminAuthorityWith,
  resolveRootAuthorityWith,
} from '../../src/lib/authority';
import {
  authorizeModuleButtonWrite,
  FAKE_ROOT_AUTH_ACTIONS,
  FAKE_ROOT_BUTTON_ID,
  FAKE_ROOT_SEED_USER_ID,
  fakeRootWriteScopeDecision,
} from '../../src/lib/module-button-isroot-fake';

/**
 * dot-2850 review153 slice1 (A111/A113 panel lưu đảo ngược):
 * audit đường lưu panel Organizes sau khi lưới module2 đã nạp
 * được (dot-2843). Bất đối xứng thật tại base 65810994a: đọc
 * của seeded-fake ZZFAKE_ROOT đã khóa đúng nút test2
 * (dot-2837 fakeRootReadScopeDecision) nhưng ghi fake qua
 * resolveRootAuthority/authorizeModuleButtonWrite chỉ xét
 * action — fake gọi thẳng BFF Update/AuthAll/CancelAll với
 * keyValue của BẤT KỲ nút thật nào cũng qua gate root, xóa/
 * thay ủy quyền cơ sở của nút thật, vượt phạm vi ZZFAKE đảo
 * ngược mà web-check được phép (POST chỉ ZZFAKE, toggle/
 * AuthAll/CancelAll trên test2 rồi khôi phục). Nay phạm vi
 * ghi fake = đúng keyValue test2 (khớp seed grant149) ở cả
 * scope decision, authority và dispatch BFF (403
 * FORBIDDEN_FAKE_ROOT_SCOPE + audit denied_403 trước
 * validator/upstream); root thật không đổi, env tắt/user
 * thật không đổi. RoleAuthorize: ghi qua Role_SubmitForm/
 * Role_DeleteForm/Role_SubmitRoleUser vẫn admin-only, fake
 * không thành admin/root toàn cục.
 */
const DEMO = { HIS_DEMO_FAKE_ISROOT: '1' };
const FAKE = {
  userId: FAKE_ROOT_SEED_USER_ID,
  userCode: 'ZZFAKE_ROOT',
  userName: 'ZZFAKE Quan tri goc demo (IsRoot=1)',
  isRoot: false,
};
const OTHER_BUTTON = '385fd611-5d94-474f-816d-fde9e8c3cbcb';
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const nonAdminFetcher = vi.fn(async (op: { userId?: string | null }) => ({
  userId: op.userId ?? '',
  isRoot: false,
  isAdministrator: false,
  isHospAdministrator: false,
}));

function payloadFor(action: string, keyValue: string) {
  return action.endsWith('UpdateAuthOrganizeList')
    ? { keyValue, orgList: ['org-demo'] }
    : { keyValue };
}

describe('dot2850 IsRoot fake write scope r153', () => {
  it('fake ghi đúng nút test2 qua cả 3 action panel (toggle/AuthAll/CancelAll đảo ngược)', () => {
    for (const action of FAKE_ROOT_AUTH_ACTIONS) {
      const payload = payloadFor(action, FAKE_ROOT_BUTTON_ID);
      expect(
        fakeRootWriteScopeDecision({ action, operator: FAKE, env: DEMO, payload }),
      ).toEqual({ scoped: true, allowed: true });
      expect(
        authorizeModuleButtonWrite({
          action,
          isRealRoot: false,
          operator: FAKE,
          env: DEMO,
          payload,
        }),
      ).toMatchObject({ allowed: true, status: 200, code: 'FAKE_ROOT_DEMO' });
    }
    // [] tường minh trên test2 = xóa hết ủy quyền test2 như gốc.
    expect(
      authorizeModuleButtonWrite({
        action: 'ModuleButton_UpdateAuthOrganizeList',
        isRealRoot: false,
        operator: FAKE,
        env: DEMO,
        payload: { keyValue: FAKE_ROOT_BUTTON_ID, orgList: [] },
      }).allowed,
    ).toBe(true);
  });

  it('fake ghi nút khác/alias/đệm trắng/thiếu keyValue đều bị chặn phạm vi, không qua gate root', async () => {
    for (const action of FAKE_ROOT_AUTH_ACTIONS) {
      for (const payload of [
        payloadFor(action, OTHER_BUTTON),
        { id: FAKE_ROOT_BUTTON_ID },
        { keyValue: ` ${FAKE_ROOT_BUTTON_ID} ` },
        { keyValue: FAKE_ROOT_BUTTON_ID.toUpperCase() },
        {},
        null,
        undefined,
      ]) {
        expect(
          fakeRootWriteScopeDecision({ action, operator: FAKE, env: DEMO, payload }),
        ).toEqual({ scoped: true, allowed: false });
        expect(
          authorizeModuleButtonWrite({
            action,
            isRealRoot: false,
            operator: FAKE,
            env: DEMO,
            payload,
          }),
        ).toMatchObject({
          allowed: false,
          status: 403,
          code: 'FORBIDDEN_FAKE_ROOT_SCOPE',
        });
      }
      // Authority (đường BFF thật) cũng không công nhận root
      // cho nút khác, kể cả không truyền payload.
      await expect(
        resolveRootAuthorityWith(FAKE, nonAdminFetcher, {
          action,
          env: DEMO,
          payload: payloadFor(action, OTHER_BUTTON),
        }),
      ).resolves.toBe(false);
      await expect(
        resolveRootAuthorityWith(FAKE, nonAdminFetcher, { action, env: DEMO }),
      ).resolves.toBe(false);
      await expect(
        resolveRootAuthorityWith(FAKE, nonAdminFetcher, {
          action,
          env: DEMO,
          payload: payloadFor(action, FAKE_ROOT_BUTTON_ID),
        }),
      ).resolves.toBe(true);
    }
  });

  it('root thật ghi mọi nút không đổi; user thật/env tắt không bị scope fake đổi hành vi', () => {
    for (const action of FAKE_ROOT_AUTH_ACTIONS) {
      expect(
        authorizeModuleButtonWrite({
          action,
          isRealRoot: true,
          operator: { userCode: 'root-real' },
          env: {},
          payload: payloadFor(action, OTHER_BUTTON),
        }),
      ).toMatchObject({ allowed: true, code: 'REAL_ROOT' });
    }
    for (const input of [
      {
        action: 'ModuleButton_AuthCancelAllOrganize',
        operator: { userId: 'x', userCode: '000000', userName: 'Quan tri' },
        env: DEMO,
        payload: { keyValue: OTHER_BUTTON },
      },
      {
        action: 'ModuleButton_AuthCancelAllOrganize',
        operator: FAKE,
        env: {},
        payload: { keyValue: OTHER_BUTTON },
      },
      {
        // dot-2858: SubmitForm nay scoped (chỉ sửa test2 ghim);
        // payload thiếu entity bị chặn phạm vi, xét ở dot2858.
        action: 'Role_SubmitForm',
        operator: FAKE,
        env: DEMO,
        payload: { keyValue: FAKE_ROOT_BUTTON_ID },
      },
    ]) {
      expect(fakeRootWriteScopeDecision(input)).toEqual({
        scoped: false,
        allowed: true,
      });
    }
  });

  it('RoleAuthorize: fake không thành admin/root, ghi vai trò vẫn admin-only', async () => {
    await expect(
      resolveAdminAuthorityWith(FAKE, nonAdminFetcher),
    ).resolves.toBe(false);
    for (const action of [
      'Role_SubmitForm',
      'Role_DeleteForm',
      'Role_SubmitRoleUser',
      'RoleAuthorize_GetPermissionTree',
    ]) {
      expect(
        authorizeModuleButtonWrite({
          action,
          isRealRoot: false,
          operator: FAKE,
          env: DEMO,
          payload: { keyValue: FAKE_ROOT_BUTTON_ID },
        }).allowed,
      ).toBe(false);
      await expect(
        resolveRootAuthorityWith(FAKE, nonAdminFetcher, {
          action,
          env: DEMO,
          payload: { keyValue: FAKE_ROOT_BUTTON_ID },
        }),
      ).resolves.toBe(false);
    }
    const authority = read('src/lib/authority.ts');
    for (const action of [
      'Role_SubmitForm',
      'Role_DeleteForm',
      'Role_SubmitRoleUser',
    ]) {
      expect(authority).toContain(`'${action}'`);
    }
  });

  it('BFF dispatch wiring: scope ghi fake 403 + audit trước upstream, authority nhận payload', () => {
    const bff = read('src/lib/base-bff.ts');
    expect(bff).toContain('fakeRootWriteScopeDecision');
    expect(bff).toContain('dot-2850');
    expect(bff).toContain(
      'resolveRootAuthority(operator, { action, payload: rawInput })',
    );
    const authority = read('src/lib/authority.ts');
    expect(authority).toContain('fakeRootWriteScopeDecision');
  });
});
