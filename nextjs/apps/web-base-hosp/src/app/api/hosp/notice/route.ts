import { NextRequest, NextResponse } from 'next/server';
import { sendNoticeToUser } from '@/lib/hosp-api';
import { identityFromOperator } from '@/lib/base-api';
import {
  NOTICE_SEND_MAX_BODY_LENGTH,
  parseNoticeSendBody,
  parseNoticeSendJsonText,
} from '@/lib/notice-send';
import {
  canonicalNoticeHubKeyPart,
  createNoticeRateLimiter,
  NOTICE_RATE_WINDOW_MS,
  NOTICE_SEND_RATE_MAX,
} from '@/lib/notice-realtime';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';

// dot-2816: ack/loi gui khong cache (dong bo thong-bao
// dot-2810); applySessionCookie chi ep no-store khi gan cookie.
function noStoreJson(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

// dot-2816: rate-limit gui theo org:nguoi-gui (xem
// lib/notice-realtime); module-level trong process BFF.
const sendRateLimiter = createNoticeRateLimiter({
  max: NOTICE_SEND_RATE_MAX,
  windowMs: NOTICE_RATE_WINDOW_MS,
});

/**
 * /api/hosp/notice — thông báo đẩy qua HOSP.API 5333 (dot-160).
 * Endpoint gốc duy nhất có auth là `POST api/notice/sendNoticeToUser`
 * ([DefaultAuthorize], NoticeModel {orgid,user,message,msgid}); HOSP.API
 * không có endpoint đọc thông báo (GET getmsg là broadcast không-auth của
 * vendor — BFF không gọi). Vì vậy:
 * - POST {user, message, msgid?}: gửi thật bằng token dịch vụ svc-nextjs
 *   (Auth/GetToken, TokenType "base.api"); orgid lấy từ session phía server,
 *   không nhận từ client. Backend chỉ đẩy SignalR, không ghi DB.
 * - GET: 405 — không giả vờ có danh sách thông báo từ HOSP.API (nhóm/hộp tin
 *   đọc thật ở /api/thong-bao qua WebAPI.Manage MsgQueue).
 * Session bắt buộc cả hai (401 khi chưa đăng nhập); upstream lỗi 502.
 * dot-2459 (A114/A115): validator typed fail-closed ở
 * lib/notice-send (segment người nhận rỗng/trùng, msgid sai
 * kiểu, field lạ orgid/appid, caps), GET 405 kèm Allow: POST,
 * response thành công chỉ recipientCount và lỗi 502 generic —
 * không echo nội dung thông báo/mã nhận/detail upstream như
 * trước (gốc trả nguyên message; UI Next không dùng nó).
 */
export async function GET(req: NextRequest) {
  // dot-2418: guard adopt/sliding như base dispatch (dot-2416/2390) —
  // BFF hết hạn + SSO còn sống thì mint session mới, SSO chết/thiếu 401 trần;
  // mọi response sau guard bọc applySessionCookie (refresh Max-Age).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) {
    return noStoreJson({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, 401);
  }
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(req, resolution);
  if (mustChange) return mustChange;
  const methodNotAllowed = noStoreJson(
    {
      ok: false,
      kind: 'METHOD_NOT_ALLOWED',
      error: 'API gốc không có API đọc thông báo; dùng POST để gửi hoặc mục thông báo để đọc nhóm/hộp tin.',
    },
    405,
  );
  methodNotAllowed.headers.set('Allow', 'POST');
  return applySessionCookie(req, resolution, methodNotAllowed);
}

export async function POST(req: NextRequest) {
  // dot-2418: guard adopt/sliding như base dispatch (dot-2416/2390) —
  // BFF hết hạn + SSO còn sống thì mint session mới, SSO chết/thiếu 401 trần;
  // mọi response sau guard bọc applySessionCookie (refresh Max-Age).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) {
    return noStoreJson({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, 401);
  }
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(req, resolution);
  if (mustChange) return mustChange;
  const operator = resolution.operator;
  // dot-2686: chi nhan application/json (form luon gui) —
  // body JSON kem content-type text/plain la simple request
  // cross-site khong preflight, khong phai duong chinh thuc.
  const contentType = (req.headers.get('content-type') ?? '')
    .split(';', 1)[0]
    .trim()
    .toLowerCase();
  if (contentType !== 'application/json') {
    return applySessionCookie(req, resolution, noStoreJson(
      { ok: false, error: 'Dữ liệu gửi thông báo phải là JSON' },
      415,
    ));
  }
  // dot-2681: tran body truoc khi doc/parse (content-length
  // vuot tran -> 413 khong doc; con lai parseNoticeSendJsonText
  // chan theo do dai text + JSON hong -> 400 nhu cu).
  const contentLength = Number(req.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > NOTICE_SEND_MAX_BODY_LENGTH) {
    return applySessionCookie(req, resolution, noStoreJson(
      { ok: false, error: 'Dữ liệu gửi thông báo quá lớn' },
      413,
    ));
  }
  const text = await req.text().catch(() => '');
  const json = parseNoticeSendJsonText(text);
  if (!json.ok) {
    return applySessionCookie(req, resolution, noStoreJson(
      { ok: false, error: json.error },
      400,
    ));
  }
  const body: unknown = json.body;
  const parsed = parseNoticeSendBody(body);
  if (!parsed.ok) {
    return applySessionCookie(req, resolution, noStoreJson(
      { ok: false, error: parsed.error },
      400,
    ));
  }
  try {
    const rawOrgId = sessionOrganizeId(operator);
    if (!rawOrgId) {
      const missing = organizeIdMissingResponse();
      missing.headers.set('Cache-Control', 'no-store');
      return applySessionCookie(req, resolution, missing);
    }
    // dot-2761: org session la nua khoa hub orgId:usercode
    // cua FindUser — chuan hoa NFC khop phien noi dot-2755
    // (org NFD tung la phantom ack SUCCESS), fail-closed
    // 403 khi chua ":"/ky tu hong (trung khoa cap danh tinh
    // khac/gui nham co so), khong fallback co so khac.
    const orgId = canonicalNoticeHubKeyPart(rawOrgId);
    if (!orgId) {
      return applySessionCookie(
        req,
        resolution,
        noStoreJson(
          {
            ok: false,
            kind: 'INVALID_ORGANIZE',
            error: 'Phiên đăng nhập có mã cơ sở không hợp lệ cho thông báo thời gian thực',
          },
          403,
        ),
      );
    }
    // dot-2816: nguoi gui phai co danh tinh userCode chuan
    // nhu duong doc/negotiate (dot-2810) — truoc day thieu/
    // hong userCode van gui bang token dich vu, khong truy vet
    // duoc nguoi gui va khong rate-limit theo nguoi gui duoc.
    // Khong fallback userId (hai field khac nhau).
    const rawSender = operator.userCode?.trim() || '';
    if (!rawSender) {
      return applySessionCookie(
        req,
        resolution,
        noStoreJson(
          { ok: false, kind: 'NO_USER', error: 'Phiên đăng nhập thiếu mã người dùng' },
          403,
        ),
      );
    }
    const sender = canonicalNoticeHubKeyPart(rawSender);
    if (!sender) {
      return applySessionCookie(
        req,
        resolution,
        noStoreJson(
          {
            ok: false,
            kind: 'INVALID_USER',
            error: 'Phiên đăng nhập có mã người dùng không hợp lệ cho thông báo thời gian thực',
          },
          403,
        ),
      );
    }
    const rate = sendRateLimiter.check(`${orgId}:${sender}`, Date.now());
    if (!rate.allowed) {
      const limited = noStoreJson(
        {
          ok: false,
          kind: 'RATE_LIMITED',
          error: 'Gửi thông báo quá thường xuyên, vui lòng thử lại sau',
        },
        429,
      );
      limited.headers.set(
        'Retry-After',
        String(Math.max(1, Math.ceil(rate.retryAfterMs / 1000))),
      );
      return applySessionCookie(req, resolution, limited);
    }
    // dot-2875: người gửi canonical là identity ký envelope
    // (user trong payload là người nhận, không phải danh tính).
    await sendNoticeToUser(orgId, parsed.user, parsed.message, parsed.msgid, {
      userCode: sender,
      userName: identityFromOperator(operator).userName,
    });
    return applySessionCookie(req, resolution, noStoreJson({
      ok: true,
      // dot-2821: echo nguoi gui canonical de client doi chieu
      // tai khoan dang hien thi — doi tai khoan o tab khac thi
      // ack khong gan cho tai khoan cu tren trang.
      data: { recipientCount: parsed.recipients.length, sender },
    }));
  } catch {
    return applySessionCookie(req, resolution, noStoreJson(
      {
        ok: false,
        kind: 'UPSTREAM',
        error: 'Không gửi được thông báo qua API gốc',
      },
      502,
    ));
  }
}
