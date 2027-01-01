import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createSession,
  destroySession,
  getSession,
  updateSessionOperator,
} from '@/lib/session';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Vòng 23 S1 (session/auth/token): biên snapshot phiên chưa tự
 * loại trường bí mật. Ý định "không giữ token trong store phiên"
 * trước đây chỉ được thực thi thủ công ở từng caller: sso-adopt
 * không map token/access_token, switchOrgOperator xóa tay đúng
 * 4 dạng token/access_token/Token/AccessToken — nhưng
 * OperatorModelSchema là passthrough nên dạng camelCase
 * accessToken (đúng quy ước đặt tên của schema) cùng
 * userPassword/userSecretkey/apiKey... backend SwithOrg trả kèm
 * vẫn đi thẳng qua updateSessionOperator vào snapshot, nằm
 * trong store suốt đời phiên và getSession trả ra mọi caller.
 * createSession cũng vậy với bất kỳ operator nào caller đưa vào.
 *
 * Nay chốt nằm tại biên snapshot dùng chung (mint/cập nhật/đọc):
 * khóa chứa mảnh bí mật theo SECRET_KEY_PARTS dùng chung với
 * strip-payload bị loại ở mọi cấp lồng, trường nghiệp vụ thật
 * (kể cả passthrough departmentName/needChooseOrgFlag) giữ
 * nguyên, danh tính/quyền không đổi.
 */
const SECRET_VALUE = 'gia-tri-bi-mat-khong-duoc-luu';

function operatorWithSecrets(): OperatorModel {
  return {
    userId: 'user-r23',
    userCode: 'acc-r23',
    userName: 'Người dùng vòng 23',
    topOrganizeId: 'org-r23',
    organizeId: 'org-r23',
    departmentName: 'Khoa kiểm soát chất lượng',
    needChooseOrgFlag: false,
    roleIdList: ['role-1'],
    isRoot: false,
    // Dạng switchOrgOperator đã xóa tay + dạng nó sót.
    token: SECRET_VALUE,
    access_token: SECRET_VALUE,
    Token: SECRET_VALUE,
    AccessToken: SECRET_VALUE,
    accessToken: SECRET_VALUE,
    refreshToken: SECRET_VALUE,
    userPassword: SECRET_VALUE,
    userSecretkey: SECRET_VALUE,
    apiKey: SECRET_VALUE,
    authorization: SECRET_VALUE,
    sessionId: SECRET_VALUE,
    // Bí mật lồng trong object/mảng passthrough.
    profile: { displayName: 'Hồ sơ', password: SECRET_VALUE },
    devices: [{ name: 'máy 1', cookie: SECRET_VALUE }],
  } as unknown as OperatorModel;
}

function expectNoSecrets(operator: OperatorModel | null): void {
  expect(operator).not.toBeNull();
  const record = operator as unknown as Record<string, unknown>;
  for (const key of [
    'token',
    'access_token',
    'Token',
    'AccessToken',
    'accessToken',
    'refreshToken',
    'userPassword',
    'userSecretkey',
    'apiKey',
    'authorization',
    'sessionId',
  ]) {
    expect(record[key], key).toBeUndefined();
  }
  expect(JSON.stringify(operator)).not.toContain(SECRET_VALUE);
  // Trường nghiệp vụ thật + passthrough giữ nguyên.
  expect(operator?.userId).toBe('user-r23');
  expect(operator?.userCode).toBe('acc-r23');
  expect(operator?.departmentName).toBe('Khoa kiểm soát chất lượng');
  expect(
    (operator as unknown as Record<string, unknown>).needChooseOrgFlag,
  ).toBe(false);
  expect(operator?.roleIdList).toEqual(['role-1']);
  expect(
    (record.profile as Record<string, unknown>).displayName,
  ).toBe('Hồ sơ');
  expect(
    (record.devices as Array<Record<string, unknown>>)[0].name,
  ).toBe('máy 1');
}

describe('mrqc-r23-s1 snapshot phiên không giữ trường bí mật', () => {
  beforeEach(() => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', 'test');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('createSession: accessToken/mật khẩu/bí mật lồng không vào store', () => {
    const { id } = createSession(operatorWithSecrets());
    try {
      expectNoSecrets(getSession(id));
    } finally {
      destroySession(id);
    }
  });

  it('updateSessionOperator (chuyển cơ sở): operator mới mang bí mật vẫn bị loại tại biên', () => {
    const { id } = createSession({
      userId: 'user-r23',
      userCode: 'acc-r23',
      userName: 'Người dùng vòng 23',
      topOrganizeId: 'org-cu',
      organizeId: 'org-cu',
    } as OperatorModel);
    try {
      expect(updateSessionOperator(id, operatorWithSecrets())).toBe(true);
      const after = getSession(id);
      expectNoSecrets(after);
      expect(after?.organizeId).toBe('org-r23');
    } finally {
      destroySession(id);
    }
  });

  it('operator sạch giữ nguyên hành vi: mint/đọc/cập nhật như cũ', () => {
    const clean = {
      userId: 'user-r23-sach',
      userCode: 'acc-r23-sach',
      userName: 'Người dùng sạch',
      topOrganizeId: 'org-r23',
      organizeId: 'org-r23',
      departmentName: 'Khoa kiểm soát chất lượng',
      roleIdList: ['role-1', 'role-2'],
      isRoot: true,
    } as unknown as OperatorModel;
    const { id } = createSession(clean);
    try {
      const read = getSession(id);
      expect(read?.userCode).toBe('acc-r23-sach');
      expect(read?.departmentName).toBe('Khoa kiểm soát chất lượng');
      expect(read?.roleIdList).toEqual(['role-1', 'role-2']);
      expect(read?.isRoot).toBe(true);
    } finally {
      destroySession(id);
    }
  });
});
