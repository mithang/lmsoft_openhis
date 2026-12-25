import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2619 review107 slice2 (X-22/X-23): ProductType_SubmitForm
 * đã có validator dot-2448 ép Tên loại bắt buộc khi tạo,
 * parentId không tự-làm-cha, remark/px/zt đúng dạng và
 * entity.Id khớp khóa sửa, nhưng chưa cắt audit/identity/
 * entity/top-level thừa, chưa gộp alias khác hoa/thường
 * (name/Name lệch nhau Ent lấy khóa cuối lặng lẽ), khóa rỗng
 * cạnh khóa thật bị bỏ lặng, entity.Id khi tạo mới (client tự
 * chọn khóa chính wz_type) lọt, sửa chỉ audit/field lạ thành
 * ghi chạm audit giả. Đối chiếu gốc: Form chỉ parentId/name/
 * remark/px/zt, sửa kèm khóa; HOSP.API
 * Key(keyWord,keyValue,id) + Ent<WzTypeEntity> overlay +
 * ApplyFlag zt + ForceIdentity. WzTypeEntity 10 prop Id/
 * parentId/name/remark/px/zt/CreateTime/CreatorCode/
 * LastModifyTime/LastModifierCode — audit do backend đóng.
 * UI Next gửi {entity:{parentId,name,remark,px,zt}} khi tạo,
 * thêm keyValue + entity.Id khi sửa; audit chỉ cột hideInForm.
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
import { validateProductTypeAuditWrite } from '../../src/lib/product-type-audit-submit';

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
      body: JSON.stringify({ action: 'ProductType_SubmitForm', ...body }),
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
  expect(action).toBe('ProductType_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2619 ProductType audit/identity prune', () => {
  it('payload hợp lệ UI tạo/sửa qua nguyên dạng', () => {
    const create: Record<string, unknown> = {
      entity: {
        parentId: 'type-1',
        name: 'Vật tư tiêu hao',
        remark: 'Nhóm gốc',
        px: '3',
        zt: '1',
      },
    };
    const beforeCreate = structuredClone(create);
    expect(validateProductTypeAuditWrite(create)).toBeNull();
    expect(create).toEqual(beforeCreate);

    const edit: Record<string, unknown> = {
      keyValue: 'type-7',
      entity: { Id: 'type-7', parentId: '', name: 'Vật tư', px: 2, zt: false },
    };
    const beforeEdit = structuredClone(edit);
    expect(validateProductTypeAuditWrite(edit)).toBeNull();
    expect(edit).toEqual(beforeEdit);
  });

  it('cắt audit/identity lạ + top-level thừa, gộp alias khớp', () => {
    const payload: Record<string, unknown> = {
      keyWord: 'type-7',
      keyValue: 'type-7',
      id: 'type-7',
      scopeOrganizeId: 'org-khac',
      orgScope: '*',
      OrganizeId: 'org-khac',
      userCode: 'gia-mao',
      page: 9,
      rows: 500,
      entityList: [{ name: 'Loại ma' }],
      name: 'Loại phẳng',
      entity: {
        Id: 'type-7',
        ID: 'type-7',
        parentId: ' type-1 ',
        PARENTID: 'type-1',
        name: ' Vật tư ',
        NAME: 'Vật tư',
        remark: 'ghi',
        REMARK: 'ghi',
        px: '3',
        PX: 3,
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
    expect(validateProductTypeAuditWrite(payload)).toBeNull();
    expect(payload).toEqual({
      keyValue: 'type-7',
      entity: {
        parentId: 'type-1',
        name: 'Vật tư',
        remark: 'ghi',
        px: 3,
        zt: '1',
        Id: 'type-7',
      },
    });
  });

  it('BFF: tạo kèm audit/identity bị cắt trước upstream, org từ phiên', async () => {
    const res = await post({
      scopeOrganizeId: 'org-khac',
      entity: {
        parentId: '',
        name: 'Thiết bị',
        CreatorCode: 'gia-mao',
        LastModifyTime: '2020-01-01',
        OrganizeId: 'org-khac',
        px: '',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual({
      entity: { parentId: '', name: 'Thiết bị', zt: '1' },
    });
  });

  it('BFF: sửa chỉ audit/field lạ bị chặn 400, không gọi upstream', async () => {
    const res = await post({
      keyValue: 'type-7',
      entity: { Id: 'type-7', CreatorCode: 'gia-mao', truongLa: 'x' },
    });
    expect(res.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it.each([
    ['vắng entity', {}],
    ['entity list', { entity: [{ name: 'Vật tư' }] }],
    ['entity phẳng', { entity: 'Vật tư' }],
    ['chỉ entityList', { entityList: [{ name: 'Vật tư' }] }],
    ['tạo thiếu name', { entity: { remark: 'x', zt: '1' } }],
    ['tạo name rỗng', { entity: { name: '  ' } }],
    ['alias name lệch', { entity: { name: 'Vật tư', NAME: 'Thiết bị' } }],
    [
      'alias parentId lệch',
      { entity: { name: 'Vật tư', parentId: 'type-1', PARENTID: '' } },
    ],
    ['parentId sai kiểu', { entity: { name: 'Vật tư', parentId: 5 } }],
    [
      'tự-làm-cha',
      {
        keyValue: 'type-7',
        entity: { Id: 'type-7', parentId: 'type-7', name: 'Vật tư' },
      },
    ],
    [
      'alias remark lệch',
      { entity: { name: 'Vật tư', remark: 'a', REMARK: '' } },
    ],
    ['remark sai kiểu', { entity: { name: 'Vật tư', remark: 5 } }],
    ['px thập phân', { entity: { name: 'Vật tư', px: '1.5' } }],
    ['px vượt int32', { entity: { name: 'Vật tư', px: 2147483648 } }],
    ['alias px lệch', { entity: { name: 'Vật tư', px: '3', PX: 4 } }],
    ['px rỗng cạnh thật', { entity: { name: 'Vật tư', px: '', PX: 3 } }],
    ['zt lạ', { entity: { name: 'Vật tư', zt: '2' } }],
    ['alias zt lệch nghĩa', { entity: { name: 'Vật tư', zt: '1', ZT: '0' } }],
    ['zt rỗng cạnh thật', { entity: { name: 'Vật tư', zt: '', ZT: '1' } }],
    ['tạo kèm entity.Id', { entity: { Id: 'type-tu-chon', name: 'Vật tư' } }],
    [
      'khóa sửa lệch',
      { keyWord: 'type-7', keyValue: 'type-8', entity: { name: 'Vật tư' } },
    ],
    [
      'khóa rỗng cạnh thật',
      { keyWord: '', keyValue: 'type-7', entity: { name: 'Vật tư' } },
    ],
    ['khóa sai kiểu', { keyValue: 7, entity: { name: 'Vật tư' } }],
    [
      'entity.Id lệch khóa sửa',
      { keyValue: 'type-7', entity: { Id: 'type-8', name: 'Vật tư' } },
    ],
    [
      'sửa chỉ audit',
      { keyValue: 'type-7', entity: { Id: 'type-7', CreatorCode: 'x' } },
    ],
    [
      'sửa chỉ px/zt rỗng',
      { keyValue: 'type-7', entity: { Id: 'type-7', px: '', zt: '' } },
    ],
    [
      'alias entity lệch',
      { entity: { name: 'Vật tư' }, Entity: { name: 'Thiết bị' } },
    ],
  ])('chặn fail-closed: %s', (_label, body) => {
    const payload = structuredClone(body) as Record<string, unknown>;
    expect(validateProductTypeAuditWrite(payload)).not.toBeNull();
  });

  it('sửa vắng name giữ overlay: chỉ parentId/remark/px/zt vẫn qua', () => {
    const payload: Record<string, unknown> = {
      keyValue: 'type-7',
      entity: { Id: 'type-7', parentId: '', remark: '', px: 0, zt: '0' },
    };
    expect(validateProductTypeAuditWrite(payload)).toBeNull();
    expect(payload).toEqual({
      keyValue: 'type-7',
      entity: { parentId: '', remark: '', px: 0, zt: '0', Id: 'type-7' },
    });
  });

  it('docs ma trận ghi dot-2619 ProductType', async () => {
    const { readFileSync } = await import('node:fs');
    const docs = readFileSync(
      new URL('../../docs/validation-audit-matrix.md', import.meta.url),
      'utf8',
    );
    expect(docs).toContain('dot-2619 review107 slice2');
    expect(docs).toContain('ProductType_SubmitForm');
  });
});
