import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2512 review71 slice3 (A111 ModuleButton Organizes + A117
 * Organize GetAuthOrganizeList): hai bản gốc cùng endpoint
 * HOSP.API Organize_GetAuthOrganizeList — Areas {appid} mọi tổ
 * chức zt=1, non-Areas {keyValue, authType=module|modulebutton}
 * top org; Node{id=Id,text=Name,value=Code,parentId=null,
 * isexpand/complete/showcheck=true,checkstate=Count đã ủy quyền,
 * hasChildren=false,img/Ex1/Code/Ex3=null}. Trước đây parser
 * A117 authOrganizeNodesFromData fail-open (non-array -> [],
 * dòng hỏng bỏ qua, checkstate sai -> unchecked) nên lưu từ
 * trạng thái thiếu/sai thu hồi ủy quyền thật; BFF không
 * validator nên thiếu appid/keyValue rơi nhánh unchecked giả,
 * authType rác lặng lẽ thành module, appid+keyValue xung đột
 * ưu tiên appid lặng lẽ; base-api rows record lỏng cho [{}]
 * qua. Nay parser typed fail-closed + khóa lưu (loadedAppId
 * rỗng khi nạp lỗi), validator BFF đúng một nhánh
 * appid|authType+keyValue, schema Node typed fail-closed.
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import {
  authOrganizeNodesFromData,
  canSaveAuthOrganize,
} from '@/app/to-chuc/ung-dung/ApplicationOrganizeAuth';
import {
  BASE_TYPED_ROWS_ACTIONS,
  baseRowsSchemaForAction,
} from '@/lib/base-api';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';
import { validateOrganizeAuthRead } from '@/lib/organize-auth-read';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function cookie(): string {
  const { id } = createSession(operator);
  return `${SESSION_COOKIE}=${id}`;
}

function get(params: Record<string, string>): Promise<Response> {
  const qs = new URLSearchParams({
    action: 'Organize_GetAuthOrganizeList',
    ...params,
  });
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${qs}`, {
      headers: { cookie: cookie() },
    }),
  );
}

function post(body: Record<string, unknown>): Promise<Response> {
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      headers: { cookie: cookie(), 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'Organize_GetAuthOrganizeList', ...body }),
    }),
  );
}

const node = (over: Record<string, unknown> = {}) => ({
  id: 'org-1',
  text: 'Bệnh viện A',
  value: 'BV01',
  parentId: null,
  isexpand: true,
  complete: true,
  showcheck: true,
  checkstate: 1,
  hasChildren: false,
  img: null,
  Ex1: null,
  Code: null,
  Ex3: null,
  ...over,
});

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue([node()]);
});

describe('dot2512 A117 authOrganizeNodesFromData typed fail-closed', () => {
  it('rows thật: checked theo checkstate, value=Code, [] thật giữ nguyên, trùng id gộp OR', () => {
    expect(authOrganizeNodesFromData([])).toEqual([]);
    expect(
      authOrganizeNodesFromData([
        node(),
        node({ id: ' org-2 ', text: ' Bệnh viện B ', value: null, checkstate: 0 }),
        node({ id: 'org-3', text: 'Bệnh viện C', value: 'BV03', checkstate: '2' }),
        node({ id: 'org-2', text: 'Bệnh viện B', value: null, checkstate: 1 }),
      ]),
    ).toEqual([
      { id: 'org-1', text: 'Bệnh viện A', code: 'BV01', checked: true },
      { id: 'org-2', text: 'Bệnh viện B', code: '', checked: true },
      { id: 'org-3', text: 'Bệnh viện C', code: 'BV03', checked: true },
    ]);
  });

  it('non-array/dòng hỏng/checkstate sai ném lỗi, không []/unchecked giả', () => {
    for (const bad of [null, undefined, {}, { rows: [] }, 'junk', 123]) {
      expect(() => authOrganizeNodesFromData(bad)).toThrow();
    }
    for (const row of [
      null,
      'junk',
      [],
      node({ id: '' }),
      node({ id: { x: 1 } }),
      node({ text: '  ' }),
      node({ text: null }),
      node({ value: 123 }),
      node({ parentId: 'org-0' }),
      node({ showcheck: false }),
      node({ hasChildren: true }),
      node({ checkstate: true }),
      node({ checkstate: 0.5 }),
      node({ checkstate: -1 }),
      node({ checkstate: '1e0' }),
      node({ checkstate: '+1' }),
      node({ checkstate: null }),
      (() => {
        const r = node();
        delete (r as Record<string, unknown>).checkstate;
        return r;
      })(),
    ]) {
      expect(() => authOrganizeNodesFromData([node(), row])).toThrow();
    }
  });

  it('nạp lỗi khóa lưu: loadedAppId rỗng/lệch app đang chọn không lưu được', () => {
    const base = { appId: 'app-1', loadingOrgs: false, saving: false, checkedCount: 1 };
    expect(canSaveAuthOrganize({ ...base, loadedAppId: 'app-1' })).toBe(true);
    expect(canSaveAuthOrganize({ ...base, loadedAppId: '' })).toBe(false);
    expect(canSaveAuthOrganize({ ...base, loadedAppId: 'app-2' })).toBe(false);
  });
});

describe('dot2512 A111/A117 validator BFF appid/keyValue fail-closed', () => {
  it('thiếu/xung đột/sai nhánh -> 400, không tới upstream', async () => {
    const invalidParams: Record<string, string>[] = [
      {},
      { appid: '  ' },
      { appid: 'app-1', keyValue: 'btn-1' },
      { appid: 'app-1', authType: 'modulebutton' },
      { authType: 'modulebutton' },
      { authType: 'modulebutton', keyValue: ' ' },
      { authType: 'garbage', keyValue: 'btn-1' },
      { keyValue: 'btn-1' },
      { appid: 'app-1', appId: 'app-2' },
      { appid: 'app-1', keyword: 'x' },
    ];
    for (const params of invalidParams) {
      const res = await get(params);
      expect(res.status).toBe(400);
    }
    // Action đọc không nằm allowlist POST: 403 trước validator.
    for (const body of [
      { appid: true },
      { appid: ['app-1'] },
      { appid: { id: 'app-1' } },
      { authType: 'modulebutton', keyValue: false },
      { authType: 2, keyValue: 'btn-1' },
    ]) {
      const res = await post(body);
      expect(res.status).toBe(403);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('đúng một nhánh hợp lệ qua nguyên trạng chuẩn hóa', async () => {
    let res = await get({ appid: ' app-1 ' });
    expect(res.status).toBe(200);
    expect(callBaseMock.mock.calls.at(-1)?.slice(0, 2)).toEqual([
      'Organize_GetAuthOrganizeList',
      { appid: 'app-1' },
    ]);

    res = await get({ appId: 'app-1' });
    expect(res.status).toBe(200);
    expect(callBaseMock.mock.calls.at(-1)?.slice(0, 2)).toEqual([
      'Organize_GetAuthOrganizeList',
      { appid: 'app-1' },
    ]);

    res = await get({ authType: 'modulebutton', keyValue: ' btn-1 ' });
    expect(res.status).toBe(200);
    expect(callBaseMock.mock.calls.at(-1)?.slice(0, 2)).toEqual([
      'Organize_GetAuthOrganizeList',
      { authType: 'modulebutton', keyValue: 'btn-1' },
    ]);

    res = await get({ authType: 'module', keyValue: 'mod-1' });
    expect(res.status).toBe(200);
    expect(callBaseMock.mock.calls.at(-1)?.slice(0, 2)).toEqual([
      'Organize_GetAuthOrganizeList',
      { authType: 'module', keyValue: 'mod-1' },
    ]);
  });
});

describe('dot2512 validator trực tiếp kiểu payload POST-like', () => {
  it('bool/mảng/object khóa bị chặn, số nguyên chuẩn hóa chuỗi', () => {
    for (const payload of [
      { appid: true },
      { appid: ['app-1'] },
      { appid: { id: 'app-1' } },
      { authType: 'modulebutton', keyValue: false },
      { authType: 2, keyValue: 'btn-1' },
    ]) {
      expect(validateOrganizeAuthRead({ ...payload })).not.toBeNull();
    }
    const numeric: Record<string, unknown> = { appid: 123 };
    expect(validateOrganizeAuthRead(numeric)).toBeNull();
    expect(numeric).toEqual({ appid: '123' });
  });
});

describe('dot2512 base-api schema Node typed cho Organize_GetAuthOrganizeList', () => {
  const schema = () => baseRowsSchemaForAction('Organize_GetAuthOrganizeList');

  it('Node thật + [] qua, action nằm trong bảng typed rows', () => {
    expect(BASE_TYPED_ROWS_ACTIONS).toContain('Organize_GetAuthOrganizeList');
    expect(schema().parse([])).toEqual([]);
    expect(schema().parse([node(), node({ id: 'org-2', text: null, value: null, checkstate: 0 })]))
      .toHaveLength(2);
  });

  it('dòng hỏng/checkstate sai/flag lệch bị chặn fail-closed', () => {
    for (const bad of [
      [{}],
      [node({ id: '' })],
      [node({ id: 1 })],
      [node({ text: 1 })],
      [node({ parentId: 'org-0' })],
      [node({ showcheck: false })],
      [node({ hasChildren: true })],
      [node({ checkstate: '1' })],
      [node({ checkstate: -1 })],
      [node({ checkstate: 0.5 })],
      [node({ img: 'x.png' })],
      null,
      { rows: [] },
    ]) {
      expect(schema().safeParse(bad).success).toBe(false);
    }
  });
});
