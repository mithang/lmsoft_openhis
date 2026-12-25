import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2486 review vòng 63 slice 1 (RehabChargeClassification
 * A169 Form/A170 GetFormJson/A171 GetList/A172 SubmitForm, Views
 * gốc thật): Form gốc Tổ chức* (OrganizeId select cây con) +
 * Tên* (Name) + Mã* (Code) + Mã đầu chữ* (py) + Thứ tự px +
 * Hiệu lực zt checkbox mặc định tích, Name keyup suy py; Index
 * gốc chỉ Tạo mới/Sửa, tìm "Tên/Mã/Mã đầu chữ", cột Mã/Tên/Mã
 * đầu chữ/Hiệu lực/Thời gian tạo/Thời gian sửa cuối/Thứ tự.
 * HOSP.API RehabChargeClassification_SubmitForm Key(r,"sfflId",
 * "keyValue") (P() không phân biệt hoa/thường, ưu tiên sfflId
 * không rỗng, mảng->csv, bool/number->chuỗi) + Ent overlay khi
 * sửa + ApplyFlag zt + ForceIdentity (OrganizeId/CreatorCode/
 * LastModifierCode từ envelope; sanitize BFF bỏ identity client
 * khai — select Tổ chức gốc thay bằng org phiên, residual);
 * repo SubmitForm sửa ghi entity.sfflId = khóa, tạo mới
 * Create(true, Guid) + Create() (zt luôn "1" khi tạo như gốc —
 * residual backend), Modify() chỉ đóng dấu LastModifyTime/
 * LastModifierCode, CreateTime sửa chỉ giữ cũ khi default
 * (FIX-2B) nên client gửi CreateTime tường minh viết lại được
 * thời gian tạo. Validator dot-2433 đã ép required/px/zt +
 * typed lưới, nhưng khóa còn lỏng: sfflId/keyValue lệch nhau
 * API lặng lẽ lấy sfflId đè bản ghi khác, khóa number/bool/
 * mảng thành chuỗi sửa bản ghi không tồn tại, khóa khác hoa/
 * thường (SFFLID) BFF tưởng tạo mới trong khi API sửa overlay,
 * entity.sfflId lệch khóa/tạo mới không chặn, CreateTime/
 * LastModifyTime client khai lọt Ent. GetFormJson thiếu khóa
 * trả null giả như không có bản ghi; GetList keyword lệch dạng
 * thành chuỗi tìm kiếm rác. Nhãn Next "Tên phân loại"/"Mã phân
 * loại"/zt "Trạng thái" lệch Form/Index gốc (Tên/Mã/Hiệu lực).
 * Fix mẫu dot-2481/2485: khóa quét mọi case, hai khóa lệch =
 * 400, entity.sfflId phải khớp khóa sửa và cấm khi tạo mới,
 * audit date server-owned bị cắt khỏi entity, read/list
 * fail-closed, nhãn gốc. callBase mock: không upstream/DB/login.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import {
  validateRehabChargeClassificationList,
  validateRehabChargeClassificationRead,
} from '@/lib/rehab-charge-classification';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
};

const VALID = { Name: 'Phân loại 1', Code: 'PL01', py: 'PL', px: 1, zt: '1' };

function post(body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({
        action: 'RehabChargeClassification_SubmitForm',
        ...body,
      }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function get(query: string): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${query}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Thao tác thành công');
});

describe('dot2486 RehabChargeClassification_SubmitForm khóa fail-closed', () => {
  it('sfflId/keyValue lệch nhau, khóa lệch dạng -> 400, không upstream', async () => {
    const bodies: Record<string, unknown>[] = [
      { sfflId: 'id-a', keyValue: 'id-b', entity: { ...VALID } },
      { SFFLID: 'id-a', KeyValue: 'id-b', entity: { ...VALID } },
      { sfflId: 123, entity: { ...VALID } },
      { keyValue: true, entity: { ...VALID } },
      { keyValue: ['id-a'], entity: { ...VALID } },
      { keyValue: { id: 'id-a' }, entity: { ...VALID } },
    ];
    for (const body of bodies) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(((await res.json()) as { ok?: unknown }).ok).toBe(false);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('entity.sfflId lệch khóa sửa hoặc có khi tạo mới -> 400', async () => {
    const bodies: Record<string, unknown>[] = [
      { keyValue: 'id-a', entity: { sfflId: 'id-b', Name: 'Tên mới' } },
      { keyValue: 'id-a', entity: { SFFLID: 123, Name: 'Tên mới' } },
      { entity: { ...VALID, sfflId: 'id-a' } },
      { entity: { ...VALID, sfflId: '' } },
    ];
    for (const body of bodies) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('khóa khác hoa/thường + entity.sfflId khớp: sửa vắng mặt giữ overlay, trim khóa', async () => {
    const res = await post({
      SFFLID: ' id-a ',
      entity: { sfflId: ' id-a ', Name: ' Tên mới ' },
    });
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    const [action, payload] = callBaseMock.mock.calls[0] as [
      string,
      Record<string, unknown>,
    ];
    expect(action).toBe('RehabChargeClassification_SubmitForm');
    expect(payload).toEqual({
      SFFLID: 'id-a',
      entity: { sfflId: 'id-a', Name: 'Tên mới' },
    });
  });

  it('CreateTime/LastModifyTime client khai bị cắt, không viết lại audit', async () => {
    const created = await post({
      entity: {
        ...VALID,
        CreateTime: '2000-01-01 00:00:00',
        LastModifyTime: '2000-01-02 00:00:00',
      },
    });
    expect(created.status).toBe(200);
    expect(callBaseMock.mock.calls[0][1]).toEqual({ entity: { ...VALID } });

    callBaseMock.mockClear();
    const edited = await post({
      keyValue: 'id-a',
      entity: {
        sfflId: 'id-a',
        Name: 'Tên mới',
        createtime: '2000-01-01',
        LASTMODIFYTIME: 'không phải ngày',
      },
    });
    expect(edited.status).toBe(200);
    expect(callBaseMock.mock.calls[0][1]).toEqual({
      keyValue: 'id-a',
      entity: { sfflId: 'id-a', Name: 'Tên mới' },
    });
  });
});

describe('dot2486 RehabChargeClassification GetFormJson/GetList fail-closed', () => {
  it('GetFormJson thiếu/rỗng/lệch khóa -> 400, không upstream', async () => {
    const queries = [
      'action=RehabChargeClassification_GetFormJson',
      'action=RehabChargeClassification_GetFormJson&keyValue=',
      'action=RehabChargeClassification_GetFormJson&sfflId=id-a&keyValue=id-b',
    ];
    for (const query of queries) {
      const res = await get(query);
      expect(res.status, query).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    // Khóa lệch dạng không gửi được qua query GET: validator trực tiếp.
    for (const payload of [
      { keyValue: 123 },
      { sfflId: true },
      { keyValue: ['id-a'] },
      {},
    ]) {
      expect(validateRehabChargeClassificationRead(payload)).not.toBeNull();
    }
    expect(
      validateRehabChargeClassificationRead({ KeyValue: ' id-a ' }),
    ).toBeNull();
  });

  it('GetFormJson khóa hợp lệ (keyValue như UI sửa) -> upstream', async () => {
    const res = await get(
      'action=RehabChargeClassification_GetFormJson&keyValue=id-a',
    );
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    expect(callBaseMock.mock.calls[0][0]).toBe(
      'RehabChargeClassification_GetFormJson',
    );
  });

  it('GetList keyword lệch dạng -> chặn; keyword chuỗi/rỗng hợp lệ', async () => {
    for (const payload of [
      { keyword: 123 },
      { keyword: ['PL'] },
      { keyWord: { q: 'PL' } },
      { key: true },
    ]) {
      expect(validateRehabChargeClassificationList(payload)).not.toBeNull();
    }
    expect(validateRehabChargeClassificationList({})).toBeNull();
    expect(
      validateRehabChargeClassificationList({ keyword: ' PL ' }),
    ).toBeNull();

    const res = await get(
      'action=RehabChargeClassification_GetRehabChargeClassificationList&keyword=PL&page=1&rows=20',
    );
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
  });
});

describe('dot2486 nhãn trang phân loại phí phục hồi theo gốc', () => {
  it('Tên/Mã/Hiệu lực, thứ tự form gốc Name/Code/py/px/zt + audit', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/app/phuc-hoi/phan-loai-phi/page.tsx'),
      'utf8',
    );
    expect(src).toContain("{ name: 'Name', label: 'Tên'");
    expect(src).toContain("{ name: 'Code', label: 'Mã'");
    expect(src).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(src).not.toContain('Tên phân loại');
    expect(src).not.toContain('Mã phân loại');
    expect(src).not.toContain("label: 'Trạng thái'");
    // dot-2579 (A428): Code cột-only đứng đầu lưới Mã/Tên; thứ tự
    // form gốc Name/Code/py/px/zt khóa bằng fragment form-only.
    const order = [
      "{ name: 'Name', label: 'Tên', required: true",
      "{ name: 'Code', label: 'Mã', required: true, hideInTable: true",
      "{ name: 'py', label: 'Mã đầu chữ'",
      "{ name: 'px', label: 'Thứ tự', type: 'number'",
      "{ name: 'zt', label: 'Hiệu lực' }",
      "{ name: 'CreateTime'",
      "{ name: 'LastModifyTime'",
    ];
    const positions = order.map((frag) => src.indexOf(frag));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });
});
