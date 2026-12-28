import { isHiddenIdentityCodePoint } from './base-api';
import { isValidAuditIp } from './csrf';

/**
 * Audit log phân quyền BFF — dot-2764 (review139 X-07/A346,
 * decisions-vn-group34 mục 3+2): mọi lần gọi 20 action nhạy cảm
 * + User_SubmitRevisePassword đều ghi 1 dòng JSON cấu trúc ra
 * stdout (kể cả bị 403/502/400), gồm ai (actorUserId/actorAccount),
 * action, đích (targetUserId khi reset mật khẩu), cơ sở phiên,
 * IP client, thời gian, kết quả gate. Chỉ trường whitelist —
 * TUYỆT ĐỐI không payload/mật khẩu/token (đặt lại mật khẩu hộ là
 * thao tác nhạy cảm nhất, audit không được thành nơi lộ mật khẩu
 * tạm; luật BVDLCN audit truy cập/sửa dữ liệu nhạy cảm).
 *
 * Residual: stdout là audit hiện có duy nhất của BFF (chưa có
 * bảng/API audit phía backend) — production phải thu thập log
 * này vào hệ lưu trữ audit tập trung, chống sửa, lưu theo hạn
 * hồ sơ; ghi rõ ở docs/authz-matrix.md, không trình bày stdout
 * là audit DB.
 */

export type AuthzAuditOutcome =
  // dot-2771: bỏ 'allowed' ghi trước validator (sai lệch khi
  // 400/502) — audit duy nhất theo kết quả cuối như A346.
  | 'allowed_success'
  // dot-2782: ghi ủy quyền Organizes bằng tài khoản seed fake
  // ZZFAKE_ROOT (env demo) — audit phân biệt với root thật.
  | 'allowed_fake_root_demo'
  | 'denied_401'
  | 'denied_403'
  | 'denied_no_organize_403'
  | 'denied_root_target_403'
  | 'denied_method_or_case_403'
  | 'validation_400'
  // dot-3074: không tìm thấy vai trò/tài khoản upstream -> 404,
  // audit riêng, không ghi nhầm denied_403/upstream_502.
  | 'not_found_404'
  | 'authority_unavailable_502'
  | 'upstream_502';

export interface AuthzAuditEvent {
  action: string;
  outcome: AuthzAuditOutcome;
  actorUserId?: string | null;
  actorAccount?: string | null;
  organizeId?: string | null;
  ip?: string | null;
  targetUserId?: string | null;
}

/**
 * Chuỗi audit an toàn: bỏ control char (chống chèn dòng log), cap độ dài.
 * dot-2801: gỡ thêm C1/bidi/zero-width như identity envelope
 * (base-api identityFromOperator) — actor/target chứa U+202E đảo
 * hiển thị dòng audit; cap theo code point thay slice UTF-16 cắt
 * đôi surrogate pair thành lone surrogate trong JSON log.
 */
function clean(value: string | null | undefined): string {
  if (typeof value !== 'string') return '';
  return [...value]
    // dot-2842: tập ẩn đầy đủ như identity envelope (zero-width/
    // word-joiner/soft-hyphen/ALM/variation...) — trước chỉ
    // C0/C1/bidi/FEFF, actor/target ẩn spoof hiển thị audit.
    // dot-2892: isHiddenIdentityCodePoint chưa gồm U+2028/
    // U+2029 — separator sống trong dòng JSON stdout (csrf
    // audit đã gỡ dot-2886), parser tách dòng giả mạo được.
    .filter(
      (ch) =>
        ch !== '\u2028' &&
        ch !== '\u2029' &&
        !isHiddenIdentityCodePoint(ch.codePointAt(0) ?? 0),
    )
    .slice(0, 128)
    .join('');
}

export function auditAuthzEvent(event: AuthzAuditEvent): void {
  // dot-2899 (r159 X-23): ip validate chặt như write/csrf audit
  // — caller hiện tại qua resolveWebClientIp đã sạch, nhưng
  // clean() một mình cho ip rác/khoảng trắng vào log nếu caller
  // tương lai đổi nguồn; rác -> rỗng, không echo header thô.
  const ip = clean(event.ip);
  const line: Record<string, string> = {
    type: 'authz_audit',
    ts: new Date().toISOString(),
    action: clean(event.action),
    outcome: event.outcome,
    actorUserId: clean(event.actorUserId),
    actorAccount: clean(event.actorAccount),
    organizeId: clean(event.organizeId),
    ip: isValidAuditIp(ip) ? ip : '',
  };
  const target = clean(event.targetUserId);
  if (target) line.targetUserId = target;
  // Audit stdout có chủ đích (xem đầu file) — không phải log debug.
  // eslint-disable-next-line no-console
  console.info(JSON.stringify(line));
}
