import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createSession,
  destroySession,
  getSession,
  updateSessionOperator,
} from '@/lib/session';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Vòng 31 S1 (session/token): biên snapshot phiên vòng 23 chỉ
 * loại khóa chứa mảnh SECRET_KEY_PARTS (password/token/apiKey...)
 * trong khi luật nhận diện credential dùng chung ở strip-payload
 * đã mở rộng qua các vòng S4: tên credential ngắn theo segment
 * (otp/pin/csrf/salt/nonce, mrqc r23 s4), mật khẩu tiếng Việt
 * matKhau, pass ngắn theo segment (userPass, mrqc r30 s4),
 * derivedKey/authCode (mrqc r30 s4) đều là credential ở mọi
 * đường strip/guard khác. OperatorModelSchema passthrough nên
 * backend SwithOrg trả kèm các trường này vẫn đi qua
 * updateSessionOperator/createSession vào snapshot, nằm trong
 * store suốt đời phiên và getSession trả ra mọi caller — đúng
 * lỗ vòng 23 đã đóng cho accessToken nhưng còn sót họ tên này.
 *
 * Nay biên snapshot xét khóa bằng đúng luật credential dùng
 * chung đó: trường trên bị loại ở mọi cấp lồng, còn trường
 * lành tính chứa mảnh giống credential (shipping/passport) và
 * metadata hậu tố lành tính (pinLength/otpCount/passRate) giữ
 * nguyên như hợp đồng strip-payload.
 */
const SECRET_VALUE = 'gia-tri-credential-khong-duoc-luu-r31';

const CREDENTIAL_KEYS = [
  'otp',
  'userPin',
  'matKhau',
  'userPass',
  'derivedKey',
  'authCode',
  'salt',
  'nonce',
  'csrf',
] as const;

function operatorWithCredentialNames(): OperatorModel {
  return {
    userId: 'user-r31',
    userCode: 'acc-r31',
    userName: 'Người dùng vòng 31',
    topOrganizeId: 'org-r31',
    organizeId: 'org-r31',
    departmentName: 'Khoa kiểm soát chất lượng',
    needChooseOrgFlag: false,
    roleIdList: ['role-1'],
    isRoot: false,
    otp: SECRET_VALUE,
    userPin: SECRET_VALUE,
    matKhau: SECRET_VALUE,
    userPass: SECRET_VALUE,
    derivedKey: SECRET_VALUE,
    authCode: SECRET_VALUE,
    salt: SECRET_VALUE,
    nonce: SECRET_VALUE,
    csrf: SECRET_VALUE,
    // Credential lồng trong object/mảng passthrough.
    profile: { displayName: 'Hồ sơ', otp: SECRET_VALUE },
    devices: [{ name: 'máy 1', userPass: SECRET_VALUE }],
    // Trường lành tính phải giữ nguyên.
    shippingAddress: 'Địa chỉ giao nhận hồ sơ',
    passportNo: 'C1234567',
    pinLength: 6,
    otpCount: 3,
    passRate: 0.95,
  } as unknown as OperatorModel;
}

function expectNoCredentialNames(operator: OperatorModel | null): void {
  expect(operator).not.toBeNull();
  const record = operator as unknown as Record<string, unknown>;
  for (const key of CREDENTIAL_KEYS) {
    expect(record[key], key).toBeUndefined();
  }
  expect(JSON.stringify(operator)).not.toContain(SECRET_VALUE);
  expect(
    (record.profile as Record<string, unknown>).displayName,
  ).toBe('Hồ sơ');
  expect(
    (record.devices as Array<Record<string, unknown>>)[0].name,
  ).toBe('máy 1');
  // Danh tính/quyền/trường lành tính giữ nguyên.
  expect(operator?.userId).toBe('user-r31');
  expect(operator?.userCode).toBe('acc-r31');
  expect(operator?.departmentName).toBe('Khoa kiểm soát chất lượng');
  expect(operator?.roleIdList).toEqual(['role-1']);
  expect(operator?.isRoot).toBe(false);
  expect(record.shippingAddress).toBe('Địa chỉ giao nhận hồ sơ');
  expect(record.passportNo).toBe('C1234567');
  expect(record.pinLength).toBe(6);
  expect(record.otpCount).toBe(3);
  expect(record.passRate).toBe(0.95);
}

describe('mrqc-r31-s1 snapshot phiên loại tên credential theo luật dùng chung', () => {
  beforeEach(() => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', 'test');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('createSession: otp/pin/matKhau/userPass... không vào store', () => {
    const { id } = createSession(operatorWithCredentialNames());
    try {
      expectNoCredentialNames(getSession(id));
    } finally {
      destroySession(id);
    }
  });

  it('updateSessionOperator (chuyển cơ sở): operator mới mang credential vẫn bị loại tại biên', () => {
    const { id } = createSession({
      userId: 'user-r31',
      userCode: 'acc-r31',
      userName: 'Người dùng vòng 31',
      topOrganizeId: 'org-cu',
      organizeId: 'org-cu',
    } as OperatorModel);
    try {
      expect(updateSessionOperator(id, operatorWithCredentialNames())).toBe(
        true,
      );
      const after = getSession(id);
      expectNoCredentialNames(after);
      expect(after?.organizeId).toBe('org-r31');
    } finally {
      destroySession(id);
    }
  });
});
