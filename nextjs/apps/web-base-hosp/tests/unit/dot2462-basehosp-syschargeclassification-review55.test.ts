import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2462 review vòng 55 (SysChargeClassification A449 Index/
 * A450 Form, Views/SysChargeClassification gốc): Form Tổ chức*
 * (OrganizeId select cây tổ chức), Mã phân loại* (flCode), Tên
 * phân loại* (flmc), Phân loại cấp trên (ParentId select
 * GetTreeSelectJson treeidFieldName=Id theo tổ chức), Mã đầu chữ
 * (py, nhãn gốc Pinyin), Thứ tự (px text), Trạng thái zt checkbox Hiệu lực mặc
 * định tích; Index tree-grid tìm Tên phân loại/Mã phân loại,
 * Tạo phân loại mới/Sửa phân loại (không Xóa), cột Mã phân
 * loại/Tên phân loại/Thứ tự/Hiệu lực/Người tạo/Thời gian
 * tạo. Controller gốc ép zt "true"->"1" còn lại "0", chặn
 * OrganizeId rỗng/có cơ sở cấp dưới, không kiểm required mã/tên.
 * HOSP.API SysChargeClassification_SubmitForm
 * (BaseController.Settlement.cs) KeyInt(keyValue/id) + Ent
 * overlay entity cũ khi sửa + ApplyFlag zt + chặn org có cấp
 * dưới + ForceIdentity (OrganizeId từ envelope phiên; sanitize
 * BFF bỏ OrganizeId client khai nên select Tổ chức gốc được
 * thay bằng org phiên — residual), KHÔNG Require trường nào;
 * SysChargeClassificationRepo chỉ chặn trùng flCode trong cùng
 * OrganizeId (null/rỗng không khớp equality nên lọt), tạo mới
 * Insert thẳng (flCode/flmc null lọt xt_sffl, ParentId tự trỏ
 * chính nó tạo vòng cây), sửa Update toàn entity (explicit
 * rỗng xóa Mã/Tên cũ, py/ParentId/px/zt lệch dạng lọt Ent/
 * ApplyFlag thành "0" lặng lẽ, keyValue<=0 rơi nhánh tạo mới
 * của repo nhưng ApplyFlag/ForceIdentity coi là sửa). Lưới
 * GetTreeGridJson trả TreeRow(entity xt_sffl + id/parentId/
 * isLeaf/expanded/hasChildren, lọc OrganizeId phiên, repo
 * GetList bỏ qua keyword như gốc) còn record lỏng dù form
 * 'row' đã typed dot-2368; select cấp trên GetTreeSelectJson
 * trả Node(flId/flmc hoặc flCode/flmc theo treeidFieldName,
 * zt="1") cũng record lỏng. Nhãn Next (label-s1) py 'Mã đầu
 * chữ' + CreatorCode 'Người tạo' đồng bộ toàn portal, lệch
 * nhãn gốc Pinyin/'Sửa người dùng' sai nghĩa; field giữ nguyên.
 * xt_sffl vắng trong demo DB (vendor DDL) nên live vẫn lỗi
 * envelope — A449/A450 giữ PARTIAL, không nâng PASS.
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { basePagedSchemaForAction, baseRowsSchemaForAction } from '@/lib/base-api';
import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function post(body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action: 'SysChargeClassification_SubmitForm', ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [action, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(action).toBe('SysChargeClassification_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ ok: true });
});

describe('dot-2462 SysChargeClassification_SubmitForm validator BFF', () => {
  it('tạo mới hợp lệ: trim mã/tên, ParentId/px ép số nguyên, qua upstream', async () => {
    const res = await post({
      entity: {
        flCode: '  SF01 ',
        flmc: ' Phân loại A ',
        ParentId: ' 3 ',
        py: ' pla ',
        px: '2',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    const payload = upstream();
    expect(payload.entity).toMatchObject({
      flCode: 'SF01',
      flmc: 'Phân loại A',
      ParentId: 3,
      py: 'pla',
      px: 2,
      zt: '1',
    });
  });

  it('tạo mới thiếu/rỗng mã hoặc tên -> 400, không upstream', async () => {
    for (const entity of [
      { flmc: 'A' },
      { flCode: 'SF01' },
      { flCode: '   ', flmc: 'A' },
      { flCode: 'SF01', flmc: '' },
      { flCode: 12, flmc: 'A' },
      { flCode: 'SF01', flmc: ['A'] },
    ]) {
      callBaseMock.mockClear();
      const res = await post({ entity });
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('sửa vắng mặt mã/tên giữ overlay cũ; explicit rỗng -> 400', async () => {
    const ok = await post({ keyValue: '7', entity: { flId: 7, px: 5 } });
    expect(ok.status).toBe(200);
    upstream();
    callBaseMock.mockClear();
    const bad = await post({ keyValue: 7, entity: { flCode: ' ' } });
    expect(bad.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('ParentId tự-làm-cha / lệch dạng -> 400; rỗng/0 = vắng mặt', async () => {
    for (const body of [
      { keyValue: 7, entity: { ParentId: 7 } },
      { keyValue: 7, entity: { ParentId: '7' } },
      { entity: { flCode: 'A', flmc: 'B', ParentId: 'x' } },
      { entity: { flCode: 'A', flmc: 'B', ParentId: -1 } },
      { entity: { flCode: 'A', flmc: 'B', ParentId: 1.5 } },
    ]) {
      callBaseMock.mockClear();
      const res = await post(body);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
    const ok = await post({
      entity: { flCode: 'A', flmc: 'B', ParentId: '' },
    });
    expect(ok.status).toBe(200);
    expect(upstream().entity).not.toHaveProperty('ParentId');
  });

  it('py/px/zt lệch dạng -> 400', async () => {
    for (const entity of [
      { flCode: 'A', flmc: 'B', py: 3 },
      { flCode: 'A', flmc: 'B', px: '1.5' },
      { flCode: 'A', flmc: 'B', px: 2147483648 },
      { flCode: 'A', flmc: 'B', zt: 'yes' },
      { flCode: 'A', flmc: 'B', zt: 2 },
    ]) {
      callBaseMock.mockClear();
      const res = await post({ entity });
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('khóa sửa lệch nhau/<=0/entity.flId không khớp/tạo mới có flId -> 400', async () => {
    for (const body of [
      { keyValue: 7, id: 8, entity: { px: 1 } },
      { keyValue: 0, entity: { flCode: 'A', flmc: 'B' } },
      { keyValue: -3, entity: { flCode: 'A', flmc: 'B' } },
      { keyValue: 7, entity: { flId: 8 } },
      { entity: { flId: 7, flCode: 'A', flmc: 'B' } },
      { entity: 'x' },
    ]) {
      callBaseMock.mockClear();
      const res = await post(body);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });
});

const gridRow = {
  flId: 7,
  flCode: 'SF01',
  flmc: 'Phân loại A',
  OrganizeId: 'org-top',
  py: 'pla',
  ParentId: 3,
  CreatorCode: '000000',
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: 2,
  id: '7',
  parentId: '3',
  isLeaf: true,
  expanded: false,
  hasChildren: false,
};

describe('dot-2462 SysChargeClassification typed grid/select', () => {
  it('lưới TreeRow hợp lệ qua; lệch id/parentId/kiểu -> fail-closed', () => {
    const schema = basePagedSchemaForAction('SysChargeClassification_GetTreeGridJson');
    expect(schema.safeParse([gridRow]).success).toBe(true);
    expect(schema.safeParse([{ ...gridRow, ParentId: null, parentId: null }]).success).toBe(true);
    expect(schema.safeParse([{ ...gridRow, ParentId: 0, parentId: null }]).success).toBe(true);
    for (const bad of [
      { ...gridRow, id: '8' },
      { ...gridRow, parentId: '9' },
      { ...gridRow, parentId: null },
      { ...gridRow, flId: '7' },
      { ...gridRow, isLeaf: 'true' },
      { flId: 7 },
      {},
    ]) {
      expect(schema.safeParse([bad]).success).toBe(false);
    }
  });

  it('select Node hợp lệ qua; lệch id/value/kiểu -> fail-closed', () => {
    const schema = baseRowsSchemaForAction('SysChargeClassification_GetTreeSelectJson');
    const node = {
      id: '7',
      text: 'Phân loại A',
      value: '7',
      parentId: '3',
      isexpand: true,
      complete: true,
      showcheck: true,
      checkstate: 0,
      hasChildren: false,
      img: null,
      Ex1: null,
      Code: null,
      Ex3: null,
    };
    expect(schema.safeParse([node]).success).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      { ...node, value: '8' },
      { ...node, id: 7 },
      { ...node, checkstate: '0' },
      { id: '7', text: 'A' },
      {},
    ]) {
      expect(schema.safeParse([bad]).success).toBe(false);
    }
  });

  it('nhãn trang: Mã đầu chữ + Hiệu lực + Người tạo, thứ tự cột Index gốc', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/thanh-toan/danh-muc-phan-loai-phi/page.tsx'),
      'utf8',
    );
    expect(page).toContain("{ name: 'py', label: 'Mã đầu chữ', placeholder: '', hideInTable: true }"); // dot-2580 py chỉ-form, label-s1 đổi nhãn Pinyin
    expect(page).toContain("{ name: 'CreatorCode', label: 'Người tạo', hideInForm: true }");
    expect(page).not.toContain('Sửa người dùng');
    expect(page).not.toContain("label: 'Pinyin'");
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    const order = ['flCode', 'flmc', 'ParentId', 'py', 'px', 'zt', 'CreatorCode', 'CreateTime'];
    const idx = order.map((n) => page.indexOf(`name: '${n}'`));
    expect(idx.every((v, i) => v >= 0 && (i === 0 || v > idx[i - 1]))).toBe(true);
  });
});
