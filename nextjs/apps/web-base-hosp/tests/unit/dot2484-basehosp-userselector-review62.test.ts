import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2484 review vòng 62 slice 2 (User A345 PersonalInfo +
 * A348 Selector view thật Views/User/PersonalInfo.cshtml +
 * Selector.cshtml, kèm A344 GetSysUserSelectorTree): Selector
 * gốc treeview showcheck /User/GetSysUserSelectorTree param
 * from/organizeId/isContansChildOrg/keyValue/isShowEmpty/
 * isExpand; HOSP.API User_GetSysUserSelectorTree lấy organizeId
 * từ phiên, PBool(isShowEmpty=false/isExpand=true/
 * isContansChildOrg=true) — PBool coi mọi chuỗi lạ khác
 * 1/true/on là false im lặng; from="rolerelatioinuser" +
 * keyValue mới đánh checkstate=1 theo vai trò. Node() trả
 * id/text/value/parentId/isexpand/complete=true/showcheck/
 * checkstate/hasChildren/img=null/Ex1=null/Code/Ex3; nút người
 * dùng showcheck=true, hasChildren=false, parentId=khoa,
 * value=UserId, Code=UserCode, Ex3=orgId, checkstate 0/1; nút
 * khoa/cơ sở showcheck=false, Code/Ex3=null, checkstate=0.
 * Defect: BFF chưa validate param đọc (isShowEmpty=garbage bị
 * PBool biến thành false, from lạ/keyValue thiếu-lệch trả cây
 * không đánh dấu như thật) và kind 'rows' chưa typed
 * ([{}]/checkstate:"0"/showcheck:"true" qua BFF); nhãn panel
 * "Cây chọn người dùng" lệch title gốc "Chọn người dùng".
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import {
  BASE_TYPED_ROWS_ACTIONS,
  baseRowsSchemaForAction,
} from '@/lib/base-api';
import { baseBffGet } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function get(query: string): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${query}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

const ORG_NODE = {
  id: 'org-1',
  text: 'Bệnh viện',
  value: 'BV01',
  parentId: null,
  isexpand: true,
  complete: true,
  showcheck: false,
  checkstate: 0,
  hasChildren: true,
  img: null,
  Ex1: null,
  Code: null,
  Ex3: null,
};
const DEPT_NODE = {
  ...ORG_NODE,
  id: 'dept-1',
  text: 'Khoa Nội',
  value: 'KN',
  parentId: 'org-1',
};
const USER_NODE = {
  id: 'staff-1',
  text: 'Nguyễn Văn A',
  value: 'user-9',
  parentId: 'dept-1',
  isexpand: true,
  complete: true,
  showcheck: true,
  checkstate: 1,
  hasChildren: false,
  img: null,
  Ex1: null,
  Code: 'NV01',
  Ex3: 'org-1',
};

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue([ORG_NODE, DEPT_NODE, USER_NODE]);
});

describe('dot-2484 User Selector/PersonalInfo review62', () => {
  it('param hợp lệ của panel + vai trò qua upstream, bool chuẩn hóa', async () => {
    const res = await get(
      'action=User_GetSysUserSelectorTree&isShowEmpty=false&isExpand=true&isContansChildOrg=1',
    );
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledWith(
      'User_GetSysUserSelectorTree',
      expect.objectContaining({
        isShowEmpty: 'false',
        isExpand: 'true',
        isContansChildOrg: 'true',
      }),
      expect.anything(),
      'rows',
    );
    const res2 = await get(
      'action=User_GetSysUserSelectorTree&from=rolerelatioinuser&keyValue=role-1&isShowEmpty=true&isContansChildOrg=false',
    );
    expect(res2.status).toBe(200);
  });

  it('bool lạ/rỗng/mâu thuẫn case bị chặn 400, không tới upstream', async () => {
    for (const q of [
      'isShowEmpty=garbage',
      'isExpand=yes',
      'isContansChildOrg=',
      'isShowEmpty=true&IsShowEmpty=false',
      'isExpand=2',
    ]) {
      const res = await get(`action=User_GetSysUserSelectorTree&${q}`);
      expect(res.status, q).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('from lạ, from vai trò thiếu keyValue, keyValue không from bị chặn', async () => {
    for (const q of [
      'from=khac&keyValue=role-1',
      'from=rolerelatioinuser',
      'from=rolerelatioinuser&keyValue=%20%20',
      'keyValue=role-1',
      'from=',
    ]) {
      const res = await get(`action=User_GetSysUserSelectorTree&${q}`);
      expect(res.status, q).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('typed rows: cây thật qua, dòng lỏng/lệch spec Node bị chặn', () => {
    expect(BASE_TYPED_ROWS_ACTIONS).toContain('User_GetSysUserSelectorTree');
    const schema = baseRowsSchemaForAction('User_GetSysUserSelectorTree');
    expect(schema.safeParse([ORG_NODE, DEPT_NODE, USER_NODE]).success).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...USER_NODE, checkstate: '1' }],
      [{ ...USER_NODE, showcheck: 'true' }],
      [{ ...USER_NODE, checkstate: 2 }],
      [{ ...USER_NODE, hasChildren: true }],
      [{ ...USER_NODE, parentId: null }],
      [{ ...USER_NODE, value: '  ' }],
      [{ ...USER_NODE, Ex3: null }],
      [{ ...DEPT_NODE, checkstate: 1 }],
      [{ ...DEPT_NODE, Code: 'KN' }],
      [{ ...ORG_NODE, complete: false }],
      [{ ...ORG_NODE, img: 'x.png' }],
      [{ ...ORG_NODE, id: '' }],
    ]) {
      expect(schema.safeParse(bad).success).toBe(false);
    }
  });

  it('nhãn panel đúng title gốc Chọn người dùng', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/app/to-chuc/nguoi-dung/UserSelectorTree.tsx'),
      'utf8',
    );
    expect(src).toContain('>Chọn người dùng</h2>');
    expect(src).not.toContain('>Cây chọn người dùng</h2>');
  });
});
