import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2601 review101 slice2 (X-22/X-23): họ DeleteForm là họ ghi
 * thật tiếp theo chưa có validator fail-closed — 11/100 action ghi
 * allowlist chưa nêu tên trong dispatch base-bff.ts tại base
 * 6037e2c72 (còn lại Department_UpdateYbUpload + User khóa/mở).
 * Backend HOSP.API: Key(r)=P(keyValue,id) / Key(sfflId|sfxmId,
 * keyValue) / Key(keyValue,keyWord,id) / KeyInt(keyValue,id) /
 * KeyInt(cwId,keyValue); P lấy tên đầu có giá trị không trắng,
 * mảng join csv, bool thành "true"/"false", object thành JSON —
 * alias lệch bị chọn lặng một đích xóa, khóa sai kiểu bị ép chuỗi.
 * UI Next: BaseCrudClient gửi {keyValue, entity:{[idField]:id}},
 * RoleClient/ModuleButton gửi {keyValue}. callBase mock: không
 * upstream thật, không login/ghi DB.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';
import {
  DELETE_FORM_ACTIONS,
  validateDeleteFormWrite,
} from '../../src/lib/delete-form-submit';

const appRoot = process.cwd();
const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function post(
  action: string,
  body: Record<string, unknown>,
): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstreamPayload(): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Xóa thành công.' });
});

describe('dot2601 DeleteForm validation-audit', () => {
  it('khóa đúng 11 action DeleteForm chưa validator tại base', () => {
    expect([...DELETE_FORM_ACTIONS].sort()).toEqual(
      [
        'ModuleButton_DeleteForm',
        'Module_DeleteForm',
        'Organize_DeleteForm',
        'ProductCrkfs_DeleteForm',
        'ProductType_DeleteForm',
        'ProductUnit_DeleteForm',
        'RehabChargeClassification_DeleteForm',
        'RehabChargeItem_DeleteForm',
        'Role_DeleteForm',
        'SysMedicineStorageIOMode_DeleteForm',
        'SysWardBed_DeleteForm',
      ].sort(),
    );
  });

  it('payload UI hợp lệ qua nguyên dạng (BaseCrudClient + Role)', () => {
    const crud: Record<string, unknown> = {
      keyValue: 'org-1',
      entity: { Id: 'org-1' },
    };
    expect(validateDeleteFormWrite('Organize_DeleteForm', crud)).toBeNull();
    expect(crud).toEqual({ keyValue: 'org-1', entity: { Id: 'org-1' } });

    const role: Record<string, unknown> = { keyValue: 'role-1' };
    expect(validateDeleteFormWrite('Role_DeleteForm', role)).toBeNull();
    expect(role).toEqual({ keyValue: 'role-1' });
  });

  it('cắt audit/identity/scope/top-level thừa, giữ khóa + entity PK', async () => {
    const res = await post('Organize_DeleteForm', {
      keyValue: 'org-1',
      id: 'org-1',
      scopeOrganizeId: 'org-khac',
      OrganizeId: 'org-khac',
      CreatorCode: 'gia-mao',
      CreateTime: '2000-01-01 00:00:00',
      page: 9,
      entityList: [{ Id: 'org-2' }],
      list: ['org-3'],
      entity: {
        Id: 'org-1',
        Name: 'Tên giả',
        zt: '0',
        CreatorCode: 'gia-mao',
        LastModifyTime: '2000-01-02 00:00:00',
        OrganizeId: 'org-khac',
      },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: 'org-1',
      entity: { Id: 'org-1' },
    });
  });

  it('alias gốc từng họ gộp canonical keyValue', () => {
    const rehab: Record<string, unknown> = {
      sfflId: 'sffl-1',
      entity: { sfflId: 'sffl-1' },
    };
    expect(
      validateDeleteFormWrite('RehabChargeClassification_DeleteForm', rehab),
    ).toBeNull();
    expect(rehab).toEqual({
      keyValue: 'sffl-1',
      entity: { sfflId: 'sffl-1' },
    });

    const product: Record<string, unknown> = { keyWord: 'wz-1' };
    expect(
      validateDeleteFormWrite('ProductUnit_DeleteForm', product),
    ).toBeNull();
    expect(product).toEqual({ keyValue: 'wz-1' });
  });

  it('khóa nguyên dương: alias số/chuỗi khớp gộp canonical', () => {
    const bed: Record<string, unknown> = { cwId: '007', keyValue: 7 };
    expect(validateDeleteFormWrite('SysWardBed_DeleteForm', bed)).toBeNull();
    expect(bed).toEqual({ keyValue: '7' });

    const storage: Record<string, unknown> = {
      keyValue: '12',
      entity: { crkfsId: '12' },
    };
    expect(
      validateDeleteFormWrite('SysMedicineStorageIOMode_DeleteForm', storage),
    ).toBeNull();
    expect(storage).toEqual({
      keyValue: '12',
      entity: { crkfsId: '12' },
    });
  });

  it.each([
    ['Organize_DeleteForm', { keyValue: 'org-1', id: 'org-2' }],
    ['Organize_DeleteForm', { KEYVALUE: 'org-2', keyValue: 'org-1' }],
    ['Organize_DeleteForm', { keyValue: '', id: 'org-1' }],
    [
      'RehabChargeItem_DeleteForm',
      { sfxmId: 'xm-1', keyValue: 'xm-2' },
    ],
    ['ProductType_DeleteForm', { keyValue: 'wz-1', keyWord: 'wz-2' }],
    // id backend SysWardBed không đọc — lệch vẫn mơ hồ đích xóa.
    ['SysWardBed_DeleteForm', { cwId: 7, id: '8' }],
    [
      'Module_DeleteForm',
      { keyValue: 'menu-1', entity: { Id: 'menu-2' } },
    ],
    [
      'SysMedicineStorageIOMode_DeleteForm',
      { keyValue: '12', entity: { crkfsId: '13' } },
    ],
  ])('alias/entity PK lệch bị chặn: %s %j', async (action, body) => {
    const res = await post(action, body);
    expect(res.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it.each([
    ['Role_DeleteForm', {}],
    ['Role_DeleteForm', { keyValue: '   ' }],
    ['Role_DeleteForm', { entityList: [{ Id: 'role-1' }] }],
    ['Role_DeleteForm', { list: ['role-1'] }],
    ['Role_DeleteForm', { keyValue: ['role-1', 'role-2'] }],
    ['Role_DeleteForm', { keyValue: true }],
    ['Role_DeleteForm', { keyValue: 123 }],
    ['Role_DeleteForm', { keyValue: { Id: 'role-1' } }],
    ['Role_DeleteForm', { keyValue: 'role-1,role-2' }],
    ['Role_DeleteForm', { keyValue: 'role 1' }],
    ['ModuleButton_DeleteForm', { keyValue: 'btn-1', entity: ['btn-1'] }],
    ['ModuleButton_DeleteForm', { keyValue: 'btn-1', entity: 'btn-1' }],
    ['SysWardBed_DeleteForm', { cwId: 0 }],
    ['SysWardBed_DeleteForm', { cwId: -1 }],
    ['SysWardBed_DeleteForm', { cwId: '1.5' }],
    ['SysWardBed_DeleteForm', { cwId: 'abc' }],
    ['SysWardBed_DeleteForm', { cwId: 2147483648 }],
    ['SysMedicineStorageIOMode_DeleteForm', { keyValue: '12a' }],
  ])('khóa vắng/sai dạng bị chặn, không xóa lặng: %s %j', async (action, body) => {
    const res = await post(action, body);
    expect(res.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('dispatch + docs khóa họ DeleteForm', () => {
    const bff = readFileSync(join(appRoot, 'src/lib/base-bff.ts'), 'utf8');
    expect(bff).toContain('validateDeleteFormWrite');
    for (const action of DELETE_FORM_ACTIONS) {
      expect(bff).toContain(`'${action}'`);
    }
    const docs = readFileSync(
      join(appRoot, 'docs/validation-audit-matrix.md'),
      'utf8',
    );
    expect(docs).toContain('dot-2601');
    expect(docs).toContain('DeleteForm');
  });
});
