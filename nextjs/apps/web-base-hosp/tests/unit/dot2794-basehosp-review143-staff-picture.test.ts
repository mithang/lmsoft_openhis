import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2794 (review143 slice5, A211 Staff/GetFormPicture +
 * A208 FileUpLoad): audit HOSP.API cho thấy Staff_FileUpLoad
 * còn Blocked ("upload cần endpoint file riêng") trong khi
 * domain SysStaffSignatureRepo.SubmitFor đã có (upsert theo
 * StaffId+OrganizeId). Slice này mở lưu thật: backend nhận
 * base64 có trần qua envelope BaseRequest (không multipart,
 * không ghi file vật lý wwwroot như gốc — tránh path traversal
 * qua tên file), validate server-side đuôi/MIME/kích thước/
 * cấu trúc ảnh thật + nhân viên thuộc đúng cơ sở envelope,
 * rồi SubmitFor; BFF allowlist + validator strict + scope cơ
 * sở con như GetFormPicture; UI nút lưu thật + nạp lại ảnh.
 * ZZFAKE chỉ là byte trong test, callBase mock — không
 * upstream/DB/login thật, không deploy 5333 (residual parent).
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { BASE_STAFF_ID_PARAM_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { writeActionAuthzClass } from '@/lib/authority';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const ZZFAKE_PNG_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';
const ZZFAKE_JPG_B64 =
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==';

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
      headers: {
        cookie: `${SESSION_COOKIE}=${id}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    }),
  );
}

const validBody = {
  action: 'Staff_FileUpLoad',
  staffId: 'staff-zzfake-1',
  fileName: 'ZZFAKE-chu-ky.png',
  contentType: 'image/png',
  contentBase64: ZZFAKE_PNG_B64,
};

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2794 BFF Staff_FileUpLoad lưu thật (A211/A208)', () => {
  it('allowlist ghi ack + authz login-only-org-structure như Staff_SubmitForm + staffId param nghiệp vụ', () => {
    expect(BASE_WRITE_ACTIONS['Staff_FileUpLoad']).toBe('ack');
    expect(writeActionAuthzClass('Staff_FileUpLoad')).toBe(
      'login-only-org-structure',
    );
    expect(BASE_STAFF_ID_PARAM_ACTIONS.has('Staff_FileUpLoad')).toBe(true);
  });

  it('ZZFAKE png hợp lệ: upstream đúng payload chuẩn, envelope cơ sở phiên, kind ack', async () => {
    const res = await post({ ...validBody, orgId: 'org-top' });
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    const [action, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
      string,
      Record<string, unknown>,
      { organizeId: string },
      string,
    ];
    expect(action).toBe('Staff_FileUpLoad');
    expect(payload).toEqual({
      staffId: 'staff-zzfake-1',
      fileName: 'ZZFAKE-chu-ky.png',
      contentType: 'image/png',
      contentBase64: ZZFAKE_PNG_B64,
    });
    expect(ctx.organizeId).toBe('org-top');
    expect(kind).toBe('ack');
  });

  it('ZZFAKE jpg + alias image/jpg chuẩn hóa image/jpeg', async () => {
    const res = await post({
      ...validBody,
      fileName: 'ZZFAKE-chu-ky.JPG',
      contentType: 'image/jpg',
      contentBase64: ZZFAKE_JPG_B64,
    });
    expect(res.status).toBe(200);
    const payload = callBaseMock.mock.calls[0][1] as Record<string, unknown>;
    expect(payload.contentType).toBe('image/jpeg');
  });

  it('cơ sở con: orgId+scope khớp, kiểm cây con rồi envelope đổi cơ sở con', async () => {
    callBaseMock.mockImplementation(async (action: string) =>
      action === 'Organize_GetChildTreeSelectJson'
        ? [{ id: 'org-top' }, { id: 'org-child' }]
        : { message: 'Thao tác thành công.' },
    );
    const res = await post({
      ...validBody,
      orgId: 'org-child',
      scopeOrganizeId: 'org-child',
    });
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(2);
    const [, payload, ctx] = callBaseMock.mock.calls[1] as [
      string,
      Record<string, unknown>,
      { organizeId: string },
    ];
    expect(ctx.organizeId).toBe('org-child');
    expect(payload).not.toHaveProperty('scopeOrganizeId');
    expect(payload).not.toHaveProperty('orgId');
  });

  it('cơ sở ngoài cây con -> 403, không gọi upload upstream', async () => {
    callBaseMock.mockImplementation(async (action: string) =>
      action === 'Organize_GetChildTreeSelectJson'
        ? [{ id: 'org-top' }]
        : { message: 'Thao tác thành công.' },
    );
    const res = await post({
      ...validBody,
      orgId: 'org-other',
      scopeOrganizeId: 'org-other',
    });
    expect(res.status).toBe(403);
    expect(
      callBaseMock.mock.calls.map((c) => c[0]),
    ).toEqual(['Organize_GetChildTreeSelectJson']);
  });

  it('payload lệch spec -> 400, 0 upstream (fake/oversize/mime/đuôi/path/field lạ/org lệch)', async () => {
    const oversize = Buffer.concat([
      Buffer.from(ZZFAKE_PNG_B64, 'base64'),
      Buffer.alloc(10 * 1024),
    ]).toString('base64');
    const cases: Record<string, unknown>[] = [
      { ...validBody, staffId: '' },
      { ...validBody, staffId: 'staff 1' },
      { ...validBody, fileName: '../ZZFAKE.png' },
      { ...validBody, fileName: 'ZZFAKE.jpeg', contentType: 'image/jpeg', contentBase64: ZZFAKE_JPG_B64 },
      { ...validBody, contentType: 'image/jpeg' },
      { ...validBody, contentBase64: Buffer.from('<html>ZZFAKE</html>').toString('base64') },
      { ...validBody, contentBase64: ZZFAKE_JPG_B64 },
      { ...validBody, contentBase64: oversize },
      { ...validBody, contentBase64: `${ZZFAKE_PNG_B64.slice(0, 8)} ${ZZFAKE_PNG_B64.slice(8)}` },
      { ...validBody, contentBase64: 'AAAA' },
      { ...validBody, orgId: 'org-other' },
      { ...validBody, scopeOrganizeId: 'org-child' },
      { ...validBody, foo: 'bar' },
      { ...validBody, entity: { Id: 'x' } },
      { ...validBody, STAFFID: 'staff-khac' },
    ];
    for (const body of cases) {
      callBaseMock.mockClear();
      const res = await post(body);
      expect(res.status, JSON.stringify(Object.keys(body))).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('GET Staff_FileUpLoad -> 403 allowlist đọc, không upstream', async () => {
    const { id } = createSession(operator);
    const res = await baseBffGet(
      new NextRequest(
        'http://127.0.0.1:3533/api/base?action=Staff_FileUpLoad&staffId=staff-1',
        { headers: { cookie: `${SESSION_COOKIE}=${id}` } },
      ),
    );
    expect(res.status).toBe(403);
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

describe('dot2794 UI + backend source locks', () => {
  const appRoot = process.cwd();
  const repoRoot = join(appRoot, '..', '..', '..');
  const preview = readFileSync(
    join(appRoot, 'src/app/to-chuc/nhan-vien/StaffSignaturePreview.tsx'),
    'utf8',
  );
  const picture = readFileSync(
    join(appRoot, 'src/app/to-chuc/nhan-vien/staff-picture.ts'),
    'utf8',
  );
  const page = readFileSync(
    join(appRoot, 'src/app/to-chuc/nhan-vien/page.tsx'),
    'utf8',
  );
  const userStaff = readFileSync(
    join(
      repoRoot,
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.UserStaff.cs',
    ),
    'utf8',
  );
  const repo = readFileSync(
    join(
      repoRoot,
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/SystemManage/SysStaffSignatureRepo.cs',
    ),
    'utf8',
  );

  it('UI có nút lưu thật POST Staff_FileUpLoad + nạp lại ảnh, hết cảnh báo blocked', () => {
    expect(preview).toContain('staff-picture-upload-save');
    expect(picture).toContain("'Staff_FileUpLoad'");
    expect(preview).toContain('contentBase64');
    expect(preview).not.toContain('STAFF_PICTURE_UPLOAD_BLOCKED_MESSAGE');
    expect(page).not.toContain('lưu lên máy chủ (dzqmUpload/FileUpLoad) chưa mở');
  });

  it('backend hết Blocked: validate + nhân viên đúng cơ sở + SubmitFor, không ghi wwwroot', () => {
    const start = userStaff.indexOf('[HttpPost("Staff_FileUpLoad")]');
    const slice = userStaff.slice(start, start + 9000);
    expect(slice).not.toContain('Blocked(');
    expect(slice).toContain('SubmitFor');
    expect(slice).toContain('SysStaffSignatureEntity');
    expect(slice).toContain('ImagePrefix');
    expect(slice).not.toContain('FileStream');
    expect(slice).not.toContain('Directory.CreateDirectory');
  });

  it('SubmitFor cập nhật kích hoạt lại zt=1 (ảnh đọc lọc zt=1)', () => {
    expect(repo).toContain('enty.zt = "1"');
  });
});
