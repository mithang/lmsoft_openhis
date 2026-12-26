/**
 * dot-2778 (review141 slice3, A111/A113/A403 IsRoot fake):
 * decisions-vn-group34 mục 7 + lệnh user data fake. Backend hiện
 * không còn đường DB nào cấp IsRoot=true (backdoor root đã xóa,
 * BuildLoginStatusOpr chỉ đặt IsAdministrator/IsHospAdministrator —
 * residual fake-seed-zzfake139) nên panel Ủy quyền cơ sở
 * (Organizes/UpdateAuthOrganizeList, root-only ở gốc) không thể
 * live-check bằng tài khoản demo thường.
 *
 * Thiết kế senior approve (docs/isroot-fake-zzfake141.md):
 * operator FAKE đánh dấu ZZFAKE rõ (userCode ZZFAKE_ROOT[_suffix]
 * + userName chứa ZZFAKE) CHỈ được coi là root-demo khi env
 * HIS_DEMO_FAKE_ISROOT='1' bật tường minh ở deployment demo.
 * Mặc định tắt: production thật không đặt env này thì tài khoản
 * ZZFAKE (nếu sót) vẫn 403 như non-root, và checklist go-live
 * đếm ZZFAKE = 0 + xóa tài khoản fake. Least-privilege: fake chỉ
 * qua đúng 3 action ủy quyền Organizes, KHÔNG Submit/Delete nút
 * (A403 form vẫn root thật) và không action nào ngoài họ này.
 * Module thuần, không tạo user DB thật, không đọc/ghi DB.
 *
 * Gate này là nguồn quyết định duy nhất cho panel (page.tsx) và
 * sẵn để parent wiring vào dispatch BFF (base-bff.ts ngoài
 * allowed-path slice này — residual ghi trong docs): BFF hiện
 * vẫn 403 ghi của fake cho tới khi parent wiring, không trình
 * bày panel mở là ghi đã qua.
 */

export const FAKE_ISROOT_ENV = 'HIS_DEMO_FAKE_ISROOT';

/** Đúng 3 action ghi của panel Organizes — phạm vi fake tối thiểu. */
export const FAKE_ROOT_AUTH_ACTIONS = [
  'ModuleButton_UpdateAuthOrganizeList',
  'ModuleButton_AuthAllOrganize',
  'ModuleButton_AuthCancelAllOrganize',
] as const;

const ROOT_ONLY_ACTIONS = new Set<string>([
  ...FAKE_ROOT_AUTH_ACTIONS,
  'ModuleButton_SubmitForm',
  'ModuleButton_DeleteForm',
]);

export interface FakeRootOperatorLike {
  userCode?: string | null;
  userName?: string | null;
}

const FAKE_USER_CODE = /^ZZFAKE_ROOT(_[A-Z0-9]+)?$/;

/**
 * Operator fake demo: env demo bật tường minh ('1' đúng nguyên
 * văn, 'true'/thiếu đều tắt fail-closed) + mã chuẩn ZZFAKE_ROOT
 * + tên hiển thị chứa ZZFAKE để không lẫn người thật trên UI/audit.
 */
export function isFakeRootOperator(
  operator: FakeRootOperatorLike | null | undefined,
  env: Record<string, string | undefined>,
): boolean {
  if (env[FAKE_ISROOT_ENV] !== '1') return false;
  if (!operator) return false;
  const userCode = typeof operator.userCode === 'string' ? operator.userCode.trim() : '';
  const userName = typeof operator.userName === 'string' ? operator.userName : '';
  return FAKE_USER_CODE.test(userCode) && userName.includes('ZZFAKE');
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** Id gửi keyValue/orgList: chuỗi thật, không '*'/phẩy/khoảng trắng, ≤200 (đồng bộ module-button.ts/BFF). */
function validId(v: unknown): v is string {
  return (
    typeof v === 'string' &&
    v.trim() === v &&
    v.length > 0 &&
    v.length <= 200 &&
    v !== '*' &&
    !/[\s,]/.test(v)
  );
}

/**
 * Payload canonical của họ Organizes: Update {keyValue, orgList[]}
 * ([] tường minh = xóa hết như gốc; vắng mặt orgList là invalid,
 * không xóa mù), AuthAll/CancelAll {keyValue}. Khóa lạ (audit
 * CreatorCode/...) invalid — client không khai được danh tính.
 * Trả true khi hợp lệ; caller phải chặn trước mọi ghi khi false.
 */
function validAuthPayload(action: string, payload: unknown): boolean {
  if (!isRecord(payload)) return false;
  const keys = Object.keys(payload);
  if (!validId(payload.keyValue)) return false;
  if (action === 'ModuleButton_UpdateAuthOrganizeList') {
    if (!keys.every((k) => k === 'keyValue' || k === 'orgList')) return false;
    if (!Array.isArray(payload.orgList)) return false;
    const seen = new Set<string>();
    for (const id of payload.orgList) {
      if (!validId(id) || seen.has(id)) return false;
      seen.add(id);
    }
    return true;
  }
  return keys.every((k) => k === 'keyValue');
}

export interface ModuleButtonGateDecision {
  allowed: boolean;
  status: 200 | 400 | 403;
  code: 'REAL_ROOT' | 'FAKE_ROOT_DEMO' | 'FORBIDDEN_ROOT_ONLY' | 'INVALID_PAYLOAD';
  fake: boolean;
}

/**
 * Quyết định gate ghi ModuleButton: root thật qua cả 5 action
 * root-only; fake ZZFAKE (env demo) qua đúng 3 action ủy quyền;
 * còn lại 403 FORBIDDEN_ROOT_ONLY như BFF hiện tại. Payload
 * Organizes invalid -> 400 trước ghi (0 ghi), kể cả root/fake.
 * Action ngoài họ root-only -> 403 (gate này không cấp quyền
 * ngoài phạm vi, fail-closed).
 */
export function authorizeModuleButtonWrite(input: {
  action: string;
  isRealRoot: boolean;
  operator: FakeRootOperatorLike | null | undefined;
  env: Record<string, string | undefined>;
  payload?: unknown;
}): ModuleButtonGateDecision {
  const { action, isRealRoot, operator, env, payload } = input;
  const fake = !isRealRoot && isFakeRootOperator(operator, env);
  if (!ROOT_ONLY_ACTIONS.has(action)) {
    return { allowed: false, status: 403, code: 'FORBIDDEN_ROOT_ONLY', fake };
  }
  const inFakeScope = (FAKE_ROOT_AUTH_ACTIONS as readonly string[]).includes(action);
  if (!isRealRoot && !(fake && inFakeScope)) {
    return { allowed: false, status: 403, code: 'FORBIDDEN_ROOT_ONLY', fake };
  }
  if (inFakeScope && payload !== undefined && !validAuthPayload(action, payload)) {
    return { allowed: false, status: 400, code: 'INVALID_PAYLOAD', fake };
  }
  return {
    allowed: true,
    status: 200,
    code: isRealRoot ? 'REAL_ROOT' : 'FAKE_ROOT_DEMO',
    fake,
  };
}
