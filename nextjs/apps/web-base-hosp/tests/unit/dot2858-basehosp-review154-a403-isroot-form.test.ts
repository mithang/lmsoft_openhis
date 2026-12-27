import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  resolveAdminAuthorityWith,
  resolveRootAuthorityWith,
} from '../../src/lib/authority';
import {
  authorizeModuleButtonWrite,
  FAKE_ROOT_BUTTON_CODE,
  FAKE_ROOT_BUTTON_ID,
  FAKE_ROOT_FORM_ACTIONS,
  FAKE_ROOT_MODULE_ID,
  FAKE_ROOT_SEED_USER_ID,
  fakeRootWriteScopeDecision,
} from '../../src/lib/module-button-isroot-fake';

/**
 * dot-2858 review154 slice3 (A403 ModuleButton/Form): A111/A113
 * đã promote live r153 (panel ủy quyền test2 đảo ngược), còn
 * A403 Form chưa exercised vì fake ZZFAKE_ROOT bị cấm hẳn
 * Submit/Delete (dot-2778) và UI không hiện Sửa cho fake —
 * không có đường live-check ghi đảo ngược nào ngoài root thật
 * (không tồn tại ở demo). Senior approve least-privilege như
 * dot-2850: fake chỉ SỬA đúng nút test2 (keyValue nguyên văn,
 * entity.ModuleId='2', Code='test2', zt bật — ghim danh tính/
 * hiệu lực để không đổi mã, chuyển menu hay tắt nút grant),
 * không tạo mới, không xóa, không sửa nút khác, trường lạ/
 * alias hoa-thường fail-closed. Enforce 3 lớp scope decision +
 * authority + BFF 403/audit; UI chỉ hiện Sửa trên dòng test2.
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

function editPayload(entityOverrides: Record<string, unknown> = {}) {
  return {
    action: 'ModuleButton_SubmitForm',
    keyValue: FAKE_ROOT_BUTTON_ID,
    entity: {
      ModuleId: FAKE_ROOT_MODULE_ID,
      Name: 'ZZFAKE test2 form',
      Code: FAKE_ROOT_BUTTON_CODE,
      UrlAddress: '',
      zt: 'true',
      Description: 'ZZFAKE A403',
      px: 1,
      ...entityOverrides,
    },
  };
}

describe('dot2858 A403 IsRoot fake form scope r154', () => {
  it('fake sửa đúng form test2 (ghim ModuleId/Code/zt) qua scope + gate + authority', async () => {
    expect(FAKE_ROOT_FORM_ACTIONS).toEqual(['ModuleButton_SubmitForm']);
    expect(FAKE_ROOT_BUTTON_CODE).toBe('test2');
    const payload = editPayload();
    expect(
      fakeRootWriteScopeDecision({
        action: 'ModuleButton_SubmitForm',
        operator: FAKE,
        env: DEMO,
        payload,
      }),
    ).toEqual({ scoped: true, allowed: true });
    expect(
      authorizeModuleButtonWrite({
        action: 'ModuleButton_SubmitForm',
        isRealRoot: false,
        operator: FAKE,
        env: DEMO,
        payload,
      }),
    ).toMatchObject({ allowed: true, status: 200, code: 'FAKE_ROOT_DEMO' });
    await expect(
      resolveRootAuthorityWith(FAKE, nonAdminFetcher, {
        action: 'ModuleButton_SubmitForm',
        env: DEMO,
        payload,
      }),
    ).resolves.toBe(true);
    // Khôi phục tên gốc test2 cũng trong phạm vi (đảo ngược).
    expect(
      fakeRootWriteScopeDecision({
        action: 'ModuleButton_SubmitForm',
        operator: FAKE,
        env: DEMO,
        payload: editPayload({ Name: 'test2', Description: '' }),
      }).allowed,
    ).toBe(true);
  });

  it('tạo mới/sửa nút khác/đổi danh tính/tắt zt/trường lạ đều 403 phạm vi', async () => {
    const denied: unknown[] = [
      // Tạo mới: không keyValue.
      { action: 'ModuleButton_SubmitForm', entity: editPayload().entity },
      { ...editPayload(), keyValue: OTHER_BUTTON },
      { ...editPayload(), keyValue: ` ${FAKE_ROOT_BUTTON_ID} ` },
      { ...editPayload(), keyValue: FAKE_ROOT_BUTTON_ID.toUpperCase() },
      // Alias id thay keyValue / kèm id lạ.
      { action: 'ModuleButton_SubmitForm', id: FAKE_ROOT_BUTTON_ID, entity: editPayload().entity },
      { ...editPayload(), id: OTHER_BUTTON },
      editPayload({ ModuleId: '3' }),
      editPayload({ ModuleId: 2 }),
      editPayload({ Code: 'ZZFAKE_NEW' }),
      editPayload({ Code: 'TEST2' }),
      editPayload({ zt: 'false' }),
      editPayload({ zt: '0' }),
      editPayload({ zt: false }),
      editPayload({ Name: '   ' }),
      editPayload({ Name: 42 }),
      editPayload({ px: -1 }),
      editPayload({ px: 1.5 }),
      editPayload({ IsOpenToOrg: '1' }),
      editPayload({ Id: OTHER_BUTTON }),
      editPayload({ CreatorCode: 'ZZFAKE_ROOT' }),
      // Alias hoa/thường của trường ghim.
      {
        action: 'ModuleButton_SubmitForm',
        keyValue: FAKE_ROOT_BUTTON_ID,
        entity: { moduleid: '2', name: 'x', code: 'test2', zt: 'true' },
      },
      { action: 'ModuleButton_SubmitForm', keyValue: FAKE_ROOT_BUTTON_ID },
      { action: 'ModuleButton_SubmitForm', keyValue: FAKE_ROOT_BUTTON_ID, entity: null },
      null,
      undefined,
      {},
    ];
    for (const payload of denied) {
      expect(
        fakeRootWriteScopeDecision({
          action: 'ModuleButton_SubmitForm',
          operator: FAKE,
          env: DEMO,
          payload,
        }),
      ).toEqual({ scoped: true, allowed: false });
      expect(
        authorizeModuleButtonWrite({
          action: 'ModuleButton_SubmitForm',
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
      await expect(
        resolveRootAuthorityWith(FAKE, nonAdminFetcher, {
          action: 'ModuleButton_SubmitForm',
          env: DEMO,
          payload,
        }),
      ).resolves.toBe(false);
    }
  });

  it('fake không xóa được test2 hay nút nào (DeleteForm ngoài grant)', async () => {
    for (const keyValue of [FAKE_ROOT_BUTTON_ID, OTHER_BUTTON]) {
      const payload = { action: 'ModuleButton_DeleteForm', keyValue };
      expect(
        fakeRootWriteScopeDecision({
          action: 'ModuleButton_DeleteForm',
          operator: FAKE,
          env: DEMO,
          payload,
        }),
      ).toEqual({ scoped: true, allowed: false });
      expect(
        authorizeModuleButtonWrite({
          action: 'ModuleButton_DeleteForm',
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
      await expect(
        resolveRootAuthorityWith(FAKE, nonAdminFetcher, {
          action: 'ModuleButton_DeleteForm',
          env: DEMO,
          payload,
        }),
      ).resolves.toBe(false);
    }
  });

  it('root thật tạo/sửa/xóa mọi nút không đổi; env tắt/user thật không đổi', async () => {
    for (const action of ['ModuleButton_SubmitForm', 'ModuleButton_DeleteForm']) {
      expect(
        authorizeModuleButtonWrite({
          action,
          isRealRoot: true,
          operator: { userCode: 'root-real' },
          env: {},
          payload: { keyValue: OTHER_BUTTON },
        }),
      ).toMatchObject({ allowed: true, code: 'REAL_ROOT' });
      expect(
        fakeRootWriteScopeDecision({
          action,
          operator: { userId: 'x', userCode: '000000', userName: 'Quan tri' },
          env: DEMO,
          payload: editPayload(),
        }),
      ).toEqual({ scoped: false, allowed: true });
      expect(
        fakeRootWriteScopeDecision({
          action,
          operator: FAKE,
          env: {},
          payload: editPayload(),
        }),
      ).toEqual({ scoped: false, allowed: true });
    }
    // Env tắt: fake sửa test2 vẫn bị gate root chặn như non-root.
    expect(
      authorizeModuleButtonWrite({
        action: 'ModuleButton_SubmitForm',
        isRealRoot: false,
        operator: FAKE,
        env: {},
        payload: editPayload(),
      }),
    ).toMatchObject({ allowed: false, code: 'FORBIDDEN_ROOT_ONLY' });
    await expect(
      resolveAdminAuthorityWith(FAKE, nonAdminFetcher),
    ).resolves.toBe(false);
  });

  it('wiring BFF/UI: audit fake form, UI chỉ Sửa dòng test2, không Tạo/Xóa cho fake', () => {
    const bff = read('src/lib/base-bff.ts');
    expect(bff).toContain('dot-2858');
    expect(bff).toContain('FAKE_ROOT_FORM_ACTIONS');
    const authority = read('src/lib/authority.ts');
    expect(authority).toContain('FAKE_ROOT_FORM_ACTIONS');
    const client = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
    expect(client).toContain('FAKE_ROOT_BUTTON_ID');
    expect(client).toContain('dot-2858');
    // Nút Tạo mới vẫn chỉ root thật.
    expect(client).toMatch(/\{isRoot && \(\s*<button[^>]*id="module-button-create-btn"/s);
  });
});
