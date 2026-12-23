import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2439 review vòng 38 (SysNation Dân tộc A318 GetFormJson/
 * A319 GetGridJson/A320 SubmitForm + SysNationality Quốc tịch
 * A321/A322/A323 PASS tĩnh, A484–A489 Index/Form/Details
 * PARTIAL): Form gốc Areas/Sys/Views/SysNation|SysNationality/
 * Form.cshtml bắt buộc Tên* (mzmc/gjmc) + Mã* (mzCode/gjCode,
 * tự sinh GetNewFieldUniqueValue khi thêm — nhóm BLOCKED,
 * không đụng) + Mã đầu chữ* (py, tự sinh toShouPin từ Tên),
 * px Thứ tự tùy chọn, zt checkbox Hiệu lực mặc định tích;
 * Index gốc lưới Tên/Mã/Mã đầu chữ/Hiệu lực/Người tạo/Thời
 * gian tạo/Sửa cuối/Thời gian sửa cuối/Thứ tự, chỉ Tạo mới/
 * Sửa (không Xóa). Controller gốc zt "true"->"1" còn lại "0"
 * lặng lẽ, không kiểm required. HOSP.API SysNation/
 * SysNationality_SubmitForm (BaseController.Catalog.cs) khóa
 * KeyInt(r)=keyValue/id, Ent overlay khi sửa, ApplyFlag zt,
 * KHÔNG Require trường nào; repo SubmitForm chỉ chặn trùng
 * mzCode/gjCode, GetList select * xt_mz/xt_gj tìm theo
 * Code/mc (không lọc zt, mảng trần). UI Next required đủ
 * Tên/Mã/py nhưng gọi thẳng POST /api/base bỏ qua UI tạo được
 * bản ghi Tên/Mã/py null/rỗng (mất tra cứu selector bệnh
 * nhân), sửa explicit rỗng xóa Tên/Mã/py cũ, zt lạ thành "0"
 * lặng lẽ, px lệch dạng lọt tới Ent; nhãn zt Next "Trạng
 * thái" vs gốc "Hiệu lực". Lưới GetGridJson kind 'paged' trả
 * List<Entity> mảng trần chưa typed — [{}]/{mzId:"1"} qua như
 * lưới thật (form 'row' đã typed SysNation/SysNationality
 * FormSchema). Fix: BFF ép required Tên/Mã/Mã đầu chữ + px/zt
 * phía server (tiền lệ dot-2427..2438) + typed schema dòng
 * lưới fail-closed + nhãn zt "Hiệu lực". callBase mock:
 * không chạm upstream, không ghi DB thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import {
  BASE_TYPED_PAGED_ROW_ACTIONS,
  basePagedSchemaForAction,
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

const CASES = [
  {
    action: 'SysNation_SubmitForm',
    gridAction: 'SysNation_GetGridJson',
    name: 'mzmc',
    code: 'mzCode',
    pk: 'mzId',
    valid: { mzmc: 'Kinh', mzCode: '01', py: 'K', zt: '1' },
    page: 'src/app/du-lieu-co-ban/dan-toc/page.tsx',
  },
  {
    action: 'SysNationality_SubmitForm',
    gridAction: 'SysNationality_GetGridJson',
    name: 'gjmc',
    code: 'gjCode',
    pk: 'gjId',
    valid: { gjmc: 'Việt Nam', gjCode: 'VN', py: 'VN', zt: '1' },
    page: 'src/app/du-lieu-co-ban/quoc-tich/page.tsx',
  },
] as const;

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

function upstreamPayload(action: string): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [called, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(called).toBe(action);
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Thao tác thành công.');
});

for (const c of CASES) {
  describe(`dot2439 ${c.action} BFF ép required gốc`, () => {
    it('tạo mới thiếu/rỗng/không phải chuỗi Tên/Mã/py -> 400, không upstream', async () => {
      const bodies: Record<string, unknown>[] = [
        {},
        { entity: {} },
        { entity: { [c.code]: '01', py: 'K' } },
        { entity: { [c.name]: 'Kinh', py: 'K' } },
        { entity: { [c.name]: 'Kinh', [c.code]: '01' } },
        { entity: { ...c.valid, [c.name]: '   ' } },
        { entity: { ...c.valid, [c.code]: '' } },
        { entity: { ...c.valid, py: null } },
        { entity: { ...c.valid, py: '' } },
        { entity: { ...c.valid, [c.name]: 123 } },
        { entity: { ...c.valid, py: ['K'] } },
        { ...c.valid },
        { entity: '01' },
        // entity.<pk> không phải khóa API (KeyInt chỉ keyValue/id).
        { entity: { [c.pk]: 5, [c.name]: 'Kinh', [c.code]: '01' } },
      ];
      for (const body of bodies) {
        const res = await post(c.action, body);
        expect(res.status, JSON.stringify(body)).toBe(400);
        expect(((await res.json()) as { ok?: unknown }).ok).toBe(false);
      }
      expect(callBaseMock).not.toHaveBeenCalled();
    });

    it('lỗi nêu đúng nhãn form gốc Tên/Mã/Mã đầu chữ', async () => {
      const cases: [Record<string, unknown>, string][] = [
        [{ ...c.valid, [c.name]: '' }, 'Tên'],
        [{ ...c.valid, [c.code]: '' }, 'Mã'],
        [{ ...c.valid, py: '' }, 'Mã đầu chữ'],
      ];
      for (const [entity, label] of cases) {
        const res = await post(c.action, { entity });
        expect(res.status).toBe(400);
        expect(((await res.json()) as { error?: string }).error).toContain(
          label,
        );
      }
      expect(callBaseMock).not.toHaveBeenCalled();
    });

    it('sửa explicit rỗng/lệch dạng -> 400; khóa lệch dạng/không dương -> 400', async () => {
      for (const body of [
        { keyValue: '5', entity: { [c.name]: '' } },
        { id: 5, entity: { py: '  ' } },
        { keyValue: '5', entity: { [c.code]: 5 } },
        { keyValue: 'abc', entity: { ...c.valid } },
        { keyValue: '1.5', entity: { ...c.valid } },
        { keyValue: 0, entity: { ...c.valid } },
        { id: -3, entity: { ...c.valid } },
        { keyValue: { id: 5 }, entity: { ...c.valid } },
      ]) {
        const res = await post(c.action, body);
        expect(res.status, JSON.stringify(body)).toBe(400);
      }
      expect(callBaseMock).not.toHaveBeenCalled();
    });

    it('sửa vắng mặt Tên/Mã/py -> qua (Ent overlay giữ cũ)', async () => {
      const res = await post(c.action, {
        keyValue: '5',
        entity: { [c.pk]: 5, zt: '0' },
      });
      expect(res.status).toBe(200);
      expect(upstreamPayload(c.action)).toEqual({
        keyValue: '5',
        entity: { [c.pk]: 5, zt: '0' },
      });
    });

    it('tạo hợp lệ: trim Tên/Mã/py, khóa rỗng = tạo mới, px chuỗi -> số', async () => {
      const res = await post(c.action, {
        keyValue: '',
        entity: {
          [c.name]: `  ${c.valid[c.name as keyof typeof c.valid]} `,
          [c.code]: ` ${c.valid[c.code as keyof typeof c.valid]} `,
          py: ` ${c.valid.py} `,
          px: '2',
          zt: '1',
        },
      });
      expect(res.status).toBe(200);
      expect(upstreamPayload(c.action)).toEqual({
        keyValue: '',
        entity: { ...c.valid, px: 2 },
      });
    });

    it('khóa entity khác hoa/thường như Ent/Newtonsoft vẫn kiểm + trim', async () => {
      const res = await post(c.action, {
        entity: {
          [c.name.toUpperCase()]: ' Kinh ',
          [c.code.toLowerCase()]: ' 01 ',
          PY: ' K ',
        },
      });
      expect(res.status).toBe(200);
      expect(upstreamPayload(c.action)).toEqual({
        entity: {
          [c.name.toUpperCase()]: 'Kinh',
          [c.code.toLowerCase()]: '01',
          PY: 'K',
        },
      });
    });

    it('px lệch dạng/vượt int32 và zt lạ -> 400, không lặng lẽ 0', async () => {
      for (const entity of [
        { ...c.valid, px: 1.5 },
        { ...c.valid, px: 'abc' },
        { ...c.valid, px: 2147483648 },
        { ...c.valid, px: true },
        { ...c.valid, zt: '2' },
        { ...c.valid, zt: 'abc' },
        { ...c.valid, zt: 2 },
        { ...c.valid, zt: { on: true } },
      ]) {
        const res = await post(c.action, { entity });
        expect(res.status, JSON.stringify(entity)).toBe(400);
      }
      expect(callBaseMock).not.toHaveBeenCalled();
    });

    it('px/zt rỗng = vắng mặt; zt bool hợp lệ', async () => {
      const blank = await post(c.action, {
        entity: { ...c.valid, px: '', zt: '  ' },
      });
      expect(blank.status).toBe(200);
      const noZt: Record<string, unknown> = { ...c.valid };
      delete noZt.zt;
      expect(upstreamPayload(c.action)).toEqual({ entity: noZt });

      callBaseMock.mockClear();
      const flag = await post(c.action, { entity: { ...c.valid, zt: false } });
      expect(flag.status).toBe(200);
      expect(upstreamPayload(c.action)).toEqual({
        entity: { ...c.valid, zt: false },
      });
    });

    it('nhãn zt trên trang Next là Hiệu lực như Index/Form gốc', () => {
      const src = readFileSync(join(process.cwd(), c.page), 'utf8');
      expect(src).toContain("{ name: 'zt', label: 'Hiệu lực' }");
      expect(src).not.toContain("{ name: 'zt', label: 'Trạng thái' }");
    });
  });

  describe(`dot2439 lưới ${c.gridAction} typed fail-closed`, () => {
    const schema = basePagedSchemaForAction(c.gridAction);
    const row = {
      [c.pk]: 5,
      [c.code]: c.valid[c.code as keyof typeof c.valid],
      [c.name]: c.valid[c.name as keyof typeof c.valid],
      py: c.valid.py,
      zt: '1',
      CreatorCode: '000000',
      CreateTime: '2026-12-01 08:00:00',
      LastModifierCode: null,
      LastModifyTime: null,
      px: null,
    };

    it('registry typed paged chứa action lưới', () => {
      expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain(c.gridAction);
    });

    it('mảng trần entity đúng (repo GetList) -> chuẩn hóa paged; rỗng thật giữ nguyên', () => {
      expect(schema.parse([row])).toEqual({
        rows: [row],
        total: 1,
        page: 1,
        records: 1,
      });
      expect(schema.parse([])).toEqual({
        rows: [],
        total: 0,
        page: 1,
        records: 0,
      });
    });

    it('dòng rác/sai kiểu/thiếu field bị chặn', () => {
      const bad: unknown[] = [
        [{}],
        [{ ...row, [c.pk]: '5' }],
        [{ ...row, py: 1 }],
        [{ ...row, zt: 1 }],
        [{ ...row, px: 1.5 }],
        [{ ...row, CreateTime: null }],
        [{ ...row, py: undefined }],
        { rows: [{}], total: 1, page: 1, records: 1 },
      ];
      for (const rows of bad) {
        expect(schema.safeParse(rows).success, JSON.stringify(rows)).toBe(
          false,
        );
      }
    });
  });
}
