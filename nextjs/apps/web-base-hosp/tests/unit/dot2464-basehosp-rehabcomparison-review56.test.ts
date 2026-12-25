import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2464 review vòng 56 slice 1 (RehabChargeItemComparison
 * A180 Form + A182 GetHisBindSelect + A183 GetRehabBindSelect +
 * A185 Index PARTIAL): Form.cshtml gốc bắt buộc Tổ chức* + Tên
 * hạng mục phục hồi chức năng* (kfsfxmName, floating selector
 * GetRehabBindSelect Code/Name/py) + HIS Tên hạng mục*
 * (xtsfxmName, GetHisBindSelect sfxmCode/sfxmmc/py/dj/duration)
 * + Mã hạng mục phục hồi chức năng* (kfsfxmCode) + HIS Mã hạng
 * mục* (xtsfxmCode); zt Hiệu lực checkbox mặc định tích. Entity
 * xt_kf_sfxmdz chỉ lưu 2 mã + zt (tên là VO join, UI
 * submitExclude). Controller gốc chỉ ép zt "true"->"1" còn lại
 * "0"; HOSP.API SubmitForm Key(r,"sfxmdzId","keyValue"), Ent
 * overlay VO cũ khi sửa (VO 8 cột KHÔNG có zt/audit),
 * ApplyFlag zt, ForceIdentity Org(r) nhưng KHÔNG Require mã
 * nào; repo Insert thẳng/Update toàn entity (chỉ khôi phục
 * CreatorCode/CreateTime). Gọi thẳng /api/base tạo được đối
 * chiếu mồ côi (2 mã null/rỗng), sửa explicit rỗng xóa mã cũ,
 * sửa vắng mặt zt ghi zt=null (overlay VO không có zt), zt lạ
 * thành 0 lặng lẽ. Lưới GetRehabChargeItemComparisonList kind
 * 'paged' trả List<RehabChargeItemComparisonVO> mảng trần (SQL
 * 7 cột, KHÔNG select OrganizeId/zt nên OrganizeId=null thật)
 * chưa typed — [{}]/{sfxmdzId:1} qua như lưới thật. Hai lookup
 * 'rows' chưa typed: GetRehabBindSelect =
 * List<RehabChargeItemVO> (kf_sfxm.* + sfflName),
 * GetHisBindSelect = List<SysChargeItemVO> Rehabilitation
 * (sfxmCode/sfxmmc/py/sfdlCode/sfdlmc/dw/dj decimal/duration
 * int?). Fix: validator BFF + typed lưới + typed 2 lookup.
 * callBase mock: không upstream, không ghi DB thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import {
  BASE_TYPED_PAGED_ROW_ACTIONS,
  BASE_TYPED_ROWS_ACTIONS,
  basePagedSchemaForAction,
  baseRowsSchemaForAction,
} from '@/lib/base-api';
import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
};
const ACTION = 'RehabChargeItemComparison_SubmitForm';
const VALID = {
  kfsfxmCode: 'KF01',
  xtsfxmCode: 'XT01',
  zt: '1',
};

function post(body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action: ACTION, ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstreamPayload(): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [action, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(action).toBe(ACTION);
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Thao tác thành công');
});

describe('dot2464 RehabChargeItemComparison_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/lệch dạng 2 mã bắt buộc -> 400, không upstream', async () => {
    const bodies: Record<string, unknown>[] = [
      {},
      { entity: {} },
      { entity: { ...VALID, kfsfxmCode: undefined } },
      { entity: { ...VALID, kfsfxmCode: '  ' } },
      { entity: { ...VALID, xtsfxmCode: null } },
      { entity: { ...VALID, xtsfxmCode: '' } },
      { entity: { ...VALID, kfsfxmCode: 123 } },
      { entity: { ...VALID, xtsfxmCode: ['XT01'] } },
      { ...VALID },
      { entity: 'KF01' },
    ];
    for (const body of bodies) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(((await res.json()) as { ok?: unknown }).ok).toBe(false);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('lỗi nêu đúng nhãn form gốc', async () => {
    const cases: [Record<string, unknown>, string][] = [
      [{ ...VALID, kfsfxmCode: '' }, 'Mã hạng mục phục hồi chức năng'],
      [{ ...VALID, xtsfxmCode: '' }, 'HIS Mã hạng mục'],
    ];
    for (const [entity, label] of cases) {
      const res = await post({ entity });
      expect(res.status).toBe(400);
      expect(((await res.json()) as { error?: string }).error).toContain(label);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/lệch dạng -> 400; khóa lệch dạng -> 400', async () => {
    for (const body of [
      { keyValue: 'id-1', entity: { kfsfxmCode: '', zt: '1' } },
      { sfxmdzId: 'id-1', entity: { xtsfxmCode: ' ', zt: '1' } },
      { keyValue: { id: 1 }, entity: { ...VALID } },
      { sfxmdzId: ['id-1'], entity: { ...VALID } },
      // entity.sfxmdzId lệch khóa sửa: Ent overlay ghi đè PK cũ
      { keyValue: 'id-1', entity: { sfxmdzId: 'id-2', zt: '1' } },
      { keyValue: 'id-1', entity: { sfxmdzId: 123, zt: '1' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa vắng mặt mã -> qua (overlay VO giữ cũ), cả 2 khóa', async () => {
    const res = await post({
      keyValue: 'id-1',
      entity: { sfxmdzId: 'id-1', zt: '0' },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: 'id-1',
      entity: { sfxmdzId: 'id-1', zt: '0' },
    });
    callBaseMock.mockClear();
    const res2 = await post({ sfxmdzId: 'id-2', entity: { zt: '1' } });
    expect(res2.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      sfxmdzId: 'id-2',
      entity: { zt: '1' },
    });
  });

  it('sửa vắng mặt/rỗng zt -> 400 (overlay VO không có zt, vắng mặt ghi null)', async () => {
    for (const body of [
      { keyValue: 'id-1', entity: { kfsfxmCode: 'KF02' } },
      { keyValue: 'id-1', entity: { zt: '' } },
      { sfxmdzId: 'id-1', entity: { zt: null } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(((await res.json()) as { error?: string }).error).toContain(
        'Hiệu lực',
      );
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tạo hợp lệ: trim mã, khóa entity khác hoa/thường, zt vắng mặt = mặc định tích gốc', async () => {
    const res = await post({
      entity: { KFSFXMCODE: ' KF01 ', xtsfxmcode: ' XT01 ' },
    });
    expect(res.status).toBe(200);
    // dot-2513: alias khác hoa/thường gộp về khóa chuẩn duy nhất.
    expect(upstreamPayload()).toEqual({
      entity: { kfsfxmCode: 'KF01', xtsfxmCode: 'XT01' },
    });
  });

  it('zt lạ -> 400; zt bool/1/0/true/false/on/off qua như checkbox gốc', async () => {
    for (const zt of ['2', 2, 'abc', []]) {
      const res = await post({ entity: { ...VALID, zt } });
      expect(res.status, String(zt)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    const ok = await post({ entity: { ...VALID, zt: true } });
    expect(ok.status).toBe(200);
    expect(upstreamPayload()).toEqual({ entity: { ...VALID, zt: true } });
  });
});

const LIST_ROW = {
  OrganizeId: null,
  sfxmdzId: 'id-1',
  kfsfxmName: 'Hạng mục phục hồi 1',
  kfsfxmCode: 'KF01',
  xtsfxmName: 'Hạng mục HIS 1',
  xtsfxmCode: 'XT01',
  xtsfxm_duration: 30,
  dj: 50000,
};

const REHAB_SELECT_ROW = {
  sfxmId: 'id-1',
  OrganizeId: 'org-top',
  dw: null,
  CollectionMethod: 1,
  Code: 'KF01',
  Name: 'Hạng mục phục hồi 1',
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

const HIS_SELECT_ROW = {
  sfxmCode: 'XT01',
  sfxmmc: 'Hạng mục HIS 1',
  py: 'HM',
  sfdlCode: 'DL01',
  sfdlmc: 'Đại loại 1',
  dw: 'lần',
  dj: 50000,
  duration: 30,
};

describe('dot2464 lưới + 2 lookup typed, nhãn trang gốc', () => {
  it('registry typed chứa lưới + 2 lookup đối chiếu', () => {
    expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain(
      'RehabChargeItemComparison_GetRehabChargeItemComparisonList',
    );
    expect(BASE_TYPED_ROWS_ACTIONS).toContain(
      'RehabChargeItemComparison_GetRehabBindSelect',
    );
    expect(BASE_TYPED_ROWS_ACTIONS).toContain(
      'RehabChargeItemComparison_GetHisBindSelect',
    );
  });

  it('dòng lưới VO thật (OrganizeId null, join null) + [] qua; dòng lỏng bị chặn', () => {
    const schema = basePagedSchemaForAction(
      'RehabChargeItemComparison_GetRehabChargeItemComparisonList',
    );
    expect(schema.safeParse([LIST_ROW]).success).toBe(true);
    expect(
      schema.safeParse([
        { ...LIST_ROW, kfsfxmName: null, xtsfxmName: null, dj: null, xtsfxm_duration: null },
      ]).success,
    ).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...LIST_ROW, sfxmdzId: 1 }],
      [{ ...LIST_ROW, sfxmdzId: '  ' }],
      [{ ...LIST_ROW, dj: '50000' }],
      [{ ...LIST_ROW, xtsfxm_duration: 1.5 }],
      [{ ...LIST_ROW, kfsfxmCode: 5 }],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('lookup phục hồi dòng VO thật + [] qua; dòng lỏng bị chặn', () => {
    const schema = baseRowsSchemaForAction(
      'RehabChargeItemComparison_GetRehabBindSelect',
    );
    expect(schema.safeParse([REHAB_SELECT_ROW]).success).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...REHAB_SELECT_ROW, Code: 1 }],
      [{ ...REHAB_SELECT_ROW, CollectionMethod: '1' }],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('lookup HIS dòng VO thật + [] qua; dòng lỏng bị chặn', () => {
    const schema = baseRowsSchemaForAction(
      'RehabChargeItemComparison_GetHisBindSelect',
    );
    expect(schema.safeParse([HIS_SELECT_ROW]).success).toBe(true);
    expect(
      schema.safeParse([
        { ...HIS_SELECT_ROW, py: null, sfdlmc: null, dw: null, duration: null },
      ]).success,
    ).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...HIS_SELECT_ROW, sfxmCode: 1 }],
      [{ ...HIS_SELECT_ROW, dj: '50000' }],
      [{ ...HIS_SELECT_ROW, dj: null }],
      [{ ...HIS_SELECT_ROW, duration: '30' }],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('trang nhãn cột/form + lookup gốc, placeholder tìm kiếm gốc', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/app/phuc-hoi/doi-chieu-hang-muc/page.tsx'),
      'utf8',
    );
    expect(src).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    expect(src).toContain(
      // dot-2513: bản form mã hideInTable (bản cột-only hideInForm
      // giữ thứ tự Index), form tên→mã như Form gốc.
      "{ name: 'kfsfxmCode', placeholder: '', label: 'Mã hạng mục phục hồi chức năng', required: true, hideInTable: true }",
    );
    expect(src).toContain(
      "{ name: 'kfsfxmName', placeholder: '', label: 'Tên hạng mục phục hồi chức năng', required: true, hideInTable: true, lookupAction: 'RehabChargeItemComparison_GetRehabBindSelect'",
    );
    expect(src).toContain(
      "{ name: 'xtsfxmCode', placeholder: '', label: 'HIS Mã hạng mục', required: true, hideInTable: true }",
    );
    expect(src).toContain(
      "{ name: 'xtsfxmName', placeholder: '', label: 'HIS Tên hạng mục', required: true, hideInTable: true, lookupAction: 'RehabChargeItemComparison_GetHisBindSelect'",
    );
    expect(src).toContain("{ name: 'dj', label: 'HIS Đơn giá hạng mục'");
    expect(src).toContain(
      "{ name: 'xtsfxm_duration', label: 'HIS Thời lượng hạng mục'",
    );
    expect(src).toContain("{ name: 'zt', label: 'Hiệu lực' }");
  });
});
