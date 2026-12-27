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
 *
 * dot-2782 (review142 slice1, wiring BFF): residual trên đã đóng
 * ở tầng BFF — resolveRootAuthority (authority.ts) công nhận
 * tài khoản seed ZZFAKE_ROOT qua isSeededFakeRootOperator khi
 * caller truyền đúng 1 trong 3 action Organizes; base-bff audit
 * allowed_fake_root_demo/denied riêng. Điều kiện chặt hơn
 * isFakeRootOperator của panel r141: userId phải đúng Id seed
 * cố định FAKE_ROOT_SEED_USER_ID (scripts/fake-seed/
 * seed-zzfake142-root.sql) + userCode đúng ZZFAKE_ROOT (không
 * suffix) + userName chứa ZZFAKE + env demo '1' — user thường
 * đổi tên/mã mượn dấu ZZFAKE vẫn 403, production không đặt env
 * vẫn 403. IsRoot=1 là marker logic của seed (Sys_User không có
 * cột IsRoot, BuildLoginStatusOpr không cấp IsRoot — không thêm
 * cột schema production, không hardcode bypass toàn cục: fake
 * không thành root cho page/A346/admin).
 *
 * dot-2831 (review150 slice1): r149 fake login OK, menu có
 * quyền (grant149) nhưng panel không nút Ủy quyền, 0 POST.
 * Chẩn đoán: operator Redis SSO + BFF session + DB đều khớp
 * marker seed đầy đủ, bundle page đọc process.env runtime —
 * mắt xích không quan sát được là env trong process page
 * server và bước chọn menu tay để nạp lưới. Nay env trim
 * (dot-2801 pattern), fakeRootPanelState cho banner khóa
 * tường minh khi marker có mà env tắt, session API trả cờ
 * marker/demoEnabled, page nhận ?moduleId= tự nạp lưới như
 * gốc Index.cshtml — marker/env fail-closed giữ nguyên.
 */

export const FAKE_ISROOT_ENV = 'HIS_DEMO_FAKE_ISROOT';

/** Đúng 3 action ghi của panel Organizes — phạm vi fake tối thiểu. */
export const FAKE_ROOT_AUTH_ACTIONS = [
  'ModuleButton_UpdateAuthOrganizeList',
  'ModuleButton_AuthAllOrganize',
  'ModuleButton_AuthCancelAllOrganize',
] as const;

/**
 * dot-2858 (review154 A403 ModuleButton/Form): action form duy
 * nhất fake được xét — chỉ SỬA đúng nút test2 với danh tính
 * ghim (fakeRootWriteScopeDecision), không tạo mới/xóa.
 * DeleteForm cố ý ngoài grant: xóa test2 phá grant149 và
 * không đảo ngược được nguyên Id.
 */
export const FAKE_ROOT_FORM_ACTIONS = [
  'ModuleButton_SubmitForm',
] as const;

const ROOT_ONLY_ACTIONS = new Set<string>([
  ...FAKE_ROOT_AUTH_ACTIONS,
  'ModuleButton_SubmitForm',
  'ModuleButton_DeleteForm',
]);

export interface FakeRootOperatorLike {
  userId?: string | null;
  userCode?: string | null;
  userName?: string | null;
}

/**
 * Id cố định của tài khoản seed ZZFAKE_ROOT (dot-2782):
 * scripts/fake-seed/seed-zzfake142-root.sql tạo Sys_User Id này,
 * cleanup-zzfake142-root.sql xóa đúng dòng marker này. BFF chỉ
 * công nhận fake khi userId phiên khớp Id seed — dấu ZZFAKE ở
 * mã/tên đơn thuần không bao giờ là quyền.
 */
export const FAKE_ROOT_SEED_USER_ID =
  '14200000-0000-4000-8000-000000000001';

const FAKE_USER_CODE = /^ZZFAKE_ROOT(_[A-Z0-9]+)?$/;

/**
 * Operator fake demo (dot-2778, giữ tương thích): env demo bật
 * tường minh ('1' đúng nguyên văn, 'true'/thiếu đều tắt
 * fail-closed) + mã chuẩn ZZFAKE_ROOT[_suffix] + tên hiển thị
 * chứa ZZFAKE. dot-2782: KHÔNG dùng hàm lỏng này cho gate ghi/
 * panel nữa — dùng isSeededFakeRootOperator (thêm userId seed
 * cố định); hàm này còn lại chỉ để test r141 khóa hành vi cũ.
 */
/**
 * dot-2831 (review150): env demo bật tường minh — trim như
 * sessionSecret dot-2801 ('1' đệm trắng/CRLF khi nạp từ .env
 * vẫn là bật có chủ đích; 'true'/'0'/thiếu/rỗng vẫn tắt
 * fail-closed, production không đặt env = non-root).
 */
function fakeIsRootEnvEnabled(
  env: Record<string, string | undefined>,
): boolean {
  return env[FAKE_ISROOT_ENV]?.trim() === '1';
}

export function isFakeRootOperator(
  operator: FakeRootOperatorLike | null | undefined,
  env: Record<string, string | undefined>,
): boolean {
  if (!fakeIsRootEnvEnabled(env)) return false;
  if (!operator) return false;
  const userCode = typeof operator.userCode === 'string' ? operator.userCode.trim() : '';
  const userName = typeof operator.userName === 'string' ? operator.userName : '';
  return FAKE_USER_CODE.test(userCode) && userName.includes('ZZFAKE');
}

/**
 * Marker seed ZZFAKE_ROOT không xét env (dot-2782): userId đúng
 * Id seed cố định + userCode đúng ZZFAKE_ROOT (không suffix) +
 * userName chứa ZZFAKE. Dùng cho audit cả khi env tắt
 * (production sót tài khoản fake gọi ghi phải để vết), KHÔNG
 * tự cấp quyền — quyền cần thêm env demo ở
 * isSeededFakeRootOperator.
 */
export function hasFakeRootSeedMarker(
  operator: FakeRootOperatorLike | null | undefined,
): boolean {
  if (!operator) return false;
  const userId = typeof operator.userId === 'string' ? operator.userId.trim() : '';
  const userCode = typeof operator.userCode === 'string' ? operator.userCode.trim() : '';
  const userName = typeof operator.userName === 'string' ? operator.userName : '';
  return (
    userId === FAKE_ROOT_SEED_USER_ID &&
    userCode === 'ZZFAKE_ROOT' &&
    userName.includes('ZZFAKE')
  );
}

/**
 * Tài khoản seed ZZFAKE_ROOT được công nhận root-demo (dot-2782
 * wiring BFF): marker seed đầy đủ + env HIS_DEMO_FAKE_ISROOT='1'
 * đúng nguyên văn ở deployment demo. Mọi thiếu/lệch đều false
 * fail-closed (production không đặt env = non-root).
 */
export function isSeededFakeRootOperator(
  operator: FakeRootOperatorLike | null | undefined,
  env: Record<string, string | undefined>,
): boolean {
  return fakeIsRootEnvEnabled(env) && hasFakeRootSeedMarker(operator);
}

/**
 * Trạng thái panel IsRoot fake 3 mức (dot-2831 review150):
 * r149 operator ZZFAKE_ROOT khớp marker đầy đủ (Redis/BFF/DB)
 * nhưng panel không mở và không phân biệt được env tắt với
 * lỗi nạp lưới vì page chỉ hiện "chỉ xem" chung chung.
 * 'marker_env_off' = đúng tài khoản seed nhưng env demo chưa
 * bật ở server — page hiện banner khóa tường minh, vẫn
 * fail-closed không cấp quyền; 'demo_enabled' = mở panel như
 * cũ; 'none' = không marker (kể cả env bật) như non-root.
 */
/**
 * dot-2837 (review151 A111/A113): phạm vi ĐỌC tối thiểu của
 * seeded-fake. Chẩn đoán r150 bằng chứng thật: backend
 * GetMenuButtonListByTopOrg moduleId=2 trả 3 nút gồm test2
 * cho đúng identity ZZFAKE_ROOT (SQL union trả mọi nút của
 * module bất kể cơ sở mở; probe svc-envelope 5333 code 10000
 * rows=3 trước/sau deploy dot-2833) — lưới 0 nút ở r150
 * không phải thiếu quyền đọc mà driver chọn tay 40 menu chờ
 * 2,5s/menu dưới tải, load module 2 bị hủy token khi chọn
 * menu kế, menu cuối legit 0 nút. Trước dot này fake đọc
 * được lưới/form/cây cơ sở của MỌI module/nút (rộng hơn
 * grant149 ItemType1 chuỗi 1→2 + ItemType2 test2) và lệch
 * phạm vi chỉ hiện 0 nút im lặng. Nay BFF nhận diện
 * seeded-fake + env demo và chỉ cho đọc đúng panel: lưới
 * module chứa test2, form test2, cây cơ sở test2
 * (authType=modulebutton); ngoài phạm vi 403 tường minh +
 * audit. User thật/env tắt/action khác không đổi hành vi.
 * Id nút/module khớp seed grant149 (verify-zzfake149 mục 1:
 * đúng 1 nút test2 zt='1' ModuleId=2, guard seed THROW nếu
 * khác) — đổi seed phải đổi hằng số này cùng lúc.
 */
export const FAKE_ROOT_MODULE_ID = '2';
export const FAKE_ROOT_BUTTON_ID =
  'c4f91a9b-a583-41fc-85f0-49334a41e40a';
/** Mã nút test2 (panel r153 "test2 (test2)") — ghim khi fake sửa form. */
export const FAKE_ROOT_BUTTON_CODE = 'test2';
export const FAKE_ROOT_READ_ACTIONS = [
  'ModuleButton_GetGridJson',
  'ModuleButton_GetFormJson',
  'Organize_GetAuthOrganizeList',
] as const;

export interface FakeRootReadScopeDecision {
  /** true khi operator là seeded-fake + env demo + action đọc panel. */
  scoped: boolean;
  /** scoped=false luôn true (không đổi user thật); scoped=true chỉ đúng phạm vi. */
  allowed: boolean;
}

export function fakeRootReadScopeDecision(input: {
  action: string;
  operator: FakeRootOperatorLike | null | undefined;
  env: Record<string, string | undefined>;
  payload?: unknown;
}): FakeRootReadScopeDecision {
  const { action, operator, env, payload } = input;
  if (
    !(FAKE_ROOT_READ_ACTIONS as readonly string[]).includes(action) ||
    !isSeededFakeRootOperator(operator, env)
  ) {
    return { scoped: false, allowed: true };
  }
  const p = isRecord(payload) ? payload : {};
  let allowed = false;
  if (action === 'ModuleButton_GetGridJson') {
    allowed = p.moduleId === FAKE_ROOT_MODULE_ID;
  } else if (action === 'ModuleButton_GetFormJson') {
    allowed = p.keyValue === FAKE_ROOT_BUTTON_ID;
  } else {
    allowed =
      p.authType === 'modulebutton' && p.keyValue === FAKE_ROOT_BUTTON_ID;
  }
  return { scoped: true, allowed };
}

/**
 * dot-2850 (review153 A111/A113 panel lưu đảo ngược): phạm vi
 * GHI tối thiểu của seeded-fake, gương phạm vi đọc dot-2837.
 * Audit đường lưu panel tại base 65810994a: đọc fake đã khóa
 * đúng nút test2 nhưng ghi fake chỉ xét action — gọi thẳng
 * BFF Update/AuthAll/CancelAll với keyValue của bất kỳ nút
 * thật nào cũng qua gate root, xóa/thay ủy quyền cơ sở của
 * nút thật, vượt phạm vi ZZFAKE đảo ngược được phép khi
 * live-check (toggle/AuthAll/CancelAll trên test2 rồi khôi
 * phục). Nay fake chỉ ghi đúng keyValue test2 nguyên văn
 * (alias id/đệm trắng/hoa-thường lệch đều ngoài phạm vi
 * fail-closed như đọc; UI panel gửi đúng Id lưới). Root thật
 * không qua scope này, env tắt/user thật không đổi.
 */
export function fakeRootWriteScopeDecision(input: {
  action: string;
  operator: FakeRootOperatorLike | null | undefined;
  env: Record<string, string | undefined>;
  payload?: unknown;
}): FakeRootReadScopeDecision {
  const { action, operator, env, payload } = input;
  const scopedAction =
    (FAKE_ROOT_AUTH_ACTIONS as readonly string[]).includes(action) ||
    (FAKE_ROOT_FORM_ACTIONS as readonly string[]).includes(action) ||
    action === 'ModuleButton_DeleteForm';
  if (!scopedAction || !isSeededFakeRootOperator(operator, env)) {
    return { scoped: false, allowed: true };
  }
  // dot-2858 (A403): DeleteForm ngoài grant fake — scoped để
  // BFF trả 403 phạm vi + audit, không xóa test2/nút nào.
  if (action === 'ModuleButton_DeleteForm') {
    return { scoped: true, allowed: false };
  }
  if (action === 'ModuleButton_SubmitForm') {
    return { scoped: true, allowed: validFakeFormPayload(payload) };
  }
  const p = isRecord(payload) ? payload : {};
  return { scoped: true, allowed: p.keyValue === FAKE_ROOT_BUTTON_ID };
}

/**
 * dot-2858 (review154 A403 Form): payload sửa form của fake
 * phải ghim danh tính nút test2 — keyValue đúng Id nguyên văn
 * (không alias id, không tạo mới thiếu keyValue), entity đúng
 * trường Form.cshtml gốc (khóa lạ/alias hoa-thường fail-closed
 * như phạm vi đọc/ghi ủy quyền), ModuleId='2' + Code='test2'
 * + zt bật (không chuyển menu, đổi mã hay tắt nút grant —
 * live-check chỉ đổi Tên/Kết nối/Thứ tự/Mô tả rồi khôi phục).
 * Name bắt buộc không rỗng như form gốc; UrlAddress/
 * Description nếu có phải chuỗi; px nếu có số nguyên >= 0.
 */
const FAKE_FORM_ENTITY_KEYS = new Set([
  'ModuleId',
  'Name',
  'Code',
  'UrlAddress',
  'Description',
  'px',
  'zt',
]);

function validFakeFormPayload(payload: unknown): boolean {
  if (!isRecord(payload)) return false;
  if (
    !Object.keys(payload).every(
      (k) => k === 'action' || k === 'keyValue' || k === 'entity',
    )
  ) {
    return false;
  }
  if (
    payload.action !== undefined &&
    payload.action !== 'ModuleButton_SubmitForm'
  ) {
    return false;
  }
  if (payload.keyValue !== FAKE_ROOT_BUTTON_ID) return false;
  const entity = payload.entity;
  if (!isRecord(entity)) return false;
  if (!Object.keys(entity).every((k) => FAKE_FORM_ENTITY_KEYS.has(k))) {
    return false;
  }
  if (entity.ModuleId !== FAKE_ROOT_MODULE_ID) return false;
  if (entity.Code !== FAKE_ROOT_BUTTON_CODE) return false;
  if (
    entity.zt !== 'true' &&
    entity.zt !== '1' &&
    entity.zt !== 'on' &&
    entity.zt !== true
  ) {
    return false;
  }
  if (typeof entity.Name !== 'string' || entity.Name.trim() === '') {
    return false;
  }
  for (const k of ['UrlAddress', 'Description'] as const) {
    if (entity[k] !== undefined && typeof entity[k] !== 'string') {
      return false;
    }
  }
  if (
    entity.px !== undefined &&
    entity.px !== null &&
    (typeof entity.px !== 'number' ||
      !Number.isInteger(entity.px) ||
      entity.px < 0)
  ) {
    return false;
  }
  return true;
}

export type FakeRootPanelState = 'none' | 'marker_env_off' | 'demo_enabled';

export function fakeRootPanelState(
  operator: FakeRootOperatorLike | null | undefined,
  env: Record<string, string | undefined>,
): FakeRootPanelState {
  if (!hasFakeRootSeedMarker(operator)) return 'none';
  return fakeIsRootEnvEnabled(env) ? 'demo_enabled' : 'marker_env_off';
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
  code:
    | 'REAL_ROOT'
    | 'FAKE_ROOT_DEMO'
    | 'FORBIDDEN_ROOT_ONLY'
    | 'FORBIDDEN_FAKE_ROOT_SCOPE'
    | 'INVALID_PAYLOAD';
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
  // dot-2782: gate ghi dùng marker seed chặt (userId cố định),
  // không dùng isFakeRootOperator lỏng của panel r141.
  const fake = !isRealRoot && isSeededFakeRootOperator(operator, env);
  if (!ROOT_ONLY_ACTIONS.has(action)) {
    return { allowed: false, status: 403, code: 'FORBIDDEN_ROOT_ONLY', fake };
  }
  const inFakeScope =
    (FAKE_ROOT_AUTH_ACTIONS as readonly string[]).includes(action) ||
    (FAKE_ROOT_FORM_ACTIONS as readonly string[]).includes(action);
  // dot-2858: fake xóa nút = ngoài grant tường minh 403 phạm vi.
  if (fake && action === 'ModuleButton_DeleteForm') {
    return {
      allowed: false,
      status: 403,
      code: 'FORBIDDEN_FAKE_ROOT_SCOPE',
      fake,
    };
  }
  if (!isRealRoot && !(fake && inFakeScope)) {
    return { allowed: false, status: 403, code: 'FORBIDDEN_ROOT_ONLY', fake };
  }
  // dot-2850: fake chỉ ghi đúng nút test2 (fakeRootWriteScope-
  // Decision) — nút khác/thiếu payload 403 phạm vi trước cả
  // kiểm payload, không xóa/thay ủy quyền nút thật.
  if (
    fake &&
    inFakeScope &&
    !fakeRootWriteScopeDecision({ action, operator, env, payload }).allowed
  ) {
    return {
      allowed: false,
      status: 403,
      code: 'FORBIDDEN_FAKE_ROOT_SCOPE',
      fake,
    };
  }
  if (
    (FAKE_ROOT_AUTH_ACTIONS as readonly string[]).includes(action) &&
    payload !== undefined &&
    !validAuthPayload(action, payload)
  ) {
    return { allowed: false, status: 400, code: 'INVALID_PAYLOAD', fake };
  }
  return {
    allowed: true,
    status: 200,
    code: isRealRoot ? 'REAL_ROOT' : 'FAKE_ROOT_DEMO',
    fake,
  };
}
