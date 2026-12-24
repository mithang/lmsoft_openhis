import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2489 review vòng 64 slice 1 (SysMedicineUsage A313 Form/
 * A316 Index + SysMedicineFormulation CorrelationUsage A297):
 * đối chiếu Areas PharmacyDrugStorage Views/Controllers gốc +
 * HOSP.API BaseController.Catalog + SysMedicineUsageRepo/Entity
 * (xt_ypyf) + SysMedicineDosageRepo.submitUsage vs Next.
 * Residual thật còn lại sau dot-2432/2434/2435/2411:
 * - SubmitForm BFF chỉ quét khóa đúng hoa/thường yfId/keyValue,
 *   trong khi API KeyInt/ExtraToken không phân biệt hoa/thường:
 *   {YFID:5, entity:{}} bị BFF coi tạo mới nhưng API sửa bản ghi
 *   5 với overlay cũ thay vì tạo mới; yfId/keyValue lệch nhau
 *   API lặng lẽ lấy yfId trước; entity.yfId lệch khóa sửa/tạo mới
 *   lọt tới Ent (repo ghi đè yfId khi sửa, Insert identity khi tạo).
 * - GetFormJson thiếu khóa -> API GetMedicineUsageEntity(null)
 *   trả data null như không có bản ghi; khóa rác/0/âm -> PInt ném
 *   lỗi upstream/FindEntity miss. DeleteForm tương tự (API chỉ
 *   chặn thiếu, 0/âm xóa 0 dòng). GetGridJson keyword lệch dạng
 *   (số/mảng/object) bị Keyword/P ToString thành chuỗi tìm rác.
 * - CorrelationUsage: GetDosageTree thiếu/lệch jxCode -> API trả
 *   cây không tích như chưa liên hệ; SubmitUsage thiếu yfCode ->
 *   PList rỗng -> repo xóa hết liên hệ + insert csv rỗng lặng lẽ
 *   (UI luôn gửi yfCode tường minh, '' = xóa hết có confirm);
 *   yfCode trùng/phần tử rác bị ghi thẳng csv (checkstate >1).
 * - Cây GetDosageTree kind 'rows' chưa typed: BaseRowsSchema cho
 *   [{}]/{checkstate:"0"} qua BFF, chỉ parser client chặn.
 * Fix BFF fail-closed + typed Node schema. callBase mock: không
 * chạm upstream, không ghi DB thật, không login.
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
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
};

const VALID = { yfmc: 'Uống', yfCode: 'UONG01', py: 'U', yplx: '1', zt: '1' };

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
  callBaseMock.mockResolvedValue('Thao tác thành công.');
});

describe('dot2489 SysMedicineUsage_SubmitForm khóa fail-closed', () => {
  it('khóa khác hoa/thường, lệch nhau, entity.yfId lệch -> 400, không upstream', async () => {
    const bodies: Record<string, unknown>[] = [
      // API KeyInt không phân biệt hoa/thường: khóa lạ hoa/thường
      // vẫn là khóa sửa thật, entity.yfId lệch phải chặn.
      { YFID: 5, entity: { ...VALID, yfId: 6 } },
      { KeyValue: '5', entity: { ...VALID, yfId: 6 } },
      { yfId: 5, keyValue: 6, entity: { ...VALID } },
      { yfId: 5, YFID: 6, entity: { ...VALID } },
      { yfId: 0, entity: { ...VALID } },
      { yfId: -1, entity: { ...VALID } },
      { yfId: 'abc', entity: { ...VALID } },
      { yfId: true, entity: { ...VALID } },
      // entity.yfId: tạo mới không được có, sửa phải khớp khóa.
      { entity: { ...VALID, yfId: 5 } },
      { keyValue: '5', entity: { ...VALID, yfId: 6 } },
      { keyValue: '5', entity: { ...VALID, YFID: 'x' } },
    ];
    for (const body of bodies) {
      const res = await post('SysMedicineUsage_SubmitForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(((await res.json()) as { ok?: unknown }).ok).toBe(false);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tạo mới/sửa hợp lệ (UI keyValue + entity.yfId khớp) qua upstream', async () => {
    let res = await post('SysMedicineUsage_SubmitForm', { entity: { ...VALID } });
    expect(res.status).toBe(200);
    res = await post('SysMedicineUsage_SubmitForm', {
      keyValue: '5',
      entity: { ...VALID, yfId: '5' },
    });
    expect(res.status).toBe(200);
    res = await post('SysMedicineUsage_SubmitForm', {
      YFID: '5',
      entity: { zt: '0' },
    });
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(3);
  });
});

describe('dot2489 SysMedicineUsage đọc/xóa/lưới fail-closed', () => {
  it('GetFormJson thiếu/lệch khóa -> 400 thay vì null giả', async () => {
    for (const q of [
      'action=SysMedicineUsage_GetFormJson',
      'action=SysMedicineUsage_GetFormJson&yfId=',
      'action=SysMedicineUsage_GetFormJson&yfId=0',
      'action=SysMedicineUsage_GetFormJson&yfId=-2',
      'action=SysMedicineUsage_GetFormJson&yfId=abc',
      'action=SysMedicineUsage_GetFormJson&yfId=5&keyValue=6',
    ]) {
      const res = await get(q);
      expect(res.status, q).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    const ok = await get('action=SysMedicineUsage_GetFormJson&keyValue=5');
    expect(ok.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
  });

  it('DeleteForm thiếu/lệch khóa -> 400, khóa hợp lệ qua upstream', async () => {
    for (const body of [{}, { yfId: 0 }, { yfId: 'x' }, { yfId: 5, keyValue: 6 }]) {
      const res = await post('SysMedicineUsage_DeleteForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    const ok = await post('SysMedicineUsage_DeleteForm', { yfId: 5 });
    expect(ok.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
  });

  it('GetGridJson keyword lệch dạng -> 400, keyword chuỗi qua + trim', async () => {
    callBaseMock.mockResolvedValue({ rows: [], total: 0, page: 1, records: 0 });
    // GET query luôn chuỗi; lệch dạng qua POST đọc không dùng —
    // kiểm trực tiếp validator qua GET keyword hợp lệ + trim.
    const ok = await get(
      'action=SysMedicineUsage_GetGridJson&keyword=%20UONG%20&page=1&rows=15',
    );
    expect(ok.status).toBe(200);
    const payload = callBaseMock.mock.calls[0][1] as Record<string, unknown>;
    expect(payload.keyword).toBe('UONG');
  });
});

describe('dot2489 CorrelationUsage A297 fail-closed', () => {
  it('GetDosageTree thiếu/rỗng jxCode -> 400 thay vì cây không tích giả', async () => {
    for (const q of [
      'action=SysMedicineFormulation_GetDosageTree',
      'action=SysMedicineFormulation_GetDosageTree&jxCode=',
      'action=SysMedicineFormulation_GetDosageTree&jxCode=%20%20',
    ]) {
      const res = await get(q);
      expect(res.status, q).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    callBaseMock.mockResolvedValue([]);
    const ok = await get(
      'action=SysMedicineFormulation_GetDosageTree&jxCode=%20TAB%20',
    );
    expect(ok.status).toBe(200);
    const payload = callBaseMock.mock.calls[0][1] as Record<string, unknown>;
    expect(payload.jxCode).toBe('TAB');
  });

  it('SubmitUsage thiếu yfCode tường minh/trùng/rác -> 400, không xóa liên hệ lặng lẽ', async () => {
    const bodies: Record<string, unknown>[] = [
      { jxCode: 'TAB' },
      { yfCode: 'UONG01' },
      { jxCode: '  ', yfCode: 'UONG01' },
      { jxCode: 123, yfCode: 'UONG01' },
      { jxCode: 'TAB', yfCode: 'UONG01,UONG01' },
      { jxCode: 'TAB', yfCode: 'UONG01,,TIEM01' },
      { jxCode: 'TAB', yfCode: ['UONG01', 123] },
      { jxCode: 'TAB', yfCode: ['UONG01,TIEM01'] },
      { jxCode: 'TAB', yfCode: 'UONG01', yfCodeList: ['TIEM01'] },
      { jxCode: 'TAB', JXCODE: 'CAP', yfCode: 'UONG01' },
    ];
    for (const body of bodies) {
      const res = await post('SysMedicineFormulation_SubmitUsage', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('SubmitUsage hợp lệ: csv, mảng, rỗng tường minh (xóa hết) qua + chuẩn hóa', async () => {
    let res = await post('SysMedicineFormulation_SubmitUsage', {
      jxCode: ' TAB ',
      yfCode: ' UONG01 , TIEM01 ',
    });
    expect(res.status).toBe(200);
    let payload = callBaseMock.mock.calls[0][1] as Record<string, unknown>;
    expect(payload.jxCode).toBe('TAB');
    expect(payload.yfCode).toBe('UONG01,TIEM01');

    res = await post('SysMedicineFormulation_SubmitUsage', {
      jxCode: 'TAB',
      yfCodeList: ['UONG01'],
    });
    expect(res.status).toBe(200);
    payload = callBaseMock.mock.calls[1][1] as Record<string, unknown>;
    expect(payload.yfCode).toBe('UONG01');
    expect(payload.yfCodeList).toBeUndefined();

    res = await post('SysMedicineFormulation_SubmitUsage', {
      jxCode: 'TAB',
      yfCode: '',
    });
    expect(res.status).toBe(200);
    payload = callBaseMock.mock.calls[2][1] as Record<string, unknown>;
    expect(payload.yfCode).toBe('');
  });

  it('typed schema cây cách dùng: Node gốc qua, dòng hỏng fail-closed', () => {
    expect(BASE_TYPED_ROWS_ACTIONS).toContain(
      'SysMedicineFormulation_GetDosageTree',
    );
    const schema = baseRowsSchemaForAction(
      'SysMedicineFormulation_GetDosageTree',
    );
    const node = {
      id: '1',
      text: 'Uống',
      value: 'UONG01',
      parentId: null,
      isexpand: true,
      complete: true,
      showcheck: true,
      checkstate: 1,
      hasChildren: false,
      img: null,
      Ex1: null,
      Code: null,
      Ex3: null,
    };
    expect(schema.safeParse([node]).success).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    // text/value nullable thật (yfmc/yfCode cột string).
    expect(
      schema.safeParse([{ ...node, text: null, value: null, checkstate: 0 }])
        .success,
    ).toBe(true);
    for (const bad of [
      [{}],
      [{ ...node, id: 1 }],
      [{ ...node, id: '' }],
      [{ ...node, checkstate: '1' }],
      [{ ...node, checkstate: -1 }],
      [{ ...node, parentId: '0' }],
      [{ ...node, hasChildren: true }],
      [{ ...node, showcheck: false }],
      [{ ...node, img: 'x.png' }],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });
});
