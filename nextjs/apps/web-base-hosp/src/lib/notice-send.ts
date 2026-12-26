import { z } from 'zod';

import {
  hasBadNoticeIdentityChars,
  hasDeceptiveInvisibleNoticeChars,
  hasInvisibleNoticeChars,
  hasLoneSurrogate,
  stripInvisibleNoticeChars,
} from './notice-realtime';

/**
 * dot-2459 review vòng 54 (Notice A114/A115): validator gửi
 * thông báo đẩy phía BFF + kiểm ack upstream.
 *
 * Gốc HOSP.Web SendNoticeToUser chỉ chặn orgid/user trắng,
 * Split(',') không trim/lọc segment rỗng/trùng, message rỗng
 * vẫn gửi và trả nguyên notice.message. HOSP.API bản auth
 * (NoticeModel [Required] orgid/user, message/msgid string?)
 * đặt resp.data = req.message. BFF Next lấy orgid từ session
 * nên client không được khai orgid/appid/field lạ (trước đây
 * bị bỏ lặng — client tưởng đã gửi sang cơ sở khác); msgid
 * sai kiểu trước đây bị nuốt thành rỗng rồi vẫn báo thành
 * công. Nay fail-closed typed: body phải là object đúng 3
 * field user/message/msgid?, user là csv mã không rỗng
 * (trim + dedupe giữ thứ tự, gốc gửi trùng nếu lặp mã),
 * message/msgid chuỗi không trắng. Caps chống lạm dụng BFF
 * tự đặt (gốc không giới hạn): tối đa 500 người nhận như cap
 * đồng bộ dot-2457, mỗi mã/msgid 128 ký tự, message 8000 ký
 * tự — thông báo đẩy ngắn, vượt cap báo lỗi rõ thay vì đẩy
 * payload khổng lồ qua SignalR. Mọi lỗi generic tiếng Việt,
 * KHÔNG echo giá trị client gửi (nội dung thông báo có thể
 * chứa thông tin nhạy cảm).
 */
export const NOTICE_MAX_RECIPIENTS = 500;
export const NOTICE_MAX_RECIPIENT_LENGTH = 128;
export const NOTICE_MAX_MESSAGE_LENGTH = 8000;
export const NOTICE_MAX_MSGID_LENGTH = 128;

const ALLOWED_KEYS = new Set(['user', 'message', 'msgid']);

export type NoticeSendParse =
  | { ok: true; user: string; recipients: string[]; message: string; msgid: string | undefined }
  | { ok: false; error: string };

export function parseNoticeSendBody(body: unknown): NoticeSendParse {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Dữ liệu gửi thông báo không hợp lệ' };
  }
  const record = body as Record<string, unknown>;
  if (Object.keys(record).some((k) => !ALLOWED_KEYS.has(k))) {
    return { ok: false, error: 'Dữ liệu gửi thông báo chứa trường không được hỗ trợ' };
  }
  if (typeof record.user !== 'string' || typeof record.message !== 'string') {
    return { ok: false, error: 'Thiếu người nhận hoặc nội dung thông báo' };
  }
  // dot-2755: segment chuan hoa NFC truoc validate/dedupe —
  // ma dang phan ra NFD nhin nhu ma NFC nhung FindUser khoa
  // ordinal orgId:usercode khong khop (phantom ack SUCCESS),
  // va gui ca hai dang cung mot ma tung dem 2 nguoi nhan.
  // Dong bo chuan hoa user/orgId duong noi (notice-realtime).
  const segments = record.user.split(',').map((s) => s.trim().normalize('NFC'));
  // dot-2599 (review100 A115): trần segment THÔ trước dedupe —
  // trước đây 501+ segment trùng vẫn qua (dedupe còn 1 mã) nên
  // body flood segment tùy ý chỉ tốn CPU split/Set ở BFF; hint
  // UI đã ghi tối đa 500 mã nên segment thô vượt trần là lệch
  // spec, chặn trước khi dedupe.
  if (segments.length > NOTICE_MAX_RECIPIENTS) {
    return { ok: false, error: `Mỗi lần chỉ gửi tối đa ${NOTICE_MAX_RECIPIENTS} người nhận` };
  }
  // dot-2596 (review99 A115): segment chứa khoảng trắng/ký tự
  // điều khiển bên trong ("000 000") trước đây qua validator;
  // FindUser gốc khớp nguyên văn nên không bao giờ trúng mà
  // ack vẫn SUCCESS và recipientCount tính cả mã phantom.
  if (
    segments.some(
      (s) =>
        s === '' ||
        // eslint-disable-next-line no-control-regex
        /[\s\u0000-\u001f\u007f]/.test(s) ||
        // dot-2681: ma chua ky tu an ("000000\u200b") khong
        // dedupe thanh ma that duoc — FindUser khop nguyen van
        // nen khong trung ai ma ack SUCCESS + dem phantom
        // (invalid phai invalid-that sau dedupe, bai hoc r96).
        hasInvisibleNoticeChars(s) ||
        // dot-2729: segment fullwidth (ke ca phay fullwidth
        // khong bi split)/FFFD/noncharacter/'&nbsp;' khong
        // khop FindUser ma ack SUCCESS dem phantom.
        hasBadNoticeIdentityChars(s) ||
        // dot-2755: ":" la dau phan cach khoa hub
        // orgId:usercode (dot-2743 chan o duong noi, duong
        // gui con sot): segment "b:c" khoa "org:b:c" trung
        // phien cap danh tinh khac (org "org:b", user "c")
        // — gui nham nguoi/co so hoac phantom dem recipient.
        s.includes(':'),
    )
  ) {
    return { ok: false, error: 'Danh sách người nhận không hợp lệ' };
  }
  const recipients = [...new Set(segments)];
  if (recipients.length > NOTICE_MAX_RECIPIENTS) {
    return { ok: false, error: `Mỗi lần chỉ gửi tối đa ${NOTICE_MAX_RECIPIENTS} người nhận` };
  }
  if (recipients.some((r) => r.length > NOTICE_MAX_RECIPIENT_LENGTH)) {
    return { ok: false, error: 'Mã người nhận quá dài' };
  }
  const message = record.message.trim();
  if (!message) {
    return { ok: false, error: 'Thiếu người nhận hoặc nội dung thông báo' };
  }
  // dot-2681: message chi gom ky tu an (ZWSP/ZWJ/hangul
  // filler...) qua trim roi day qua hub, phia nhan sanitize
  // thanh rong ma ack van bao da gui — invalid phai
  // invalid-that. ZWJ/ZWNJ trong text that (emoji/script)
  // van hop le vi con phan hien thi.
  if (!stripInvisibleNoticeChars(message).trim()) {
    return { ok: false, error: 'Thiếu người nhận hoặc nội dung thông báo' };
  }
  // dot-2686: lone surrogate trong message (JSON "\ud800")
  // la ky tu hong — .NET/JSON upstream co the thay U+FFFD,
  // ack so nguyen van lech va phia nhan render hong. Ma nhan/
  // msgid da chan qua hasInvisibleNoticeChars o tren/duoi.
  if (hasLoneSurrogate(message)) {
    return { ok: false, error: 'Nội dung thông báo chứa ký tự không hợp lệ' };
  }
  // dot-2703 (review129): ky tu an gia mao TRONG text that
  // (ZWSP/soft-hyphen/hangul filler/word joiner/BOM...) tung
  // qua vi chi chan message-chi-an + bidi/dieu khien; phia
  // nhan sanitize go chung nen noi dung hien thi lech ack
  // nguyen van, va probe "invalid" sanitize thanh hop le
  // (bai hoc r96/r119/r122: invalid phai invalid-that sau
  // dedupe/sanitize). ZWJ/ZWNJ/variation selector trong
  // emoji/script that van hop le (dot-2681).
  if (hasDeceptiveInvisibleNoticeChars(message)) {
    return { ok: false, error: 'Nội dung thông báo chứa ký tự không hợp lệ' };
  }
  // dot-2599 (review100 A115): ký tự điều khiển trong message
  // (NUL, 0x1e khung SignalR, BEL...) trước đây đẩy nguyên qua
  // hub tới browser người nhận; chỉ tab/xuống dòng là nội dung
  // thông báo hợp lệ. dot-2681 them C1 + bidi/format gia mao
  // (U+202E dao chieu text, tag-char giau noi dung).
  if (
    // eslint-disable-next-line no-control-regex
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u206f\ufff9-\ufffb\u{e0000}-\u{e007f}]/u.test(
      message,
    )
  ) {
    return { ok: false, error: 'Nội dung thông báo chứa ký tự không hợp lệ' };
  }
  if (message.length > NOTICE_MAX_MESSAGE_LENGTH) {
    return { ok: false, error: `Nội dung thông báo tối đa ${NOTICE_MAX_MESSAGE_LENGTH} ký tự` };
  }
  let msgid: string | undefined;
  if ('msgid' in record) {
    if (typeof record.msgid !== 'string' || record.msgid.trim() === '') {
      return { ok: false, error: 'Mã thông báo không hợp lệ' };
    }
    msgid = record.msgid.trim();
    // dot-2596: msgid là mã định danh, khoảng trắng/điều khiển
    // bên trong là lệch spec như segment người nhận ở trên.
    // dot-2681: them ky tu an nhu ma nguoi nhan.
    if (
      // eslint-disable-next-line no-control-regex
      /[\s\u0000-\u001f\u007f]/.test(msgid) ||
      hasInvisibleNoticeChars(msgid) ||
      // dot-2729: msgid phay/fullwidth/'&nbsp;' la ma khong
      // tra cuu noi, dong bo segment nguoi nhan o tren.
      hasBadNoticeIdentityChars(msgid)
    ) {
      return { ok: false, error: 'Mã thông báo không hợp lệ' };
    }
    if (msgid.length > NOTICE_MAX_MSGID_LENGTH) {
      return { ok: false, error: 'Mã thông báo quá dài' };
    }
  }
  return { ok: true, user: recipients.join(','), recipients, message, msgid };
}

/**
 * dot-2681: tran body BFF truoc JSON.parse. Body hop le toi da
 * ~500 ma x 128 + message 8000 + msgid (ke ca escape unicode)
 * nen 256K ky tu la du; truoc day req.json() parse body khong
 * tran roi validator moi chan theo field. Route con kiem
 * content-length truoc khi doc; chunked khong content-length
 * thi tran nay van chan parse/validator (residual: da doc vao
 * RAM, can gioi han o tang proxy neu phoi public).
 */
export const NOTICE_SEND_MAX_BODY_LENGTH = 262_144;

export type NoticeSendJsonParse =
  | { ok: true; body: unknown }
  | { ok: false; error: string };

export function parseNoticeSendJsonText(text: string): NoticeSendJsonParse {
  if (typeof text !== 'string' || text.length > NOTICE_SEND_MAX_BODY_LENGTH) {
    return { ok: false, error: 'Dữ liệu gửi thông báo quá lớn' };
  }
  try {
    return { ok: true, body: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, error: 'Dữ liệu gửi thông báo không hợp lệ' };
  }
}

/**
 * Ack HOSP.API: resp.data = req.message (string đúng nội dung
 * đã gửi). Trước đây (dot-2076) ack sai kiểu thành null rồi
 * fallback message báo thành công giả; nay typed fail-closed
 * — ack không phải string đúng message là upstream lệch spec,
 * ném lỗi generic (không echo ack/message) cho BFF trả 502.
 * Lưu ý: backend đã đẩy SignalR trước khi ack hỏng nên gửi
 * lại thủ công có thể trùng thông báo (residual, không tự
 * retry ở BFF ngoài retry mạng sẵn có của ApiClient).
 */
export const NoticeSendAckSchema = z.string();

export function assertNoticeSendAck(ack: unknown, message: string): void {
  if (typeof ack !== 'string' || ack !== message) {
    throw new Error('Phản hồi xác nhận gửi thông báo không hợp lệ');
  }
}

/**
 * dot-2473 (review59 A081): text thanh cong theo ack BFF
 * {ok:true,data:{recipientCount}} (dot-2459, sau dedupe) thay
 * input tho cua form. Backend SendNoticeToUser tra SUCCESS ke
 * ca khi ma khong ton tai/khong co phien ket noi (FindUser
 * khong khop thi bo qua) nen text khong khang dinh nguoi nhan
 * da nhan duoc — chi noi da gui toi N ma, phien dang ket noi
 * moi nhan. Ack lech spec -> null de form bao that bai, khong
 * thanh cong gia.
 */
export function noticeSendSuccessText(json: unknown): string | null {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
  const obj = json as Record<string, unknown>;
  if (obj.ok !== true) return null;
  const data = obj.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const count = (data as Record<string, unknown>).recipientCount;
  if (typeof count !== 'number' || !Number.isInteger(count) || count < 1 || count > NOTICE_MAX_RECIPIENTS) {
    return null;
  }
  return `Đã gửi thông báo tới ${count} mã người nhận qua API gốc. Chỉ phiên đang kết nối của người nhận mới nhận được ngay; mã không tồn tại hoặc chưa đăng nhập sẽ không nhận được.`;
}
