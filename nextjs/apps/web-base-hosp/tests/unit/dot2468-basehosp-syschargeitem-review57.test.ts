import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2468 review vòng 57 slice 2 (SysChargeItem A240 YbbxblForm,
 * A452 Index, A453 Form, A454 Details kế thừa; A234-A239 PASS tĩnh,
 * A241 YibaoUploadApi BLOCKED BHYT ngoài giữ chặn).
 * Gốc: Index lưới Tên/Quy cách/Mã/Mã BHYT/Mã BHYT quốc gia/Tên BHYT
 * quốc gia/Nhà sản xuất/Tính chất tự trả/Đơn giá/Nhóm thu phí lớn/
 * Số tiền vượt giá trần/Hiệu lực (toggle UpdateZt sfxmId+zt 0/1)/
 * Người tạo/Thời gian tạo/Sửa cuối/Thời gian sửa cuối/Thứ tự, tìm
 * Tên/Mã/Mã đầu chữ + Trạng thái hiệu lực mặc định 1 + sfdl; nút
 * Tạo mới/Sửa (iswzsame=1 chặn sửa)/Hạn chế dùng (YbbxblForm
 * xmdm+xmmc). Form required Tổ chức/Tên/Mã/Mã đầu chữ/Tính chất tự
 * trả/Chiến lược tính giá/Đơn giá/Đơn vị/Nhóm thu phí lớn/Cờ BHYT/
 * Cờ ngoại trú-nội trú; ssdj CHỈ required khi sfdlCode="13" (JS
 * gốc toggle, khác thì xóa giá trị), dwjls "Số lượng đơn vị tính"
 * mặc định 1, zt checkbox Hiệu lực. YbbxblForm lưới xzmc + zfbl/
 * fyxe/cxbl sửa trong dòng numeric 0-100, rỗng bị chặn; đọc
 * Getybbxbldata keyValue=xmdm, lưu SaveYbblValue entity+xmbm+xmmc.
 * Backend: SubmitForm đã có validator BFF dot-2457; nhưng
 * UpdateZt API chỉ PInt(sfxmId,keyValue) + P(zt) ghi thẳng zt bất
 * kỳ (rỗng/chữ/object ép chuỗi) vào entity; SaveYbblValue API
 * entityList thiếu/không mảng -> list rỗng -> service XÓA toàn bộ
 * Sh_Ybfyxzbl của xmbm rồi insert 0 dòng (mất cấu hình), xmbm/xmmc
 * rỗng và zfbl/fyxe/cxbl ngoài 0-100/rỗng/bool lọt thẳng DB;
 * GetYbbxblData kind 'any' record lỏng + keyValue rỗng trả lưới
 * mẫu như thật. Next ssdj required vô điều kiện chặn tạo hạng mục
 * không phẫu thuật, dwjls nhãn thiếu "tính"/thiếu mặc định 1 ở
 * trang thanh-toan, zt nhãn "Trạng thái" lệch gốc "Hiệu lực".
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { BASE_READ_ACTIONS } from '@/lib/base-actions';
import { baseRowsSchemaForAction } from '@/lib/base-api';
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

function post(action: string, body: Record<string, unknown>): Promise<Response> {
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
      headers: { cookie: cookie() },
    }),
  );
}

function get(action: string, params: Record<string, string>): Promise<Response> {
  const qs = new URLSearchParams({ action, ...params });
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${qs.toString()}`, {
      headers: { cookie: cookie() },
    }),
  );
}

const YBBL_ROW = {
  Code: '01',
  xmcode: 'XM01',
  xmmc: 'Hạng mục 1',
  xzId: 'xz-1',
  xzmc: 'BHYT',
  zfbl: 20,
  fyxe: 0,
  cxbl: 100,
};

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ state: 'success' });
});

describe('dot-2468 SysChargeItem review 57', () => {
  it('UpdateZt: zt ngoài 0/1, khóa thiếu/lệch bị chặn 400 không upstream', async () => {
    for (const body of [
      { keyValue: 5, zt: '2' },
      { keyValue: 5, zt: '' },
      { keyValue: 5 },
      { keyValue: 5, zt: true },
      { keyValue: 5, zt: ['1'] },
      { zt: '1' },
      { keyValue: 0, zt: '1' },
      { keyValue: -3, zt: '0' },
      { keyValue: 'abc', zt: '1' },
      { sfxmId: 1.5, zt: '1' },
    ]) {
      const res = await post('SysChargeItem_UpdateZt', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('UpdateZt hợp lệ 0/1 (số hoặc chuỗi) qua upstream đúng 1 lần', async () => {
    for (const body of [
      { keyValue: 5, zt: '0' },
      { sfxmId: '7', zt: 1 },
    ]) {
      callBaseMock.mockClear();
      const res = await post('SysChargeItem_UpdateZt', body);
      expect(res.status, JSON.stringify(body)).toBe(200);
      expect(callBaseMock).toHaveBeenCalledTimes(1);
      const [action, payload] = callBaseMock.mock.calls[0] as [
        string,
        Record<string, unknown>,
      ];
      expect(action).toBe('SysChargeItem_UpdateZt');
      expect(['0', '1']).toContain(String(payload.zt));
    }
  });

  it('SaveYbblValue: thiếu/rỗng entityList, xmbm/xmmc rỗng, tỉ lệ lệch bị chặn (không xóa cấu hình cũ)', async () => {
    const good = { xmbm: 'XM01', xmmc: 'Hạng mục 1', entityList: [YBBL_ROW] };
    for (const body of [
      { xmbm: 'XM01', xmmc: 'Hạng mục 1' },
      { ...good, entityList: [] },
      { ...good, entityList: 'x' },
      { ...good, entityList: [null] },
      { ...good, xmbm: '  ' },
      { ...good, xmmc: '' },
      { ...good, entityList: [{ ...YBBL_ROW, zfbl: 101 }] },
      { ...good, entityList: [{ ...YBBL_ROW, fyxe: -1 }] },
      { ...good, entityList: [{ ...YBBL_ROW, cxbl: '' }] },
      { ...good, entityList: [{ ...YBBL_ROW, zfbl: true }] },
      { ...good, entityList: [{ ...YBBL_ROW, xzId: '' }] },
      { ...good, entityList: [{ ...YBBL_ROW, xzmc: ' ' }] },
    ]) {
      const res = await post('SysChargeItem_SaveYbblValue', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('SaveYbblValue hợp lệ (số + chuỗi thập phân) qua upstream', async () => {
    const res = await post('SysChargeItem_SaveYbblValue', {
      xmbm: ' XM01 ',
      xmmc: 'Hạng mục 1',
      entityList: [{ ...YBBL_ROW, zfbl: '20.5' }],
    });
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    const [action, payload] = callBaseMock.mock.calls[0] as [
      string,
      Record<string, unknown>,
    ];
    expect(action).toBe('SysChargeItem_SaveYbblValue');
    expect(payload.xmbm).toBe('XM01');
  });

  it('GetYbbxblData: kind rows typed ShybBrxzblVo, keyValue rỗng chặn 400', async () => {
    expect(BASE_READ_ACTIONS['SysChargeItem_GetYbbxblData']).toBe('rows');
    const schema = baseRowsSchemaForAction('SysChargeItem_GetYbbxblData');
    expect(schema.parse([YBBL_ROW])).toEqual([YBBL_ROW]);
    expect(schema.parse([])).toEqual([]);
    for (const bad of [
      [{ ...YBBL_ROW, zfbl: '20' }],
      [{ ...YBBL_ROW, xzId: 7 }],
      [{}],
      [null],
      { rows: [] },
    ]) {
      expect(() => schema.parse(bad), JSON.stringify(bad)).toThrow();
    }
    const res = await get('SysChargeItem_GetYbbxblData', { keyValue: ' ' });
    expect(res.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
    callBaseMock.mockResolvedValueOnce([YBBL_ROW]);
    const ok = await get('SysChargeItem_GetYbbxblData', { keyValue: 'XM01' });
    expect(ok.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
  });

  it('trang: ssdj không required vô điều kiện, dwjls nhãn+mặc định gốc, zt Hiệu lực', () => {
    const root = join(__dirname, '../..');
    for (const rel of [
      'src/app/thanh-toan/hang-muc-phi/page.tsx',
      'src/app/du-lieu-co-ban/danh-muc-thu-phi/page.tsx',
      'src/app/du-lieu-co-ban/vat-tu/page.tsx',
    ]) {
      const src = readFileSync(join(root, rel), 'utf8');
      expect(src, rel).toContain("{ name: 'ssdj', label: 'Cấp phẫu thuật', type: 'select', options:");
      expect(src, rel).toContain("{ name: 'zt', label: 'Hiệu lực' }");
      expect(src, rel).toContain(
        "{ name: 'dwjls', label: 'Số lượng đơn vị tính', type: 'number', step: '1', defaultValue: '1', hideInTable: true, placeholder: '' }",
      );
    }
  });
});
