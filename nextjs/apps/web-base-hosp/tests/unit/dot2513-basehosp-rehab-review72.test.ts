import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2513 review vòng 72 slice 1 (RehabChargeItem A174 Form +
 * RehabChargeItemComparison A180 Form/A185 Index, Views gốc thật):
 * Form đối chiếu gốc xếp hàng Tên (kfsfxmName | xtsfxmName) TRƯỚC
 * hàng Mã (kfsfxmCode | xtsfxmCode) rồi zt, trong khi Index gốc
 * cột mã→tên (kfsfxmCode/kfsfxmName/xtsfxmCode/xtsfxmName/dj/
 * xtsfxm_duration/zt). Next dùng một mảng fields cho cả bảng lẫn
 * form nên form thành mã→tên xen kẽ (kfsfxmCode/kfsfxmName/
 * xtsfxmCode/xtsfxmName) lệch Form gốc. Fix mẫu dot-2509: tách
 * bản cột-only hideInForm (giữ thứ tự Index) + bản form-only
 * hideInTable (thứ tự Form gốc, lookup/required/submitExclude giữ
 * nguyên), zt dùng chung cuối.
 *
 * Validator dot-2463/2464/2508 quét khóa sửa mọi case nhưng field
 * trong entity trùng khác hoa/thường giá trị lệch vẫn qua: mỗi
 * alias tự hợp lệ (Name/name hai tên, CollectionMethod 1/2, px
 * 1/2, zt 1/0, hai mã đối chiếu lệch) rồi cả hai được gửi lên,
 * Ent/Newtonsoft bind case-insensitive last-wins nên giá trị ghi
 * thật phụ thuộc thứ tự JSON — mơ hồ. Cấp cao nhất entity/Entity
 * trùng cũng vậy: validator chỉ đọc payload.entity, bản Entity
 * lệch (kể cả mã mồ côi) lọt lên và thắng last-wins ở backend.
 * Fix mẫu sys-diagnosis/sys-tcm: entity/Entity chỉ nhận đúng một
 * khóa rồi chuẩn hóa 'entity'; alias trùng trong entity gộp về
 * khóa chuẩn, giá trị đã chuẩn hóa (trim/enum/px/zt ngữ nghĩa)
 * phải nhất quán, lệch = 400 không upstream.
 * callBase mock: không upstream thật, không DB/login/ghi.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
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

interface ParsedField {
  name: string;
  chunk: string;
}

function parseFields(rel: string): ParsedField[] {
  const src = readFileSync(
    join(process.cwd(), 'src/app', rel, 'page.tsx'),
    'utf8',
  );
  const start = src.indexOf('fields: [');
  expect(start).toBeGreaterThanOrEqual(0);
  const seg = src.slice(start);
  const starts = [...seg.matchAll(/\{ name: '([^']+)'/g)];
  return starts.map((m, i) => ({
    name: m[1],
    chunk: seg.slice(m.index, starts[i + 1]?.index ?? seg.length),
  }));
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Thao tác thành công');
});

describe('dot2513 thứ tự Form/Index gốc Rehab', () => {
  it('A180 form tên→mã như Form gốc, A185 bảng mã→tên như Index gốc', () => {
    const fields = parseFields('phuc-hoi/doi-chieu-hang-muc');
    const form = fields.filter((f) => !/hideInForm: true/.test(f.chunk));
    const table = fields.filter((f) => !/hideInTable: true/.test(f.chunk));
    expect(form.map((f) => f.name)).toEqual([
      'kfsfxmName',
      'xtsfxmName',
      'kfsfxmCode',
      'xtsfxmCode',
      'zt',
    ]);
    expect(table.map((f) => f.name)).toEqual([
      'kfsfxmCode',
      'kfsfxmName',
      'xtsfxmCode',
      'xtsfxmName',
      'dj',
      'xtsfxm_duration',
      'zt',
    ]);
    // Lookup/required/submitExclude nằm ở bản form của 2 tên.
    const formByName = new Map(form.map((f) => [f.name, f.chunk]));
    expect(formByName.get('kfsfxmName')).toContain(
      "lookupAction: 'RehabChargeItemComparison_GetRehabBindSelect'",
    );
    expect(formByName.get('kfsfxmName')).toContain('required: true');
    expect(formByName.get('kfsfxmName')).toContain('submitExclude: true');
    expect(formByName.get('xtsfxmName')).toContain(
      "lookupAction: 'RehabChargeItemComparison_GetHisBindSelect'",
    );
    expect(formByName.get('xtsfxmName')).toContain('required: true');
    expect(formByName.get('xtsfxmName')).toContain('submitExclude: true');
    expect(formByName.get('kfsfxmCode')).toContain('required: true');
    expect(formByName.get('xtsfxmCode')).toContain('required: true');
  });

  it('A174 form hạng mục giữ thứ tự gốc Name/Code/py/CollectionMethod/sfflCode/px/zt', () => {
    const fields = parseFields('phuc-hoi/hang-muc-phi');
    const form = fields.filter((f) => !/hideInForm: true/.test(f.chunk));
    expect(form.map((f) => f.name)).toEqual([
      'Name',
      'Code',
      'py',
      'CollectionMethod',
      'sfflCode',
      'px',
      'zt',
    ]);
  });
});

describe('dot2513 entity trùng khác hoa/thường giá trị lệch', () => {
  it('RehabChargeItem: alias lệch trong entity -> 400, không upstream', async () => {
    for (const entity of [
      { ...ITEM_VALID, name: 'Hạng mục khác' },
      { ...ITEM_VALID, code: 'HM02' },
      { ...ITEM_VALID, PY: 'XX' },
      { ...ITEM_VALID, collectionmethod: '2' },
      { ...ITEM_VALID, SFFLCODE: 'PL02' },
      { ...ITEM_VALID, PX: 2 },
      { ...ITEM_VALID, ZT: '0' },
    ]) {
      const res = await post('RehabChargeItem_SubmitForm', { entity });
      expect(res.status, JSON.stringify(entity)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('RehabChargeItemComparison: alias lệch trong entity -> 400, không upstream', async () => {
    for (const entity of [
      { ...COMP_VALID, KFSFXMCODE: 'KF02' },
      { ...COMP_VALID, XTSFXMCODE: 'XT02' },
      { ...COMP_VALID, ZT: '0' },
    ]) {
      const res = await post('RehabChargeItemComparison_SubmitForm', {
        entity,
      });
      expect(res.status, JSON.stringify(entity)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('entity/Entity trùng cấp cao nhất -> 400 cả 2 họ, không upstream', async () => {
    const item = await post('RehabChargeItem_SubmitForm', {
      entity: { ...ITEM_VALID },
      Entity: { Name: 'Mồ côi' },
    });
    expect(item.status).toBe(400);
    const comp = await post('RehabChargeItemComparison_SubmitForm', {
      entity: { ...COMP_VALID },
      Entity: { zt: '1' },
    });
    expect(comp.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('Entity đơn lẻ chuẩn hóa về entity như backend bind case-insensitive', async () => {
    const item = await post('RehabChargeItem_SubmitForm', {
      Entity: { ...ITEM_VALID },
    });
    expect(item.status).toBe(200);
    expect(callBaseMock.mock.calls[0][1]).toEqual({
      entity: { ...ITEM_VALID },
    });

    callBaseMock.mockClear();
    const comp = await post('RehabChargeItemComparison_SubmitForm', {
      Entity: { ...COMP_VALID },
    });
    expect(comp.status).toBe(200);
    expect(callBaseMock.mock.calls[0][1]).toEqual({
      entity: { ...COMP_VALID },
    });
  });

  it('alias nhất quán gộp về khóa chuẩn duy nhất', async () => {
    const item = await post('RehabChargeItem_SubmitForm', {
      entity: {
        Name: ' Hạng mục 1 ',
        name: 'Hạng mục 1',
        Code: 'HM01',
        code: ' HM01 ',
        py: 'HM',
        CollectionMethod: 1,
        collectionmethod: '1',
        sfflCode: 'PL01',
        SFFLCODE: 'PL01',
        px: '2',
        PX: 2,
        zt: true,
        ZT: '1',
      },
    });
    expect(item.status).toBe(200);
    expect(callBaseMock.mock.calls[0][1]).toEqual({
      entity: {
        Name: 'Hạng mục 1',
        Code: 'HM01',
        py: 'HM',
        CollectionMethod: '1',
        sfflCode: 'PL01',
        px: 2,
        zt: true,
      },
    });

    callBaseMock.mockClear();
    const comp = await post('RehabChargeItemComparison_SubmitForm', {
      entity: {
        kfsfxmCode: ' KF01 ',
        KFSFXMCODE: 'KF01',
        xtsfxmCode: 'XT01',
        zt: 1,
        ZT: 'true',
      },
    });
    expect(comp.status).toBe(200);
    expect(callBaseMock.mock.calls[0][1]).toEqual({
      entity: { kfsfxmCode: 'KF01', xtsfxmCode: 'XT01', zt: 1 },
    });
  });

  it('PK entity trùng nhất quán khi sửa gộp về khóa chuẩn', async () => {
    const item = await post('RehabChargeItem_SubmitForm', {
      keyValue: 'id-a',
      entity: { sfxmId: 'id-a', SFXMID: ' id-a ', zt: '0' },
    });
    expect(item.status).toBe(200);
    expect(callBaseMock.mock.calls[0][1]).toEqual({
      keyValue: 'id-a',
      entity: { sfxmId: 'id-a', zt: '0' },
    });

    callBaseMock.mockClear();
    const comp = await post('RehabChargeItemComparison_SubmitForm', {
      keyValue: 'id-a',
      entity: { sfxmdzId: 'id-a', SFXMDZID: ' id-a ', zt: '0' },
    });
    expect(comp.status).toBe(200);
    expect(callBaseMock.mock.calls[0][1]).toEqual({
      keyValue: 'id-a',
      entity: { sfxmdzId: 'id-a', zt: '0' },
    });
  });
});
