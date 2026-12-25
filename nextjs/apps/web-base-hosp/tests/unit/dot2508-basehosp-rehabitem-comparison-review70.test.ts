import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2508 review vòng 70 slice 2 (RehabChargeItem A174 Form +
 * RehabChargeItemComparison A180 Form/A185 Index, Views gốc thật):
 * Item Form bắt buộc Tổ chức* + Tên* (Name) + Mã* (Code) + Mã đầu
 * chữ* (py) + Phương thức tính phí* (CollectionMethod 1/2) + Phân
 * loại* (sfflCode GetsfflBindSelect); px Thứ tự, zt Hiệu lực.
 * Comparison Form bắt buộc Tổ chức* + Tên/Mã hạng mục phục hồi
 * chức năng* (kfsfxmName/kfsfxmCode, GetRehabBindSelect) + HIS
 * Tên/Mã hạng mục* (xtsfxmName/xtsfxmCode, GetHisBindSelect); zt
 * Hiệu lực. Index đối chiếu cột kfsfxmCode/kfsfxmName/xtsfxmCode/
 * xtsfxmName/dj/xtsfxm_duration/zt, tìm "Tên/Mã/Mã đầu chữ".
 * Validator dot-2463/2464 đã ép required/enum/px/zt + typed
 * lưới/lookup/form, nhưng khóa sửa còn lỏng như RehabCharge-
 * Classification trước dot-2486: Key(r,...) của HOSP.API qua P()
 * không phân biệt hoa/thường, ưu tiên khóa chính không rỗng,
 * number/bool/mảng thành chuỗi — BFF chỉ quét exact-case
 * sfxmId/sfxmdzId/keyValue nên SFXMID/SFXMDZID bị tưởng tạo mới
 * (ép required thừa) trong khi API sửa overlay, hai alias lệch
 * nhau API lặng lẽ đè bản ghi theo khóa chính, khóa number sửa
 * bản ghi không tồn tại, entity.sfxmId lệch khóa/tạo mới không
 * chặn. CreateTime/LastModifyTime client khai lọt Ent: repo sửa
 * chỉ giữ CreateTime cũ khi default (FIX-2B) nên viết lại được
 * thời gian tạo; field ngoài form (Item dw/duration/sfflName,
 * Comparison tên VO join/dj/duration/px) ghi thẳng entity/Ent
 * thay vì bị cắt. Đọc GetFormJson thiếu khóa trả null giả như
 * không có bản ghi, list/lookup keyword lệch dạng thành chuỗi
 * tìm kiếm rác qua Keyword()/P(). Fix mẫu dot-2486: khóa quét
 * mọi case + alias lệch/lệch dạng 400, entity PK khớp khóa sửa,
 * submit chỉ giữ field form gốc (cắt audit/field lạ), đọc
 * form/list/lookup fail-closed, khóa nhãn/thứ tự gốc + typed.
 * callBase mock: không upstream thật, không DB/login/ghi.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import {
  RehabChargeItemComparisonFormSchema,
  RehabChargeItemFormSchema,
} from '@/lib/base-api';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import {
  validateRehabChargeItemList,
  validateRehabChargeItemRead,
} from '@/lib/rehab-charge-item';
import {
  validateRehabChargeItemComparisonList,
  validateRehabChargeItemComparisonRead,
} from '@/lib/rehab-charge-item-comparison';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
};
const ITEM_VALID = {
  Name: 'Hạng mục 1',
  Code: 'HM01',
  py: 'HM',
  CollectionMethod: '1',
  sfflCode: 'PL01',
  px: 1,
  zt: '1',
};
const COMP_VALID = { kfsfxmCode: 'KF01', xtsfxmCode: 'XT01', zt: '1' };

function post(
  action: string,
  body: Record<string, unknown>,
): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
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

describe('dot2508 RehabChargeItem_SubmitForm khóa + cắt field lạ', () => {
  it('alias lệch nhau, khóa lệch dạng -> 400, không upstream', async () => {
    for (const body of [
      { sfxmId: 'id-a', keyValue: 'id-b', entity: { ...ITEM_VALID } },
      { SFXMID: 'id-a', KeyValue: 'id-b', entity: { ...ITEM_VALID } },
      { sfxmId: 123, entity: { ...ITEM_VALID } },
      { keyValue: true, entity: { ...ITEM_VALID } },
      { keyValue: ['id-a'], entity: { ...ITEM_VALID } },
    ]) {
      const res = await post('RehabChargeItem_SubmitForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('entity.sfxmId lệch khóa sửa hoặc có khi tạo mới -> 400', async () => {
    for (const body of [
      { keyValue: 'id-a', entity: { sfxmId: 'id-b', zt: '1' } },
      { keyValue: 'id-a', entity: { SFXMID: 123, zt: '1' } },
      { entity: { ...ITEM_VALID, sfxmId: 'id-a' } },
    ]) {
      const res = await post('RehabChargeItem_SubmitForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('khóa khác hoa/thường: sửa vắng mặt giữ overlay, trim khóa', async () => {
    const res = await post('RehabChargeItem_SubmitForm', {
      SFXMID: ' id-a ',
      entity: { sfxmId: ' id-a ', zt: '0' },
    });
    expect(res.status).toBe(200);
    expect(callBaseMock.mock.calls[0][1]).toEqual({
      SFXMID: 'id-a',
      entity: { sfxmId: 'id-a', zt: '0' },
    });
  });

  it('audit/field ngoài form bị cắt khỏi entity tạo + sửa', async () => {
    const created = await post('RehabChargeItem_SubmitForm', {
      entity: {
        ...ITEM_VALID,
        CreateTime: '2000-01-01 00:00:00',
        LastModifyTime: '2000-01-02 00:00:00',
        dw: 'lần',
        duration: 999,
        sfflName: 'Phân loại giả',
        foo: 'bar',
      },
    });
    expect(created.status).toBe(200);
    expect(callBaseMock.mock.calls[0][1]).toEqual({
      entity: { ...ITEM_VALID },
    });

    callBaseMock.mockClear();
    const edited = await post('RehabChargeItem_SubmitForm', {
      keyValue: 'id-a',
      entity: {
        sfxmId: 'id-a',
        Name: 'Tên mới',
        createtime: 'không phải ngày',
        DURATION: 'không phải số',
      },
    });
    expect(edited.status).toBe(200);
    expect(callBaseMock.mock.calls[0][1]).toEqual({
      keyValue: 'id-a',
      entity: { sfxmId: 'id-a', Name: 'Tên mới' },
    });
  });
});

describe('dot2508 RehabChargeItemComparison_SubmitForm khóa + cắt field lạ', () => {
  it('alias lệch nhau, khóa lệch dạng -> 400, không upstream', async () => {
    for (const body of [
      { sfxmdzId: 'id-a', keyValue: 'id-b', entity: { ...COMP_VALID } },
      { SFXMDZID: 'id-a', KeyValue: 'id-b', entity: { ...COMP_VALID } },
      { sfxmdzId: 123, entity: { ...COMP_VALID } },
      { keyValue: true, entity: { ...COMP_VALID } },
      { keyValue: ['id-a'], entity: { ...COMP_VALID } },
    ]) {
      const res = await post('RehabChargeItemComparison_SubmitForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('khóa khác hoa/thường: sửa vắng mặt mã giữ overlay VO, trim khóa', async () => {
    const res = await post('RehabChargeItemComparison_SubmitForm', {
      SFXMDZID: ' id-a ',
      entity: { sfxmdzId: ' id-a ', zt: '0' },
    });
    expect(res.status).toBe(200);
    expect(callBaseMock.mock.calls[0][1]).toEqual({
      SFXMDZID: 'id-a',
      entity: { sfxmdzId: 'id-a', zt: '0' },
    });
  });

  it('audit/tên VO join/đơn giá/thời lượng/px/field lạ bị cắt', async () => {
    const created = await post('RehabChargeItemComparison_SubmitForm', {
      entity: {
        ...COMP_VALID,
        CreateTime: '2000-01-01 00:00:00',
        LastModifyTime: '2000-01-02 00:00:00',
        kfsfxmName: 'Tên giả',
        xtsfxmName: 'HIS giả',
        dj: 1,
        xtsfxm_duration: 999,
        px: 7,
        foo: 'bar',
      },
    });
    expect(created.status).toBe(200);
    expect(callBaseMock.mock.calls[0][1]).toEqual({
      entity: { ...COMP_VALID },
    });

    callBaseMock.mockClear();
    const edited = await post('RehabChargeItemComparison_SubmitForm', {
      keyValue: 'id-a',
      entity: {
        sfxmdzId: 'id-a',
        zt: '1',
        createtime: 'không phải ngày',
        PX: 'không phải số',
      },
    });
    expect(edited.status).toBe(200);
    expect(callBaseMock.mock.calls[0][1]).toEqual({
      keyValue: 'id-a',
      entity: { sfxmdzId: 'id-a', zt: '1' },
    });
  });
});

describe('dot2508 đọc form/list/lookup fail-closed', () => {
  it('GetFormJson thiếu/rỗng/alias lệch -> 400 cả 2 họ, không upstream', async () => {
    for (const query of [
      'action=RehabChargeItem_GetFormJson',
      'action=RehabChargeItem_GetFormJson&keyValue=',
      'action=RehabChargeItem_GetFormJson&sfxmId=id-a&keyValue=id-b',
      'action=RehabChargeItemComparison_GetFormJson',
      'action=RehabChargeItemComparison_GetFormJson&keyValue=%20',
      'action=RehabChargeItemComparison_GetFormJson&sfxmdzId=id-a&keyValue=id-b',
    ]) {
      const res = await get(query);
      expect(res.status, query).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('GetFormJson khóa hợp lệ keyValue/khóa chính -> upstream', async () => {
    for (const query of [
      'action=RehabChargeItem_GetFormJson&keyValue=id-a',
      'action=RehabChargeItemComparison_GetFormJson&sfxmdzId=id-a',
    ]) {
      callBaseMock.mockClear();
      const res = await get(query);
      expect(res.status, query).toBe(200);
      expect(callBaseMock).toHaveBeenCalledTimes(1);
    }
  });

  it('list/lookup keyword lệch dạng/alias lệch -> chặn; chuỗi/rỗng/vắng mặt hợp lệ', async () => {
    // Đọc qua GET nên keyword query luôn chuỗi: lệch dạng kiểm
    // validator trực tiếp (mẫu dot-2486), BFF kiểm đường hợp lệ.
    for (const validate of [
      validateRehabChargeItemList,
      validateRehabChargeItemComparisonList,
    ]) {
      for (const payload of [
        { keyword: 123 },
        { keyword: ['HM'] },
        { keyWord: { q: 'HM' } },
        { key: true },
        { keyword: 'HM', key: 'KF' },
      ]) {
        expect(validate(payload), JSON.stringify(payload)).not.toBeNull();
      }
      expect(validate({})).toBeNull();
      expect(validate({ keyword: ' HM ' })).toBeNull();
      expect(validate({ keyword: 'HM', keyWord: 'HM' })).toBeNull();
    }
    for (const payload of [{ keyValue: 123 }, { sfxmId: true }, {}]) {
      expect(validateRehabChargeItemRead(payload)).not.toBeNull();
    }
    for (const payload of [{ keyValue: 123 }, { sfxmdzId: ['id-a'] }, {}]) {
      expect(validateRehabChargeItemComparisonRead(payload)).not.toBeNull();
    }

    for (const query of [
      'action=RehabChargeItem_GetRehabChargeItemList&keyword=%20HM%20',
      'action=RehabChargeItem_GetsfflBindSelect',
      'action=RehabChargeItemComparison_GetRehabChargeItemComparisonList&keyword=KF',
      'action=RehabChargeItemComparison_GetRehabBindSelect&keyword=HM',
      'action=RehabChargeItemComparison_GetHisBindSelect&keyword=XT',
    ]) {
      callBaseMock.mockClear();
      const res = await get(query);
      expect(res.status, query).toBe(200);
      expect(callBaseMock).toHaveBeenCalledTimes(1);
    }
    expect(callBaseMock.mock.calls[0][1]).toEqual({ keyword: 'XT' });
  });
});

describe('dot2508 nhãn/thứ tự gốc + typed form', () => {
  it('trang hạng mục: thứ tự form gốc Name/Code/py/CollectionMethod/sfflCode/px/zt', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/app/phuc-hoi/hang-muc-phi/page.tsx'),
      'utf8',
    );
    // dot-2583: tách cột-only (Index gốc, sfflName sớm) + form-only
    // (Form gốc) nên thứ tự form đo bằng lần xuất hiện cuối.
    const order = [
      'Name',
      'Code',
      'py',
      'CollectionMethod',
      'sfflCode',
      'px',
      'zt',
    ];
    const positions = order.map((name) => src.lastIndexOf(`name: '${name}'`));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(src).toContain("label: 'Phương thức tính phí'");
    expect(src).toContain("label: 'Phân loại'");
    expect(src).toContain("{ name: 'zt', label: 'Hiệu lực', hideInTable: true }");
  });

  it('trang đối chiếu: thứ tự Index gốc mã/tên phục hồi, mã/tên HIS, giá, thời lượng, hiệu lực', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/app/phuc-hoi/doi-chieu-hang-muc/page.tsx'),
      'utf8',
    );
    const order = [
      'kfsfxmCode',
      'kfsfxmName',
      'xtsfxmCode',
      'xtsfxmName',
      'dj',
      'xtsfxm_duration',
      'zt',
    ];
    const positions = order.map((name) => src.indexOf(`name: '${name}'`));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(src).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
  });

  it('typed form: dòng thật qua, audit/enum/giá lệch dạng bị chặn', () => {
    const item = {
      sfxmId: 'id-1',
      OrganizeId: 'org-top',
      dw: null,
      CollectionMethod: 1,
      Code: 'HM01',
      Name: 'Hạng mục 1',
      sfflCode: 'PL01',
      py: 'HM',
      duration: null,
      zt: '1',
      CreatorCode: '000000',
      CreateTime: '2026-12-01 08:00:00',
      LastModifierCode: null,
      LastModifyTime: null,
      px: null,
      sfflName: 'Phân loại 1',
    };
    expect(RehabChargeItemFormSchema.safeParse(item).success).toBe(true);
    expect(
      RehabChargeItemFormSchema.safeParse({ ...item, CreateTime: 1 }).success,
    ).toBe(false);
    expect(
      RehabChargeItemFormSchema.safeParse({ ...item, CollectionMethod: '1' })
        .success,
    ).toBe(false);

    const comp = {
      OrganizeId: 'org-top',
      sfxmdzId: 'id-1',
      kfsfxmName: 'Hạng mục phục hồi 1',
      kfsfxmCode: 'KF01',
      xtsfxmName: 'Hạng mục HIS 1',
      xtsfxmCode: 'XT01',
      xtsfxm_duration: 30,
      dj: 50000,
    };
    expect(
      RehabChargeItemComparisonFormSchema.safeParse(comp).success,
    ).toBe(true);
    expect(
      RehabChargeItemComparisonFormSchema.safeParse({ ...comp, dj: '50000' })
        .success,
    ).toBe(false);
    expect(
      RehabChargeItemComparisonFormSchema.safeParse({
        ...comp,
        xtsfxm_duration: 1.5,
      }).success,
    ).toBe(false);
  });
});
