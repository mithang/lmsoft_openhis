import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2517 review vòng 73 slice 2 (SysMedicineElectronicPrescription
 * A296 Index, họ chỉ Index + GetGridJson chỉ-đọc): service gốc
 * GetPaginationList bọc text lọc thành LIKE %genname%/%medListCodg%
 * không escape nên genname='%'/'_'/'[0-9]' khớp mọi dòng, lách ý
 * định tìm chuỗi con của View gốc (cùng lớp defect enum LIKE đã
 * chặn dot-2488, còn sót ở text). BFF escape wildcard T-SQL thành
 * literal [%]/[_]/[[] để tìm đúng chuỗi con, kể cả tên thuốc hợp
 * lệ chứa '%' (vd '5%'). Lọc zt vẫn qua validator đúng select gốc
 * 0/1 — 502 vòng 64 do bảng Dzcf_CFYP_output demo thiếu cột zt
 * (schema vendor) là residual, trang phải ghi rõ thay vì để người
 * dùng gặp lỗi DB chung chung; không bịa chặn zt ở BFF. Mô tả trang
 * cũ ghi "đọc/ghi" trong khi gốc chỉ đọc. callBase mock: không
 * upstream/DB/login thật.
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

const ACTION = 'SysMedicineElectronicPrescription_GetGridJson';

function get(params: Record<string, string>): Promise<Response> {
  const { id } = createSession(operator);
  const qs = new URLSearchParams({ action: ACTION, ...params });
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${qs}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [calledAction, payload] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
  ];
  expect(calledAction).toBe(ACTION);
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ rows: [], total: 0, page: 1, records: 0 });
});

describe('dot-2517 text lọc escape wildcard LIKE', () => {
  it('genname/medListCodg chứa % _ [ -> upstream literal [%]/[_]/[[]', async () => {
    const res = await get({
      genname: '%',
      medListCodg: '4_.[0-9]',
      page: '1',
      rows: '20',
    });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual({
      genname: '[%]',
      medListCodg: '4[_].[[]0-9]',
      page: 1,
      rows: 20,
    });
  });

  it('tên thuốc hợp lệ chứa % vẫn tìm được theo literal', async () => {
    const res = await get({ genname: 'Glucose 5%', page: '1', rows: '20' });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual({
      genname: 'Glucose 5[%]',
      page: 1,
      rows: 20,
    });
  });

  it('text thường không đổi, zt gốc 0/1 vẫn qua (residual schema upstream)', async () => {
    const res = await get({
      genname: 'Paracetamol',
      listType: '102',
      zt: '0',
      page: '1',
      rows: '20',
    });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual({
      genname: 'Paracetamol',
      listType: '102',
      zt: '0',
      page: 1,
      rows: 20,
    });
  });
});

describe('dot-2517 submit fail-closed (gốc chỉ đọc)', () => {
  it('POST action lưới -> chặn, không upstream', async () => {
    const { id } = createSession(operator);
    const res = await baseBffPost(
      new NextRequest('http://127.0.0.1:3533/api/base', {
        method: 'POST',
        headers: {
          cookie: `${SESSION_COOKIE}=${id}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ action: ACTION, genname: 'x' }),
      }),
    );
    expect(res.status).toBe(403);
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

describe('dot-2517 trang nhãn/mô tả gốc + residual zt', () => {
  it('mô tả chỉ đọc, note Đồng bộ YiBao ngoài portal (dot-2853 bỏ stale zt)', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/app/du-lieu-co-ban/don-thuoc-dien-tu/page.tsx'),
      'utf8',
    );
    expect(src).toContain('Quản lý thuốc đơn điện tử');
    expect(src).not.toContain('đọc/ghi');
    expect(src).not.toContain('thiếu cột zt');
    expect(src).toContain('quy trình BHYT');
    expect(src).toContain('Đồng bộ');
    // Thứ tự cột lưới đúng gốc Index.cshtml (oppoolFlag hidden bỏ).
    const order = [
      'medListCodg',
      'natDrugNo',
      'genname',
      'prodname',
      'regName',
      'listType',
      'listTypeName',
      'specName',
      'prdrName',
      'aprvno',
      'dosformName',
      'minPacunt',
      'minPacCnt',
      'minPrepunt',
      'poolareaNo',
      'poolareaName',
      'dualchnlFlag',
      'begntime',
      'endtime',
    ];
    const fieldsPart = src.slice(src.indexOf('fields:'), src.indexOf('note:'));
    const positions = order.map((name) => fieldsPart.indexOf(`name: '${name}'`));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });
});
