import { firstNonBlank } from './text-normalize';

/**
 * Danh tính operator của phiên gửi upstream (dot-1578).
 *
 * Residual: invoke/write/baseapi/user-token còn lấy field phiên bằng
 * `??` nên mã đệm khoảng trắng gửi nguyên văn, field chỉ-khoảng-trắng
 * (truthy) chặn fallback phía sau và qua được kiểm tra "thiếu mã"
 * (`if (!userId)`) — identity trắng/đệm tới backend gốc, token cache
 * khóa theo mã đệm nên cùng user hai khóa. Nay trim hai phía,
 * trắng = thiếu, giữ nguyên thứ tự ưu tiên từng điểm gọi.
 */
export interface OperatorIdentityFields {
  userId?: string | null;
  userCode?: string | null;
  userName?: string | null;
  rygh?: string | null;
  departmentCode?: string | null;
  organizeId?: string | null;
  topOrganizeId?: string | null;
}

export interface CleanOperatorIdentity {
  account?: string;
  userId?: string;
  userName?: string;
  rygh?: string;
  departmentCode?: string;
  organizeId?: string;
}

const orUndefined = (s: string): string | undefined => (s === '' ? undefined : s);

/**
 * Identity cho CisController.Invoke (invoke/write): giữ thứ tự
 * organizeId trước topOrganizeId như hiện tại (catalog dot-1563 —
 * đổi sang top giữ cả khoa tổ chức khác cùng top), chỉ bỏ đệm/trắng.
 */
export function cleanOperatorIdentity(
  operator: OperatorIdentityFields,
): CleanOperatorIdentity {
  return {
    account: orUndefined(firstNonBlank(operator.userCode)),
    userId: orUndefined(firstNonBlank(operator.userId)),
    userName: orUndefined(firstNonBlank(operator.userName)),
    rygh: orUndefined(firstNonBlank(operator.rygh)),
    departmentCode: orUndefined(firstNonBlank(operator.departmentCode)),
    organizeId: orUndefined(
      firstNonBlank(operator.organizeId, operator.topOrganizeId),
    ),
  };
}

/** Mã tài khoản xin token: userCode trước, trắng lùi userName. */
export function operatorAccount(operator: OperatorIdentityFields): string {
  return firstNonBlank(operator.userCode, operator.userName);
}

/** Khóa cache token theo user + tổ chức phiên (đã trim, trắng = thiếu). */
export function userTokenCacheKey(
  operator: OperatorIdentityFields,
  organizeId: string,
): string {
  // dot-1607: lùi userName như operatorAccount — phiên chỉ có userName
  // trước đây khóa '@org' dùng chung mọi user cùng tổ chức (trùng token cache).
  const who = firstNonBlank(operator.userId, operator.userCode, operator.userName);
  // dot-1652: mã chứa '@' từng va chạm khóa (who 'a@b'@org 'c' =
  // who 'a'@org 'b@c') trả token của người/tổ chức khác.
  return `${encodeURIComponent(who)}@${encodeURIComponent(organizeId.trim())}`;
}
