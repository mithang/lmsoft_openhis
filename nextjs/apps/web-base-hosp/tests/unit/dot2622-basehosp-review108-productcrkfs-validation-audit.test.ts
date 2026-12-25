import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2622 review108 slice2 (X-22/X-23): ProductCrkfs_SubmitForm
 * đã có validator dot-2449 ép Tên phương thức + Cờ xuất/nhập
 * kho bắt buộc khi tạo, crkbz 0/1, zt đúng dạng và entity.Id
 * khớp khóa sửa, nhưng chưa cắt audit/identity/entity/
 * top-level thừa, chưa gộp alias khác hoa/thường (crkfsmc/
 * CRKFSMC lệch nhau Ent lấy khóa cuối lặng lẽ), khóa rỗng cạnh
 * khóa thật bị bỏ lặng, entity.Id khi tạo mới (client tự chọn
 * khóa chính wz_crkfs) lọt, sửa chỉ audit/field lạ thành ghi
 * chạm audit giả. Đối chiếu gốc: Form chỉ crkbz/crkfsmc/zt,
 * sửa kèm khóa; HOSP.API Key(keyWord,keyValue,id) + Ent
 * <WzCrkfsEntity> overlay + ApplyFlag zt + ForceIdentity.
 * WzCrkfsEntity 8 prop Id/crkfsmc/crkbz/zt/CreateTime/
 * CreatorCode/LastModifyTime/LastModifierCode — audit do
 * backend đóng. UI Next gửi {entity:{crkbz,crkfsmc,zt}} khi
 * tạo, thêm keyValue + entity.Id khi sửa; audit chỉ cột
 * hideInForm. callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';
import { validateProductCrkfsAuditWrite } from '../../src/lib/product-crkfs-audit-submit';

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
      body: JSON.stringify({ action: 'ProductCrkfs_SubmitForm', ...body }),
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
  expect(action).toBe('ProductCrkfs_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2622 ProductCrkfs audit/identity prune', () => {
  it('payload hợp lệ UI tạo/sửa qua nguyên dạng', () => {
    const create: Record<string, unknown> = {
      entity: { crkbz: '0', crkfsmc: 'Nhập mua ngoài', zt: '1' },
    };
    const beforeCreate = structuredClone(create);
    expect(validateProductCrkfsAuditWrite(create)).toBeNull();
    expect(create).toEqual(beforeCreate);

    const edit: Record<string, unknown> = {
      keyValue: 'crkfs-7',
      entity: { Id: 'crkfs-7', crkbz: '1', crkfsmc: 'Xuất hủy', zt: false },
    };
    const beforeEdit = structuredClone(edit);
    expect(validateProductCrkfsAuditWrite(edit)).toBeNull();
    expect(edit).toEqual(beforeEdit);
  });

  it('cắt audit/identity lạ + top-level thừa, gộp alias khớp', () => {
    const payload: Record<string, unknown> = {
      keyWord: 'crkfs-7',
      keyValue: 'crkfs-7',
      id: 'crkfs-7',
      scopeOrganizeId: 'org-khac',
      orgScope: '*',
      OrganizeId: 'org-khac',
      userCode: 'gia-mao',
      page: 9,
      rows: 500,
      entityList: [{ crkfsmc: 'Phương thức ma' }],
      crkfsmc: 'Tên phẳng',
      entity: {
        Id: 'crkfs-7',
        ID: 'crkfs-7',
        crkbz: '1',
        CRKBZ: 1,
        crkfsmc: ' Xuất hủy ',
        CRKFSMC: 'Xuất hủy',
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
    expect(validateProductCrkfsAuditWrite(payload)).toBeNull();
    expect(payload).toEqual({
      keyValue: 'crkfs-7',
      entity: {
        crkbz: '1',
        crkfsmc: 'Xuất hủy',
        zt: '1',
        Id: 'crkfs-7',
      },
    });
  });

  it('BFF: tạo kèm audit/identity bị cắt trước upstream, org từ phiên', async () => {
    const res = await post({
      scopeOrganizeId: 'org-khac',
      entity: {
        crkbz: '0',
        crkfsmc: 'Nhập mua ngoài',
        CreatorCode: 'gia-mao',
        LastModifyTime: '2020-01-01',
        OrganizeId: 'org-khac',
        zt: '',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual({
      entity: { crkbz: '0', crkfsmc: 'Nhập mua ngoài' },
    });
  });

  it('BFF: sửa chỉ audit/field lạ bị chặn 400, không gọi upstream', async () => {
    const res = await post({
      keyValue: 'crkfs-7',
      entity: { Id: 'crkfs-7', CreatorCode: 'gia-mao', truongLa: 'x' },
    });
    expect(res.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it.each([
    ['vắng entity', {}],
    ['entity list', { entity: [{ crkfsmc: 'Nhập mua ngoài' }] }],
    ['entity phẳng', { entity: 'Nhập mua ngoài' }],
    ['chỉ entityList', { entityList: [{ crkfsmc: 'Nhập mua ngoài' }] }],
    ['tạo thiếu crkfsmc', { entity: { crkbz: '0', zt: '1' } }],
    ['tạo crkfsmc rỗng', { entity: { crkbz: '0', crkfsmc: '  ' } }],
    ['tạo thiếu crkbz', { entity: { crkfsmc: 'Nhập mua ngoài' } }],
    ['crkbz rỗng', { entity: { crkbz: '', crkfsmc: 'Nhập mua ngoài' } }],
    ['crkbz lạ', { entity: { crkbz: '9', crkfsmc: 'Nhập mua ngoài' } }],
    [
      'alias crkfsmc lệch',
      { entity: { crkbz: '0', crkfsmc: 'Nhập mua', CRKFSMC: 'Xuất hủy' } },
    ],
    [
      'alias crkbz lệch',
      { entity: { crkbz: '0', CRKBZ: 1, crkfsmc: 'Nhập mua ngoài' } },
    ],
    ['crkfsmc sai kiểu', { entity: { crkbz: '0', crkfsmc: 5 } }],
    ['zt lạ', { entity: { crkbz: '0', crkfsmc: 'Nhập mua', zt: '2' } }],
    [
      'alias zt lệch nghĩa',
      { entity: { crkbz: '0', crkfsmc: 'Nhập mua', zt: '1', ZT: '0' } },
    ],
    [
      'zt rỗng cạnh thật',
      { entity: { crkbz: '0', crkfsmc: 'Nhập mua', zt: '', ZT: '1' } },
    ],
    [
      'tạo kèm entity.Id',
      { entity: { Id: 'crkfs-tu-chon', crkbz: '0', crkfsmc: 'Nhập mua' } },
    ],
    [
      'khóa sửa lệch',
      {
        keyWord: 'crkfs-7',
        keyValue: 'crkfs-8',
        entity: { crkbz: '0', crkfsmc: 'Nhập mua' },
      },
    ],
    [
      'khóa rỗng cạnh thật',
      {
        keyWord: '',
        keyValue: 'crkfs-7',
        entity: { crkbz: '0', crkfsmc: 'Nhập mua' },
      },
    ],
    [
      'khóa sai kiểu',
      { keyValue: 7, entity: { crkbz: '0', crkfsmc: 'Nhập mua' } },
    ],
    [
      'entity.Id lệch khóa sửa',
      {
        keyValue: 'crkfs-7',
        entity: { Id: 'crkfs-8', crkbz: '0', crkfsmc: 'Nhập mua' },
      },
    ],
    [
      'sửa chỉ audit',
      { keyValue: 'crkfs-7', entity: { Id: 'crkfs-7', CreatorCode: 'x' } },
    ],
    [
      'sửa chỉ zt rỗng',
      { keyValue: 'crkfs-7', entity: { Id: 'crkfs-7', zt: '' } },
    ],
    [
      'alias entity lệch',
      {
        entity: { crkbz: '0', crkfsmc: 'Nhập mua' },
        Entity: { crkbz: '0', crkfsmc: 'Xuất hủy' },
      },
    ],
  ])('chặn fail-closed: %s', (_label, body) => {
    const payload = structuredClone(body) as Record<string, unknown>;
    expect(validateProductCrkfsAuditWrite(payload)).not.toBeNull();
  });

  it('sửa vắng crkfsmc/crkbz giữ overlay: chỉ zt vẫn qua', () => {
    const payload: Record<string, unknown> = {
      keyValue: 'crkfs-7',
      entity: { Id: 'crkfs-7', zt: '0' },
    };
    expect(validateProductCrkfsAuditWrite(payload)).toBeNull();
    expect(payload).toEqual({
      keyValue: 'crkfs-7',
      entity: { zt: '0', Id: 'crkfs-7' },
    });
  });

  it('alias entity khớp nghĩa crkbz/zt khác dạng vẫn qua, gộp canonical', () => {
    const payload: Record<string, unknown> = {
      entity: { crkbz: 1, crkfsmc: 'Xuất hủy', zt: true },
      Entity: { crkbz: '1', crkfsmc: 'Xuất hủy', zt: 'on' },
    };
    expect(validateProductCrkfsAuditWrite(payload)).toBeNull();
    expect(payload).toEqual({
      entity: { crkbz: '1', crkfsmc: 'Xuất hủy', zt: '1' },
    });
  });
});
