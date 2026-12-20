import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { herpBffGet } from '@/lib/herp-bff';
import { createSession, destroySession, SESSION_COOKIE } from '@/lib/session';

/**
 * dot-1314 Herp kiểm kê: BFF bọc param InventoryQueryList/NoPc (DTO gốc
 * InventorySearchDTO lồng dưới `param` của InventoryQueryRequest) — trước
 * đây query phẳng bị backend bỏ qua, lưới luôn rỗng. pdId là đợt kiểm kê
 * từ dropdown InventoryDates. callHerp mock — không gọi external/DB.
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
  userId: 'user-dot1314',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-session',
};

async function getPayload(query: string): Promise<Record<string, unknown>> {
  const { id } = createSession(operator);
  const req = new NextRequest(`http://127.0.0.1:3536/api/herp?${query}`, {
    headers: { cookie: `${SESSION_COOKIE}=${id}` },
  });
  const res = await herpBffGet(req);
  destroySession(id);
  expect(res.status).toBe(200);
  expect(mockCallHerp).toHaveBeenCalledTimes(1);
  return mockCallHerp.mock.calls[0][1] as Record<string, unknown>;
}

beforeEach(() => {
  mockCallHerp.mockReset();
  mockCallHerp.mockResolvedValue({ rows: [], total: 0, page: 1, records: 0 });
});

describe('dot1314 BFF bọc param kiểm kê', () => {
  it('InventoryQueryNoPc: pdId/kcxs phẳng -> param số, lọc giữ nguyên, khóa phẳng bị xóa', async () => {
    const payload = await getPayload(
      'action=InventoryQueryNoPc&pdId=123&kcxs=-1&keyWord=gac&wzzt=1&lb=lb-9&page=2&rows=20',
    );
    expect(payload.param).toEqual({ pdId: 123, keyWord: 'gac', wzzt: '1', lb: 'lb-9', kcxs: -1 });
    for (const k of ['pdId', 'kcxs', 'keyWord', 'wzzt', 'lb']) expect(payload).not.toHaveProperty(k);
    expect(payload.page).toBe(2);
    expect(payload.rows).toBe(20);
  });

  it('InventoryQueryList (theo lô) cũng bọc param; warehouseId giữ top-level cho envelope', async () => {
    const payload = await getPayload('action=InventoryQueryList&pdId=7&kcxs=4&warehouseId=kf-1');
    expect(payload.param).toEqual({ pdId: 7, kcxs: 4 });
    expect(payload.warehouseId).toBe('kf-1');
  });

  it('thiếu trường phẳng -> không bịa param; pdId sai/<=0 bị bỏ, không gửi pdId giả', async () => {
    expect(await getPayload('action=InventoryQueryNoPc&page=1&rows=20')).not.toHaveProperty('param');
    mockCallHerp.mockClear();
    const payload = await getPayload('action=InventoryQueryNoPc&pdId=abc&kcxs=-1');
    expect(payload.param).toEqual({ kcxs: -1 });
    mockCallHerp.mockClear();
    const payload2 = await getPayload('action=InventoryQueryList&pdId=0');
    expect(payload2).not.toHaveProperty('param');
  });

  it('action khác không bị bọc param kiểm kê', async () => {
    const payload = await getPayload('action=InventoryDates');
    expect(payload).not.toHaveProperty('param');
  });
});

describe('dot1314 KiemKeClient source-lock', () => {
  const client = readFileSync(join(process.cwd(), 'src/components/KiemKeClient.tsx'), 'utf8');
  const page = readFileSync(join(process.cwd(), 'src/app/kho/kiem-ke/page.tsx'), 'utf8');

  it('dropdown đợt từ InventoryDates, mặc định không theo lô, kcxs=-1, autoCarryDown checked như gốc', () => {
    expect(client).toContain("bffGet('InventoryDates'");
    expect(client).toContain('Ngày kiểm kê');
    expect(client).toContain('useState(false)'); // theoLo mặc định tắt
    expect(client).toContain("lot ? 'InventoryQueryList' : 'InventoryQueryNoPc'");
    expect(client).toContain("kcxs: '-1'");
    expect(client).toContain('useState(true)'); // autoCarryDown mặc định checked
    expect(client).toContain("autoCarryDown: autoCarryDown ? '1' : '0'");
  });

  it('không tự StartInventory khi mở trang; hủy/kết thúc theo pdId đang chọn, không theo dòng', () => {
    const effect = client.slice(client.indexOf('useEffect('), client.indexOf('const selectedPdsj'));
    expect(effect).not.toContain('StartInventory');
    expect(client).toContain("bffPost('StartInventory', warehouseId ? { warehouseId } : {})");
    expect(client).toContain('pdId: Number(pdId)');
    expect(client).not.toContain("row['pdId']");
  });

  it('description trung thực: dot-1320 đã có sửa/lưu số thực tế, trang không dùng HerpGridView generic', () => {
    // dot-1314 từng ghi "chưa chuyển đổi"; dot-1320 (dot B) đã nối Save nên
    // description phải hứa đúng phần đã làm, không còn câu chưa chuyển đổi.
    expect(client).toContain('sửa số thực tế rồi lưu');
    expect(client).not.toContain('lưu kiểm kê chưa chuyển đổi');
    expect(client).toContain("bffPost('SaveInventory'");
    expect(page).toContain('KiemKeClient');
    expect(page).not.toContain("from '@/components/HerpViews'");
  });
});
