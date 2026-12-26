import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2490 review vòng 64 slice 2 (Staff A211 GetFormPicture +
 * A222 checkEamil): Form.cshtml gốc sửa nhân viên gọi
 * GET /Staff/GetFormPicture?keyValue=<Id>&orgId=<data.OrganizeId>
 * hiện dzqmImage (nhãn "Xem trước chữ ký:", alt "Ảnh chữ ký điện
 * tử"); checkEamil(MsEmail) đoạn gọi client đã comment, regex
 * ^\w+([-+.]\w+)*@\w+([-.]\w+)*\.\w+([-.]\w+)*$ trên giá trị
 * nguyên văn, rỗng/null -> 0. HOSP.API Staff_GetFormPicture lấy
 * Key(r) (keyValue hoặc id) + Org(r) envelope phiên, bỏ qua orgId
 * client khai: thiếu keyValue -> {image:null} như "không có chữ
 * ký" giả, orgId cơ sở khác lặng lẽ đọc cơ sở phiên.
 * Staff_CheckEamil P(r,"MsEmail","email") trim + fallback email:
 * MsEmail rỗng + email hợp lệ -> valid 1, " a@b.com " đệm trắng
 * -> 1, đều lệch gốc 0. Schema {image} lỏng cho javascript:/URL
 * ngoài/data:text/html/svg qua như ảnh thật (gốc FileUpLoad chỉ
 * .jpg/.png <=10kb, ImagePrefix="data:"+ContentType+";base64,",
 * ImageData base64). Upload A208 vẫn BLOCKED, không mở, không
 * fake ảnh/email. callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseRowSchemaForAction } from '@/lib/base-api';
import { baseBffGet } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function get(
  action: string,
  params: Record<string, string | undefined>,
): Promise<Response> {
  const { id } = createSession(operator);
  const qs = new URLSearchParams({ action });
  for (const [k, v] of Object.entries(params)) if (v !== undefined) qs.set(k, v);
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${qs}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(action: string): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [calledAction, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(calledAction).toBe(action);
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('row');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ image: null });
});

describe('dot-2490 Staff_GetFormPicture validator BFF (A211)', () => {
  it('keyValue + orgId khớp cơ sở phiên: trim, bỏ orgId/field lạ khỏi upstream', async () => {
    const res = await get('Staff_GetFormPicture', {
      keyValue: ' staff-1 ',
      orgId: 'org-top',
      foo: 'bar',
      page: '9',
    });
    expect(res.status).toBe(200);
    expect(upstream('Staff_GetFormPicture')).toEqual({ keyValue: 'staff-1' });
  });

  it('thiếu/rỗng keyValue hoặc chỉ id -> 400, không upstream (không image:null giả)', async () => {
    for (const params of [
      {},
      { keyValue: '' },
      { keyValue: '   ' },
      { id: 'staff-1' },
      { keyValue: 'staff-1', id: 'staff-2' },
      { keyValue: 'staff-1', KEYVALUE: 'staff-2' },
    ]) {
      callBaseMock.mockClear();
      const res = await get('Staff_GetFormPicture', params);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('orgId cơ sở khác/rỗng -> 400 tường minh thay vì lặng lẽ đọc cơ sở phiên', async () => {
    for (const orgId of ['org-other', '', '   ']) {
      callBaseMock.mockClear();
      const res = await get('Staff_GetFormPicture', {
        keyValue: 'staff-1',
        orgId,
      });
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
      const body = (await res.json()) as { error?: string };
      expect(body.error).toContain('chữ ký');
      expect(body.error).not.toContain('org-other');
    }
  });
});

describe('dot-2490 Staff_CheckEamil validator BFF (A222)', () => {
  it('MsEmail nguyên văn qua upstream, field lạ bị bỏ', async () => {
    callBaseMock.mockResolvedValue({ valid: 1 });
    const res = await get('Staff_CheckEamil', {
      MsEmail: 'a@b.com',
      foo: 'bar',
    });
    expect(res.status).toBe(200);
    expect(upstream('Staff_CheckEamil')).toEqual({ MsEmail: 'a@b.com' });
  });

  it('MsEmail vắng mặt/rỗng giữ hợp đồng gốc valid 0 (không kèm param rỗng)', async () => {
    callBaseMock.mockResolvedValue({ valid: 0 });
    for (const params of [{}, { MsEmail: '' }, { MsEmail: '   ' }]) {
      callBaseMock.mockClear();
      const res = await get('Staff_CheckEamil', params);
      expect(res.status).toBe(200);
      expect(upstream('Staff_CheckEamil')).toEqual({});
    }
  });

  it('alias email / đệm trắng / trùng case mâu thuẫn -> 400, không upstream, không echo email', async () => {
    for (const params of [
      { email: 'a@b.com' },
      { MsEmail: '', email: 'a@b.com' },
      { MsEmail: ' a@b.com ' },
      { MsEmail: 'a@b.com', msemail: 'c@d.com' },
    ]) {
      callBaseMock.mockClear();
      const res = await get('Staff_CheckEamil', params);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
      const body = (await res.json()) as { error?: string };
      expect(body.error).toContain('BIEmail');
      expect(body.error).not.toContain('a@b.com');
    }
  });
});

describe('dot-2490 Staff_GetFormPicture typed fail-closed (A211)', () => {
  const schema = baseRowSchemaForAction('Staff_GetFormPicture');

  it('null / rỗng / data jpg-png base64 thật qua nguyên', () => {
    for (const image of [
      null,
      '',
      // dot-2794: fixture signature-only cũ (iVBORw0KGgo=/AAA)
      // đã bị schema cấu trúc thật dot-2786 chặn đúng — dùng
      // ảnh ZZFAKE 1x1 thật như dot2779.
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=',
      'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==',
      'data:image/jpg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==',
    ]) {
      expect(schema.parse({ image })).toEqual({ image });
    }
  });

  it('URL ngoài / javascript / html / svg / base64 rác / đệm trắng -> fail-closed', () => {
    for (const image of [
      'https://example.invalid/sig.png',
      'javascript:alert(1)',
      'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
      'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
      'data:image/png;base64,!!!',
      'data:image/png;base64,',
      ' data:image/png;base64,iVBORw0KGgo= ',
      'iVBORw0KGgo=',
      'data:image/png;base64,iVBORw0K Ggo=',
    ]) {
      expect(() => schema.parse({ image }), image).toThrow();
    }
  });

  it('Staff_CheckEamil typed giữ nguyên {valid:0|1}', () => {
    const check = baseRowSchemaForAction('Staff_CheckEamil');
    expect(check.parse({ valid: 0 })).toEqual({ valid: 0 });
    expect(check.parse({ valid: 1 })).toEqual({ valid: 1 });
    expect(() => check.parse({ valid: 2 })).toThrow();
    expect(() => check.parse({})).toThrow();
  });
});

describe('dot-2490 nhãn nhân viên gốc (A211/A222)', () => {
  it('BIEmail/Email giữ nhãn gốc, note nói rõ xem trước chữ ký chưa hiển thị + upload chặn', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/app/to-chuc/nhan-vien/page.tsx'),
      'utf8',
    );
    expect(src).toContain("{ name: 'MsEmail', label: 'BIEmail', type: 'email', hideInTable: true }");
    expect(src).toContain("{ name: 'Email', label: 'Email', type: 'email' }");
    expect(src).toContain('Xem trước chữ ký');
    expect(src).toContain('dzqmUpload');
  });
});
