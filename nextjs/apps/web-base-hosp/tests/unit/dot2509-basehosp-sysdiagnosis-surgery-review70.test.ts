import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2509 review vòng 70 slice 3 (SysDiagnosis A246 Surgery +
 * A247 SurgeryFrom): Surgery.cshtml gốc lưới Mã bản quốc gia lâm
 * sàng/Tên bản quốc gia lâm sàng/Tên phẫu thuật bản BHYT/Mã phẫu
 * thuật bản BHYT/Cấp phẫu thuật/Loại phẫu thuật (formatter
 * EnumSSLX 0..3)/Mã đầu chữ/Hiệu lực, tìm Tên/Mã/Mã đầu chữ, chỉ
 * Tạo mới/Sửa; SurgeryFrom.cshtml form Mã bản quốc gia lâm
 * sàng (bắt buộc)/Tên phẫu thuật bản quốc gia lâm sàng (bắt buộc)/Mã phẫu thuật
 * BHYT/Tên phẫu thuật BHYT/Cấp phẫu thuật (bắt buộc) 1-3/Loại phẫu
 * thuật (bắt buộc) EnumSSLX/Mã đầu chữ (bắt buộc)/Trạng thái zt checkbox Hiệu lực.
 * HOSP.API SurgeryGetGridJson Page(r,"id desc")+Keyword(r)
 * (keyword/keyWord/key ưu tiên lặng lẽ, page/rows rác ép thầm,
 * rows>500 cắt 500), SurgeryUpGetGridJson FindEntity(KeyInt(r))
 * thiếu/lệch khóa -> row null giả, SurSubmitForm Ent overlay +
 * NormalizeBoolFlag/ApplyFlag zt + ForceIdentity, repo chỉ chặn
 * trùng ssm, keyValue<=0 rơi nhánh tạo nhưng ForceIdentity coi
 * sửa. Validator dot-2466 đã ép required/enum/zt nhưng đọc chưa
 * validator, submit khóa alias lệch/<=0, entity.id lệch/tạo mới,
 * entity/Entity trùng, alias entity lệch giá trị last-wins,
 * audit-date/field lạ (kể cả sslxmc không có trong form) còn lên
 * upstream, schema Surgery passthrough + id không dương qua như
 * bản ghi thật, nhãn/thứ tự form BHYT lệch gốc. Vòng này ép
 * fail-closed cả đọc/submit, cắt audit, chặn field lạ, khóa
 * alias nhất quán gộp khóa chuẩn, typed strict đúng
 * SurgeryEntity (10 prop, không audit), nhãn/thứ tự lưới+form
 * gốc. callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { basePagedSchemaForAction, baseRowSchemaForAction } from '@/lib/base-api';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
};
const SURGERY = {
  ssm: 'SS01',
  ssmc: 'Phẫu thuật 1',
  ssm_yb: 'YB01',
  ssmc_yb: 'Phẫu thuật BHYT 1',
  ssjb: '2',
  sslx: '3',
  pym: 'SS',
  zt: '1',
};
const ROW = {
  id: 7,
  ssm: 'SS01',
  ssmc: 'Phẫu thuật 1',
  ssjb: 2,
  sslx: '3',
  sslxmc: null,
  pym: 'SS',
  zt: true,
  ssm_yb: null,
  ssmc_yb: null,
};

function cookie(): string {
  const { id } = createSession(operator);
  return `${SESSION_COOKIE}=${id}`;
}

function get(
  action: string,
  params: Record<string, string | undefined>,
): Promise<Response> {
  const qs = new URLSearchParams({ action });
  for (const [k, v] of Object.entries(params)) if (v !== undefined) qs.set(k, v);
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
      body: JSON.stringify({ action: 'SysDiagnosis_SurSubmitForm', ...body }),
    }),
  );
}

function upstream(action: string, kind: string): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [called, payload, , calledKind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    unknown,
    string,
  ];
  expect(called).toBe(action);
  expect(calledKind).toBe(kind);
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ rows: [], total: 0, page: 1, records: 0 });
});

describe('dot2509 Surgery validator BFF đọc A246/A247', () => {
  it('SurgeryGetGridJson hợp lệ: trim keyword, page/rows chuẩn, bỏ field lạ', async () => {
    const res = await get('SysDiagnosis_SurgeryGetGridJson', {
      keyword: '  SS01 ',
      page: '1',
      rows: '20',
      sidx: 'ssm',
      organizeId: 'org-khac',
      zt: '0',
    });
    expect(res.status).toBe(200);
    expect(upstream('SysDiagnosis_SurgeryGetGridJson', 'paged')).toEqual({
      keyword: 'SS01',
      page: 1,
      rows: 20,
    });
  });

  it('keyword alias nhất quán gộp keyword; lệch/quá dài, page/rows rác -> 400', async () => {
    const ok = await get('SysDiagnosis_SurgeryGetGridJson', {
      keyWord: 'SS01',
      key: ' SS01 ',
      page: '2',
      rows: '500',
    });
    expect(ok.status).toBe(200);
    expect(upstream('SysDiagnosis_SurgeryGetGridJson', 'paged')).toEqual({
      keyword: 'SS01',
      page: 2,
      rows: 500,
    });
    callBaseMock.mockClear();
    for (const params of [
      { keyword: 'SS01', keyWord: 'SS02' },
      { keyword: 'x'.repeat(201) },
      { page: '0' },
      { page: 'abc' },
      { page: '1.5' },
      { rows: '0' },
      { rows: '501' },
      { rows: '-1' },
    ]) {
      const res = await get('SysDiagnosis_SurgeryGetGridJson', params);
      expect(res.status, JSON.stringify(params)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('SurgeryUpGetGridJson khóa nguyên dương nhất quán, thiếu/lệch -> 400', async () => {
    const ok = await get('SysDiagnosis_SurgeryUpGetGridJson', {
      id: '7',
      keyValue: ' 7 ',
      keyword: 'SS01',
    });
    expect(ok.status).toBe(200);
    expect(upstream('SysDiagnosis_SurgeryUpGetGridJson', 'row')).toEqual({
      keyValue: 7,
    });
    callBaseMock.mockClear();
    for (const params of [
      {},
      { keyValue: '' },
      { keyValue: '0' },
      { keyValue: '-1' },
      { keyValue: 'abc' },
      { keyValue: '7', id: '8' },
      { KeyValue: '7', ID: '8' },
    ]) {
      const res = await get('SysDiagnosis_SurgeryUpGetGridJson', params);
      expect(res.status, JSON.stringify(params)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

describe('dot2509 SurSubmitForm khóa/alias/audit/field lạ', () => {
  it('khóa <=0/lệch alias, entity.id lệch hoặc có khi tạo -> 400', async () => {
    for (const body of [
      { keyValue: 0, entity: { ...SURGERY } },
      { keyValue: -1, entity: { ...SURGERY } },
      { keyValue: 7, id: 8, entity: { ...SURGERY } },
      { KeyValue: 7, keyValue: 8, entity: { ...SURGERY } },
      { keyValue: 7, entity: { id: 8, zt: '0' } },
      { entity: { id: 7, ...SURGERY } },
      { keyValue: 7, entity: { ID: '7', id: 8, zt: '0' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('entity/Entity trùng, alias entity lệch, field lạ/sslxmc -> 400', async () => {
    for (const body of [
      { entity: { ...SURGERY }, Entity: { ...SURGERY } },
      { entity: { ...SURGERY, SSM: 'SS02' } },
      { entity: { ...SURGERY, ssjb: 2, SSJB: '3' } },
      { entity: { ...SURGERY, foo: 'x' } },
      { entity: { ...SURGERY, sslxmc: 'Phẫu thuật' } },
      { entity: { ...SURGERY, AllowEdit: true } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('alias nhất quán gộp khóa chuẩn, cắt audit/identity client khai', async () => {
    const res = await post({
      entity: {
        SSM: ' SS01 ',
        ssm: 'SS01',
        ssmc: ' Phẫu thuật 1 ',
        ssm_yb: 'YB01',
        ssmc_yb: 'Phẫu thuật BHYT 1',
        SSJB: 2,
        sslx: '3',
        PYM: 'SS',
        ZT: '1',
        CreateTime: '2020-01-01',
        LastModifyTime: '2020-01-02',
        CreatorCode: 'gia',
        OrganizeId: 'org-khac',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream('SysDiagnosis_SurSubmitForm', 'ack')).toEqual({
      entity: { ...SURGERY },
    });
  });

  it('sửa hợp lệ giữ keyValue + entity.id khớp', async () => {
    const res = await post({ keyValue: '7', entity: { id: '7', zt: '0' } });
    expect(res.status).toBe(200);
    expect(upstream('SysDiagnosis_SurSubmitForm', 'ack')).toEqual({
      keyValue: '7',
      entity: { id: 7, zt: '0' },
    });
  });
});

describe('dot2509 Surgery typed strict + nhãn/thứ tự gốc', () => {
  it('row/paged đúng SurgeryEntity qua, legacy ssjb 0/zt false qua', () => {
    const row = baseRowSchemaForAction('SysDiagnosis_SurgeryUpGetGridJson');
    expect(row.safeParse(ROW).success).toBe(true);
    expect(
      row.safeParse({ ...ROW, ssjb: 0, zt: false, ssm: null, sslx: null }).success,
    ).toBe(true);
    const paged = basePagedSchemaForAction('SysDiagnosis_SurgeryGetGridJson');
    expect(
      paged.safeParse({ rows: [ROW], total: 1, page: 1, records: 1 }).success,
    ).toBe(true);
  });

  it('id không dương, audit/field lạ trong row -> fail-closed', () => {
    const row = baseRowSchemaForAction('SysDiagnosis_SurgeryUpGetGridJson');
    for (const bad of [
      { ...ROW, id: 0 },
      { ...ROW, id: -1 },
      { ...ROW, CreateTime: '2026-12-01' },
      { ...ROW, CreatorCode: '000000' },
      { ...ROW, AllowEdit: true },
      { ...ROW, OrganizeId: '*' },
    ]) {
      expect(row.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    const paged = basePagedSchemaForAction('SysDiagnosis_SurgeryGetGridJson');
    expect(paged.safeParse([{ ...ROW, foo: 1 }]).success).toBe(false);
  });

  it('trang: lưới + form nhãn/thứ tự Surgery/SurgeryFrom gốc', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/app/du-lieu-co-ban/chan-doan/page.tsx'),
      'utf8',
    );
    const seg = src.slice(src.indexOf("listAction: 'SysDiagnosis_SurgeryGetGridJson'"));
    const fields = [...seg.matchAll(/\{ name: '([^']+)', label: '([^']+)'([^}]*)\}/g)].map(
      (m) => ({
        name: m[1],
        label: m[2],
        hideInTable: m[3].includes('hideInTable: true'),
        hideInForm: m[3].includes('hideInForm: true'),
      }),
    );
    expect(
      fields.filter((f) => !f.hideInTable).map((f) => `${f.name}:${f.label}`),
    ).toEqual([
      'ssm:Mã bản quốc gia lâm sàng',
      'ssmc:Tên bản quốc gia lâm sàng',
      'ssmc_yb:Tên phẫu thuật bản BHYT',
      'ssm_yb:Mã phẫu thuật bản BHYT',
      'ssjb:Cấp phẫu thuật',
      'sslx:Loại phẫu thuật',
      'pym:Mã đầu chữ',
      'zt:Hiệu lực',
    ]);
    expect(
      fields.filter((f) => !f.hideInForm).map((f) => `${f.name}:${f.label}`),
    ).toEqual([
      'ssm:Mã bản quốc gia lâm sàng',
      'ssmc:Tên phẫu thuật bản quốc gia lâm sàng',
      'ssm_yb:Mã phẫu thuật BHYT',
      'ssmc_yb:Tên phẫu thuật BHYT',
      'ssjb:Cấp phẫu thuật',
      'sslx:Loại phẫu thuật',
      'pym:Mã đầu chữ',
      'zt:Hiệu lực',
    ]);
  });
});
