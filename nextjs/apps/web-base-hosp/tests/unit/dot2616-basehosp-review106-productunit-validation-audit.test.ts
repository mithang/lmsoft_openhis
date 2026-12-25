import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2616 review106 slice2 (X-22/X-23): ProductUnit_SubmitForm
 * đã có validator dot-2447 ép Tên đơn vị bắt buộc khi tạo,
 * remark/zt đúng dạng và entity.Id khớp khóa sửa, nhưng chưa
 * cắt audit/identity/entity/top-level thừa, chưa gộp alias
 * khác hoa/thường (name/Name lệch nhau Ent lấy khóa cuối lặng
 * lẽ), khóa rỗng cạnh khóa thật bị bỏ lặng, entity.Id khi tạo
 * mới (client tự chọn khóa chính wz_unit) lọt, sửa chỉ audit/
 * field lạ thành ghi chạm audit giả. Đối chiếu gốc: Form chỉ
 * name/remark/zt, sửa kèm khóa; HOSP.API
 * Key(keyWord,keyValue,id) + Ent<WzUnitEntity> overlay +
 * ApplyFlag zt + ForceIdentity. WzUnitEntity 8 prop Id/name/
 * remark/zt/CreateTime/CreatorCode/LastModifyTime/
 * LastModifierCode — audit do backend đóng. UI Next gửi
 * {entity:{name,remark?,zt}} khi tạo, thêm keyValue + entity.Id
 * khi sửa; audit chỉ cột hideInForm. callBase mock: không
 * upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';
import { validateProductUnitAuditWrite } from '../../src/lib/product-unit-audit-submit';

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
      body: JSON.stringify({ action: 'ProductUnit_SubmitForm', ...body }),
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
  expect(action).toBe('ProductUnit_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2616 ProductUnit audit/identity prune', () => {
  it('payload hợp lệ UI tạo/sửa qua nguyên dạng', () => {
    const create: Record<string, unknown> = {
      entity: { name: 'Hộp', remark: 'Đóng hộp', zt: '1' },
    };
    const beforeCreate = structuredClone(create);
    expect(validateProductUnitAuditWrite(create)).toBeNull();
    expect(create).toEqual(beforeCreate);

    const edit: Record<string, unknown> = {
      keyValue: 'unit-7',
      entity: { Id: 'unit-7', name: 'Hộp', zt: false },
    };
    const beforeEdit = structuredClone(edit);
    expect(validateProductUnitAuditWrite(edit)).toBeNull();
    expect(edit).toEqual(beforeEdit);
  });

  it('cắt audit/identity lạ + top-level thừa, gộp alias khớp', () => {
    const payload: Record<string, unknown> = {
      keyWord: 'unit-7',
      keyValue: 'unit-7',
      id: 'unit-7',
      scopeOrganizeId: 'org-khac',
      orgScope: '*',
      OrganizeId: 'org-khac',
      userCode: 'gia-mao',
      page: 9,
      rows: 500,
      entityList: [{ name: 'Đơn vị ma' }],
      name: 'Đơn vị phẳng',
      entity: {
        Id: 'unit-7',
        ID: 'unit-7',
        name: ' Hộp ',
        NAME: 'Hộp',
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
    expect(validateProductUnitAuditWrite(payload)).toBeNull();
    expect(payload).toEqual({
      keyValue: 'unit-7',
      entity: { name: 'Hộp', zt: '1', Id: 'unit-7' },
    });
  });

  it('BFF: tạo kèm audit/identity bị cắt trước upstream, org từ phiên', async () => {
    const res = await post({
      scopeOrganizeId: 'org-khac',
      entity: {
        name: 'Viên',
        CreatorCode: 'gia-mao',
        LastModifyTime: '2020-01-01',
        OrganizeId: 'org-khac',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual({ entity: { name: 'Viên', zt: '1' } });
  });

  it('BFF: sửa chỉ audit/field lạ bị chặn 400, không gọi upstream', async () => {
    const res = await post({
      keyValue: 'unit-7',
      entity: { Id: 'unit-7', CreatorCode: 'gia-mao', truongLa: 'x' },
    });
    expect(res.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it.each([
    ['vắng entity', {}],
    ['entity list', { entity: [{ name: 'Hộp' }] }],
    ['entity phẳng', { entity: 'Hộp' }],
    ['chỉ entityList', { entityList: [{ name: 'Hộp' }] }],
    ['tạo thiếu name', { entity: { remark: 'x', zt: '1' } }],
    ['tạo name rỗng', { entity: { name: '  ' } }],
    ['alias name lệch', { entity: { name: 'Hộp', NAME: 'Viên' } }],
    ['alias remark lệch', { entity: { name: 'Hộp', remark: 'a', REMARK: '' } }],
    ['remark sai kiểu', { entity: { name: 'Hộp', remark: 5 } }],
    ['zt lạ', { entity: { name: 'Hộp', zt: '2' } }],
    ['alias zt lệch nghĩa', { entity: { name: 'Hộp', zt: '1', ZT: '0' } }],
    ['zt rỗng cạnh thật', { entity: { name: 'Hộp', zt: '', ZT: '1' } }],
    ['tạo kèm entity.Id', { entity: { Id: 'unit-tu-chon', name: 'Hộp' } }],
    [
      'khóa sửa lệch',
      { keyWord: 'unit-7', keyValue: 'unit-8', entity: { name: 'Hộp' } },
    ],
    [
      'khóa rỗng cạnh thật',
      { keyWord: '', keyValue: 'unit-7', entity: { name: 'Hộp' } },
    ],
    ['khóa sai kiểu', { keyValue: 7, entity: { name: 'Hộp' } }],
    [
      'entity.Id lệch khóa sửa',
      { keyValue: 'unit-7', entity: { Id: 'unit-8', name: 'Hộp' } },
    ],
    [
      'sửa chỉ audit',
      { keyValue: 'unit-7', entity: { Id: 'unit-7', CreatorCode: 'x' } },
    ],
    [
      'alias entity lệch',
      { entity: { name: 'Hộp' }, Entity: { name: 'Viên' } },
    ],
  ])('chặn fail-closed: %s', (_label, body) => {
    const payload = structuredClone(body) as Record<string, unknown>;
    expect(validateProductUnitAuditWrite(payload)).not.toBeNull();
  });

  it('sửa vắng name giữ overlay: chỉ remark/zt vẫn qua', () => {
    const payload: Record<string, unknown> = {
      keyValue: 'unit-7',
      entity: { Id: 'unit-7', remark: '', zt: '0' },
    };
    expect(validateProductUnitAuditWrite(payload)).toBeNull();
    expect(payload).toEqual({
      keyValue: 'unit-7',
      entity: { remark: '', zt: '0', Id: 'unit-7' },
    });
  });

  it('docs ma trận ghi dot-2616 ProductUnit', async () => {
    const { readFileSync } = await import('node:fs');
    const docs = readFileSync(
      new URL('../../docs/validation-audit-matrix.md', import.meta.url),
      'utf8',
    );
    expect(docs).toContain('dot-2616 review106 slice2');
    expect(docs).toContain('ProductUnit_SubmitForm');
  });
});
