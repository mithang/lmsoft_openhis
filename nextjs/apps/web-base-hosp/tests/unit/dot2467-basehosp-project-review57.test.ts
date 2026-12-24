import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2467 review vòng 57 slice 1 (Project A153/A154/A155
 * ProjectType/ProjectTypeForm/ProjectTypeChildForm + A157
 * UpdateProjectMx + A423/A424/A425 Index/Form/Details kế thừa
 * PARTIAL): Web MVC gốc ProjectController ProjectType/Form/ChildForm
 * chỉ View() và repo KHÔNG có .cshtml Project (view thiếu D8),
 * nghiệp vụ thật ở action dữ liệu phẳng insertMl/updateMl
 * (kmmc/kmdm/sjkmdm/xmlx/gmlbz/sl/zt), InsertProjectMx/
 * UpdateProjectMx/deleteMl (kmdm/xmdm). HOSP.API Project_* đọc
 * param phẳng bằng P/PInt/PDecimal: thiếu kmmc/kmdm -> null vẫn
 * InsertMl/UpdateMl (dòng mồ côi, sửa xóa tên/mã), thiếu
 * xmlx/gmlbz/sl -> mặc định 0 và zt -> 1 lặng lẽ (sửa vắng mặt
 * ghi đè số cũ), InsertProjectMx thiếu kmdm/xmdm -> insert Mx
 * mồ côi, DeleteMl thiếu kmdm -> lỗi "còn mục con" sai nghĩa.
 * UI Next required kmmc/kmdm nhưng gọi thẳng /api/base bỏ qua UI
 * được; 5 action đọc 'rows' (TreeViewdata Node, GetProjectMx
 * ProjectMxVO, GetXmandYp XmandYp, GetMlByKmdm ProjectZbVO,
 * GetSjdm {Id,Name}) chưa typed — [{}] qua như dữ liệu thật.
 * Fix: validator BFF fail-closed cho 5 action ghi + typed 'rows'
 * cho 5 action đọc + nhãn xmlx/zt rõ nghĩa gốc và required số
 * trên form. callBase mock: không upstream, không ghi DB thật.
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
import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
};
const ML = {
  kmmc: 'Goi mau 1',
  kmdm: 'GM01',
  sjkmdm: 'GM00',
  xmlx: '1',
  gmlbz: '1',
  sl: '2.5',
  zt: '1',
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

function upstreamPayload(action: string): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [calledAction, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(calledAction).toBe(action);
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Thao tac thanh cong');
});

describe('dot2467 Project InsertMl/UpdateMl BFF fail-closed', () => {
  it('thieu/rong/lech dang kmmc/kmdm -> 400, khong upstream', async () => {
    for (const action of ['Project_InsertMl', 'Project_UpdateMl']) {
      const bodies: Record<string, unknown>[] = [
        {},
        { entity: { ...ML } },
        { ...ML, kmmc: '  ' },
        { ...ML, kmdm: '' },
        { ...ML, kmmc: null },
        { ...ML, kmdm: ['GM01'] },
        { ...ML, kmmc: { name: 'x' } },
        { ...ML, kmdm: true },
      ];
      for (const body of bodies) {
        const res = await post(action, body);
        expect(res.status, `${action} ${JSON.stringify(body)}`).toBe(400);
        expect(((await res.json()) as { ok?: unknown }).ok).toBe(false);
      }
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('so xmlx/gmlbz/sl/zt lech dang -> 400; sua vang mat/rong so -> 400 (khong ghi de 0/1)', async () => {
    const bad: Record<string, unknown>[] = [
      { ...ML, xmlx: '1.5' },
      { ...ML, gmlbz: 'x' },
      { ...ML, sl: 'abc' },
      { ...ML, zt: true },
      { ...ML, xmlx: [1] },
      { ...ML, sl: { value: 1 } },
    ];
    for (const body of bad) {
      for (const action of ['Project_InsertMl', 'Project_UpdateMl']) {
        const res = await post(action, body);
        expect(res.status, `${action} ${JSON.stringify(body)}`).toBe(400);
      }
    }
    for (const field of ['xmlx', 'gmlbz', 'sl', 'zt']) {
      for (const value of [undefined, '', '  ', null]) {
        const res = await post('Project_UpdateMl', { ...ML, [field]: value });
        expect(res.status, `update ${field}=${String(value)}`).toBe(400);
      }
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sjkmdm trung kmdm (tu cha) va keyValue lech kmdm khi sua -> 400', async () => {
    expect((await post('Project_InsertMl', { ...ML, sjkmdm: 'GM01' })).status).toBe(400);
    expect(
      (await post('Project_UpdateMl', { ...ML, keyValue: 'GM02' })).status,
    ).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('payload UI hop le (phang + entity + keyValue khi sua) qua, trim tai cho', async () => {
    const entity = { ...ML };
    const res = await post('Project_UpdateMl', {
      ...ML,
      kmmc: '  Goi mau 1  ',
      kmdm: ' GM01 ',
      keyValue: 'GM01',
      entity,
    });
    expect(res.status).toBe(200);
    const payload = upstreamPayload('Project_UpdateMl');
    expect(payload.kmmc).toBe('Goi mau 1');
    expect(payload.kmdm).toBe('GM01');
  });

  it('tao moi goc sjkmdm rong va vang mat so van qua (mac dinh API 0/1 goc)', async () => {
    const res = await post('Project_InsertMl', {
      kmmc: 'Goi goc',
      kmdm: 'GM00',
      sjkmdm: '',
    });
    expect(res.status).toBe(200);
    upstreamPayload('Project_InsertMl');
  });
});

describe('dot2467 Project Mx/DeleteMl BFF fail-closed', () => {
  it('Insert/UpdateProjectMx thieu kmdm/xmdm hoac xmdm khong phai id nguyen duong -> 400', async () => {
    for (const action of ['Project_InsertProjectMx', 'Project_UpdateProjectMx']) {
      const bodies: Record<string, unknown>[] = [
        {},
        { kmdm: 'GM01' },
        { xmdm: '12' },
        { kmdm: ' ', xmdm: '12' },
        { kmdm: 'GM01', xmdm: '' },
        { kmdm: 'GM01', xmdm: '0' },
        { kmdm: 'GM01', xmdm: '-3' },
        { kmdm: 'GM01', xmdm: '1.5' },
        { kmdm: 'GM01', xmdm: 'abc' },
        { kmdm: ['GM01'], xmdm: '12' },
      ];
      for (const body of bodies) {
        const res = await post(action, body);
        expect(res.status, `${action} ${JSON.stringify(body)}`).toBe(400);
      }
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('DeleteMl thieu/rong kmdm -> 400; hop le qua trim', async () => {
    for (const body of [{}, { kmdm: '' }, { kmdm: '  ' }, { kmdm: null }]) {
      expect((await post('Project_DeleteMl', body)).status).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    const res = await post('Project_DeleteMl', { kmdm: ' GM01 ' });
    expect(res.status).toBe(200);
    expect(upstreamPayload('Project_DeleteMl').kmdm).toBe('GM01');
  });

  it('InsertProjectMx hop le qua (xmdm so nguyen duong)', async () => {
    const res = await post('Project_InsertProjectMx', { kmdm: 'GM01', xmdm: 12 });
    expect(res.status).toBe(200);
    upstreamPayload('Project_InsertProjectMx');
  });
});

describe('dot2467 Project typed rows fail-closed', () => {
  const zbRow = {
    id: 1,
    kmmc: 'Goi mau 1',
    kmdm: 'GM01',
    sjkmdm: 'GM00',
    xmlx: 1,
    gmlbz: 1,
    sl: 2.5,
    CreateTime: '2026-12-24 10:00:00',
    CreatorCode: '000000',
    LastModifyTime: null,
    LastModierCode: null,
    Organizeld: null,
    zt: 1,
  };
  const cases: [string, Record<string, unknown>, Record<string, unknown>[]][] = [
    [
      'Project_TreeViewdata',
      {
        id: 'GM01',
        text: 'GM01_Goi mau 1',
        value: 'GM01',
        parentId: 'GM00',
        isexpand: false,
        complete: true,
        showcheck: true,
        checkstate: 0,
        hasChildren: false,
        img: null,
        Ex1: 'c',
        Code: null,
        Ex3: null,
      },
      [
        {},
        { id: 'GM01', text: 'GM01_Goi', value: 'GM02', parentId: 'GM00', isexpand: false, complete: true, showcheck: true, checkstate: 0, hasChildren: false, img: null, Ex1: 'c', Code: null, Ex3: null },
        { id: 'GM01', text: 'GM01_Goi', value: 'GM01', parentId: null, isexpand: false, complete: true, showcheck: true, checkstate: 0, hasChildren: false, img: null, Ex1: 'x', Code: null, Ex3: null },
        { id: 'GM01', text: 'GM01_Goi', value: 'GM01', parentId: 'GM00', isexpand: 'false', complete: true, showcheck: true, checkstate: 0, hasChildren: false, img: null, Ex1: 'c', Code: null, Ex3: null },
      ],
    ],
    [
      'Project_GetProjectMx',
      {
        id: 7,
        kmdm: 'GM01',
        xmdm: '12',
        CreateTime: '2026-12-24 10:00:00',
        CreatorCode: '000000',
        LastModifyTime: null,
        LastModierCode: null,
        Organizeld: null,
        zt: 1,
      },
      [{}, { id: '7', kmdm: 'GM01', xmdm: '12', CreateTime: null, CreatorCode: null, LastModifyTime: null, LastModierCode: null, Organizeld: null, zt: 1 }],
    ],
    [
      'Project_GetXmandYp',
      { sfxmid: 12, sfxmcode: 'HP01', sfxmmc: 'Hang muc 1' },
      [{}, { sfxmid: '12', sfxmcode: 'HP01', sfxmmc: 'Hang muc 1' }, { sfxmid: 1.5, sfxmcode: 'HP01', sfxmmc: 'Hang muc 1' }],
    ],
    [
      'Project_GetMlByKmdm',
      zbRow,
      [{}, { ...zbRow, xmlx: '1' }, { ...zbRow, sl: '2.5' }],
    ],
    [
      'Project_GetSjdm',
      { Id: 'GM00', Name: 'Goi goc' },
      [{}, { Id: 1, Name: 'Goi goc' }],
    ],
  ];

  it('5 action doc dang ky typed, dong that qua, [] giu nguyen', () => {
    for (const [action, valid] of cases) {
      expect(BASE_TYPED_ROWS_ACTIONS, action).toContain(action);
      const schema = baseRowsSchemaForAction(action);
      expect(schema.safeParse([valid]).success, action).toBe(true);
      expect(schema.safeParse([]).success, action).toBe(true);
    }
  });

  it('dong hong {} / sai kieu -> fail-closed', () => {
    for (const [action, , invalids] of cases) {
      const schema = baseRowsSchemaForAction(action);
      for (const invalid of invalids) {
        expect(
          schema.safeParse([invalid]).success,
          `${action} ${JSON.stringify(invalid)}`,
        ).toBe(false);
      }
    }
  });
});

describe('dot2467 trang du-an nhan/required dung nghia goc', () => {
  it('xmlx ghi ro 1 hang muc phi / 2 thuoc, zt 1 hieu luc / 0 ngung, so required', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/to-chuc/du-an/page.tsx'),
      'utf8',
    );
    expect(page).toContain('1: hạng mục phí, 2: thuốc');
    expect(page).toContain('1: hiệu lực, 0: ngừng');
    for (const field of ['xmlx', 'gmlbz', 'sl', 'zt']) {
      const match = page.match(new RegExp(`name: '${field}'[^}]*`));
      expect(match?.[0], field).toContain('required: true');
    }
  });
});
