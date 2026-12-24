import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2497 review vòng 66 slice 3 (AntibioticType A359 Index/
 * A360 Form kế thừa ControllerBase — view thật gốc
 * AntibioticTypeQuerry.cshtml "Tra cứu loại kháng sinh" +
 * AntibioticTypeSettingForm.cshtml "Nhập phân loại kháng
 * sinh"; A361 Details route kế thừa chờ user ký, không đụng):
 * form gốc Cấp phân loại label theo lưới (1/2), *Tên phân
 * loại, Cấp quyền qxjb 0/1/2 + qxjbmc = text option, parentId
 * theo nhóm lớn (cấp 1 trống, cấp 2 cha đã chọn; sửa cấp 2
 * gốc gửi parentId='' vì repo update không ghi parentId).
 * HOSP.API Submit chỉ ép typelevel 1/2 + cấp 2 có cha (overlay
 * cũ) + suy qxjbmc khi qxjb 0/1/2 + zt='1', KHÔNG Require
 * typeName/qxjb: gọi thẳng /api/base tạo tên null/rỗng, qxjb
 * lạ giữ qxjbmc client khai, cấp 1 kèm cha bị null lặng lẽ,
 * keyValue lệch entity.Id ghi đè bản ghi khác, DeleteData
 * khóa lệch dạng ép chuỗi/csv. Lưới SelectGridList trả
 * IList<SysMedicineAntibioticTypeEntity> mảng trần (repo
 * GetValidListByOrg zt='1' + OrganizeId phiên) và
 * GetSelectJson trả {id:Id|qxjb,text:typeName} còn record
 * lỏng dù form 'row' đã typed dot-2369: [{}]/{zt:1}/{id:5}
 * qua như dữ liệu thật. Đọc SelectGridList typelevel
 * thiếu/lạ -> [] giả, cấp 2 thiếu cha -> dòng mồ côi
 * parentId IS NULL, GetById thiếu khóa -> row null giả.
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { basePagedSchemaForAction, baseRowsSchemaForAction } from '@/lib/base-api';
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

function get(action: string, params: Record<string, string>): Promise<Response> {
  const { id } = createSession(operator);
  const qs = new URLSearchParams({ action, ...params });
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${qs.toString()}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(action: string): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [calledAction, payload, ctx] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(calledAction).toBe(action);
  expect(ctx.organizeId).toBe('org-top');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ ok: true });
});

const SUBMIT = 'AntibioticType_SubmitForm_AntibioticType';
const level1 = {
  typeName: ' Beta-lactam ',
  typelevel: '1',
  qxjb: '1',
  qxjbmc: 'Thuốc dùng hạn chế',
};

describe('dot-2497 AntibioticType submit validator BFF', () => {
  it('tạo cấp 1/cấp 2 hợp lệ: trim tên, qua upstream', async () => {
    const res = await post(SUBMIT, { entity: { ...level1 } });
    expect(res.status).toBe(200);
    expect(upstream(SUBMIT).entity).toMatchObject({
      typeName: 'Beta-lactam',
      typelevel: '1',
      qxjb: '1',
      qxjbmc: 'Thuốc dùng hạn chế',
    });
    callBaseMock.mockClear();
    const res2 = await post(SUBMIT, {
      entity: { ...level1, typelevel: '2', parentId: ' grp-1 ' },
    });
    expect(res2.status).toBe(200);
    expect(upstream(SUBMIT).entity).toMatchObject({ parentId: 'grp-1' });
  });

  it('thiếu/rỗng/lệch dạng Tên, cấp, qxjb, qxjbmc lệch -> 400, không upstream', async () => {
    for (const entity of [
      { typelevel: '1', qxjb: '1' },
      { ...level1, typeName: '   ' },
      { ...level1, typeName: null },
      { ...level1, typeName: 12 },
      { ...level1, typelevel: '3' },
      { ...level1, typelevel: '' },
      { typeName: 'X', qxjb: '1' },
      { ...level1, qxjb: '3' },
      { ...level1, qxjb: '' },
      { typeName: 'X', typelevel: '1' },
      { ...level1, qxjbmc: 'Thuốc dùng không hạn chế' },
      { ...level1, qxjbmc: 1 },
      null,
    ]) {
      callBaseMock.mockClear();
      const res = await post(SUBMIT, { entity });
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
    callBaseMock.mockClear();
    expect((await post(SUBMIT, {})).status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('cha: cấp 1 kèm cha / cấp 2 tạo thiếu cha / tự làm cha -> 400; sửa cấp 2 parentId rỗng bỏ như gốc', async () => {
    for (const body of [
      { entity: { ...level1, parentId: 'grp-1' } },
      { entity: { ...level1, typelevel: '2' } },
      { entity: { ...level1, typelevel: '2', parentId: '  ' } },
      { entity: { ...level1, typelevel: '2', parentId: 5 } },
      {
        keyValue: 'sub-1',
        entity: { Id: 'sub-1', ...level1, typelevel: '2', parentId: 'sub-1' },
      },
    ]) {
      callBaseMock.mockClear();
      const res = await post(SUBMIT, body);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
    callBaseMock.mockClear();
    const edit = await post(SUBMIT, {
      keyValue: 'sub-1',
      entity: { Id: 'sub-1', ...level1, typelevel: '2', parentId: '' },
    });
    expect(edit.status).toBe(200);
    expect(upstream(SUBMIT).entity).not.toHaveProperty('parentId');
  });

  it('khóa sửa lệch entity.Id/id, entity.Id khi tạo, zt lạ -> 400; khóa khớp qua', async () => {
    for (const body of [
      { keyValue: 'a-1', entity: { Id: 'a-2', ...level1 } },
      { keyValue: 'a-1', id: 'a-2', entity: { ...level1 } },
      { entity: { Id: 'a-1', ...level1 } },
      { keyValue: 5, entity: { ...level1 } },
      { entity: { ...level1, zt: '0' } },
      { entity: { ...level1, zt: '2' } },
    ]) {
      callBaseMock.mockClear();
      const res = await post(SUBMIT, body);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
    callBaseMock.mockClear();
    const ok = await post(SUBMIT, {
      keyValue: ' a-1 ',
      entity: { Id: 'a-1', ...level1, zt: '1' },
    });
    expect(ok.status).toBe(200);
    upstream(SUBMIT);
  });
});

describe('dot-2497 AntibioticType delete/read validator BFF', () => {
  it('xóa khóa khớp Id/keyValue/entity.Id qua; thiếu/lệch/lệch dạng -> 400', async () => {
    const ok = await post('AntibioticType_DeleteData', {
      Id: 'a-1',
      keyValue: 'a-1',
      entity: { Id: 'a-1' },
    });
    expect(ok.status).toBe(200);
    upstream('AntibioticType_DeleteData');
    for (const body of [
      {},
      { Id: '  ' },
      { Id: 'a-1', keyValue: 'a-2' },
      { Id: ['a-1', 'a-2'] },
      { Id: 5 },
      { Id: 'a-1', entity: { Id: 'a-2' } },
    ]) {
      callBaseMock.mockClear();
      const res = await post('AntibioticType_DeleteData', body);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('SelectGridList cấp 1 không cha/cấp 2 có cha qua; thiếu/lạ cấp, cấp 2 thiếu cha, cấp 1 kèm cha -> 400', async () => {
    expect(
      (await get('AntibioticType_SelectGridList', { typelevel: '1' })).status,
    ).toBe(200);
    upstream('AntibioticType_SelectGridList');
    callBaseMock.mockClear();
    expect(
      (
        await get('AntibioticType_SelectGridList', {
          typelevel: '2',
          parentId: 'grp-1',
        })
      ).status,
    ).toBe(200);
    upstream('AntibioticType_SelectGridList');
    for (const params of [
      // (kiểu tường minh cho tsc targeted)
      {},
      { typelevel: '3' },
      { typelevel: '2' },
      { typelevel: '2', parentId: ' ' },
      { typelevel: '1', parentId: 'grp-1' },
    ] as Record<string, string>[]) {
      callBaseMock.mockClear();
      const res = await get('AntibioticType_SelectGridList', params);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('GetById khóa bắt buộc; GetSelectJson cha rỗng = cấp 1 gốc qua', async () => {
    expect((await get('AntibioticType_GetById', { Id: 'a-1' })).status).toBe(200);
    upstream('AntibioticType_GetById');
    callBaseMock.mockClear();
    expect((await get('AntibioticType_GetById', {})).status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
    expect(
      (await get('AntibioticType_GetSelectJson', { parentId: '' })).status,
    ).toBe(200);
    upstream('AntibioticType_GetSelectJson');
    callBaseMock.mockClear();
    expect(
      (await get('AntibioticType_GetSelectJson', { parentId: 'grp-1' })).status,
    ).toBe(200);
    upstream('AntibioticType_GetSelectJson');
  });
});

describe('dot-2497 AntibioticType typed grid/select', () => {
  const row = {
    Id: 'a-1',
    OrganizeId: 'org-top',
    typeName: 'Beta-lactam',
    typelevel: '1',
    qxjb: '1',
    qxjbmc: 'Thuốc dùng hạn chế',
    parentId: null,
    CreatorCode: '000000',
    CreateTime: '2026-01-01T00:00:00',
    LastModifyTime: null,
    LastModifierCode: null,
    zt: '1',
  };

  it('dòng entity thật (mảng trần + paged) qua, [] thật giữ nguyên', () => {
    const schema = basePagedSchemaForAction('AntibioticType_SelectGridList');
    expect(schema.safeParse([row]).success).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    expect(
      schema.safeParse({ rows: [row], total: 1, page: 1, records: 1 }).success,
    ).toBe(true);
    expect(
      schema.safeParse([{ ...row, typeName: null, qxjb: null, parentId: 'grp-1' }])
        .success,
    ).toBe(true);
  });

  it('record lỏng [{}]/{Id:5}/{zt:1}/thiếu audit -> fail-closed', () => {
    const schema = basePagedSchemaForAction('AntibioticType_SelectGridList');
    for (const bad of [
      [{}],
      [{ ...row, Id: 5 }],
      [{ ...row, Id: ' ' }],
      [{ ...row, OrganizeId: null }],
      [{ ...row, zt: 1 }],
      [{ ...row, typeName: 12 }],
      [{ Id: 'a-1', typeName: 'Beta-lactam' }],
    ]) {
      expect(schema.safeParse(bad).success).toBe(false);
    }
  });

  it('GetSelectJson {id:Id|qxjb,text} typed; {} / id thiếu | / text số -> fail-closed', () => {
    const schema = baseRowsSchemaForAction('AntibioticType_GetSelectJson');
    expect(schema.safeParse([{ id: 'a-1|1', text: 'Beta-lactam' }]).success).toBe(
      true,
    );
    expect(schema.safeParse([{ id: 'a-1|', text: null }]).success).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ id: 'a-1', text: 'Beta-lactam' }],
      [{ id: '|1', text: 'Beta-lactam' }],
      [{ id: 5, text: 'Beta-lactam' }],
      [{ id: 'a-1|1', text: 12 }],
      [{ id: 'a-1|1' }],
    ]) {
      expect(schema.safeParse(bad).success).toBe(false);
    }
  });
});

describe('dot-2497 nhãn gốc AntibioticTypeQuerry', () => {
  it('tiêu đề Tra cứu loại kháng sinh như ViewBag.Title gốc', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/du-lieu-co-ban/loai-khang-sinh/page.tsx'),
      'utf8',
    );
    expect(page).toContain('>Tra cứu loại kháng sinh</h1>');
  });
});
