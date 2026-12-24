import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2505 review vòng 69 slice 2 (Project A153 ProjectType +
 * A154 ProjectTypeChildForm + A155 ProjectTypeForm): Web MVC gốc
 * ProjectController 3 action chỉ View() và repo KHÔNG có .cshtml
 * Project (view thiếu gốc), nghiệp vụ thật: TreeViewdata (cây
 * sys_kmglzb Node id=value=kmdm, text="kmdm_kmmc", Ex1 p gốc
 * parentId null/isexpand true, c con parentId=sjkmdm/isexpand
 * false, complete/showcheck true, checkstate 0, img/Code/Ex3
 * null), getsjdm (gốc sjkmdm null/rỗng -> [{Id=kmdm,Name=kmmc}]),
 * getmlbykmdm(kmdm), insertMl/updateMl(kmmc,kmdm,sjkmdm,xmlx,
 * gmlbz,sl,zt; update WHERE kmdm+OrganizeId, insert chặn trùng
 * kmdm cùng tổ chức). dot-2467 đã ép required/số/tự-cha submit +
 * typed rows cơ bản nhưng: 3 action đọc chưa validate (P ép
 * mảng->csv/bool->true-false/object->JSON, thiếu kmdm -> [] giả,
 * param lạ/page/rows UI gửi kèm lên upstream lặng lẽ); submit
 * entity/keyValue/id/audit/field lạ vẫn lên upstream, entity lệch
 * phẳng (API chỉ đọc phẳng nên entity là bản sao UI, lệch = gọi
 * thẳng mâu thuẫn) không chặn, keyValue/entity.id khai khi tạo
 * (UI tạo không gửi) lọt, sl "2,5" PDecimal gốc nhận (Replace
 * ","->".") bị BFF chặn oan, sl quá dài tràn decimal gốc thành
 * lỗi 500, tự-cha khác hoa/thường lọt (SQL collation CI thấy
 * mục con là chính nó khi DeleteMl); typed Zb kmmc/kmdm + Root
 * Id/Name nullable cho dòng null qua, cây text lệch tiền tố/
 * hằng số Node gốc vẫn qua; form sjkmdm gõ tay tự do thay vì
 * chọn gốc getsjdm (gõ sai mã cha -> nút mồ côi không hiện trên
 * cây, không xóa được). Nay BFF đọc/submit fail-closed chỉ giữ
 * tham số gốc, cắt entity/audit/identity/field lạ, typed chặt
 * đúng Node/VO gốc, sjkmdm select gốc live (rỗng = dự án gốc,
 * giá trị cũ ngoài danh sách vẫn hiện như dictSelectOptions).
 * callBase mock: không upstream thật, không ghi DB.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseRowsSchemaForAction } from '@/lib/base-api';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { validateProjectRead } from '@/lib/project-submit';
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

function get(action: string, params: Record<string, string>): Promise<Response> {
  const { id } = createSession(operator);
  const qs = new URLSearchParams({ action, ...params });
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${qs}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(): [string, Record<string, unknown>, string] {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [action, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(ctx.organizeId).toBe('org-top');
  return [action, payload, kind];
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue([]);
});

describe('dot2505 ProjectType đọc fail-closed (A153/A154/A155)', () => {
  it('TreeViewdata/GetSjdm không tham số gốc: page/rows/keyword lạ bị bỏ, upstream {}', async () => {
    for (const action of ['Project_TreeViewdata', 'Project_GetSjdm']) {
      const res = await get(action, { page: '1', rows: '20', keyword: 'x', kmdm: 'GM01' });
      expect(res.status, action).toBe(200);
      expect(upstream()).toEqual([action, {}, 'rows']);
      callBaseMock.mockClear();
    }
    // POST action đọc bị BFF chặn 403 sẵn; validator trực tiếp
    // vẫn phải bỏ pagination/entity lồng nếu đường gọi đổi.
    const payload: Record<string, unknown> = {
      pagination: { page: 2, rows: 5 },
      entity: { kmdm: 'GM01' },
    };
    expect(validateProjectRead('Project_TreeViewdata', payload)).toBeNull();
    expect(payload).toEqual({});
  });

  it('GetMlByKmdm hợp lệ: kmdm trim, param lạ bỏ, trùng khóa khác case khớp nhau qua', async () => {
    const res = await get('Project_GetMlByKmdm', { kmdm: ' GM01 ', page: '1', rows: '20' });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual(['Project_GetMlByKmdm', { kmdm: 'GM01' }, 'rows']);

    callBaseMock.mockClear();
    const { id } = createSession(operator);
    const dup = await baseBffGet(
      new NextRequest(
        'http://127.0.0.1:3533/api/base?action=Project_GetMlByKmdm&kmdm=GM01&KMDM=%20GM01%20',
        { headers: { cookie: `${SESSION_COOKIE}=${id}` } },
      ),
    );
    expect(dup.status).toBe(200);
    expect(upstream()[1]).toEqual({ kmdm: 'GM01' });
  });

  it('GetMlByKmdm thiếu/rỗng/lệch dạng/lệch alias/quá dài -> 400 không upstream', async () => {
    const paramCases: Record<string, string>[] = [
      {},
      { kmdm: '' },
      { kmdm: '  ' },
      { kmdm: 'x'.repeat(201) },
    ];
    for (const params of paramCases) {
      const res = await get('Project_GetMlByKmdm', params);
      expect(res.status, JSON.stringify(params)).toBe(400);
    }
    const { id } = createSession(operator);
    const conflict = await baseBffGet(
      new NextRequest(
        'http://127.0.0.1:3533/api/base?action=Project_GetMlByKmdm&kmdm=GM01&KMDM=GM02',
        { headers: { cookie: `${SESSION_COOKIE}=${id}` } },
      ),
    );
    expect(conflict.status).toBe(400);
    // Dạng lệch chỉ tới được qua validator trực tiếp (GET query
    // luôn chuỗi, POST action đọc 403): vẫn fail-closed.
    for (const body of [
      { kmdm: ['GM01'] },
      { kmdm: { code: 'GM01' } },
      { kmdm: true },
      { entity: { kmdm: 'GM01' } },
    ] as Record<string, unknown>[]) {
      expect(
        validateProjectRead('Project_GetMlByKmdm', { ...body }),
        JSON.stringify(body),
      ).not.toBeNull();
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

describe('dot2505 ProjectTypeForm/ChildForm submit fail-closed (A154/A155)', () => {
  beforeEach(() => {
    callBaseMock.mockResolvedValue('Thao tac thanh cong');
  });

  it('payload UI sửa hợp lệ: upstream đúng 7 tham số gốc, entity/keyValue/audit/field lạ bị cắt', async () => {
    const res = await post('Project_UpdateMl', {
      ...ML,
      kmmc: '  Goi mau 1  ',
      keyValue: 'GM01',
      id: 'GM01',
      entity: {
        ...ML,
        id: 'GM01',
        CreateTime: '2999-01-01',
        LastModifyTime: '2999-01-01',
        CreatorCode: 'hacker',
        Organizeld: 'org-khac',
      },
      CreateTime: '2999-01-01',
      LastModifyTime: '2999-01-01',
      Organizeld: 'org-khac',
      OrganizeId: 'org-khac',
      rygh: 'hacker',
      keyword: 'x',
      xmdm: '12',
    });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual(['Project_UpdateMl', ML, 'ack']);
  });

  it('entity lệch phẳng / entity không object / khóa khai khi tạo / id lệch -> 400', async () => {
    const bodies: [string, Record<string, unknown>][] = [
      ['Project_UpdateMl', { ...ML, entity: { ...ML, kmdm: 'GM02' } }],
      ['Project_UpdateMl', { ...ML, entity: { ...ML, sjkmdm: 'GM99' } }],
      ['Project_UpdateMl', { ...ML, entity: { ...ML, xmlx: '2' } }],
      ['Project_UpdateMl', { ...ML, entity: { ...ML, id: 'GM02' } }],
      ['Project_UpdateMl', { ...ML, entity: 'GM01' }],
      ['Project_UpdateMl', { ...ML, id: 'GM02' }],
      ['Project_InsertMl', { ...ML, keyValue: 'GM01', entity: { ...ML } }],
      ['Project_InsertMl', { ...ML, entity: { ...ML, id: 'GM01' } }],
      ['Project_InsertMl', { ...ML, id: 'GM01' }],
    ];
    for (const [action, body] of bodies) {
      const res = await post(action, body);
      expect(res.status, `${action} ${JSON.stringify(body)}`).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tự-cha khác hoa/thường và text quá dài -> 400; sl phẩy thập phân gốc qua chuẩn hoá', async () => {
    expect((await post('Project_InsertMl', { ...ML, sjkmdm: 'gm01' })).status).toBe(400);
    expect((await post('Project_InsertMl', { ...ML, kmmc: 'x'.repeat(501) })).status).toBe(400);
    expect((await post('Project_InsertMl', { ...ML, kmdm: 'x'.repeat(201) })).status).toBe(400);
    expect((await post('Project_InsertMl', { ...ML, sjkmdm: 'x'.repeat(201) })).status).toBe(400);
    expect((await post('Project_InsertMl', { ...ML, sl: '9'.repeat(30) })).status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();

    const res = await post('Project_InsertMl', { ...ML, sl: '2,5', xmlx: '+1' });
    expect(res.status).toBe(200);
    expect(upstream()[1]).toEqual({ ...ML, sl: '2.5', xmlx: '1' });
  });

  it('tạo gốc sjkmdm rỗng + vắng mặt số giữ mặc định API gốc, upstream không thêm field', async () => {
    const res = await post('Project_InsertMl', {
      kmmc: 'Goi goc',
      kmdm: 'GM00',
      sjkmdm: '',
      entity: { kmmc: 'Goi goc', kmdm: 'GM00', sjkmdm: '' },
    });
    expect(res.status).toBe(200);
    expect(upstream()[1]).toEqual({ kmmc: 'Goi goc', kmdm: 'GM00', sjkmdm: '' });
  });
});

describe('dot2505 ProjectType typed rows đúng Node/VO gốc', () => {
  const node = {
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
  };
  const zb = {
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

  it('dòng thật qua, [] giữ nguyên', () => {
    expect(baseRowsSchemaForAction('Project_TreeViewdata').safeParse([node]).success).toBe(true);
    expect(
      baseRowsSchemaForAction('Project_TreeViewdata').safeParse([
        { ...node, parentId: null, isexpand: true, hasChildren: true, Ex1: 'p' },
      ]).success,
    ).toBe(true);
    expect(baseRowsSchemaForAction('Project_GetMlByKmdm').safeParse([zb]).success).toBe(true);
    expect(
      baseRowsSchemaForAction('Project_GetMlByKmdm').safeParse([
        { ...zb, sjkmdm: null, xmlx: null, gmlbz: null, sl: null, zt: null },
      ]).success,
    ).toBe(true);
    expect(
      baseRowsSchemaForAction('Project_GetSjdm').safeParse([{ Id: 'GM00', Name: 'Goi goc' }])
        .success,
    ).toBe(true);
    for (const action of ['Project_TreeViewdata', 'Project_GetMlByKmdm', 'Project_GetSjdm']) {
      expect(baseRowsSchemaForAction(action).safeParse([]).success, action).toBe(true);
    }
  });

  it('cây lệch text/hằng số Node, Zb/Root null tên mã -> fail-closed', () => {
    const tree = baseRowsSchemaForAction('Project_TreeViewdata');
    const badNodes: Record<string, unknown>[] = [
      { ...node, text: 'Goi mau 1' },
      { ...node, text: 'GM01_' },
      { ...node, text: 'GM02_Goi mau 1' },
      { ...node, complete: false },
      { ...node, showcheck: false },
      { ...node, checkstate: 1 },
      { ...node, isexpand: true },
      { ...node, hasChildren: true },
      { ...node, img: 'x.png' },
      { ...node, Code: 'GM01' },
      { ...node, Ex3: 'x' },
    ];
    for (const bad of badNodes) {
      expect(tree.safeParse([bad]).success, JSON.stringify(bad)).toBe(false);
    }
    const zbSchema = baseRowsSchemaForAction('Project_GetMlByKmdm');
    for (const bad of [
      { ...zb, kmmc: null },
      { ...zb, kmmc: '  ' },
      { ...zb, kmdm: null },
      { ...zb, kmdm: '' },
    ]) {
      expect(zbSchema.safeParse([bad]).success, JSON.stringify(bad)).toBe(false);
    }
    const rootSchema = baseRowsSchemaForAction('Project_GetSjdm');
    for (const bad of [
      { Id: null, Name: 'Goi goc' },
      { Id: 'GM00', Name: null },
      { Id: ' ', Name: 'Goi goc' },
    ]) {
      expect(rootSchema.safeParse([bad]).success, JSON.stringify(bad)).toBe(false);
    }
  });
});

describe('dot2505 trang du-an form đúng gốc', () => {
  it('sjkmdm chọn gốc getsjdm live, rỗng = dự án gốc; thứ tự field insertMl gốc', () => {
    const page = readFileSync(join(process.cwd(), 'src/app/to-chuc/du-an/page.tsx'), 'utf8');
    expect(page).toContain("optionsAction: 'Project_GetSjdm'");
    expect(page).toContain("optionsValueField: 'Id'");
    expect(page).toContain("optionsLabelField: 'Name'");
    expect(page).toContain('để trống = dự án gốc');
    const order = ['kmmc', 'kmdm', 'sjkmdm', 'xmlx', 'gmlbz', 'sl', 'zt'].map((f) =>
      page.indexOf(`name: '${f}'`),
    );
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});
