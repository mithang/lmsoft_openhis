import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2599 review vòng 100 slice 3 (A081/A114/A115 Notice,
 * A183 RehabBindSelect, A211 Staff/GetFormPicture, A289
 * SysMedicineAuthorityRelation/SubmitForm, A346
 * User/RevisePassword chặn đúng thiết kế).
 * Defect thật còn lại sau r99:
 * - Notice: message chứa ký tự điều khiển (NUL/0x1e khung
 *   SignalR...) qua validator; danh sách người nhận trùng lặp
 *   vô hạn segment vẫn qua nhờ dedupe (flood CPU/body);
 *   parseNoticeRecipients không cap 500/128 như đường chính.
 * - A183: lookup validator không cắt param lạ/alias trùng —
 *   orgId/scopeOrganizeId/page rác/keyword+key cùng lúc lọt
 *   upstream dù gốc chỉ keyword + OrganizeId envelope phiên.
 * - A211: base64 tail 2/3/6/7 ký tự không đệm (không bội 4,
 *   không phải Convert.ToBase64String gốc) qua cả schema BFF
 *   lẫn parser UI thành ảnh vỡ; schema passthrough field lạ
 *   ra browser; keyValue/orgId chứa khoảng trắng trong/
 *   điều khiển/dài tùy ý qua validator.
 * - A289: gh/qxId/id/keyValue chứa khoảng trắng trong/điều
 *   khiển qua validator cổng (không bao giờ khớp bản ghi
 *   thật), memo chứa ký tự điều khiển.
 * - A346/A289: action đệm khoảng trắng quanh tên bị chặn
 *   403 generic mất kind typed BLOCKED_* (vẫn chặn, nhưng
 *   hợp đồng typed/audit lệch) — phải chặn tường minh như
 *   mọi hoa-thường, không mở admin-reset/dead-at-origin.
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { pictureFromData } from '@/app/to-chuc/nhan-vien/staff-picture';
import { StaffFormPictureSchema } from '@/lib/base-api';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { parseNoticeRecipients } from '@/lib/notice';
import { parseNoticeSendBody } from '@/lib/notice-send';
import { validateRehabChargeItemComparisonLookup } from '@/lib/rehab-charge-item-comparison';
import { createSession } from '@/lib/session';
import { validateStaffCheckRead } from '@/lib/staff-submit';
import { validateSysMedicineAuthorityRelationSubmit } from '@/lib/sys-medicine-authority-submit';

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
  callBaseMock.mockResolvedValue([]);
});

describe('dot-2599 A081/A114/A115 Notice validator', () => {
  it('message ký tự điều khiển bị chặn, xuống dòng/tab hợp lệ giữ nguyên', () => {
    for (const bad of ['Xin chào\u0000', 'Tin\u001eđẩy', 'Tin\u0007', 'Tin\u007f']) {
      expect(parseNoticeSendBody({ user: '000000', message: bad }).ok, JSON.stringify(bad)).toBe(false);
    }
    const ok = parseNoticeSendBody({ user: '000000', message: 'Dòng 1\nDòng 2\tthụt' });
    expect(ok.ok).toBe(true);
  });

  it('segment người nhận thô vượt trần bị chặn dù dedupe còn 1 mã', () => {
    const flood = Array.from({ length: 501 }, () => '000000').join(',');
    expect(parseNoticeSendBody({ user: flood, message: 'Tin' }).ok).toBe(false);
    const atCap = Array.from({ length: 500 }, () => '000000').join(',');
    const parsed = parseNoticeSendBody({ user: atCap, message: 'Tin' });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.recipients).toEqual(['000000']);
  });

  it('parseNoticeRecipients đồng bộ cap 500 mã / 128 ký tự mỗi mã', () => {
    expect(parseNoticeRecipients('000000,0376')).toBe('000000,0376');
    expect(parseNoticeRecipients('x'.repeat(129))).toBeNull();
    expect(
      parseNoticeRecipients(Array.from({ length: 501 }, (_, i) => `u${i}`).join(',')),
    ).toBeNull();
    expect(
      parseNoticeRecipients(Array.from({ length: 501 }, () => '000000').join(',')),
    ).toBeNull();
  });
});

describe('dot-2599 A183 RehabBindSelect lookup', () => {
  it('chỉ giữ keyword chuẩn hóa, cắt param lạ/alias trùng/org client khai', () => {
    const payload: Record<string, unknown> = {
      keyword: ' tia ',
      key: 'tia',
      orgId: 'org-khac',
      OrganizeId: 'org-khac',
      scopeOrganizeId: 'org-khac',
      page: 'rac',
      rows: 99999,
      entity: { Code: 'x' },
    };
    expect(validateRehabChargeItemComparisonLookup(payload)).toBeNull();
    expect(payload).toEqual({ keyword: 'tia' });
  });

  it('qua BFF: payload upstream chỉ còn keyword', async () => {
    const res = await get(
      'action=RehabChargeItemComparison_GetRehabBindSelect&keyword=tia&orgId=org-khac&page=rac',
    );
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    expect(callBaseMock.mock.calls[0][1]).toEqual({ keyword: 'tia' });
  });
});

describe('dot-2599 A211 Staff/GetFormPicture', () => {
  it('base64 không bội 4/không đệm canonical bị chặn cả schema lẫn UI', () => {
    for (const tail of ['AB', 'ABC', 'ABCDEF', 'ABCDEFG']) {
      const bad = `data:image/png;base64,${tail}`;
      expect(StaffFormPictureSchema.safeParse({ image: bad }).success, tail).toBe(false);
      expect(() => pictureFromData({ image: bad }), tail).toThrow();
    }
    // dot-2786: canonical chưa đủ — phải là ảnh thật cấu trúc đầy
    // đủ; signature-only/ABCD nay bị pictureFromData chặn.
    for (const good of ['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==']) {
      expect(StaffFormPictureSchema.safeParse({ image: good }).success, good).toBe(true);
      expect(pictureFromData({ image: good })).toBe(good);
    }
  });

  it('schema cắt field lạ, chỉ image qua biên BFF', () => {
    const parsed = StaffFormPictureSchema.parse({
      image: null,
      CreatorCode: 'x',
      ImageData: 'raw',
    } as Record<string, unknown>);
    expect(parsed).toEqual({ image: null });
  });

  it('keyValue/orgId khoảng trắng trong, điều khiển hoặc quá dài bị chặn', () => {
    for (const payload of [
      { keyValue: 'staff 1' },
      { keyValue: 'staff\u00001' },
      { keyValue: 'x'.repeat(201) },
      { keyValue: 'staff-1', orgId: 'org khac', scopeOrganizeId: 'org khac' },
      { keyValue: 'staff-1', orgId: 'x'.repeat(201), scopeOrganizeId: 'x'.repeat(201) },
    ]) {
      expect(
        validateStaffCheckRead('Staff_GetFormPicture', { ...payload }, 'org-top'),
        JSON.stringify(payload),
      ).not.toBeNull();
    }
    const ok: Record<string, unknown> = { keyValue: ' staff-1 ' };
    expect(validateStaffCheckRead('Staff_GetFormPicture', ok, 'org-top')).toBeNull();
    expect(ok).toEqual({ keyValue: 'staff-1' });
  });
});

describe('dot-2599 A289 Relation SubmitForm validator cổng', () => {
  it('gh/qxId/id/keyValue khoảng trắng trong hoặc điều khiển bị chặn', () => {
    for (const payload of [
      { entity: { gh: 'nv 01', qxId: 'qx-1' } },
      { entity: { gh: 'nv01', qxId: 'qx\u00001' } },
      { keyValue: 'rel 1', entity: { id: 'rel 1', gh: 'nv01', qxId: 'qx-1' } },
      { entity: { gh: 'nv01', qxId: 'qx-1', memo: 'ghi\u0007chu' } },
    ]) {
      expect(
        validateSysMedicineAuthorityRelationSubmit(structuredClone(payload)),
        JSON.stringify(payload),
      ).not.toBeNull();
    }
    expect(
      validateSysMedicineAuthorityRelationSubmit({
        entity: { gh: 'nv01', qxId: 'qx-1', memo: 'Dòng 1\nDòng 2' },
      }),
    ).toBeNull();
  });
});

describe('dot-2599 A346/A289 chặn typed cả action đệm khoảng trắng', () => {
  it('RevisePassword đệm trắng -> 403 FORBIDDEN_ADMIN_ONLY (dot-2764 gate admin), không upstream/echo', async () => {
    const res = await post(' User_SubmitRevisePassword ', {
      keyValue: 'user-9',
      userPassword: 'MatKhauBiMat9',
    });
    expect(res.status).toBe(403);
    const text = await res.text();
    expect(text).not.toContain('MatKhauBiMat9');
    expect((JSON.parse(text) as { kind?: string }).kind).toBe(
      'FORBIDDEN_ADMIN_ONLY',
    );
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('Relation SubmitForm đệm trắng -> 403 BLOCKED_DEAD_AT_ORIGIN, không upstream', async () => {
    const res = await post(' SysMedicineAuthorityRelation_SubmitForm ', {
      entity: { gh: 'nv01', qxId: 'qx-1' },
    });
    expect(res.status).toBe(403);
    expect(((await res.json()) as { kind?: string }).kind).toBe(
      'BLOCKED_DEAD_AT_ORIGIN',
    );
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});
