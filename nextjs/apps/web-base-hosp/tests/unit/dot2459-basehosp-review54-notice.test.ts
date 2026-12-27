import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2459 review vòng 54 slice 2/3 (Notice A114 Get/A115
 * SendNoticeToUser + Error A067 Forbidden, web-base-hosp).
 * Đối chiếu gốc: HOSP.Web NoticeController Get = broadcast
 * showMessage tới Clients.All không auth, trả "value";
 * SendNoticeToUser chỉ chặn orgid/user trắng rồi Split(',')
 * (segment rỗng/trùng vẫn qua, message rỗng vẫn gửi, trả
 * nguyên notice.message). HOSP.API bản auth: NoticeModel
 * [Required] orgid/user, message/msgid string?, resp.data =
 * req.message. ErrorController.Forbidden chỉ Content
 * ("Forbidden"), không có view riêng.
 * Defect Next trước dot này: BFF nhận user=",,", msgid sai
 * kiểu bị nuốt thành rỗng, field lạ (orgid client khai) bị
 * bỏ lặng, response echo nguyên message + detail upstream,
 * ack sai kiểu fallback message báo thành công giả
 * (dot-2076), GET 405 thiếu Allow, chưa có trang 403 riêng.
 */
const mocks = vi.hoisted(() => ({
  sendNoticeToUser: vi.fn(async () => undefined),
}));

vi.mock('@/lib/session-adopt', () => ({
  getOrAdoptSession: vi.fn(async () => ({
    operator: { userCode: '000000', topOrganizeId: 'org-1', organizeId: 'org-1' },
  })),
  applySessionCookie: (_req: unknown, _resolution: unknown, res: Response) => res,
}));

vi.mock('@/lib/hosp-api', () => ({
  sendNoticeToUser: mocks.sendNoticeToUser,
}));

const MARKER = 'NOI-DUNG-NHAY-CAM-XYZ';

function postReq(body: unknown): NextRequest {
  return new NextRequest('http://127.0.0.1:3533/api/hosp/notice', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('dot2459 A114/A115 route /api/hosp/notice', () => {
  beforeEach(() => {
    mocks.sendNoticeToUser.mockReset();
    mocks.sendNoticeToUser.mockResolvedValue(undefined);
  });

  it('A114 GET: 405 + Allow POST, không broadcast/không gọi upstream', async () => {
    const { GET } = await import('@/app/api/hosp/notice/route');
    const res = await GET(new NextRequest('http://127.0.0.1:3533/api/hosp/notice'));
    expect(res.status).toBe(405);
    expect(res.headers.get('allow')).toContain('POST');
    expect(mocks.sendNoticeToUser).not.toHaveBeenCalled();
  });

  it('A115 user chỉ dấu phẩy / segment rỗng -> 400, không gọi upstream, không echo nội dung', async () => {
    const { POST } = await import('@/app/api/hosp/notice/route');
    for (const user of [',,', '000000,,0376', ' , ', '000000,']) {
      const res = await POST(postReq({ user, message: MARKER }));
      expect(res.status, user).toBe(400);
      expect(await res.text()).not.toContain(MARKER);
    }
    expect(mocks.sendNoticeToUser).not.toHaveBeenCalled();
  });

  it('A115 msgid sai kiểu/rỗng + field lạ orgid/appid -> 400 fail-closed', async () => {
    const { POST } = await import('@/app/api/hosp/notice/route');
    const bodies: unknown[] = [
      { user: '000000', message: MARKER, msgid: { id: 1 } },
      { user: '000000', message: MARKER, msgid: 123 },
      { user: '000000', message: MARKER, msgid: null },
      { user: '000000', message: MARKER, msgid: '  ' },
      { user: '000000', message: MARKER, orgid: 'org-khac' },
      { user: '000000', message: MARKER, appid: 'x' },
      { user: ['000000'], message: MARKER },
      { user: '000000', message: 42 },
      ['000000', MARKER],
      'chuoi',
      null,
    ];
    for (const body of bodies) {
      const res = await POST(postReq(body));
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(await res.text()).not.toContain(MARKER);
    }
    expect(mocks.sendNoticeToUser).not.toHaveBeenCalled();
  });

  it('A115 hợp lệ: dedupe người nhận, org từ session, response không echo message/mã nhận', async () => {
    const { POST } = await import('@/app/api/hosp/notice/route');
    const res = await POST(
      postReq({ user: ' 000000, 000000 ,0376 ', message: `  ${MARKER}  `, msgid: ' m-1 ' }),
    );
    expect(res.status).toBe(200);
    expect(mocks.sendNoticeToUser).toHaveBeenCalledTimes(1);
    expect(mocks.sendNoticeToUser).toHaveBeenCalledWith('org-1', '000000,0376', MARKER, 'm-1', {
      userCode: '000000',
      userName: '',
    });
    const text = await res.text();
    expect(text).not.toContain(MARKER);
    expect(text).not.toContain('0376');
    // dot-2821: ack echo sender cua chinh phien (doi chieu danh
    // tinh 2 phien), van khong echo message/ma nguoi nhan.
    expect(JSON.parse(text)).toEqual({
      ok: true,
      data: { recipientCount: 2, sender: '000000' },
    });
  });

  it('A115 upstream lỗi: 502 generic, không echo detail/message', async () => {
    mocks.sendNoticeToUser.mockRejectedValueOnce(new Error(MARKER));
    const { POST } = await import('@/app/api/hosp/notice/route');
    const res = await POST(postReq({ user: '000000', message: MARKER }));
    expect(res.status).toBe(502);
    const text = await res.text();
    expect(text).not.toContain(MARKER);
    expect(JSON.parse(text)).not.toHaveProperty('detail');
  });
});

describe('dot2459 validator + ack typed (lib/notice-send)', () => {
  it('parseNoticeSendBody: caps + normalize + lỗi không chứa giá trị gửi', async () => {
    const { parseNoticeSendBody, NOTICE_MAX_MESSAGE_LENGTH, NOTICE_MAX_RECIPIENTS } =
      await import('@/lib/notice-send');
    expect(parseNoticeSendBody({ user: 'a,b,a', message: ' hi ' })).toEqual({
      ok: true,
      user: 'a,b',
      recipients: ['a', 'b'],
      message: 'hi',
      msgid: undefined,
    });
    const tooLong = parseNoticeSendBody({
      user: 'a',
      message: MARKER + 'x'.repeat(NOTICE_MAX_MESSAGE_LENGTH),
    });
    expect(tooLong.ok).toBe(false);
    if (!tooLong.ok) expect(tooLong.error).not.toContain(MARKER);
    const tooMany = parseNoticeSendBody({
      user: Array.from({ length: NOTICE_MAX_RECIPIENTS + 1 }, (_, i) => `u${i}`).join(','),
      message: 'hi',
    });
    expect(tooMany.ok).toBe(false);
    expect(parseNoticeSendBody({ user: 'x'.repeat(129), message: 'hi' }).ok).toBe(false);
    expect(parseNoticeSendBody({ user: 'a', message: 'hi', msgid: 'x'.repeat(129) }).ok).toBe(false);
  });

  it('assertNoticeSendAck: chỉ ack string đúng message đã gửi; sai kiểu/khác -> throw generic', async () => {
    const { assertNoticeSendAck } = await import('@/lib/notice-send');
    expect(() => assertNoticeSendAck(MARKER, MARKER)).not.toThrow();
    for (const ack of [null, undefined, 42, true, {}, [], '', 'khac']) {
      expect(() => assertNoticeSendAck(ack, MARKER), String(ack)).toThrowError(
        /^Phản hồi xác nhận gửi thông báo không hợp lệ$/,
      );
    }
  });

  it('hosp-api wiring: dùng assertNoticeSendAck, bỏ fallback ack sai kiểu', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/hosp-api.ts'), 'utf8');
    expect(src).toContain('assertNoticeSendAck');
    expect(src).not.toContain('data ?? message');
  });
});

describe('dot2459 A067 trang 403 riêng', () => {
  it('/forbidden tồn tại, nói rõ 403/không có quyền, không lộ chi tiết lỗi', () => {
    // dot-2535: UI 403 chuyển sang boundary src/app/forbidden.tsx (page chỉ gọi forbidden()).
    const page = join(process.cwd(), 'src/app/forbidden.tsx');
    expect(existsSync(page)).toBe(true);
    const src = readFileSync(page, 'utf8');
    expect(src).toContain('403');
    expect(src).toContain('Không có quyền truy cập');
    expect(src).not.toContain('digest');
    expect(src).not.toContain('error.message');
  });
});
