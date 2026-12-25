import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2613 review105 slice2 (X-22/X-23): Duty_SubmitForm đã có
 * validator dot-2446 ép Tên/Mã bắt buộc khi tạo, px/zt đúng dạng
 * và entity.Id khớp khóa sửa, nhưng chưa cắt audit/identity/
 * entity/top-level thừa, chưa gộp alias khác hoa/thường (Name/
 * name lệch nhau Ent lấy khóa cuối lặng lẽ), khóa rỗng cạnh khóa
 * thật bị bỏ lặng, entity.Id khi tạo mới (client tự chọn khóa
 * chính) lọt, sửa chỉ audit/field lạ thành ghi chạm audit giả.
 * Đối chiếu gốc: Form Duty chỉ Tên Name/Mã Code/Mô tả
 * Description/Thứ tự px/Hiệu lực zt, sửa kèm keyValue; HOSP.API
 * Key(keyValue,id) + Ent<SysDutyEntity> overlay + ApplyFlag zt +
 * ForceIdentity. SysDutyEntity 10 prop Id/Name/Code/Description/
 * px/CreateTime/CreatorCode/LastModifyTime/LastModifierCode/zt
 * — audit do backend đóng. UI Next BaseCrudClient gửi
 * {entity:{Name,Code,Description?,px?,zt}} khi tạo, thêm
 * keyValue + entity.Id khi sửa; audit chỉ cột hideInForm.
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';
import { validateDutyAuditWrite } from '../../src/lib/duty-audit-submit';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function post(body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action: 'Duty_SubmitForm', ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [action, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(action).toBe('Duty_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2613 Duty audit/identity prune', () => {
  it('payload hợp lệ UI tạo/sửa qua nguyên dạng', () => {
    const create: Record<string, unknown> = {
      entity: {
        Name: 'Bác sĩ',
        Code: 'BS',
        Description: 'Chức vụ bác sĩ',
        px: 3,
        zt: '1',
      },
    };
    const beforeCreate = structuredClone(create);
    expect(validateDutyAuditWrite(create)).toBeNull();
    expect(create).toEqual(beforeCreate);

    const edit: Record<string, unknown> = {
      keyValue: 'duty-7',
      entity: { Id: 'duty-7', Name: 'Bác sĩ', zt: false },
    };
    const beforeEdit = structuredClone(edit);
    expect(validateDutyAuditWrite(edit)).toBeNull();
    expect(edit).toEqual(beforeEdit);
  });

  it('cắt audit/identity lạ + top-level thừa, gộp alias khớp', () => {
    const payload: Record<string, unknown> = {
      keyValue: 'duty-7',
      id: 'duty-7',
      scopeOrganizeId: 'org-khac',
      orgScope: '*',
      OrganizeId: 'org-khac',
      userCode: 'gia-mao',
      page: 9,
      rows: 500,
      entityList: [{ Name: 'Chức vụ ma' }],
      Name: 'Chức vụ phẳng',
      entity: {
        Id: 'duty-7',
        ID: 'duty-7',
        Name: ' Bác sĩ ',
        NAME: 'Bác sĩ',
        CreatorCode: 'gia-mao',
        CreateTime: '2020-01-01',
        LastModifierCode: 'gia-mao',
        LastModifyTime: '2020-01-01',
        OrganizeId: 'org-khac',
        userId: 'gia-mao',
        truongLa: 'x',
        zt: '1',
        ZT: true,
      },
    };
    expect(validateDutyAuditWrite(payload)).toBeNull();
    expect(payload).toEqual({
      keyValue: 'duty-7',
      entity: { Id: 'duty-7', Name: 'Bác sĩ', zt: '1' },
    });
  });

  it('alias lệch giá trị/rỗng cạnh thật/entity lệch -> lỗi, không echo', () => {
    for (const payload of [
      { keyValue: 'duty-7', id: 'duty-8', entity: { Name: 'A' } },
      { keyValue: '', id: 'duty-7', entity: { Name: 'A' } },
      { keyValue: 7, entity: { Name: 'A' } },
      { keyValue: 'duty-7', entity: { Name: 'A', NAME: 'B' } },
      { keyValue: 'duty-7', entity: { Code: 'BS', CODE: 'DD' } },
      {
        keyValue: 'duty-7',
        entity: { Description: 'x', DESCRIPTION: 'y' },
      },
      {
        keyValue: 'duty-7',
        entity: { Description: '', DESCRIPTION: 'y' },
      },
      { keyValue: 'duty-7', entity: { px: 1, PX: 2 } },
      { keyValue: 'duty-7', entity: { px: '', PX: 2 } },
      { keyValue: 'duty-7', entity: { zt: '1', ZT: '0' } },
      { keyValue: 'duty-7', entity: { zt: '', ZT: '1' } },
      { keyValue: 'duty-7', entity: { Id: 'duty-8', Name: 'A' } },
      { entity: { Id: 'duty-7', Name: 'A', Code: 'BS' } },
      {
        entity: { Name: 'A', Code: 'BS' },
        Entity: { Name: 'B', Code: 'BS' },
      },
      { entity: [{ Name: 'A' }] },
      { entityList: [{ Name: 'A', Code: 'BS' }] },
      { list: [{ Name: 'A' }], data: { Name: 'A' } },
      { entity: { Code: 'BS' } },
      { entity: { Name: 'A' } },
      { entity: { Name: ' ', Code: 'BS' } },
      { keyValue: 'duty-7', entity: { px: 1.5 } },
      { keyValue: 'duty-7', entity: { zt: 'la' } },
    ] as Record<string, unknown>[]) {
      const invalid = validateDutyAuditWrite(structuredClone(payload));
      expect(invalid, JSON.stringify(payload)).not.toBeNull();
      expect(invalid).not.toContain('gia-mao');
    }
  });

  it('sửa chỉ audit/field lạ/Id -> chặn, không ghi lặng', () => {
    for (const payload of [
      { keyValue: 'duty-7', entity: {} },
      { keyValue: 'duty-7', entity: { Id: 'duty-7' } },
      {
        keyValue: 'duty-7',
        entity: { CreatorCode: 'gia-mao', truongLa: 'x' },
      },
      { keyValue: 'duty-7', entity: { px: '' } },
      { keyValue: 'duty-7', entity: { zt: '' } },
    ] as Record<string, unknown>[]) {
      expect(
        validateDutyAuditWrite(structuredClone(payload)),
        JSON.stringify(payload),
      ).not.toBeNull();
    }
  });

  it('BFF: alias lệch + sửa chỉ audit + Id khi tạo -> 400, không upstream', async () => {
    for (const body of [
      { keyValue: 'duty-7', entity: { Name: 'A', NAME: 'B' } },
      { keyValue: 'duty-7', entity: { zt: '1', ZT: '0' } },
      { keyValue: '', id: 'duty-7', entity: { Name: 'A' } },
      { keyValue: 'duty-7', entity: { CreatorCode: 'gia-mao' } },
      { entity: { Id: 'gia-mao', Name: 'A', Code: 'BS' } },
      { keyValue: 'duty-7', entity: {} },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      const json = (await res.json()) as { error?: string };
      expect(json.error).not.toContain('gia-mao');
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('BFF: payload thừa bị cắt trước upstream, sửa hợp lệ qua', async () => {
    const res = await post({
      keyValue: 'duty-7',
      entityList: [{ Name: 'Chức vụ ma' }],
      entity: {
        Id: 'duty-7',
        Name: 'Bác sĩ',
        CreatorCode: 'gia-mao',
        truongLa: 'x',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual({
      keyValue: 'duty-7',
      entity: { Id: 'duty-7', Name: 'Bác sĩ', zt: '1' },
    });
  });
});
