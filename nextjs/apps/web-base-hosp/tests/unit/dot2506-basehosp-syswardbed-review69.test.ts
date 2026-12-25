import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2506 review vòng 69 slice 3 (SysWardBed A328 Form, Index
 * A332 liên quan; Views/SysWardBed gốc): Form Tổ chức* (org
 * phiên thay select gốc — residual), Mã khu bệnh* (bqCode select
 * GetWardBindSelect), Phòng bệnh* (bfCode select
 * SysWardRoom/GetWardRoomValidSelect theo khu), Mã* (cwCode, tự
 * sinh GetNewFieldUniqueValue blocked — nhập tay), Tên* (cwmc),
 * Loại giường bệnh* (cwlx 1 Nam/2 Nữ/3 Hỗn hợp), Cấp giường
 * bệnh* (cwdj dict BedGrade), Hiệu lực zt checkbox mặc định
 * tích. Khối jcbz Cờ thêm giường + 4 phí cwf/djyyjsf/bszlf/
 * yymjkqjhf nằm trong comment Razor @*...*@ (không render,
 * không required; controller gốc ép jcbz vắng -> "0", API
 * ApplyFlag jcbz tạo mới mặc định "0", sửa vắng giữ overlay).
 * Index tìm Mã/Tên, chỉ Tạo mới/Sửa (không Xóa), cột Mã/Tên/Khu
 * bệnh (bqmc)/Phòng bệnh (bfNo)/Loại giường bệnh/Hiệu lực/
 * audit. Next cũ: mã/tên đứng trước khu/phòng, nhãn Mã giường/
 * Tên giường, hiện jcbz + 4 phí required (chặn tạo giường hợp
 * lệ gốc), có nút Xóa thừa. Đọc GetGridJson/GetFormJson/
 * GetWardBindSelect chưa validator (Keyword/Page/KeyInt upstream
 * ưu tiên/ép thầm, thiếu khóa trả row đầu/null giả, orgId/field
 * lạ lên upstream). Submit dot-2461 đã ép required/cwlx/phí/
 * jcbz/px/zt/sfzy/khóa nhưng audit CreateTime/LastModifyTime
 * client khai còn lọt (Create() không đóng LastModifyTime),
 * field lạ VO bqmc/bfNo Ent bỏ lặng lẽ, alias trùng khác
 * hoa/thường lệch giá trị last-wins, entity/Entity trùng mơ hồ,
 * nhãn lỗi Mã/Tên giường bệnh lệch Form gốc Mã/Tên.
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import {
  basePagedSchemaForAction,
  baseRowSchemaForAction,
  baseRowsSchemaForAction,
} from '@/lib/base-api';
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

function cookie(): string {
  const { id } = createSession(operator);
  return `${SESSION_COOKIE}=${id}`;
}

function get(action: string, qs: string): Promise<Response> {
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?action=${action}&${qs}`, {
      headers: { cookie: cookie() },
    }),
  );
}

function post(body: Record<string, unknown>): Promise<Response> {
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      headers: { cookie: cookie(), 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'SysWardBed_SubmitForm', ...body }),
    }),
  );
}

function upstream(action: string, kind: string): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [called, payload, ctx, calledKind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(called).toBe(action);
  expect(ctx.organizeId).toBe('org-top');
  expect(calledKind).toBe(kind);
  return payload;
}

const VALID = {
  bqCode: 'BQ01',
  bfCode: 'BF01',
  cwCode: 'CW01',
  cwmc: 'Giường 01',
  cwlx: '1',
  cwdj: '1',
};

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ rows: [], total: 0, page: 1, records: 0 });
});

describe('dot-2506 SysWardBed validator BFF đọc', () => {
  it('GetGridJson hợp lệ: trim keyword, page/rows số, bỏ field lạ/orgId', async () => {
    const res = await get(
      'SysWardBed_GetGridJson',
      'keyword=%20CW01%20&page=2&rows=20&sidx=cwCode&zt=0&orgId=org-khac&organizeId=org-khac',
    );
    expect(res.status).toBe(200);
    expect(upstream('SysWardBed_GetGridJson', 'paged')).toEqual({
      keyword: 'CW01',
      page: 2,
      rows: 20,
    });
  });

  it('GetGridJson keyword alias khớp nhau qua, lệch/rác -> 400 không upstream', async () => {
    const ok = await get(
      'SysWardBed_GetGridJson',
      'keyword=CW01&key=CW01&keyWord=CW01&page=1&rows=20',
    );
    expect(ok.status).toBe(200);
    expect(upstream('SysWardBed_GetGridJson', 'paged')).toEqual({
      keyword: 'CW01',
      page: 1,
      rows: 20,
    });
    callBaseMock.mockClear();
    for (const qs of [
      'keyword=CW01&key=CW02',
      'keyword=CW01&keyWord=CW02',
      `keyword=${'x'.repeat(201)}`,
      'page=0',
      'page=-1',
      'page=1.5',
      'page=abc',
      'rows=0',
      'rows=501',
      'rows=abc',
      'pagination=%7B%22page%22%3A2%7D',
    ]) {
      const res = await get('SysWardBed_GetGridJson', qs);
      expect(res.status, qs).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('GetFormJson khóa cwId/keyValue nguyên dương nhất quán, bỏ orgId/field lạ', async () => {
    const res = await get(
      'SysWardBed_GetFormJson',
      'keyValue=7&orgId=org-khac&zt=0',
    );
    expect(res.status).toBe(200);
    expect(upstream('SysWardBed_GetFormJson', 'row')).toEqual({ cwId: 7 });
    callBaseMock.mockClear();
    const res2 = await get('SysWardBed_GetFormJson', 'cwId=7&keyValue=7');
    expect(res2.status).toBe(200);
    expect(upstream('SysWardBed_GetFormJson', 'row')).toEqual({ cwId: 7 });
    callBaseMock.mockClear();
    for (const qs of [
      '',
      'cwId=',
      'cwId=0',
      'cwId=-1',
      'cwId=abc',
      'cwId=1.5',
      'keyValue=0',
      'cwId=7&keyValue=8',
      'orgId=org-top',
    ]) {
      const bad = await get('SysWardBed_GetFormJson', qs);
      expect(bad.status, qs).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('GetWardBindSelect không nhận orgId client (org phiên), bỏ field lạ', async () => {
    callBaseMock.mockResolvedValue([]);
    const res = await get(
      'SysWardBed_GetWardBindSelect',
      'orgId=org-khac&organizeId=org-khac&zt=0',
    );
    expect(res.status).toBe(200);
    expect(upstream('SysWardBed_GetWardBindSelect', 'rows')).toEqual({});
  });
});

describe('dot-2506 SysWardBed submit cắt audit/identity + chặn field lạ/alias', () => {
  it('cắt audit/identity client khai khỏi entity', async () => {
    const res = await post({
      entity: {
        ...VALID,
        OrganizeId: 'org-khac',
        CreatorCode: 'hacker',
        CreateTime: '1999-01-01 00:00:00',
        LastModifierCode: 'hacker',
        LastModifyTime: '2999-01-01 00:00:00',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream('SysWardBed_SubmitForm', 'ack').entity).toEqual({
      ...VALID,
      zt: '1',
    });
  });

  it('field lạ VO/unknown + entity/Entity trùng -> 400; Entity đơn chuẩn hóa', async () => {
    for (const body of [
      { entity: { ...VALID, bqmc: 'Khu A' } },
      { entity: { ...VALID, bfNo: '101' } },
      { entity: { ...VALID, AllowEdit: true } },
      { entity: VALID, Entity: VALID },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    const ok = await post({ Entity: { ...VALID, zt: '1' } });
    expect(ok.status).toBe(200);
    expect(upstream('SysWardBed_SubmitForm', 'ack').entity).toEqual({
      ...VALID,
      zt: '1',
    });
  });

  it('alias trùng khác hoa/thường: lệch giá trị 400, khớp gộp khóa chuẩn', async () => {
    for (const body of [
      { entity: { ...VALID, CWCODE: 'CW02' } },
      { entity: { ...VALID, zt: '1', ZT: '0' } },
      { entity: { ...VALID, cwf: '100', CWF: '200' } },
      { keyValue: '7', entity: { cwId: 7, CWID: 8, zt: '1' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    const ok = await post({
      entity: { ...VALID, CWCODE: ' CW01 ', zt: '1', ZT: true },
    });
    expect(ok.status).toBe(200);
    expect(upstream('SysWardBed_SubmitForm', 'ack').entity).toEqual({
      ...VALID,
      zt: '1',
    });
  });

  it('nhãn lỗi đúng Form gốc Mã/Tên (không Mã/Tên giường bệnh)', async () => {
    const noCode = await post({
      entity: { bqCode: 'BQ01', bfCode: 'BF01', cwmc: 'G1', cwlx: '1', cwdj: '1' },
    });
    expect(noCode.status).toBe(400);
    expect(((await noCode.json()) as { error: string }).error).toBe(
      'Vui lòng nhập Mã',
    );
    const noName = await post({
      entity: { bqCode: 'BQ01', bfCode: 'BF01', cwCode: 'CW01', cwlx: '1', cwdj: '1' },
    });
    expect(noName.status).toBe(400);
    expect(((await noName.json()) as { error: string }).error).toBe(
      'Vui lòng nhập Tên',
    );
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tạo mới không jcbz/phí (comment gốc) qua; phí/jcbz có mặt vẫn kiểm dạng', async () => {
    const res = await post({ entity: { ...VALID, zt: '1' } });
    expect(res.status).toBe(200);
    expect(upstream('SysWardBed_SubmitForm', 'ack').entity).toEqual({
      ...VALID,
      zt: '1',
    });
    callBaseMock.mockClear();
    for (const body of [
      { entity: { ...VALID, cwf: 'abc' } },
      { entity: { ...VALID, jcbz: 'yes' } },
    ]) {
      const bad = await post(body);
      expect(bad.status).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

describe('dot-2506 trang giường bệnh nhãn/thứ tự gốc', () => {
  const page = readFileSync(
    join(process.cwd(), 'src/app/thanh-toan/giuong-benh/page.tsx'),
    'utf8',
  );
  const fieldsSeg = page.slice(page.indexOf('fields: ['), page.indexOf('], formAction'));

  it('form đúng thứ tự gốc khu/phòng/mã/tên/loại/cấp/hiệu lực, nhãn Mã/Tên', () => {
    const formOrder = ['bqCode', 'bfCode', 'cwCode', 'cwmc', 'cwlx', 'cwdj', 'zt'];
    const idx = formOrder.map((n) => fieldsSeg.indexOf(`name: '${n}'`));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
    expect(fieldsSeg).toContain("{ name: 'cwCode', label: 'Mã', required: true, placeholder: '' }");
    expect(fieldsSeg).toContain("{ name: 'cwmc', label: 'Tên', required: true, placeholder: '' }");
    expect(fieldsSeg).not.toContain('Mã giường');
    expect(fieldsSeg).not.toContain('Tên giường');
  });

  it('lưới đúng cột gốc Mã/Tên/Khu bệnh/Phòng bệnh/Loại/Hiệu lực/audit', () => {
    const gridOrder = [
      'cwCode', 'cwmc', 'bqmc', 'bfNo', 'cwlx', 'zt',
      'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime',
    ];
    const idx = gridOrder.map((n) => fieldsSeg.indexOf(`name: '${n}'`));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
  });

  it('không jcbz form, 4 phí chỉ cột lưới hideInForm (dot-2606), không nút Xóa', () => {
    expect(fieldsSeg).not.toContain("name: 'jcbz'");
    for (const n of ['cwf', 'djyyjsf', 'bszlf', 'yymjkqjhf']) {
      expect(fieldsSeg).toContain(`name: '${n}'`);
      expect(fieldsSeg).toMatch(new RegExp(`name: '${n}'[^}]*hideInForm: true`));
    }
    expect(page).not.toContain('deleteAction:');
    expect(page).toContain("keywordPlaceholder: 'Mã/Tên'");
    expect(page).toContain("optionsDependsOn: 'bqCode'");
    expect(page).toContain("dictCode: 'BedGrade'");
  });
});

describe('dot-2506 typed đọc SysWardBed', () => {
  const row = {
    cwId: 7,
    OrganizeId: 'org-1',
    cwCode: 'CW01',
    cwmc: 'Giường 01',
    bqCode: 'BQ01',
    jcbz: '0',
    cwf: null,
    djyyjsf: null,
    bszlf: null,
    yymjkqjhf: null,
    CreatorCode: '000000',
    CreateTime: '2026-01-01 00:00:00',
    LastModifyTime: null,
    LastModifierCode: null,
    zt: '1',
    px: null,
    bfCode: 'BF01',
    cwlx: '1',
    sfzy: null,
    cwdj: '1',
    bqmc: 'Khu A',
    bfNo: '101',
  };

  it('grid/form VO đúng qua, dòng lệch chặn; select khu Node typed', () => {
    expect(basePagedSchemaForAction('SysWardBed_GetGridJson').safeParse([row]).success).toBe(true);
    expect(basePagedSchemaForAction('SysWardBed_GetGridJson').safeParse([]).success).toBe(true);
    expect(baseRowSchemaForAction('SysWardBed_GetFormJson').safeParse(row).success).toBe(true);
    for (const bad of [{}, { ...row, cwId: '7' }, { ...row, OrganizeId: null }, { ...row, cwlx: 1 }]) {
      expect(baseRowSchemaForAction('SysWardBed_GetFormJson').safeParse(bad).success).toBe(false);
    }
    const node = {
      id: 'BQ01', text: 'Khu A', value: 'BQ01', parentId: '0',
      isexpand: true, complete: true, showcheck: true, checkstate: 0,
      hasChildren: false, img: null, Ex1: null, Code: null, Ex3: null,
    };
    const select = baseRowsSchemaForAction('SysWardBed_GetWardBindSelect');
    expect(select.safeParse([node]).success).toBe(true);
    expect(select.safeParse([]).success).toBe(true);
    expect(select.safeParse([{}]).success).toBe(false);
    expect(select.safeParse([{ ...node, value: 'BQ02' }]).success).toBe(false);
  });
});
