import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2488 review vòng 63 slice 3 (SysMedicineElectronicPrescription
 * A296 Index + A295 GetGridJson): View gốc Index.cshtml tiêu đề
 * "Quản lý thuốc đơn điện tử", lọc Tên thuốc genname / Mã BHYT quốc
 * gia medListCodg / Loại thuốc listType select ''|101|102 / Cờ hiệu
 * lực zt select ''|0|1, lưới 20 cột (oppoolFlag hidden) sortname
 * medListCodg, nút Đồng bộ gọi agent YiBao cục bộ
 * 127.0.0.1:33333 ElectronicPrescription_D008 (ngoài, chưa tích
 * hợp — residual, không nút giả). Controller gốc chỉ Index +
 * GetGridJson; service select * Dzcf_CFYP_output LIKE
 * %genname% (genname/regName), %medListCodg%, %listType%, %zt% nên
 * listType='10'/'%' khớp cả 101+102, zt='%' khớp mọi cờ — gọi
 * thẳng /api/base lách select gốc. HOSP.API
 * SysMedicineElectronicPrescription_GetGridJson Paged(List<VO 21
 * string>) còn record lỏng: [{}]/{medListCodg:1} qua như dòng thật.
 * Trang Next idField 'Id' nhưng VO không có Id. callBase mock:
 * không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { basePagedSchemaForAction } from '@/lib/base-api';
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

const ACTION = 'SysMedicineElectronicPrescription_GetGridJson';

function get(params: Record<string, string | undefined>): Promise<Response> {
  const { id } = createSession(operator);
  const qs = new URLSearchParams({ action: ACTION });
  for (const [k, v] of Object.entries(params)) if (v !== undefined) qs.set(k, v);
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${qs}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [calledAction, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(calledAction).toBe(ACTION);
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('paged');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ rows: [], total: 0, page: 1, records: 0 });
});

describe('dot-2488 SysMedicineElectronicPrescription_GetGridJson validator BFF', () => {
  it('lọc hợp lệ: trim text, giữ enum gốc, page/rows ép số, bỏ field lạ', async () => {
    const res = await get({
      genname: '  Paracetamol ',
      medListCodg: ' 40.1 ',
      listType: '101',
      zt: '1',
      page: '2',
      rows: '20',
      sidx: 'medListCodg; DROP',
      foo: 'bar',
    });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual({
      genname: 'Paracetamol',
      medListCodg: '40.1',
      listType: '101',
      zt: '1',
      page: 2,
      rows: 20,
    });
  });

  it('không lọc / enum rỗng: qua upstream không kèm param rỗng', async () => {
    const res = await get({ listType: '', zt: '  ', genname: ' ', page: '1', rows: '20' });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual({ page: 1, rows: 20 });
  });

  it('listType/zt ngoài select gốc (LIKE lách 10/%/2) -> 400, không upstream', async () => {
    for (const params of [
      { listType: '10' },
      { listType: '%' },
      { listType: '103' },
      { zt: '%' },
      { zt: '2' },
      { zt: 'true' },
    ]) {
      callBaseMock.mockClear();
      const res = await get(params);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('page/rows lệch dạng -> 400 thay vì ép thầm 1/20', async () => {
    for (const params of [
      { page: '0' },
      { page: '-1' },
      { page: '1.5' },
      { page: 'abc' },
      { rows: '0' },
      { rows: '501' },
      { rows: '1e2' },
    ]) {
      callBaseMock.mockClear();
      const res = await get(params);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('text tìm kiếm quá dài -> 400, không upstream', async () => {
    const res = await get({ genname: 'a'.repeat(201) });
    expect(res.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

describe('dot-2488 lưới đơn thuốc điện tử typed fail-closed', () => {
  const schema = basePagedSchemaForAction(ACTION);
  const row = {
    medListCodg: '40.1',
    natDrugNo: null,
    genname: 'Paracetamol',
    prodname: null,
    regName: null,
    listType: '101',
    listTypeName: '',
    specName: null,
    prdrName: null,
    aprvno: null,
    dosformName: null,
    minPacunt: null,
    minPacCnt: '10',
    minPrepunt: null,
    poolareaNo: null,
    poolareaName: null,
    dualchnlFlag: null,
    oppoolFlag: null,
    begntime: '2024-01-01',
    endtime: null,
    zt: '1',
  };

  it('dòng VO đủ 21 string/null + paged rỗng thật qua nguyên', () => {
    expect(
      schema.parse({ rows: [row], total: 1, page: 1, records: 1 }),
    ).toMatchObject({ rows: [row], total: 1, records: 1 });
    expect(schema.parse({ rows: [], total: 0, page: 1, records: 0 })).toEqual({
      rows: [],
      total: 0,
      page: 1,
      records: 0,
    });
  });

  it('dòng thiếu field / sai kiểu -> fail-closed', () => {
    for (const bad of [
      {},
      { ...row, medListCodg: 1 },
      { ...row, minPacCnt: 10 },
      { ...row, begntime: 20240101 },
      { ...row, zt: true },
      (() => {
        const rest: Record<string, unknown> = { ...row };
        delete rest.zt;
        return rest;
      })(),
    ]) {
      expect(() =>
        schema.parse({ rows: [bad], total: 1, page: 1, records: 1 }),
      ).toThrow();
    }
  });
});

describe('dot-2488 trang đơn thuốc điện tử nhãn gốc', () => {
  it('tiêu đề gốc + idField medListCodg + note đồng bộ YiBao chưa tích hợp', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/app/du-lieu-co-ban/don-thuoc-dien-tu/page.tsx'),
      'utf8',
    );
    expect(src).toContain('Quản lý thuốc đơn điện tử');
    expect(src).toContain("idField: 'medListCodg'");
    expect(src).toContain('Đồng bộ');
    expect(src).not.toContain("idField: 'Id'");
  });
});
