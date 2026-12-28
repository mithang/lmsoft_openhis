import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2500 review vòng 67 slice 3 (SysMedicineFormulation
 * A474 Index/A475 Form kế thừa PARTIAL, chờ ký nhóm route chết —
 * không tự promote): Index gốc HOSP.Web Views/
 * SysMedicineFormulation/Index.cshtml placeholder
 * "Tên/Mã/Mã đầu chữ", cột Tên(jxmc)/Mã(jxCode)/Mã đầu chữ(py)/
 * Hiệu lực(zt)/Người tạo/Thời gian tạo/Sửa cuối/Thời gian sửa
 * cuối/Thứ tự(px cuối); Form gốc Areas/.../Form.cshtml Tên* +
 * Mã* + Mã đầu chữ* + Thứ tự(px trước zt) + Trạng thái checkbox
 * Hiệu lực. Controller gốc: GetGridJson(Pagination, keyword),
 * GetListSelectJson(keyword) (repo GetValidList select * xt_ypjx
 * zt='1' order py), GetFormJson(keyValue), submitForm(entity,
 * keyValue). HOSP.API: Keyword(r) ưu tiên lặng lẽ
 * keyword/keyWord/key + P ép mảng->csv/bool/số/object thành
 * chuỗi tìm rác, Page(r) page/rows rác ép thầm về 1/15/clamp
 * 500, FindEntity(KeyInt) thiếu khóa -> null giả, KeyInt
 * ExtraToken không phân biệt hoa/thường nhưng BFF dot-2435 chỉ
 * quét đúng 'keyValue'/'id' và không so keyValue vs id /
 * entity.jxId (UI sửa gửi cả keyValue + entity.jxId), audit
 * LastModifyTime client khai lọt Insert (Create() chỉ đóng
 * CreatorCode/CreateTime/zt, ForceIdentity chỉ Creator/
 * LastModifier). GetListSelectJson kind 'rows' chưa typed —
 * BaseRowsSchema cho [{}]/{jxId:"1"} qua như select thật.
 * Trang Next cũ: Mã dạng bào chế trước Tên, zt nhãn Trạng thái,
 * px trước audit. Fix: validator đọc BFF fail-closed
 * keyword/page-rows/khóa + chỉ giữ tham số gốc, submit khóa
 * mọi hoa/thường nhất quán + entity.jxId khớp + cắt audit,
 * typed select tái dùng spec entity, nhãn/thứ tự cột+form gốc
 * (px khai 2 lần hideInTable/hideInForm như dot-2495).
 * callBase mock: không chạm upstream, không ghi DB thật.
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
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { validateSysMedicineFormulationRead } from '@/lib/sys-medicine-formulation';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
};

const VALID = { jxmc: 'Viên nén', jxCode: 'VN01', py: 'VN', zt: '1' };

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

function get(action: string, params: Record<string, string>): Promise<Response> {
  const { id } = createSession(operator);
  const qs = new URLSearchParams({ action, ...params });
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${qs.toString()}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(action: string): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [calledAction, payload, ctx] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(calledAction).toBe(action);
  expect(ctx.organizeId).toBe('org-top');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ rows: [], total: 0, page: 1, records: 0 });
});

describe('dot2500 đọc SysMedicineFormulation fail-closed', () => {
  it('GetGridJson hợp lệ: trim keyword, page/rows số, bỏ field lạ', async () => {
    const res = await get('SysMedicineFormulation_GetGridJson', {
      keyword: '  VN ',
      page: '2',
      rows: '20',
      organizeId: 'org-khac',
      zt: '0',
    });
    expect(res.status).toBe(200);
    expect(upstream('SysMedicineFormulation_GetGridJson')).toEqual({
      keyword: 'VN',
      page: 2,
      rows: 20,
    });
  });

  it('GetGridJson keyword alias lệch nhau / page-rows rác -> 400, không upstream', async () => {
    const cases: Record<string, string>[] = [
      { keyword: 'VN', key: 'XX' },
      { keyword: 'VN', keyWord: 'XX' },
      { keyword: 'x'.repeat(201) },
      { page: '0' },
      { page: '-1' },
      { page: '1.5' },
      { page: 'abc' },
      { rows: '0' },
      { rows: '501' },
      { rows: 'abc' },
    ];
    for (const params of cases) {
      const res = await get('SysMedicineFormulation_GetGridJson', params);
      expect(res.status, JSON.stringify(params)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    // keyword/page không phải chuỗi/số (P ép csv/JSON) chặn ở validator.
    for (const body of [
      { keyword: ['VN', 'XX'] },
      { keyword: true },
      { keyword: { q: 'VN' } },
      { page: [1] },
      { rows: { n: 20 } },
    ]) {
      expect(
        validateSysMedicineFormulationRead(
          'SysMedicineFormulation_GetGridJson',
          { ...body },
        ),
        JSON.stringify(body),
      ).not.toBeNull();
    }
  });

  it('GetListSelectJson: keyword trim/bỏ field lạ; alias lệch -> 400', async () => {
    const res = await get('SysMedicineFormulation_GetListSelectJson', {
      keyword: ' VN ',
      page: '3',
    });
    expect(res.status).toBe(200);
    expect(upstream('SysMedicineFormulation_GetListSelectJson')).toEqual({
      keyword: 'VN',
    });

    callBaseMock.mockClear();
    const bad = await get('SysMedicineFormulation_GetListSelectJson', {
      keyword: 'VN',
      key: 'XX',
    });
    expect(bad.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('GetFormJson thiếu/lệch khóa -> 400 thay vì null giả; hợp lệ chỉ giữ keyValue', async () => {
    const cases: Record<string, string>[] = [
      {},
      { keyValue: '' },
      { keyValue: 'abc' },
      { keyValue: '0' },
      { keyValue: '-3' },
      { keyValue: '5', id: '6' },
    ];
    for (const params of cases) {
      const res = await get('SysMedicineFormulation_GetFormJson', params);
      expect(res.status, JSON.stringify(params)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();

    const res = await get('SysMedicineFormulation_GetFormJson', {
      KEYVALUE: '5',
      keyword: 'VN',
    });
    expect(res.status).toBe(200);
    expect(upstream('SysMedicineFormulation_GetFormJson')).toEqual({
      keyValue: 5,
    });
  });
});

describe('dot2500 submit SysMedicineFormulation khóa/audit fail-closed', () => {
  it('khóa khác hoa/thường là sửa thật: thiếu trường vẫn qua overlay', async () => {
    const res = await post('SysMedicineFormulation_SubmitForm', {
      KEYVALUE: '5',
      entity: { zt: '0' },
    });
    expect(res.status).toBe(200);
    expect(upstream('SysMedicineFormulation_SubmitForm')).toEqual({
      KEYVALUE: '5',
      entity: { zt: '0' },
    });
  });

  it('keyValue/id lệch nhau hoặc entity.jxId lệch/tạo mới có jxId -> 400', async () => {
    for (const body of [
      { keyValue: 5, id: 6, entity: { ...VALID } },
      { keyValue: '5', ID: '6', entity: { ...VALID } },
      { keyValue: 5, entity: { ...VALID, jxId: 6 } },
      { keyValue: 5, entity: { ...VALID, JXID: '6' } },
      { entity: { ...VALID, jxId: 5 } },
      { keyValue: 5, entity: { ...VALID, jxId: 'abc' } },
    ]) {
      const res = await post('SysMedicineFormulation_SubmitForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa đúng UI: keyValue + entity.jxId chuỗi khớp -> qua, jxId ép số', async () => {
    const res = await post('SysMedicineFormulation_SubmitForm', {
      keyValue: '5',
      entity: { ...VALID, jxId: '5' },
    });
    expect(res.status).toBe(200);
    expect(upstream('SysMedicineFormulation_SubmitForm')).toEqual({
      keyValue: '5',
      entity: { ...VALID, jxId: 5 },
    });
  });

  it('cắt audit client khai khỏi entity (server đóng dấu)', async () => {
    const res = await post('SysMedicineFormulation_SubmitForm', {
      entity: {
        ...VALID,
        CreatorCode: 'gia-mao',
        CreateTime: '2099-01-01 00:00:00',
        LastModifierCode: 'gia-mao',
        LastModifyTime: '2099-01-01 00:00:00',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream('SysMedicineFormulation_SubmitForm')).toEqual({
      entity: { ...VALID },
    });
  });
});

const SELECT_ROW = {
  jxId: 5,
  jxCode: 'VN01',
  jxmc: 'Viên nén',
  py: 'VN',
  zt: '1',
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifierCode: null,
  LastModifyTime: null,
  px: null,
};

describe('dot2500 select SysMedicineFormulation typed fail-closed', () => {
  const schema = baseRowsSchemaForAction(
    'SysMedicineFormulation_GetListSelectJson',
  );

  it('registry typed rows chứa action select dạng bào chế', () => {
    expect(BASE_TYPED_ROWS_ACTIONS).toContain(
      'SysMedicineFormulation_GetListSelectJson',
    );
  });

  it('entity đúng/rỗng thật giữ nguyên; dòng rác bị chặn', () => {
    expect(schema.parse([SELECT_ROW])).toEqual([SELECT_ROW]);
    expect(schema.parse([])).toEqual([]);
    for (const bad of [
      [{}],
      [{ ...SELECT_ROW, jxId: '5' }],
      [{ ...SELECT_ROW, jxmc: 5 }],
      [{ ...SELECT_ROW, zt: 1 }],
      [{ ...SELECT_ROW, px: 1.5 }],
      [{ ...SELECT_ROW, CreateTime: null }],
      [{ ...SELECT_ROW, py: undefined }],
      null,
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });
});

describe('dot2500 nhãn/thứ tự cột+form gốc trang dạng bào chế', () => {
  const unitDir = dirname(fileURLToPath(import.meta.url));
  const appRoot = join(unitDir, '../..');
  const repoRoot = join(appRoot, '../../..');
  const page = readFileSync(
    join(appRoot, 'src/app/du-lieu-co-ban/dang-bao-che/page.tsx'),
    'utf8',
  );

  it('gốc Index/Form đúng nhãn + thứ tự đã đối chiếu', () => {
    const index = readFileSync(
      join(
        repoRoot,
        'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysMedicineFormulation/Index.cshtml',
      ),
      'utf8',
    );
    expect(index).toContain('placeholder="Tên/Mã/Mã đầu chữ"');
    const colNames = [
      ...index.matchAll(/label: ['"]([^'"]+)['"], name: ['"]([^'"]+)['"]/g),
    ].map((m) => `${m[2]}:${m[1]}`);
    expect(colNames).toEqual([
      'jxId:Khóa chính',
      'jxmc:Tên',
      'jxCode:Mã',
      'py:Mã đầu chữ',
      'zt:Hiệu lực',
      'CreatorCode:Người tạo',
      'CreateTime:Thời gian tạo',
      'LastModifierCode:Sửa cuối',
      'LastModifyTime:Thời gian sửa cuối',
      'px:Thứ tự',
    ]);

    const form = readFileSync(
      join(
        repoRoot,
        'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Areas/PharmacyDrugStorage/Views/SysMedicineFormulation/Form.cshtml',
      ),
      'utf8',
    );
    const formNames = [...form.matchAll(/<input id="([^"]+)"/g)].map((m) => m[1]);
    expect(formNames).toEqual(['jxmc', 'jxCode', 'py', 'px', 'zt']);
  });

  it('FE fields: form Tên/Mã/Mã đầu chữ/Thứ tự/Hiệu lực, lưới px cuối sau audit', () => {
    expect(page).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    const fieldsAt = page.indexOf('fields: [');
    const fieldsEnd = page.indexOf('], formAction', fieldsAt);
    const fields = page.slice(fieldsAt, fieldsEnd);
    const entries = [...fields.matchAll(/\{ name: '([^']+)', label: '([^']+)'([^}]*)\}/g)].map(
      (m) => ({ name: m[1], label: m[2], rest: m[3] }),
    );
    expect(entries.map((e) => `${e.name}:${e.label}`)).toEqual([
      'jxmc:Tên',
      'jxCode:Mã',
      'py:Mã đầu chữ',
      'px:Thứ tự',
      'zt:Hiệu lực',
      'CreatorCode:Người tạo',
      'CreateTime:Thời gian tạo',
      'LastModifierCode:Sửa cuối',
      'LastModifyTime:Thời gian sửa cuối',
      'px:Thứ tự',
    ]);
    // px form-only trước zt, px cột-only cuối lưới: mỗi phía 1 px.
    expect(entries[3].rest).toContain('hideInTable: true');
    expect(entries[9].rest).toContain('hideInForm: true');
    expect(entries.slice(0, 3).every((e) => e.rest.includes('required: true'))).toBe(
      true,
    );
  });
});
