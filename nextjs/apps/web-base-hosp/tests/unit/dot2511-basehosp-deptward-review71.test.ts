import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { wardSelectionFromRows } from '@/app/to-chuc/khoa-phong/dept-ward';
import { baseRowsSchemaForAction } from '@/lib/base-api';

/**
 * dot-2511 review71 slice2 (A060 UpdateDeptWard + A062 WardInfo,
 * A058 GetWardInfo đọc): gốc Department/Index btn_wards mở modal
 * "Thông tin khu bệnh" WardInfo?keyValue=Id; WardInfo.cshtml
 * treeview checkbox nạp GetWardInfo {departmentId=keyValue}
 * (Node id=value=bqCode, text=bqmc, parentId=null,
 * isexpand/complete/showcheck=true, hasChildren=false,
 * checkstate=Count quan hệ, img/Ex1/Code/Ex3=null), submit
 * UpdateDeptWard?keyValue=Id {wardList csv, ''=xóa hết}.
 * HOSP.API Key/P/PList không phân biệt hoa thường + ưu tiên alias
 * lặng lẽ, field lạ/audit (OrganizeId/CreatorCode/entity/zt) lên
 * upstream, GetWardInfo thiếu khoa trả [] giả, kind 'rows' chưa
 * typed nên {}/checkstate chuỗi/value lệch id qua BFF như khu
 * thật. Ép validator submit/read fail-closed khóa alias + cắt
 * audit/field lạ, typed Node strict, client giữ nhãn/thứ tự gốc.
 * callBase mock: không upstream/DB thật, không login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function post(action: string, body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function get(params: Record<string, string>): Promise<Response> {
  const { id } = createSession(operator);
  const qs = new URLSearchParams({ action: 'Department_GetWardInfo', ...params });
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${qs}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(action: string, kind: string): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [calledAction, payload, ctx, calledKind] = callBaseMock.mock
    .calls[0] as [string, Record<string, unknown>, { organizeId: string }, string];
  expect(calledAction).toBe(action);
  expect(ctx.organizeId).toBe('org-top');
  expect(calledKind).toBe(kind);
  return payload;
}

const wardNode = (code: string, name: string, checkstate: number) => ({
  id: code,
  text: name,
  value: code,
  parentId: null,
  isexpand: true,
  complete: true,
  showcheck: true,
  checkstate,
  hasChildren: false,
  img: null,
  Ex1: null,
  Code: null,
  Ex3: null,
});

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Thao tác thành công.');
});

describe('dot2511 A060 UpdateDeptWard khóa alias + cắt audit/field lạ', () => {
  it('alias lệch/trắng/lệch dạng -> 400, không upstream', async () => {
    for (const body of [
      { keyValue: 'dept-1', KeyValue: 'dept-2', wardList: '' },
      { keyValue: 'dept-1', id: '', wardList: '' },
      { keyValue: 'dept-1', wardList: 'BQ01', WARDLIST: 'BQ01' },
      { departmentId: 'dept-1', wardList: '' },
    ]) {
      const res = await post('Department_UpdateDeptWard', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('hợp lệ: chỉ keyValue+wardList chuẩn hóa lên upstream, audit/field lạ bị cắt', async () => {
    const res = await post('Department_UpdateDeptWard', {
      id: ' dept-1 ',
      wardList: ' BQ02,BQ01,BQ02 ',
      OrganizeId: 'org-khac',
      CreatorCode: 'ke-gian',
      CreateTime: '2026-01-01',
      zt: '0',
      entity: { Id: 'dept-2' },
      keyword: 'x',
    });
    expect(res.status).toBe(200);
    expect(upstream('Department_UpdateDeptWard', 'ack')).toEqual({
      keyValue: 'dept-1',
      wardList: 'BQ02,BQ01',
    });
  });
});

describe('dot2511 A058/A062 GetWardInfo validator đọc + typed Node', () => {
  it('thiếu khoa/alias lệch -> 400 không upstream ([] giả); hợp lệ cắt audit, chuẩn hóa departmentId', async () => {
    for (const body of [
      {} as Record<string, string>,
      { departmentId: '  ' },
      { departmentId: 'dept-1', keyValue: 'dept-2' },
      { departmentId: 'dept-1', id: '' },
    ]) {
      const res = await get(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();

    callBaseMock.mockResolvedValue([wardNode('BQ01', 'Khu A', 1)]);
    const res = await get({
      keyValue: ' dept-1 ',
      OrganizeId: 'org-khac',
      CreatorCode: 'ke-gian',
      page: '9',
      keyword: 'x',
    });
    expect(res.status).toBe(200);
    expect(upstream('Department_GetWardInfo', 'rows')).toEqual({
      departmentId: 'dept-1',
    });
  });

  it('typed rows: Node gốc đúng 12 field qua, lệch spec fail-closed', () => {
    const schema = baseRowsSchemaForAction('Department_GetWardInfo');
    const good = [wardNode('BQ02', 'Khu B', 0), wardNode('BQ01', 'Khu A', 2)];
    expect(schema.parse(good)).toEqual(good);
    expect(schema.parse([])).toEqual([]);
    for (const bad of [
      [{}],
      [{ ...wardNode('BQ01', 'Khu A', 1), checkstate: '1' }],
      [{ ...wardNode('BQ01', 'Khu A', 1), value: 'BQ99' }],
      [{ ...wardNode('BQ01', 'Khu A', 1), parentId: 'BQ00' }],
      [{ ...wardNode('BQ01', 'Khu A', 1), showcheck: false }],
      [{ ...wardNode('BQ01', 'Khu A', 1), hasChildren: true }],
      [{ ...wardNode('BQ,01', 'Khu A', 1), value: 'BQ,01' }],
      [{ ...wardNode('BQ01', '  ', 1) }],
      [{ ...wardNode('BQ01', 'Khu A', 1), CreatorCode: 'ke-gian' }],
      [{ ...wardNode('BQ01', 'Khu A', 1), img: 'x.png' }],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('client typed read: cờ cây/checkstate/id lệch spec ném lỗi, giữ thứ tự + nhãn text gốc', () => {
    const out = wardSelectionFromRows([
      wardNode('BQ02', 'Khu B', 0),
      wardNode('BQ01', 'Khu A', 1),
    ]);
    expect(out.options).toEqual([
      { code: 'BQ02', name: 'Khu B' },
      { code: 'BQ01', name: 'Khu A' },
    ]);
    expect(out.selected).toEqual(['BQ01']);
    for (const bad of [
      [{ ...wardNode('BQ01', 'Khu A', 1), showcheck: false }],
      [{ ...wardNode('BQ01', 'Khu A', 1), hasChildren: true }],
      [{ ...wardNode('BQ01', 'Khu A', 1), parentId: 'BQ00' }],
      [{ ...wardNode('BQ01', 'Khu A', 1), checkstate: '1' }],
      [{ ...wardNode('BQ01', 'Khu A', 1), id: 5, value: 5 }],
      [{ ...wardNode('BQ01', 'Khu A', 1), CreatorCode: 'ke-gian' }],
      [{ ...wardNode('BQ01', 'Khu A', 1), img: 'x.png' }],
    ]) {
      expect(() => wardSelectionFromRows(bad), JSON.stringify(bad)).toThrow();
    }
  });

  it('nhãn/thứ tự panel gốc: tiêu đề modal -> chọn khoa -> checkbox khu -> lưu', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/app/to-chuc/khoa-phong/DeptWardClient.tsx'),
      'utf8',
    );
    const order = [
      'Thông tin khu bệnh',
      'dept-ward-dept',
      'Khu bệnh liên kết',
      'dept-ward-save',
      'Lưu liên kết khu bệnh',
    ].map((label) => src.indexOf(label));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});
