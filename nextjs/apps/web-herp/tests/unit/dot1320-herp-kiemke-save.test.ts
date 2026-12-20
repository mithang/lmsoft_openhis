import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { herpBffPost } from '@/lib/herp-bff';
import { buildSaveInventoryPayload, calculationMinUnitNum } from '@/lib/kiem-ke-save';
import { createSession, destroySession, SESSION_COOKIE } from '@/lib/session';

/**
 * dot-1320 (dot B của dot-1314) Herp kiểm kê Save: khóa payload diff đúng
 * gốc InventoryAction.cshtml newtouch_event_f8 — theo lô pdmxId + sjsl
 * tuyệt đối, không lô productId + sjsl delta, quy đổi dept*zhyz+min,
 * resultObjArr là chuỗi JSON, noPc '0'/'1'. callHerp mock — không DB.
 */

const mockCallHerp = vi.hoisted(() => vi.fn());
vi.mock('@/lib/herp-api', () => ({
  callHerp: mockCallHerp,
  identityFromOperator: (op: { userCode?: string; userName?: string }) => ({
    userCode: op.userCode ?? '',
    rygh: op.userCode ?? '',
    userName: op.userName ?? '',
    deptCode: '',
    deptName: '',
    staffId: '',
    warehouseId: '',
  }),
}));

const operator = {
  userId: 'user-dot1320',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-session',
};

const rows = [
  { pdmxId: 101, productId: 'wz-1', wzmc: 'Gạc', zhyz: 10, deptSjsl: 2, minSjsl: 3 },
  { pdmxId: 102, productId: 'wz-2', wzmc: 'Bông', zhyz: 5, deptSjsl: 4, minSjsl: 0 },
  { pdmxId: 103, productId: 'wz-3', wzmc: 'Cồn', zhyz: 1, deptSjsl: 7, minSjsl: 0 },
];

describe('dot1320 buildSaveInventoryPayload — diff đúng gốc F8', () => {
  it('không theo lô (mặc định): productId + sjsl DELTA so bản nạp, noPc=1', () => {
    const built = buildSaveInventoryPayload({
      rows,
      // Gạc: dept 2->5, min 3->1, zhyz 10 => delta (3,-2) => 3*10-2 = 28.
      edits: { 'wz-1': { deptSjsl: '5', minSjsl: '1' } },
      theoLo: false,
      pdId: '999',
    });
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    expect(built.changed).toBe(1);
    expect(built.payload.pdId).toBe(999);
    expect(built.payload.noPc).toBe('1');
    expect(typeof built.payload.resultObjArr).toBe('string');
    const arr = JSON.parse(built.payload.resultObjArr) as Record<string, unknown>[];
    expect(arr).toEqual([{ productId: 'wz-1', sjsl: 28 }]);
    expect(arr[0]).not.toHaveProperty('pdmxId');
  });

  it('theo lô: pdmxId + sjsl TUYỆT ĐỐI quy đổi đơn vị nhỏ nhất, noPc=0', () => {
    const built = buildSaveInventoryPayload({
      rows,
      // Cùng số sửa như trên nhưng tuyệt đối: 5*10+1 = 51, không phải delta.
      edits: { '101': { deptSjsl: '5', minSjsl: '1' } },
      theoLo: true,
      pdId: '999',
    });
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    expect(built.payload.noPc).toBe('0');
    const arr = JSON.parse(built.payload.resultObjArr) as Record<string, unknown>[];
    expect(arr).toEqual([{ pdmxId: 101, sjsl: 51 }]);
    expect(arr[0]).not.toHaveProperty('productId');
  });

  it('chỉ gửi dòng thay đổi: dòng nguyên trạng và gõ lại "04" bị loại khỏi diff', () => {
    const built = buildSaveInventoryPayload({
      rows,
      edits: {
        'wz-1': { deptSjsl: '2', minSjsl: '3' },
        'wz-2': { deptSjsl: '04', minSjsl: '0' },
        'wz-3': { deptSjsl: '6', minSjsl: '0' },
      },
      theoLo: false,
      pdId: '999',
    });
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    expect(JSON.parse(built.payload.resultObjArr)).toEqual([{ productId: 'wz-3', sjsl: -1 }]);
  });

  it('không dòng nào thay đổi -> "Không có dữ liệu cần lưu" như gốc, không bịa payload', () => {
    const built = buildSaveInventoryPayload({ rows, edits: {}, theoLo: false, pdId: '999' });
    expect(built).toEqual({ ok: false, error: 'Không có dữ liệu cần lưu' });
  });

  it('ô rỗng/âm/thập phân/chữ ở dòng đã sửa bị chặn kèm tên vật tư (gốc lọt một ô)', () => {
    for (const edit of [
      { deptSjsl: '', minSjsl: '1' },
      { deptSjsl: '-1', minSjsl: '1' },
      { deptSjsl: '1.5', minSjsl: '1' },
      { deptSjsl: 'abc', minSjsl: '1' },
    ]) {
      const built = buildSaveInventoryPayload({
        rows,
        edits: { 'wz-1': edit },
        theoLo: false,
        pdId: '999',
      });
      expect(built.ok).toBe(false);
      if (!built.ok) expect(built.error).toContain('Gạc');
    }
  });

  it('thiếu khóa dòng/zhyz ở dòng đã sửa hoặc chưa chọn đợt -> lỗi rõ, không gửi hỏng', () => {
    const noPdmx = buildSaveInventoryPayload({
      rows: [{ productId: 'wz-9', wzmc: 'Thiếu lô', zhyz: 2, deptSjsl: 1, minSjsl: 0 }],
      edits: { 'row-0': { deptSjsl: '2', minSjsl: '0' } },
      theoLo: true,
      pdId: '999',
    });
    expect(noPdmx.ok).toBe(false);
    if (!noPdmx.ok) expect(noPdmx.error).toContain('pdmxId');

    const noZhyz = buildSaveInventoryPayload({
      rows: [{ pdmxId: 1, productId: 'wz-9', wzmc: 'Thiếu hệ số', zhyz: 0, deptSjsl: 1, minSjsl: 0 }],
      edits: { 'wz-9': { deptSjsl: '2', minSjsl: '0' } },
      theoLo: false,
      pdId: '999',
    });
    expect(noZhyz.ok).toBe(false);
    if (!noZhyz.ok)
      expect(noZhyz.error).toBe('Hạng mục (Thiếu hệ số) thiếu hệ số quy đổi nên không lưu được.');

    expect(buildSaveInventoryPayload({ rows, edits: {}, theoLo: false, pdId: '' }).ok).toBe(false);
  });

  it('calculationMinUnitNum = dept*zhyz+min, trunc như parseInt gốc', () => {
    expect(calculationMinUnitNum(5, 1, 10)).toBe(51);
    expect(calculationMinUnitNum(3, -2, 10)).toBe(28);
    expect(calculationMinUnitNum(2.9, 1.9, 10)).toBe(21);
  });
});

describe('dot1320 BFF POST SaveInventory pass-through', () => {
  beforeEach(() => {
    mockCallHerp.mockReset();
    mockCallHerp.mockResolvedValue({ result: { message: 'Thao tác thành công' } });
  });

  it('resultObjArr chuỗi JSON + pdId số + noPc tới callHerp nguyên vẹn', async () => {
    const { id } = createSession(operator);
    const req = new NextRequest('http://127.0.0.1:3536/api/herp', {
      method: 'POST',
      headers: { cookie: `${SESSION_COOKIE}=${id}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        action: 'SaveInventory',
        resultObjArr: JSON.stringify([{ productId: 'wz-1', sjsl: 28 }]),
        pdId: 999,
        noPc: '1',
      }),
    });
    const res = await herpBffPost(req);
    destroySession(id);
    expect(res.status).toBe(200);
    expect(mockCallHerp).toHaveBeenCalledTimes(1);
    expect(mockCallHerp.mock.calls[0][0]).toBe('SaveInventory');
    const payload = mockCallHerp.mock.calls[0][1] as Record<string, unknown>;
    expect(payload.resultObjArr).toBe('[{"productId":"wz-1","sjsl":28}]');
    expect(payload.pdId).toBe(999);
    expect(payload.noPc).toBe('1');
  });
});

describe('dot1320 KiemKeClient editable + card trang chủ source-lock', () => {
  const client = readFileSync(join(process.cwd(), 'src/components/KiemKeClient.tsx'), 'utf8');
  const home = readFileSync(join(process.cwd(), 'src/app/page.tsx'), 'utf8');

  it('ô sửa deptSjsl/minSjsl, nút Lưu, payload qua buildSaveInventoryPayload diff bản nạp', () => {
    expect(client).toContain("c.key === 'deptSjsl' || c.key === 'minSjsl'");
    expect(client).toContain('Lưu kiểm kê');
    expect(client).toContain('buildSaveInventoryPayload({ rows, edits, theoLo, pdId })');
    expect(client).toContain("bffPost('SaveInventory', { ...built.payload })");
    expect(client).toContain('confirmDiscardEdits');
  });

  it('description trang + card trang chủ hứa đúng phần đã làm (sửa + lưu)', () => {
    expect(client).toContain('sửa số thực tế rồi lưu');
    expect(client).not.toContain('chưa chuyển đổi');
    expect(home).toContain('sửa số thực tế và lưu, hủy/kết thúc đợt');
  });
});
