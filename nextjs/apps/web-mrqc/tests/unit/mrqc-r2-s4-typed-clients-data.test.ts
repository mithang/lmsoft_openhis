import { describe, expect, it } from 'vitest';
import {
  APPLY_STATUS_ENUM,
  APPLY_TYPE_ENUM,
  ClientsDataEnumsSchema,
  applyStatusLabel,
  applyTypeLabel,
  clientsDataEnums,
} from '@/lib/clients-data';
import { AppTokenSchema } from '@/lib/manage-api';
import { GetTokenDataSchema } from '@/lib/mrqc-api';
import { TokenSchema } from '@/lib/user-token';
import { UserIdentitySchema } from '@/lib/baseapi';

/**
 * mrqc vòng 2 S4 (typed/API client + envelope, ClientsData enum PARTIAL).
 * Đối chiếu gốc:
 * - ClientsDataController.GetAsyncClientsDataJson trả
 *   {itemDetails, enums:[ApplyTypeEnum, ApplyStatusEnum]} với
 *   Items {Name, Value=int, Desc=[Description]}; EnumDB.cs:
 *   ApplyTypeEnum xjbl=0 "Hồ sơ mới", xgbl=1 "Sửa hồ sơ";
 *   ApplyStatusEnum wpz=0 "Chưa phê duyệt", ysp=1 "Đã phê duyệt",
 *   th=2 "Trả lại". Next.js trước đây chỉ viết cứng nhãn 0/1 ở
 *   DonXinClient, thiếu th=2 và không có nguồn enum typed trong lib
 *   (kiểm kê vòng 1 mục 38 PARTIAL; itemDetails cần SysItemExtendVO
 *   từ DB nên vẫn PARTIAL, không bịa trong lát này).
 * - Token envelope: AuthCenter GetAppToken/GetUserToken +
 *   MRQC.API Auth/GetToken chỉ trả token thật không trắng khi
 *   SUCCESS; schema z.string().min(1) cũ cho token toàn khoảng
 *   trắng qua thành Bearer trắng/cache token giả.
 * - BaseAPI Login/GetUserInfo trả BusResult<UserIdentity> (object);
 *   z.unknown() cũ + kiểm non-null cho SUCCESS+false/0/''/[] thành
 *   "có danh tính" giả.
 */

describe('mrqc r2 s4 — ClientsData enum typed (lib)', () => {
  it('ApplyTypeEnum khớp EnumDB.cs gốc', () => {
    expect(APPLY_TYPE_ENUM).toEqual([
      { Name: 'xjbl', Value: 0, Desc: 'Hồ sơ mới' },
      { Name: 'xgbl', Value: 1, Desc: 'Sửa hồ sơ' },
    ]);
  });

  it('ApplyStatusEnum đủ 3 giá trị gồm th=2 Trả lại', () => {
    expect(APPLY_STATUS_ENUM).toEqual([
      { Name: 'wpz', Value: 0, Desc: 'Chưa phê duyệt' },
      { Name: 'ysp', Value: 1, Desc: 'Đã phê duyệt' },
      { Name: 'th', Value: 2, Desc: 'Trả lại' },
    ]);
  });

  it('clientsDataEnums đúng shape enums của GetAsyncClientsDataJson gốc', () => {
    expect(clientsDataEnums()).toEqual([
      { Type: 'ApplyTypeEnum', Items: APPLY_TYPE_ENUM },
      { Type: 'ApplyStatusEnum', Items: APPLY_STATUS_ENUM },
    ]);
    expect(ClientsDataEnumsSchema.safeParse(clientsDataEnums()).success).toBe(true);
  });

  it('schema enum fail-closed: Type lạ / Value lẻ-chuỗi / Name-Desc trắng / Items rỗng', () => {
    const bad: unknown[] = [
      [{ Type: 'NoticeStuEnum', Items: APPLY_TYPE_ENUM }],
      [{ Type: 'ApplyTypeEnum', Items: [{ Name: 'xjbl', Value: 0.5, Desc: 'Hồ sơ mới' }] }],
      [{ Type: 'ApplyTypeEnum', Items: [{ Name: 'xjbl', Value: '0', Desc: 'Hồ sơ mới' }] }],
      [{ Type: 'ApplyTypeEnum', Items: [{ Name: '  ', Value: 0, Desc: 'Hồ sơ mới' }] }],
      [{ Type: 'ApplyTypeEnum', Items: [{ Name: 'xjbl', Value: 0, Desc: '' }] }],
      [{ Type: 'ApplyTypeEnum', Items: [] }],
      'ApplyTypeEnum',
      null,
    ];
    for (const v of bad) expect(ClientsDataEnumsSchema.safeParse(v).success).toBe(false);
  });

  it('nhãn theo giá trị: đúng enum có nhãn, lạ/vắng trả null (không gán giả)', () => {
    expect(applyTypeLabel(0)).toBe('Hồ sơ mới');
    expect(applyTypeLabel(1)).toBe('Sửa hồ sơ');
    expect(applyStatusLabel(0)).toBe('Chưa phê duyệt');
    expect(applyStatusLabel(1)).toBe('Đã phê duyệt');
    expect(applyStatusLabel(2)).toBe('Trả lại');
    for (const v of [3, -1, 0.5, '1', null, undefined, true]) {
      expect(applyStatusLabel(v)).toBeNull();
      expect(applyTypeLabel(v)).toBeNull();
    }
  });
});

describe('mrqc r2 s4 — token envelope fail-closed', () => {
  it('token thật qua, token trắng/thiếu/sai kiểu bị chặn ở cả 3 client', () => {
    expect(AppTokenSchema.safeParse({ Token: 'jwt-that' }).success).toBe(true);
    expect(TokenSchema.safeParse({ Token: 'jwt-that' }).success).toBe(true);
    expect(GetTokenDataSchema.safeParse({ token: 'guid-that' }).success).toBe(true);
    for (const v of [{ Token: '   ' }, { Token: '' }, {}, { Token: 123 }, null]) {
      expect(AppTokenSchema.safeParse(v).success).toBe(false);
      expect(TokenSchema.safeParse(v).success).toBe(false);
    }
    for (const v of [{ token: '   ' }, { token: '' }, {}, { token: 123 }, null]) {
      expect(GetTokenDataSchema.safeParse(v).success).toBe(false);
    }
  });
});

describe('mrqc r2 s4 — GetUserInfo typed object', () => {
  it('object danh tính qua; false/0/chuỗi/mảng/null bị chặn', () => {
    expect(UserIdentitySchema.safeParse({ userCode: '000000' }).success).toBe(true);
    for (const v of [false, true, 0, 1, '', 'x', [], null, undefined]) {
      expect(UserIdentitySchema.safeParse(v).success).toBe(false);
    }
  });
});
