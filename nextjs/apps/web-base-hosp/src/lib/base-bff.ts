import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import {
  canonicalAdminOnlyWriteAction,
  isAdminOnlyWriteAction,
  isRootOnlyWriteAction,
  isUserCreateSubmit,
  resolveAdminAuthority,
  resolveRootAuthority,
  resolveUserRootFlag,
} from './authority';
import { validateRevisePasswordPayload } from './admin-password-reset';
import {
  MUST_CHANGE_PASSWORD_ERROR,
  MUST_CHANGE_PASSWORD_KIND,
  ackMustChangeEnforced,
  clearMustChangeSession,
  operatorMustChangePassword,
} from './must-change-password';
import { auditAuthzEvent } from './authz-audit';
import {
  FAKE_ROOT_AUTH_ACTIONS,
  FAKE_ROOT_FORM_ACTIONS,
  fakeRootReadScopeDecision,
  fakeRootWriteScopeDecision,
  hasFakeRootSeedMarker,
  isSeededFakeRootOperator,
} from './module-button-isroot-fake';
import { resolveWebClientIp } from './client-ip';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS, sanitizeBasePayload } from './base-actions';
import {
  baseBffErrorStatus,
  callBase,
  identityFromOperator,
  type BaseCallContext,
} from './base-api';
import { normalizePageParams } from './pagination';
import {
  validateModuleButtonSubmit,
  validateModuleSubmit,
} from './module-submit';
import {
  validateDepartmentSubmit,
  validateDepartmentWardRead,
  validateDepartmentWardSubmit,
} from './department-submit';
import { validateChargeCategoryRead } from './charge-category-read';
import { validateDutySubmit } from './duty-submit';
import { validateItemsTypeSubmit } from './items-type-submit';
import {
  validateItemsDataRead,
  validateItemsDataSubmit,
} from './items-data-submit';
import { validateProductCrkfsSubmit } from './product-crkfs-submit';
import { validateProductTypeSubmit } from './product-type-submit';
import { validateProductUnitSubmit } from './product-unit-submit';
import {
  validateOpenMedicineRead,
  validateOpenMedicineSubmit,
} from './open-medicine';
import { validateOrganizeSubmit } from './organize-submit';
import { validateOrganizeAuthRead } from './organize-auth-read';
import { organizeIdMissingResponse, sessionOrganizeId } from './org-scope';
import { validatePersonalPasswordValue } from './personal-password';
import {
  validatePharmacyDepartmentRead,
  validatePharmacyDepartmentSubmit,
} from './pharmacy-department';
import {
  validatePharmacyWindowRead,
  validatePharmacyWindowSubmit,
} from './pharmacy-window';
import {
  validateMedicineSupplierRead,
  validateMedicineSupplierSubmit,
} from './medicine-supplier-submit';
import {
  validateRehabChargeClassificationList,
  validateRehabChargeClassificationRead,
  validateRehabChargeClassificationSubmit,
} from './rehab-charge-classification';
import {
  validateRegistorRead,
  validateRegistorSubmit,
} from './registor-submit';
import {
  validateRehabChargeItemList,
  validateRehabChargeItemRead,
  validateRehabChargeItemSubmit,
} from './rehab-charge-item';
import {
  validateRehabChargeItemComparisonDelete,
  validateRehabChargeItemComparisonList,
  validateRehabChargeItemComparisonLookup,
  validateRehabChargeItemComparisonRead,
  validateRehabChargeItemComparisonSubmit,
} from './rehab-charge-item-comparison';
import {
  validateProjectDeleteMl,
  validateProjectMlSubmit,
  validateProjectMxSubmit,
  validateProjectRead,
} from './project-submit';
import {
  validateSysDiagnosisSubmit,
  validateSysSurgerySubmit,
} from './sys-diagnosis-submit';
import { validateSysDiagnosisRead } from './sys-diagnosis-read';
import { validateSysSurgeryRead } from './sys-surgery-read';
import { validateRoleSubmit, validateRoleUserSubmit } from './role-submit';
import { validateRoleAuthorizeTreeRead } from './role-permission';
import { clearStaffExportCookie, validateStaffExport } from './staff-export';
import {
  validateStaffCheckRead,
  validateStaffPictureUpload,
  validateStaffRelationSubmit,
  validateStaffSubmit,
} from './staff-submit';
import { getSession, SESSION_COOKIE } from './session';
import {
  validateUserRelationSubmit,
  validateUserSubmit,
} from './user-submit';
import { validateUserSelectorRead } from './user-selector';
import { applySessionCookie, getOrAdoptSession } from './session-adopt';
import {
  productionIdentitySecretError,
  stripClientIdentitySignature,
} from './session-identity-guard';
import { validateSysMedicineClassificationSubmit } from './sys-medicine-classification';
import { validateSysMedicineClassificationRead } from './sys-medicine-classification-read';
import { validateSysMedicineStorageIOModeSubmit } from './sys-medicine-storage-io-mode';
import { validateSysMedicineStorageIOModeRead } from './sys-medicine-storage-io-mode-read';
import {
  validateSysMedicineFormulationRead,
  validateSysMedicineFormulationSubmit,
} from './sys-medicine-formulation';
import {
  validateSysMedicineUnitRead,
  validateSysMedicineUnitSubmit,
} from './sys-medicine-unit';
import {
  validateSysMedicineUsageGrid,
  validateSysMedicineUsageRead,
  validateSysMedicineUsageSubmit,
} from './sys-medicine-usage';
import {
  validateDosageTreeRead,
  validateDosageUsageSubmit,
} from './dosage-tree';
import { validateSysTCMSyndromeRead } from './sys-tcm-syndrome-read';
import { validateSysTCMSyndromeSubmit } from './sys-tcm-syndrome-submit';
import { validateSysWardRoomSubmit } from './sys-ward-room-submit';
import { validateSysWardBedRead } from './sys-ward-bed-read';
import { validateSysWardBedSubmit } from './sys-ward-bed-submit';
import { validateWardSubmit } from './ward-submit';
import { validateSysGlobalConfigSubmit } from './sys-global-config-submit';
import { validateSysChargeClassificationRead } from './sys-charge-classification-read';
import { validateSysChargeClassificationSubmit } from './sys-charge-classification-submit';
import {
  validateSysAgriInsuranceChargeCategorySubmit,
  validateSysMedicalRecordChargeCategorySubmit,
} from './sys-dl-category-submit';
import { validateSysChargeCategoryTypeRelationSubmit } from './sys-charge-category-type-relation-submit';
import { validateApplicationSubmit } from './application-submit';
import {
  validateAntibioticTypeDelete,
  validateAntibioticTypeRead,
  validateAntibioticTypeSubmit,
} from './antibiotic-type-submit';
import {
  validateSysChargeItemSaveYbbl,
  validateSysChargeItemUpdateZt,
  validateSysChargeItemYbbxblRead,
} from './sys-charge-item';
import {
  validateSysMedicineAuthorityRelationRead,
  validateSysMedicineAuthorityRelationSubmit,
  validateSysMedicineAuthorityRelationUpdateAuthority,
  validateSysMedicineAuthoritySubmit,
} from './sys-medicine-authority-submit';
import { validateGzybBaseInfoRead } from './gzyb-base-info';
import { validateCombinationRead } from './combination-read';
import { combinationVendorMissingEmpty } from './combination-vendor-missing';
import { validateSysMedicineElectronicPrescriptionRead } from './sys-medicine-electronic-prescription';
import {
  validateSysNationSubmit,
  validateSysNationalitySubmit,
} from './sys-nation-nationality';
import {
  validateChargeCategorySubmit,
  validateCommonLibrarySync,
  validateSysChargeItemRead,
  validateSysChargeItemSubmit,
  validateSysMedicalOrderFrequencyRead,
  validateSysMedicalOrderFrequencySubmit,
  validateSysMedicineEmpowermentSubmit,
  validateSysMedicineKssSubmit,
  validateSysMedicineRead,
  validateSysMedicineSubmit,
} from './common-library-submit';
import { validateReportManagementWrite } from './report-management-submit';
import { validateConsultWrite } from './consult-submit';
import { validateAuthOrganizeWrite } from './auth-organize-submit';
import { validateDeleteFormWrite } from './delete-form-submit';
import { validateDeptUserWrite } from './department-user-submit';
import { validateSysChargeItemAuditWrite } from './sys-charge-item-audit-submit';
import { validateSysGlobalConfigAuditWrite } from './sys-global-config-audit-submit';
import { validateWardAuditWrite } from './ward-audit-submit';
import { validatePharmacyWindowAuditWrite } from './pharmacy-window-audit-submit';
import { validateDutyAuditWrite } from './duty-audit-submit';
import { validateProductUnitAuditWrite } from './product-unit-audit-submit';
import { validateProductTypeAuditWrite } from './product-type-audit-submit';
import { validateProductCrkfsAuditWrite } from './product-crkfs-audit-submit';
import { validateCatalogSubmitStrict } from './catalog-submit-strict';
import { validateCoreSubmitStrict } from './core-submit-strict';
import { validateRelationDeleteExportStrict } from './relation-delete-export-strict';
import { validateRelationProjectStrict } from './relation-project-strict';
import { validatePharmacyWriteStrict } from './pharmacy-write-strict';

/**
 * Khung BFF Base dot-147: GET /api/base?action=<đọc>&... , POST /api/base
 * {action:<ghi>,...}. Session 401, action ngoài allowlist 403, upstream 502,
 * trả {ok:true,data,count}. Identity + OrganizeId từ operator session —
 * client không khai được (sanitize bỏ trường cấm, envelope ghi đè).
 * dot-2405 (D3/X-08): session thiếu OrganizeId -> 403 NO_ORGANIZE
 * fail-closed, bỏ fallback org demo cứng (xem lib/org-scope.ts).
 * dot-2405 (D2/X-07): 5 action ghi ModuleButton chỉ root như view gốc
 * (xem lib/authority.ts), user thường gọi thẳng BFF bị 403.
 * dot-2416: guard qua getOrAdoptSession — session BFF hết hạn nhưng
 * cookie SSO còn sống thì adopt lại từ Redis + Set-Cookie session mới
 * trên response, SSO chết/thiếu vẫn 401 (xem lib/session-adopt.ts).
 */

export function baseContextFromOperator(
  operator: Parameters<typeof identityFromOperator>[0],
): BaseCallContext | null {
  const organizeId = sessionOrganizeId(operator);
  if (!organizeId) return null;
  const identity = identityFromOperator(operator);
  // dot-2792 (X-09): identity rỗng/toàn khoảng trắng/control thì
  // fail-closed như thiếu OrganizeId — trước đây vẫn gửi envelope
  // kèm svc token, backend SeedOperatorContext/UserCode fallback
  // danh tính dịch vụ svc-nextjs vào audit/CreatorCode thay người
  // thật. Session hợp lệ luôn có userCode (CheckPwd/SSO validate).
  if (!identity.userCode.trim()) return null;
  return {
    identity,
    organizeId,
  };
}

export function baseContextFromSession(req: NextRequest): BaseCallContext | null {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) return null;
  return baseContextFromOperator(operator);
}

export function baseResultCount(data: unknown): number {
  if (Array.isArray(data)) return data.length;
  if (data && typeof data === 'object') {
    const rows = (data as Record<string, unknown>).rows;
    if (Array.isArray(rows)) return rows.length;
    return 1;
  }
  return data == null ? 0 : 1;
}

/** dot-1470: lưới thư viện chung gốc đọc organizeId="*" (tab Thuốc/Vật tư
 * cơ bản, CommonLibrary/Index.cshtml gridList1/3) nên BFF tự truyền
 * orgScope="*" cho riêng CommonLibrary_GetGridJson — client không khai
 * được (sanitize bỏ orgscope). CommonLibrary_Sync KHÔNG nhận orgScope:
 * đích đồng bộ là tổ chức session như backend Org(r).
 * dot-1477: 3 tab còn lại (gridList2/4/5) dùng chung action lưới với
 * trang danh mục thường (ChargeCategory_GetTreeGridJson,
 * SysChargeItem_GetGridJson, SysMedicalOrderFrequency_GetGridJson) nên
 * không cấp orgScope theo action một cách vô điều kiện — trang thư
 * viện khai marker libraryScope='common' (fixedParams) thì BFF mới cấp
 * orgScope="*" và luôn bỏ marker khỏi payload gửi backend; trang danh
 * mục thường không khai marker vẫn đọc tổ chức session. Marker chỉ mở
 * quyền ĐỌC thư viện chung "*" như gốc organizeId="*", không đổi đích
 * ghi: Sync/ghi khác không nằm trong danh sách này. */
export const COMMON_LIBRARY_GRID_ACTIONS = new Set([
  'ChargeCategory_GetTreeGridJson',
  'SysChargeItem_GetGridJson',
  'SysMedicalOrderFrequency_GetGridJson',
]);

export const COMMON_LIBRARY_FORM_ACTIONS = new Set([
  'CommonLibrary_GetFormJson',
  'ChargeCategory_GetFormJson',
  'SysChargeItem_GetFormJson',
  'SysMedicalOrderFrequency_GetFormJson',
  'SysMedicine_SubmitForm',
  'ChargeCategory_SubmitForm',
  'SysChargeItem_SubmitForm',
  'SysMedicalOrderFrequency_SubmitForm',
]);

/** dot-1627: options FK của form thư viện chung gốc nạp organizeId="*"
 * (ChargeItemForm sfdlCode/badlCode, SysCommonMedicineAdd dlCode,
 * SysCommonChargeCategoryForm ParentId): marker libraryScope='common'
 * cấp orgScope="*" cho đúng 2 action options này (backend ScopeOrg);
 * trang thường không marker vẫn đọc tổ chức session. Chỉ mở quyền
 * ĐỌC catalog "*" như grid/form, không đổi đích ghi/Sync. */
export const COMMON_LIBRARY_OPTIONS_ACTIONS = new Set([
  'ChargeCategory_GetTreeSelectJson',
  'SysMedicalRecordChargeCategory_GetListSelectJson',
]);

/**
 * dot-2412 (residual verify389 staff select thiếu): lưới nhân viên
 * gốc Staff/Index có DDL cơ sở (_OrganizeIdDDLToolbarSearchView ->
 * Organize/GetChildTreeSelectJson, cây con của org quyền; admin =
 * Top_OrganizeId theo GetAuthOrganizeId) và GetGridJson lọc theo
 * OrganizeId đã chọn, trong khi HOSP.API Staff_GetGridJson lấy
 * Org(r) từ envelope nên Next khóa cứng ở org phiên (top) — chỉ
 * thấy nhân viên thuộc org top. Marker scopeOrganizeId chỉ mở
 * quyền ĐỌC lưới nhân viên của org thuộc cây con của org phiên
 * (validate bằng chính Organize_GetChildTreeSelectJson upstream
 * như nguồn DDL gốc, chặt hơn gốc vốn tin param OrganizeId);
 * marker luôn bị bỏ khỏi payload, action khác kèm marker vẫn org
 * phiên, ghi quan hệ nhân viên không đổi phạm vi.
 * dot-2521 (review74 A211): Staff_GetFormPicture orgId gốc =
 * data.OrganizeId của nhân viên (có thể cơ sở con) nên cùng cơ
 * chế đọc scope này; validator validateStaffCheckRead chỉ giữ
 * marker khi khớp orgId, dispatch kiểm cây con rồi đổi
 * envelope cho API lọc đúng OrganizeId chữ ký. Upload A208
 * mở dot-2794 qua ORG_SCOPE_WRITE_ACTIONS phía dưới.
 */
export const ORG_SCOPE_READ_ACTIONS = new Set([
  'Staff_GetGridJson',
  'Staff_GetFormPicture',
]);

/**
 * dot-2794 (review143 A211/A208): ghi ảnh chữ ký của nhân viên
 * cơ sở con dùng cùng cơ chế scope như đọc GetFormPicture —
 * marker scopeOrganizeId khớp orgId, dispatch kiểm org đích
 * thuộc cây con của org phiên rồi mới đổi envelope; backend
 * ép thêm nhân viên thuộc đúng cơ sở envelope. Chỉ action
 * này, ghi khác kèm marker vẫn org phiên như cũ.
 */
export const ORG_SCOPE_WRITE_ACTIONS = new Set(['Staff_FileUpLoad']);

/** Id các node cây con hợp lệ; payload lệch dạng -> null (fail-closed). */
export function childOrgIdsFromRows(data: unknown): Set<string> | null {
  if (!Array.isArray(data)) return null;
  const ids = new Set<string>();
  for (const row of data) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
    const id = (row as Record<string, unknown>).id;
    if (typeof id !== 'string' || !id.trim()) return null;
    ids.add(id.trim());
  }
  return ids;
}

export function withBaseOrgScope(
  action: string,
  payload: Record<string, unknown>,
): Record<string, unknown> {
  const { libraryScope, ...rest } = payload;
  if (action === 'CommonLibrary_GetGridJson') return { ...rest, orgScope: '*' };
  if (
    libraryScope === 'common' &&
    (COMMON_LIBRARY_GRID_ACTIONS.has(action) ||
      COMMON_LIBRARY_FORM_ACTIONS.has(action) ||
      COMMON_LIBRARY_OPTIONS_ACTIONS.has(action))
  ) {
    return { ...rest, orgScope: '*' };
  }
  return rest;
}

/**
 * dot-2771 (review140 X-07 chốt): tên chuẩn khi action thuộc
 * tập nhạy cảm phải audit (20 admin-only + A346) kể cả biến
 * thể hoa-thường/đệm trắng; ngoài tập -> null. Dùng cho audit
 * probe chưa login/thiếu cơ sở và guard method/case.
 */
function canonicalSensitiveAction(action: string): string | null {
  return (
    canonicalAdminOnlyWriteAction(action) ??
    (action.trim().toLowerCase() === 'user_submitrevisepassword'
      ? 'User_SubmitRevisePassword'
      : null)
  );
}

interface SensitiveAuditSink {
  base?: {
    action: string;
    actorUserId: string;
    actorAccount: string;
    organizeId: string;
    ip: string;
    // dot-2782: ghi bằng tài khoản seed fake ZZFAKE_ROOT (env
    // demo) — outcome 200 là allowed_fake_root_demo, phân biệt
    // root thật trong audit.
    fakeRootDemo?: boolean;
  };
}

/**
 * dot-2771: audit 20 action admin-only ghi MỘT dòng theo kết
 * quả cuối (allowed_success/validation_400/upstream_502) thay
 * 'allowed' trước validator của dot-2764 — gate qua nhưng
 * payload invalid/upstream lỗi không còn audit như đã ghi
 * thành công. Nhánh denied/authority-unavailable audit ngay
 * trong dispatchInner và không đặt sink nên không trùng dòng.
 */
async function dispatch(
  req: NextRequest,
  allowlist: Record<string, 'paged' | 'rows' | 'row' | 'ack' | 'any'>,
  action: string,
  rawInput: Record<string, unknown>,
): Promise<NextResponse> {
  const auditSink: SensitiveAuditSink = {};
  const res = await dispatchInner(req, allowlist, action, rawInput, auditSink);
  if (auditSink.base) {
    const { fakeRootDemo, ...auditBase } = auditSink.base;
    auditAuthzEvent({
      ...auditBase,
      outcome:
        res.status === 200
          ? fakeRootDemo
            ? 'allowed_fake_root_demo'
            : 'allowed_success'
          : res.status === 400
            ? 'validation_400'
            : res.status === 404
              ? 'not_found_404'
              : res.status >= 500
                ? 'upstream_502'
                : 'denied_403',
    });
  }
  return res;
}

async function dispatchInner(
  req: NextRequest,
  allowlist: Record<string, 'paged' | 'rows' | 'row' | 'ack' | 'any'>,
  action: string,
  rawInput: Record<string, unknown>,
  auditSink: SensitiveAuditSink,
): Promise<NextResponse> {
  // dot-2416: BFF hết hạn + SSO còn sống -> adopt lại (Set-Cookie mới
  // gắn qua applySessionCookie ở mọi response sau guard); SSO
  // chết/thiếu -> 401 trần như cũ.
  const resolution = await getOrAdoptSession(req);
  if (!resolution) {
    // dot-2771: probe không phiên vào action nhạy cảm vẫn để
    // vết audit (IP + tên chuẩn), decisions mục 3 audit mọi
    // lần gọi kể cả bị chặn.
    const sensitive = canonicalSensitiveAction(action);
    if (sensitive) {
      auditAuthzEvent({
        action: sensitive,
        outcome: 'denied_401',
        actorUserId: '',
        actorAccount: '',
        organizeId: '',
        ip: resolveWebClientIp(req.headers),
      });
    }
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const operator = resolution.operator;
  const ctx = baseContextFromOperator(operator);
  if (!ctx) {
    const sensitive = canonicalSensitiveAction(action);
    if (sensitive) {
      auditAuthzEvent({
        action: sensitive,
        outcome: 'denied_no_organize_403',
        actorUserId: operator.userId ?? '',
        actorAccount: operator.userCode ?? '',
        organizeId: '',
        ip: resolveWebClientIp(req.headers),
      });
    }
    // dot-2405 D3: đã login nhưng thiếu cơ sở -> 403, không org demo.
    return applySessionCookie(req, resolution, organizeIdMissingResponse());
  }
  // dot-2807 (review145 X-04/X-09): production thiếu
  // BFF_SESSION_SECRET hợp lệ thì chặn 502 IDENTITY_CONFIG
  // trước mọi upstream/validator — trước đây envelope đi
  // unsigned lặng lẽ (dot-2801 chỉ ngừng ký). Launcher chặn
  // thêm từ khởi động; lớp này đỡ trường hợp env bị gỡ/đổi
  // sau khi đã chạy. Audit action nhạy cảm như probe bị chặn.
  const identitySecretError = productionIdentitySecretError();
  if (identitySecretError) {
    const sensitive = canonicalSensitiveAction(action);
    if (sensitive) {
      auditAuthzEvent({
        action: sensitive,
        // outcome union hiện có (authz-audit ngoài allowed slice).
        outcome: 'upstream_502',
        actorUserId: operator.userId ?? '',
        actorAccount: operator.userCode ?? '',
        organizeId: ctx.organizeId,
        ip: resolveWebClientIp(req.headers),
      });
    }
    return applySessionCookie(
      req,
      resolution,
      NextResponse.json(
        { ok: false, kind: 'IDENTITY_CONFIG', error: identitySecretError },
        { status: 502 },
      ),
    );
  }
  // dot-2865 (review155 X-26, decisions mục 2): phiên hạn chế
  // must-change — tài khoản đang dùng mật khẩu tạm admin đặt lại
  // (cờ DB Sys_UserLogOn.MustChangePassword đi theo operator) chỉ
  // được tự đổi mật khẩu cá nhân qua dispatch này (đăng xuất/session
  // ở auth route riêng); mọi action đọc/ghi khác, kể cả A346 reset
  // người khác của chính admin đang bị cờ, chặn 403 trước
  // validator/upstream. Action nhạy cảm bị chặn vẫn audit denied.
  if (
    operatorMustChangePassword(operator) &&
    action !== 'User_SubmitPersonalPassword'
  ) {
    const sensitive = canonicalSensitiveAction(action);
    if (sensitive) {
      auditAuthzEvent({
        action: sensitive,
        outcome: 'denied_403',
        actorUserId: operator.userId ?? '',
        actorAccount: operator.userCode ?? '',
        organizeId: ctx.organizeId,
        ip: resolveWebClientIp(req.headers),
      });
    }
    return applySessionCookie(
      req,
      resolution,
      NextResponse.json(
        {
          ok: false,
          kind: MUST_CHANGE_PASSWORD_KIND,
          mustChangePassword: true,
          error: MUST_CHANGE_PASSWORD_ERROR,
        },
        { status: 403 },
      ),
    );
  }
  // dot-2764 (review139 A346, decisions-vn-group34 mục 2): đặt
  // lại mật khẩu người khác mở cho admin bộ ba qua BFF (trước
  // đây BLOCKED cứng dot-2491/2599 vì chưa có quyết định tiêu
  // chí). Không vào allowlist generic: xử lý riêng tại đây —
  // chỉ POST đúng hoa-thường, gate admin, payload đúng
  // {keyValue,userPassword} đủ phức tạp, admin thường không
  // reset tài khoản IsRoot (enrich đích fail-closed), audit mọi
  // lần gọi kể cả 403/400/502, không echo/log mật khẩu. Backend
  // không kiểm admin của caller nên gate BFF là biên duy nhất
  // (residual production: kiểm phía API + buộc đổi mật khẩu lần
  // đăng nhập kế khi có cơ chế must-change).
  if (action.trim().toLowerCase() === 'user_submitrevisepassword') {
    const auditBase = {
      action: 'User_SubmitRevisePassword',
      actorUserId: operator.userId ?? '',
      actorAccount: operator.userCode ?? '',
      organizeId: ctx.organizeId,
      ip: resolveWebClientIp(req.headers),
      targetUserId: (() => {
        for (const [k, v] of Object.entries(rawInput)) {
          if (k.toLowerCase() === 'keyvalue' && typeof v === 'string') {
            return v.trim();
          }
        }
        return '';
      })(),
    };
    const reply = (status: number, body: Record<string, unknown>) =>
      applySessionCookie(req, resolution, NextResponse.json(body, { status }));
    if (allowlist !== BASE_WRITE_ACTIONS || action !== 'User_SubmitRevisePassword') {
      auditAuthzEvent({ ...auditBase, outcome: 'denied_method_or_case_403' });
      return reply(403, {
        ok: false,
        kind: 'FORBIDDEN_ADMIN_ONLY',
        error: 'Đặt lại mật khẩu người khác chỉ dành cho quản trị viên qua POST.',
      });
    }
    let isAdmin: boolean;
    try {
      isAdmin = await resolveAdminAuthority(operator);
    } catch (e) {
      auditAuthzEvent({ ...auditBase, outcome: 'authority_unavailable_502' });
      return reply(502, {
        ok: false,
        kind: 'AUTHORITY_UNAVAILABLE',
        error: friendlyErrorMessage(e, 'Không xác minh được quyền quản trị'),
      });
    }
    if (!isAdmin) {
      auditAuthzEvent({ ...auditBase, outcome: 'denied_403' });
      return reply(403, {
        ok: false,
        kind: 'FORBIDDEN_ADMIN_ONLY',
        error: 'Đặt lại mật khẩu người khác chỉ dành cho quản trị viên.',
      });
    }
    const parsed = validateRevisePasswordPayload(rawInput);
    if (!parsed.ok) {
      auditAuthzEvent({ ...auditBase, outcome: 'validation_400' });
      return reply(400, { ok: false, error: parsed.error });
    }
    auditBase.targetUserId = parsed.keyValue;
    try {
      const callerIsRoot = await resolveRootAuthority(operator);
      if (!callerIsRoot) {
        const targetIsRoot = await resolveUserRootFlag(operator, parsed.keyValue);
        if (targetIsRoot === null) {
          auditAuthzEvent({ ...auditBase, outcome: 'authority_unavailable_502' });
          return reply(502, {
            ok: false,
            kind: 'AUTHORITY_UNAVAILABLE',
            error: 'Không xác minh được quyền của tài khoản đích',
          });
        }
        if (targetIsRoot) {
          auditAuthzEvent({ ...auditBase, outcome: 'denied_root_target_403' });
          return reply(403, {
            ok: false,
            kind: 'FORBIDDEN_ROOT_TARGET',
            error: 'Quản trị viên thường không đặt lại mật khẩu của tài khoản quản trị gốc (IsRoot).',
          });
        }
      }
    } catch (e) {
      auditAuthzEvent({ ...auditBase, outcome: 'authority_unavailable_502' });
      return reply(502, {
        ok: false,
        kind: 'AUTHORITY_UNAVAILABLE',
        error: friendlyErrorMessage(e, 'Không xác minh được quyền quản trị'),
      });
    }
    try {
      const data = await callBase(
        'User_SubmitRevisePassword',
        { keyValue: parsed.keyValue, userPassword: parsed.userPassword },
        ctx,
        'ack',
      );
      auditAuthzEvent({ ...auditBase, outcome: 'allowed_success' });
      // dot-2865 (X-26 must-change): domain đặt cờ
      // MustChangePassword=1 cùng UPDATE mật khẩu tạm; ack backend
      // cho biết cờ đã ép thật (đã chạy DDL) hay chưa — thiếu ack
      // (backend cũ/chưa DDL) giữ false trung thực như dot-2854,
      // UI dặn đổi ngay thay vì trình bày hệ thống đã ép.
      return reply(200, {
        ok: true,
        data,
        count: baseResultCount(data),
        mustChangePassword: true,
        mustChangeEnforced: ackMustChangeEnforced(data),
      });
    } catch (e) {
      auditAuthzEvent({ ...auditBase, outcome: 'upstream_502' });
      return reply(502, {
        ok: false,
        error: friendlyErrorMessage(e, 'Không đặt lại được mật khẩu'),
      });
    }
  }
  // dot-2518 (review73 slice3, A289 Relation_SubmitForm): action
  // chết ở gốc — Form gốc lưu UpdateAuthority theo cây, không
  // caller nào gọi SubmitForm ghi entity thô xt_qxkz_rel không
  // kiểm gh/qxId/trùng (dot-2411 giữ chặn, chờ user ký mới mở).
  // Chặn tường minh typed mọi hoa-thường + GET/POST trước
  // allowlist (tiền lệ A351 dot-2491), không tới upstream, không
  // echo giá trị client; POST chạy validator submit fail-closed
  // trước (payload lệch 400, hợp lệ vẫn 403 blocked) làm cổng
  // sẵn sàng nếu sau này được ký mở.
  if (
    action.trim().toLowerCase() ===
    'sysmedicineauthorityrelation_submitform'
  ) {
    if (allowlist === BASE_WRITE_ACTIONS) {
      const invalid = validateSysMedicineAuthorityRelationSubmit({
        ...rawInput,
      });
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    return applySessionCookie(
      req,
      resolution,
      NextResponse.json(
        {
          ok: false,
          kind: 'BLOCKED_DEAD_AT_ORIGIN',
          error:
            'Ghi quan hệ ủy quyền thuốc trực tiếp không mở qua API dịch vụ vì trang gốc gán quyền theo cây nhân viên; dùng Gán quyền trên dòng nhân viên.',
        },
        { status: 403 },
      ),
    );
  }
  // dot-2771 (review140 X-07 chốt): GET/biến thể hoa-thường/đệm
  // trắng của 20 action nhạy cảm -> 403 FORBIDDEN_ADMIN_ONLY +
  // audit denied_method_or_case_403 tên chuẩn như mẫu A346,
  // không rơi vào 403 allowlist generic không vết. Chỉ POST
  // đúng tên mới tới gate admin phía dưới.
  const canonicalAdminOnly = canonicalAdminOnlyWriteAction(action);
  if (
    canonicalAdminOnly &&
    (allowlist !== BASE_WRITE_ACTIONS || action !== canonicalAdminOnly)
  ) {
    auditAuthzEvent({
      action: canonicalAdminOnly,
      outcome: 'denied_method_or_case_403',
      actorUserId: operator.userId ?? '',
      actorAccount: operator.userCode ?? '',
      organizeId: ctx.organizeId,
      ip: resolveWebClientIp(req.headers),
    });
    return applySessionCookie(
      req,
      resolution,
      NextResponse.json(
        {
          ok: false,
          kind: 'FORBIDDEN_ADMIN_ONLY',
          error: 'Thao tác quản trị hệ thống này chỉ dành cho quản trị viên qua POST.',
        },
        { status: 403 },
      ),
    );
  }
  // dot-522 (carry C1 dot-516): chỉ own-property mới là action hợp lệ —
  // `allowlist[action]` trần lấy thuộc tính kế thừa (constructor/toString/
  // __proto__/hasOwnProperty/valueOf…) truthy nên lọt qua 403 tới callBase
  // upstream kèm token dịch vụ + identity session.
  const kind = Object.hasOwn(allowlist, action) ? allowlist[action] : undefined;
  if (!kind) {
    // dot-2390 (D1) + dot-2416: response sau guard gắn cookie session
    // (refresh Max-Age theo sliding, throttle 60s, hoặc Set-Cookie id mới
    // khi vừa adopt từ SSO); 401 ở trên trả trần.
    return applySessionCookie(
      req,
      resolution,
      NextResponse.json(
        { ok: false, error: `Thao tác không nằm trong danh sách cho phép: ${action || '(thiếu thao tác)'}` },
        { status: 403 },
      ),
    );
  }
  // dot-2837 (review151 A111/A113): seeded-fake ZZFAKE_ROOT
  // (marker + env demo) chỉ đọc đúng phạm vi panel Organizes
  // (lưới module chứa test2, form test2, cây cơ sở test2) —
  // trước đây fake đọc mọi module/nút và lệch phạm vi hiện
  // 0 nút im lặng (r150 driver lang thang 40 menu). Ngoài
  // phạm vi 403 tường minh + audit denied_403 trước
  // validator/upstream; user thật/env tắt không đổi.
  const fakeReadScope = fakeRootReadScopeDecision({
    action,
    operator,
    env: process.env,
    payload: rawInput,
  });
  // dot-2850 (review153 A111/A113 panel lưu đảo ngược): ghi
  // của seeded-fake cũng chỉ đúng nút test2 như đọc — trước
  // đây fake Update/AuthAll/CancelAll mọi nút thật đều qua
  // gate root, xóa/thay ủy quyền nút thật ngoài phạm vi
  // ZZFAKE. Ngoài phạm vi 403 + audit denied_403 trước
  // validator/upstream; root thật/env tắt không đổi.
  const fakeWriteScope = fakeRootWriteScopeDecision({
    action,
    operator,
    env: process.env,
    payload: rawInput,
  });
  const fakeScopeDenied =
    (fakeReadScope.scoped && !fakeReadScope.allowed) ||
    (fakeWriteScope.scoped && !fakeWriteScope.allowed);
  if (fakeScopeDenied) {
    auditAuthzEvent({
      action,
      outcome: 'denied_403',
      actorUserId: operator.userId ?? '',
      actorAccount: operator.userCode ?? '',
      organizeId: ctx.organizeId,
      ip: resolveWebClientIp(req.headers),
    });
    return applySessionCookie(
      req,
      resolution,
      NextResponse.json(
        {
          ok: false,
          kind: 'FORBIDDEN_FAKE_ROOT_SCOPE',
          error:
            'Tài khoản demo ZZFAKE chỉ đọc lưới nút của menu chứa nút test2, đọc/lưu ủy quyền cơ sở và sửa biểu mẫu của chính nút đó (không tạo/xóa nút).',
        },
        { status: 403 },
      ),
    );
  }
  // dot-2764 (review139 X-07, decisions-vn-group34 mục 3):
  // đúng 20 action nhạy cảm (tổ chức/vai trò/người dùng/menu/
  // ứng dụng/cấu hình/cấp quyền) gate admin bộ ba tại BFF —
  // user thường gọi thẳng bị 403 trước validator/upstream,
  // enrich lỗi 502 fail-closed, audit mọi lần gọi kể cả 403
  // (lib/authz-audit). Admin qua gate vẫn chịu validator từng
  // action phía dưới (invalid payload -> 400, 0 ghi DB).
  if (isAdminOnlyWriteAction(action)) {
    const auditBase = {
      action,
      actorUserId: operator.userId ?? '',
      actorAccount: operator.userCode ?? '',
      organizeId: ctx.organizeId,
      ip: resolveWebClientIp(req.headers),
    };
    let isAdmin: boolean;
    try {
      isAdmin = await resolveAdminAuthority(operator);
    } catch (e) {
      auditAuthzEvent({ ...auditBase, outcome: 'authority_unavailable_502' });
      return applySessionCookie(
        req,
        resolution,
        NextResponse.json(
          {
            ok: false,
            kind: 'AUTHORITY_UNAVAILABLE',
            error: friendlyErrorMessage(e, 'Không xác minh được quyền quản trị'),
          },
          { status: 502 },
        ),
      );
    }
    if (!isAdmin) {
      auditAuthzEvent({ ...auditBase, outcome: 'denied_403' });
      return applySessionCookie(
        req,
        resolution,
        NextResponse.json(
          {
            ok: false,
            kind: 'FORBIDDEN_ADMIN_ONLY',
            error: 'Thao tác quản trị hệ thống này chỉ dành cho quản trị viên.',
          },
          { status: 403 },
        ),
      );
    }
    // dot-2771: không audit 'allowed' tại đây nữa — wrapper
    // dispatch audit 1 dòng theo kết quả cuối qua sink.
    auditSink.base = auditBase;
  }
  // dot-2405 D2: ghi ModuleButton chỉ root (view gốc ẩn nút khi không
  // IsRoot) — chặn gọi thẳng BFF bypass UI; enrich quyền lỗi -> 502
  // fail-closed, không cho ghi qua khi chưa xác minh được.
  // dot-2782 (review142 IsRoot fake wiring): tài khoản seed
  // ZZFAKE_ROOT (IsRoot=1 logic, marker seed cố định) được
  // resolveRootAuthority công nhận CHỈ cho 3 action ủy quyền
  // Organizes khi env demo HIS_DEMO_FAKE_ISROOT='1' (production
  // không đặt env = 403 như non-root; dot-2858 SubmitForm chỉ
  // sửa test2 ghim danh tính, tạo/xóa vẫn root
  // thật). Mọi lần gọi ghi root-only của marker seed đều audit:
  // qua gate -> sink allowed_fake_root_demo theo kết quả cuối,
  // bị chặn (env tắt/ngoài phạm vi) -> denied_403 ngay.
  if (isRootOnlyWriteAction(action)) {
    const fakeSeedMarker = hasFakeRootSeedMarker(operator);
    // dot-2858 (A403): audit allowed_fake_root_demo cả khi fake
    // sửa form test2 trong phạm vi ghim danh tính.
    const fakeRootDemo =
      isSeededFakeRootOperator(operator, process.env) &&
      ((FAKE_ROOT_AUTH_ACTIONS as readonly string[]).includes(action) ||
        (FAKE_ROOT_FORM_ACTIONS as readonly string[]).includes(action));
    const fakeAuditBase = {
      action,
      actorUserId: operator.userId ?? '',
      actorAccount: operator.userCode ?? '',
      organizeId: ctx.organizeId,
      ip: resolveWebClientIp(req.headers),
    };
    let isRoot: boolean;
    try {
      isRoot = await resolveRootAuthority(operator, { action, payload: rawInput });
    } catch (e) {
      if (fakeSeedMarker) {
        auditAuthzEvent({ ...fakeAuditBase, outcome: 'authority_unavailable_502' });
      }
      return applySessionCookie(
        req,
        resolution,
        NextResponse.json(
          {
            ok: false,
            kind: 'AUTHORITY_UNAVAILABLE',
            error: friendlyErrorMessage(e, 'Không xác minh được quyền quản trị gốc'),
          },
          { status: 502 },
        ),
      );
    }
    if (!isRoot) {
      if (fakeSeedMarker) {
        auditAuthzEvent({ ...fakeAuditBase, outcome: 'denied_403' });
      }
      return applySessionCookie(
        req,
        resolution,
        NextResponse.json(
          {
            ok: false,
            kind: 'FORBIDDEN_ROOT_ONLY',
            error: 'Thao tác này chỉ dành cho quản trị gốc (IsRoot) như trang gốc.',
          },
          { status: 403 },
        ),
      );
    }
    if (fakeRootDemo) {
      auditSink.base = { ...fakeAuditBase, fakeRootDemo: true };
    }
  }
  // dot-2553 (review85 X-07): tạo người dùng mới chỉ admin như
  // Views/User/Index.cshtml gốc gỡ #btnAdd khi không
  // root/administrator — user thường gọi thẳng BFF không tạo
  // được tài khoản kèm mật khẩu ban đầu bypass UI/gốc. Sửa có
  // keyValue không gate (nút Sửa gốc vẫn hiện); enrich quyền
  // lỗi -> 502 fail-closed như gate root ModuleButton.
  if (isUserCreateSubmit(action, rawInput)) {
    let isAdmin: boolean;
    try {
      isAdmin = await resolveAdminAuthority(operator);
    } catch (e) {
      return applySessionCookie(
        req,
        resolution,
        NextResponse.json(
          {
            ok: false,
            kind: 'AUTHORITY_UNAVAILABLE',
            error: friendlyErrorMessage(e, 'Không xác minh được quyền quản trị'),
          },
          { status: 502 },
        ),
      );
    }
    if (!isAdmin) {
      return applySessionCookie(
        req,
        resolution,
        NextResponse.json(
          {
            ok: false,
            kind: 'FORBIDDEN_ADMIN_ONLY',
            error:
              'Tạo người dùng mới chỉ dành cho quản trị viên như trang gốc.',
          },
          { status: 403 },
        ),
      );
    }
  }
  // dot-2541 (review81 X-13): cookie ExportExcelCols đã tiêu thụ thì
  // mọi response sau đó (400 validator/502 upstream/200) đều gắn
  // header xóa cookie như RemoveCookie gốc chạy trước khi xuất.
  let staffExportCookieConsumed = false;
  try {
    // dot-2807: cắt identitySig client mọi hoa-thường/cấp lồng
    // (sanitizeBasePayload chưa cấm identitysig) trước validator/
    // upstream — chỉ identitySig BFF ký trong envelope được đi.
    const payload = withBaseOrgScope(
      action,
      stripClientIdentitySignature(sanitizeBasePayload(rawInput, action)),
    );
    // dot-2396 (X-26/A350): backend User_SubmitPersonalPassword không
    // ép độ phức tạp — gọi thẳng /api/base bỏ qua UI cũng phải qua
    // validate gốc (6-16, chữ+số) và chỉ gửi đúng {newpwd} đã trim,
    // field lạ không lên upstream. Đường UI chính: /api/doi-mat-khau.
    if (action === 'User_SubmitPersonalPassword') {
      const invalid = validatePersonalPasswordValue(payload.newpwd);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
      payload.newpwd = (payload.newpwd as string).trim();
      for (const k of Object.keys(payload)) {
        if (k !== 'newpwd') delete payload[k];
      }
    }
    // dot-2629 review110 slice3 (X-22/X-23): strict allowlist
    // bulk 18 SubmitForm họ danh mục (lib catalog-submit-strict)
    // chạy TRƯỚC validator tầng một từng họ phía dưới, cắt
    // audit/identity/top-level/entity field lạ + alias lệch
    // fail-closed; union khi merge: 1 import sau
    // product-crkfs-audit-submit + khối if này ngay sau khối
    // User_SubmitPersonalPassword.
    if (
      action === 'SysMedicineUsage_SubmitForm' ||
      action === 'SysMedicineFormulation_SubmitForm' ||
      action === 'SysMedicineUnit_SubmitForm' ||
      action === 'SysMedicineClassification_SubmitForm' ||
      action === 'SysMedicineStorageIOMode_SubmitForm' ||
      action === 'SysNation_SubmitForm' ||
      action === 'SysNationality_SubmitForm' ||
      action === 'SysTCMSyndrome_SubmitForm' ||
      action === 'SysDiagnosis_SubmitForm' ||
      action === 'SysDiagnosis_SurSubmitForm' ||
      action === 'SysWardRoom_SubmitForm' ||
      action === 'SysWardBed_SubmitForm' ||
      action === 'ItemsType_SubmitForm' ||
      action === 'SysChargeClassification_SubmitForm' ||
      action === 'SysAgriInsuranceChargeCategory_SubmitForm' ||
      action === 'SysMedicalRecordChargeCategory_SubmitForm' ||
      action === 'SysChargeCategoryTypeRelation_SubmitForm' ||
      action === 'SysMedicalOrderFrequency_SubmitForm'
    ) {
      const invalid = validateCatalogSubmitStrict(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2630 review111 slice1 (X-22/X-23): strict allowlist
    // bulk 21 SubmitForm còn lại (lib core-submit-strict) chạy
    // TRƯỚC validator tầng một từng họ phía dưới, cắt
    // audit/identity/top-level/entity field lạ + alias lệch
    // fail-closed; union khi merge: 1 import sau import
    // catalog dot-2629 + khối if này ngay sau khối catalog.
    if (
      action === 'Organize_SubmitForm' ||
      action === 'Department_SubmitForm' ||
      action === 'Staff_SubmitForm' ||
      action === 'Role_SubmitForm' ||
      action === 'User_SubmitForm' ||
      action === 'Module_SubmitForm' ||
      action === 'ModuleButton_SubmitForm' ||
      action === 'Application_SubmitForm' ||
      action === 'ItemsData_SubmitForm' ||
      action === 'Registor_SubmitForm' ||
      action === 'SysMedicine_SubmitForm' ||
      action === 'MedicineSupplier_SubmitForm' ||
      action === 'PharmacyDepartment_OpenMedicineSubmitForm' ||
      action === 'PharmacyDepartment_SubmitForm' ||
      action === 'AntibioticType_SubmitForm_AntibioticType' ||
      action === 'ChargeCategory_SubmitForm' ||
      action === 'SysChargeItem_SubmitForm' ||
      action === 'SysMedicineAuthority_SubmitForm' ||
      action === 'RehabChargeClassification_SubmitForm' ||
      action === 'RehabChargeItem_SubmitForm' ||
      action === 'RehabChargeItemComparison_SubmitForm'
    ) {
      const invalid = validateCoreSubmitStrict(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2633 review112 slice1 (X-22/X-23): strict allowlist
    // 8 action DeleteForm/DeptWard/Staff relation/Export (lib
    // relation-delete-export-strict) chạy TRƯỚC validator tầng
    // một từng họ phía dưới, cắt audit/identity/top-level/
    // entity lạ + alias lệch fail-closed; union khi merge: 1
    // import sau import core dot-2630 + khối if này ngay sau
    // khối core-submit-strict.
    if (
      action === 'SysMedicineUsage_DeleteForm' ||
      action === 'SysMedicalOrderFrequency_DeleteForm' ||
      action === 'RehabChargeItemComparison_DeleteForm' ||
      action === 'Department_UpdateDeptWard' ||
      action === 'Staff_UpdateStaffConsult' ||
      action === 'Staff_UpdateStaffDuty' ||
      action === 'Staff_UpdateStaffWard' ||
      action === 'Staff_OutpatientExport'
    ) {
      const invalid = validateRelationDeleteExportStrict(action, payload);
      if (invalid) {
        // Export cols body thiếu/rỗng + cookie ExportExcelCols
        // có giá trị là đã tiêu thụ cookie như StaffController
        // gốc (RemoveCookie chạy cả khi xuất lỗi): strict 400
        // trước tier1 vẫn phải xóa cookie đúng một lần.
        const colsMissing =
          action === 'Staff_OutpatientExport' &&
          !Object.entries(payload).some(
            ([k, v]) =>
              k.toLowerCase() === 'cols' &&
              v !== null &&
              !(typeof v === 'string' && v.trim() === ''),
          ) &&
          (req.headers.get('cookie') ?? '').includes('ExportExcelCols=');
        return clearStaffExportCookie(
          applySessionCookie(
            req,
            resolution,
            NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
          ),
          colsMissing,
        );
      }
    }
    // dot-2634 review112 slice2 (X-22/X-23): strict allowlist
    // 10 action quan hệ/dự án/mật khẩu cá nhân (lib
    // relation-project-strict) chạy TRƯỚC validator tầng một
    // từng họ phía dưới, cắt audit/identity/top-level/entity
    // lạ; PersonalPassword chỉ giữ {newpwd} của chính mình,
    // không mở đặt lại mật khẩu người khác (A346/X-26 chờ
    // user chốt); union khi merge: 1 import sau import core
    // dot-2630 + khối if này ngay sau khối core.
    if (
      action === 'Role_SubmitRoleUser' ||
      action === 'User_SubmitPersonalPassword' ||
      action === 'User_UpdateUserRole' ||
      action === 'User_SubmitUserStaff' ||
      action === 'User_SubmitUserYfbm' ||
      action === 'Project_InsertProjectMx' ||
      action === 'Project_UpdateProjectMx' ||
      action === 'Project_DeleteMl' ||
      action === 'Project_InsertMl' ||
      action === 'Project_UpdateMl'
    ) {
      const invalid = validateRelationProjectStrict(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2635 review112 slice3 (X-22/X-23): strict allowlist
    // 7 action ghi họ thuốc/ủy quyền (lib pharmacy-write-strict)
    // chạy TRƯỚC validator tầng một từng họ phía dưới, cắt
    // audit/identity/top-level/entity field lạ + alias lệch
    // fail-closed; union khi merge: 1 import sau import core
    // dot-2630 + khối if này ngay sau khối core.
    if (
      action === 'CommonLibrary_Sync' ||
      action === 'SysMedicineFormulation_SubmitUsage' ||
      action === 'SysMedicine_SubmitEmpowermentPharmacyDepartment' ||
      action === 'SysMedicine_SubmitKssForm' ||
      action === 'AntibioticType_DeleteData' ||
      action === 'ChargeCategory_UpdateZt' ||
      action === 'SysMedicineAuthorityRelation_UpdateAuthority'
    ) {
      const invalid = validatePharmacyWriteStrict(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2427 (review 27, Tier A OpenMedicine A130): form gốc bắt
    // buộc yfbmCode/dlCode nhưng API không Require — gọi thẳng
    // /api/base tạo dòng mồ côi/xóa mã cũ/zt lạ thành 0 lặng lẽ.
    // Ép required + px/zt phía server, trim mã trước upstream.
    // dot-2495 (review 66 slice 1, A128/A129/A130): đọc lưới/form
    // keyword/khóa/page-rows fail-closed, submit cắt audit-date
    // client khai + chặn tên VO yfbmmc/dlmc Ent bỏ qua lặng lẽ.
    if (
      action === 'PharmacyDepartment_GetOpenMedicineGridJson' ||
      action === 'PharmacyDepartment_GetOpenMedicineFormJson'
    ) {
      const invalid = validateOpenMedicineRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'PharmacyDepartment_OpenMedicineSubmitForm') {
      const invalid = validateOpenMedicineSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2428 (review 28, Tier A Khoa dược A131): form gốc bắt
    // buộc tên/mã/mã khoa/cấp/mzzybz/mã đầu chữ nhưng API không
    // Require — gọi thẳng /api/base tạo xt_yfbm mồ côi/xóa tên mã
    // cũ/enum-cờ lạ lặng lẽ. Ép required + enum + cờ phía server.
    // dot-2503 (review 68 slice 3, A408/A409): đọc lưới/form
    // keyword/khóa/page-rows fail-closed, submit khóa nguyên
    // dương int32 mọi alias + cắt audit client khai.
    if (
      action === 'PharmacyDepartment_GetGridJson' ||
      action === 'PharmacyDepartment_GetFormJson'
    ) {
      const invalid = validatePharmacyDepartmentRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'PharmacyDepartment_SubmitForm') {
      const invalid = validatePharmacyDepartmentSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2429 (review 29, PharmacyWindow): form gốc bắt buộc
    // Tên/Mã nhưng API không Require — gọi thẳng /api/base tạo
    // xt_yfck mồ côi/xóa tên mã cũ/zt lạ thành 0 lặng lẽ. Ép
    // required + px/zt phía server.
    // dot-2498 (review 67 slice 1, A411/A412): đọc lưới/form
    // keyword/khóa/page-rows fail-closed, submit khóa nguyên
    // dương int32 mọi alias + cắt audit-date client khai.
    if (
      action === 'PharmacyWindow_GetWindowsInformation' ||
      action === 'PharmacyWindow_GetFormJson'
    ) {
      const invalid = validatePharmacyWindowRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2607 (review103 slice2, X-22/X-23): validator
    // dot-2429/2498 chưa cắt audit/identity/yfbmCode/pfyms/
    // kqbz/entity/top-level thừa, chưa gộp alias lệch, sửa
    // chỉ audit ghi chạm audit giả — allowlist form gốc +
    // alias khớp fail-closed TRƯỚC validator dot-2429/2498
    // phía dưới (lib pharmacy-window-audit-submit; nối
    // dispatch là thật cần, không nối thì validator không
    // caller; union khi merge: 1 import sau ward-audit-submit
    // + khối if này ngay trước khối PharmacyWindow_SubmitForm
    // validator cũ).
    if (action === 'PharmacyWindow_SubmitForm') {
      const invalid = validatePharmacyWindowAuditWrite(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'PharmacyWindow_SubmitForm') {
      const invalid = validatePharmacyWindowSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2433 (review 32, RehabChargeClassification A169/A172):
    // form gốc bắt buộc Tên/Mã/Mã đầu chữ nhưng API không Require
    // — gọi thẳng /api/base tạo kf_sffl mồ côi/xóa tên mã cũ/zt
    // lạ thành 0 lặng lẽ. Ép required + px/zt phía server.
    // dot-2486 (review 63 slice 1, A170/A171): GetFormJson thiếu/
    // lệch khóa chặn 400 thay vì null giả, GetList keyword lệch
    // dạng chặn thay vì chuỗi tìm kiếm rác.
    if (action === 'RehabChargeClassification_GetFormJson') {
      const invalid = validateRehabChargeClassificationRead(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (
      action ===
      'RehabChargeClassification_GetRehabChargeClassificationList'
    ) {
      const invalid = validateRehabChargeClassificationList(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'RehabChargeClassification_SubmitForm') {
      const invalid = validateRehabChargeClassificationSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2483 (review 62 slice 1, Registor A163/A167): form gốc
    // bắt buộc Tên đăng ký/Mã/Cấp quyền/Thời hạn ủy quyền/Mã đầu
    // chữ nhưng API chỉ Require Mã/Tên — gọi thẳng /api/base tạo
    // xt_accessregistor thiếu py/enum, enum/px/zt lạ lặng lẽ,
    // accesskey/AuthToken client gửi ghi đè khóa cũ (A164 chặn).
    // Ép required + enum + px/zt/khóa phía server.
    // dot-2592 review98 slice2 (A163/A165/A166): đọc form/lưới
    // đăng ký truy cập ép khóa nhất quán + keyword escape LIKE +
    // page/rows + org phiên phía server; A164 vẫn BLOCKED.
    if (
      action === 'Registor_GetRegistorList' ||
      action === 'Registor_GetRegistorForm'
    ) {
      const invalid = validateRegistorRead(action, payload, ctx.organizeId);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'Registor_SubmitForm') {
      const invalid = validateRegistorSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2463 (review 55 slice 3, RehabChargeItem A174/A178):
    // form gốc bắt buộc Tên/Mã/Mã đầu chữ/Phương thức tính phí
    // 1-2/Phân loại nhưng API không Require — gọi thẳng /api/base
    // tạo kf_sfxm mồ côi/xóa tên mã phân loại cũ/enum lạ/zt lạ
    // thành 0 lặng lẽ. Ép required + enum + px/zt phía server.
    // dot-2508 (review 70 slice 2, A174): GetFormJson thiếu/lệch
    // khóa chặn 400 thay vì null giả, list/select keyword lệch
    // dạng/alias lệch chặn; submit khóa mọi case + alias lệch
    // chặn + cắt audit/field ngoài form.
    // dot-2513 (review 72 slice 1, A174): entity/Entity trùng và
    // field entity trùng khác hoa/thường giá trị lệch chặn mơ hồ,
    // alias nhất quán gộp khóa chuẩn.
    if (action === 'RehabChargeItem_GetFormJson') {
      const invalid = validateRehabChargeItemRead(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (
      action === 'RehabChargeItem_GetRehabChargeItemList' ||
      action === 'RehabChargeItem_GetsfflBindSelect'
    ) {
      const invalid = validateRehabChargeItemList(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'RehabChargeItem_SubmitForm') {
      const invalid = validateRehabChargeItemSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2464 (review 56 slice 1, RehabChargeItemComparison
    // A180/A185): form gốc bắt buộc mã phục hồi + HIS mã (tên là
    // VO join, entity chỉ lưu mã+zt) nhưng API không Require —
    // gọi thẳng /api/base tạo đối chiếu mồ côi/xóa mã cũ/sửa
    // vắng mặt zt ghi zt=null (overlay VO không có zt)/zt lạ
    // thành 0 lặng lẽ. Ép required 2 mã + zt phía server.
    // dot-2508 (review 70 slice 2, A180/A185): GetFormJson
    // thiếu/lệch khóa chặn 400 thay vì null giả, list/lookup
    // keyword lệch dạng/alias lệch chặn; submit khóa mọi case +
    // alias lệch chặn + cắt audit/field ngoài form.
    // dot-2513 (review 72 slice 1, A180/A185): form tên→mã như
    // Form gốc (bảng mã→tên như Index), entity/Entity trùng và
    // field entity trùng khác hoa/thường giá trị lệch chặn mơ hồ.
    if (action === 'RehabChargeItemComparison_GetFormJson') {
      const invalid = validateRehabChargeItemComparisonRead(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2550 (review 84 slice 2, A180/A183/A185): lookup Form
    // gốc minlength 2 nên keyword trim >=2 ký tự phía BFF (lưới
    // Index keyword tự do giữ nguyên); DeleteForm không nút Xóa
    // ở Index gốc nhưng action gốc vẫn mở nên khóa fail-closed.
    if (
      action ===
      'RehabChargeItemComparison_GetRehabChargeItemComparisonList'
    ) {
      const invalid = validateRehabChargeItemComparisonList(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (
      action === 'RehabChargeItemComparison_GetRehabBindSelect' ||
      action === 'RehabChargeItemComparison_GetHisBindSelect'
    ) {
      const invalid = validateRehabChargeItemComparisonLookup(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'RehabChargeItemComparison_DeleteForm') {
      const invalid = validateRehabChargeItemComparisonDelete(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'RehabChargeItemComparison_SubmitForm') {
      const invalid = validateRehabChargeItemComparisonSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2467 (review 57 slice 1, Project A153/A154/A155/A157/
    // A423/A424/A425): action ghi phẳng insertMl/updateMl/
    // InsertProjectMx/UpdateProjectMx/deleteMl gốc không Require
    // — gọi thẳng /api/base tạo sys_kmglzb/sys_kmglmx mồ côi,
    // sửa vắng mặt số ghi đè 0/zt=1, nút tự cha không xóa được.
    // Ép required + số + xmdm id nguyên dương phía server.
    // dot-2505 (review 69 slice 2, A153/A154/A155): đọc cây/gốc/
    // form fail-closed chỉ giữ tham số gốc, submit cắt entity/
    // audit/field lạ + entity lệch phẳng/khóa khi tạo bị chặn.
    // dot-2598 (review 100 slice2, A153/A154/A155/A157):
    // GetProjectMx/GetXmandYp cùng validator đọc — thiếu kmdm
    // [] giả/NullReference repo, xmlx lạ hợp cả phí+thuốc.
    if (
      action === 'Project_TreeViewdata' ||
      action === 'Project_GetSjdm' ||
      action === 'Project_GetMlByKmdm' ||
      action === 'Project_GetProjectMx' ||
      action === 'Project_GetXmandYp'
    ) {
      const invalid = validateProjectRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (
      action === 'Project_InsertMl' ||
      action === 'Project_UpdateMl' ||
      action === 'Project_InsertProjectMx' ||
      action === 'Project_UpdateProjectMx' ||
      action === 'Project_DeleteMl'
    ) {
      const invalid =
        action === 'Project_InsertMl' || action === 'Project_UpdateMl'
          ? validateProjectMlSubmit(payload, action === 'Project_UpdateMl')
          : action === 'Project_DeleteMl'
            ? validateProjectDeleteMl(payload)
            : validateProjectMxSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2466 (review 56 slice 3, SysDiagnosis Surgery
    // A246/A247 + Index/Form A455/A456): form gốc bắt buộc
    // ssm/ssmc/ssjb 1-3/sslx EnumSSLX 0-3/pym và zdmc/zdCode/py
    // nhưng API không Require — gọi thẳng /api/base tạo
    // xt_ssm/xt_zd mồ côi/xóa tên mã cũ/enum lạ/zt/mxb lạ thành
    // 0 lặng lẽ. Ép required + enum + px/zt/mxb phía server.
    // dot-2509 (review 70 slice 3, A246/A247): đọc lưới/form
    // Surgery keyword/khóa/page-rows fail-closed chỉ giữ tham số
    // gốc; submit khóa nguyên dương mọi alias + entity.id khớp +
    // cắt audit + chặn field lạ/sslxmc.
    if (
      action === 'SysDiagnosis_SurgeryGetGridJson' ||
      action === 'SysDiagnosis_SurgeryUpGetGridJson'
    ) {
      const invalid = validateSysSurgeryRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'SysDiagnosis_SurSubmitForm') {
      const invalid = validateSysSurgerySubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2530 (review 77 slice 3, X-31 mirror): đọc lưới/form
    // chẩn đoán keyword/khóa/page-rows fail-closed chỉ giữ tham
    // số gốc; organizeId client gửi bị bỏ (API lọc theo tổ chức
    // phiên/ScopeOrg như hai bản gốc đã gộp).
    if (
      action === 'SysDiagnosis_GetGridJson' ||
      action === 'SysDiagnosis_GetFormJson'
    ) {
      const invalid = validateSysDiagnosisRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'SysDiagnosis_SubmitForm') {
      const invalid = validateSysDiagnosisSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2434 (review 33, SysMedicineUsage A313/A317): form gốc
    // bắt buộc Tên/Mã/Mã đầu chữ/Loại thuốc 1-2 nhưng API không
    // Require — gọi thẳng /api/base tạo xt_ypyf mồ côi/xóa tên mã
    // cũ/yplx lạ/zt lạ thành 0 lặng lẽ. Ép required + enum + px/zt
    // phía server.
    // dot-2489 (review 64 slice 1, A313/A316 + A297): khóa khác
    // hoa/thường/lệch nhau/entity.yfId lệch, GetFormJson/
    // DeleteForm thiếu khóa, keyword lệch dạng, CorrelationUsage
    // thiếu jxCode/yfCode tường minh đều chặn 400 phía server.
    if (
      action === 'SysMedicineUsage_GetFormJson' ||
      action === 'SysMedicineUsage_DeleteForm'
    ) {
      const invalid = validateSysMedicineUsageRead(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'SysMedicineUsage_GetGridJson') {
      const invalid = validateSysMedicineUsageGrid(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'SysMedicineFormulation_GetDosageTree') {
      const invalid = validateDosageTreeRead(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'SysMedicineFormulation_SubmitUsage') {
      const invalid = validateDosageUsageSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'SysMedicineUsage_SubmitForm') {
      const invalid = validateSysMedicineUsageSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2435 (review 34, SysMedicineFormulation A302): form gốc
    // bắt buộc Tên/Mã/Mã đầu chữ nhưng API chỉ Require Mã/Tên —
    // gọi thẳng /api/base tạo xt_ypjx py rỗng/xóa py cũ/zt lạ
    // thành 0 lặng lẽ. Ép required + px/zt phía server.
    // dot-2500 (review 67 slice 3, A474/A475): đọc lưới/select/
    // form keyword alias/page-rows/khóa fail-closed + chỉ giữ
    // tham số gốc; submit khóa mọi hoa/thường/entity.jxId/audit.
    if (
      action === 'SysMedicineFormulation_GetGridJson' ||
      action === 'SysMedicineFormulation_GetListSelectJson' ||
      action === 'SysMedicineFormulation_GetFormJson'
    ) {
      const invalid = validateSysMedicineFormulationRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'SysMedicineFormulation_SubmitForm') {
      const invalid = validateSysMedicineFormulationSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2436 (review 35, SysMedicineUnit A311): form gốc bắt
    // buộc Tên/Mã nhưng API chỉ Require Mã — gọi thẳng /api/base
    // tạo xt_ypdw ypdwmc rỗng/xóa Tên cũ/zt lạ thành 0 lặng lẽ.
    // Ép required + px/zt phía server.
    // dot-2481 (review 61, A308): GetFormJson thiếu/lệch khóa
    // chặn 400 thay vì null giả như không có bản ghi.
    if (action === 'SysMedicineUnit_GetFormJson') {
      const invalid = validateSysMedicineUnitRead(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'SysMedicineUnit_SubmitForm') {
      const invalid = validateSysMedicineUnitSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2499 (review 67 slice 2, SysMedicineClassification
    // A471/A472): đọc chưa validator — keyword alias lệch ưu
    // tiên lặng lẽ, page/rows rác ép thầm, GetFormJson thiếu
    // khóa row null giả, field lạ lên upstream. Ép keyword/
    // khóa/page/rows fail-closed, chỉ giữ tham số gốc;
    // SubmitForm giữ validator dot-2437.
    if (
      action === 'SysMedicineClassification_GetGridJson' ||
      action === 'SysMedicineClassification_GetListSelectJson' ||
      action === 'SysMedicineClassification_GetFormJson'
    ) {
      const invalid = validateSysMedicineClassificationRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2437 (review 36, SysMedicineClassification A294): form
    // gốc bắt buộc Tên/Mã/Mã đầu chữ/Ghi chú nhưng API chỉ
    // Require Mã/Tên — gọi thẳng /api/base tạo xt_ypfl py/bz
    // rỗng/xóa py cũ/zt lạ thành 0 lặng lẽ. Ép required + px/zt
    // phía server.
    if (action === 'SysMedicineClassification_SubmitForm') {
      const invalid = validateSysMedicineClassificationSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2501 (review 68 slice 1, SysMedicineStorageIOMode
    // A477/A478): đọc chưa validator — keyword alias lệch ưu
    // tiên lặng lẽ, page/rows rác lên upstream, GetFormJson
    // thiếu/lệch khóa row null giả, field lạ lên upstream.
    // Ép keyword/khóa/page/rows fail-closed, chỉ giữ tham số
    // gốc; SubmitForm giữ validator dot-2438 + khóa alias/
    // audit dot-2501.
    if (
      action === 'SysMedicineStorageIOMode_GetGridJson' ||
      action === 'SysMedicineStorageIOMode_GetFormJson'
    ) {
      const invalid = validateSysMedicineStorageIOModeRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2438 (review 37, SysMedicineStorageIOMode A307): form
    // gốc bắt buộc Tên/Mã/Cờ xuất/nhập kho (crkbz 0/1) nhưng API
    // chỉ Require Mã — gọi thẳng /api/base tạo xt_ypcrkfs
    // crkfsmc/crkbz rỗng/lạ (lưới hiện sai Xuất kho)/xóa Tên cũ/
    // zt lạ thành 0 lặng lẽ. Ép required + px/zt phía server.
    if (action === 'SysMedicineStorageIOMode_SubmitForm') {
      const invalid = validateSysMedicineStorageIOModeSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2439 (review 38, SysNation A320/SysNationality A323):
    // form gốc bắt buộc Tên/Mã/Mã đầu chữ nhưng API không Require
    // trường nào — gọi thẳng /api/base tạo xt_mz/xt_gj Tên/Mã/py
    // rỗng/xóa Tên cũ/zt lạ thành 0 lặng lẽ. Ép required + px/zt
    // phía server.
    if (
      action === 'SysNation_SubmitForm' ||
      action === 'SysNationality_SubmitForm'
    ) {
      const invalid =
        action === 'SysNation_SubmitForm'
          ? validateSysNationSubmit(payload)
          : validateSysNationalitySubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2440 (review 39 lát 2, Role A202): form gốc bắt buộc
    // Tên + bước 2 luôn gửi permissionIds csv nhưng API không
    // Require Name và PList thiếu permissionIds = mảng rỗng —
    // gọi thẳng /api/base sửa vai trò thiếu permissionIds xóa
    // sạch SysRoleAuthorize lặng lẽ, Name rỗng/xóa Name cũ/zt lạ
    // thành 0. Ép permissionIds tường minh + required + px/zt.
    // dot-2587 review96 (A437/A438 RoleAuthorize): cây quyền
    // roleId lệch dạng/alias lệch bị P() API ép thành roleId rác
    // -> checkstate 0 giả, lưu trên cây giả xóa quyền thật.
    // Ép roleId chuỗi một khóa phía server (rỗng = cây chưa gán).
    if (action === 'RoleAuthorize_GetPermissionTree') {
      const invalid = validateRoleAuthorizeTreeRead(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'Role_SubmitForm') {
      const invalid = validateRoleSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2562 (review88 X-27): Role_SubmitRoleUser vắng userList
    // rơi nhánh csv rỗng của API rồi domain xóa hết người dùng của
    // vai trò lặng lẽ; csv/alias/phần tử hỏng/Second lệch cơ sở
    // phiên cũng lọt. Ép userList FirstSecond tường minh phía
    // server ([] tường minh = xóa hết chủ đích, UI đã confirm).
    if (action === 'Role_SubmitRoleUser') {
      const invalid = validateRoleUserSubmit(payload, ctx.organizeId);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2441 (review 40, Module A105/ModuleButton A113): form
    // gốc bắt buộc Tên/Mục tiêu (menu) và Tên/Mã/ModuleId (nút)
    // nhưng API không Require trường nào — gọi thẳng /api/base tạo
    // menu không tên/Target lạ, nút mồ côi/xóa Name/Code cũ/zt lạ
    // thành 0 lặng lẽ. Ép required + Target/px/zt phía server.
    if (
      action === 'Module_SubmitForm' ||
      action === 'ModuleButton_SubmitForm'
    ) {
      const invalid =
        action === 'Module_SubmitForm'
          ? validateModuleSubmit(payload)
          : validateModuleButtonSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2442 (review 41, Department A059 + A380–A382 batch view
    // thật): form gốc bắt buộc Tên/Mã/Mã đầu chữ/Cờ ngoại trú-nội
    // trú nhưng API không Require trường nào, mzzybz byte thiếu =
    // 0 "Chung" lặng lẽ — gọi thẳng /api/base tạo khoa không
    // tên/mã, sửa explicit rỗng xóa Name/Code/py cũ, enum/cờ lạ
    // lưu nguyên/thành 0. Ép required/enum/cờ/px/ParentId server.
    // dot-2443 review42 Organize A405-A407: Form gốc bắt buộc
    // ParentId/Name/Code/CategoryCode/TelePhone/Address nhưng API
    // chỉ Require ParentId/Code — gọi thẳng tạo cơ sở null
    // tên/phân loại/điện thoại/địa chỉ, cờ zt lạ thành 0.
    if (action === 'Organize_SubmitForm') {
      const invalid = validateOrganizeSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2482 (review 61 slice 3, A207 ExcelExportChooseColumns):
    // colModel xuất gốc 16 cột nhưng API chỉ chặn cols rỗng — gọi
    // thẳng cột lạ/trùng/sai Heading-Width thành cột trống .xls
    // lặng lẽ, colStanWidth/cờ/keyword lệch dạng tự sửa/ToString.
    // Ép đúng tập cột + colStanWidth=70 + cờ bool phía server.
    // dot-2541 (review81 X-13): transport cookie ExportExcelCols gốc
    // tường minh — cols body rỗng/thiếu mới tiêu thụ cookie (decode/
    // parse/canonical fail-closed, xóa cookie đúng một lần), cols có
    // giá trị thì cookie bỏ qua nguyên trạng như StaffController.
    if (action === 'Staff_OutpatientExport') {
      const { error: invalid, consumedCookie } = validateStaffExport(
        payload,
        req.headers.get('cookie'),
      );
      staffExportCookieConsumed = consumedCookie;
      if (invalid) {
        return clearStaffExportCookie(
          applySessionCookie(
            req,
            resolution,
            NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
          ),
          consumedCookie,
        );
      }
    }
    // dot-2444 review43 Staff batch 81 (A205-A222/A440-A442): Form
    // gốc bắt buộc Họ tên/Mã nhân viên/Loại giấy tờ=1/Mã đầu chữ/
    // Giới tính nhưng API chỉ kiểm Name + org phiên — gọi thẳng
    // tạo nhân viên thiếu gh/py/zjlx/Gender, enum/cờ lạ lặng lẽ;
    // quan hệ vị trí/khu bệnh/phòng khám vắng list = no-op giả
    // hoặc xóa hết lặng lẽ. Ép required/enum/cờ/list tường minh.
    if (
      action === 'Staff_SubmitForm' ||
      action === 'Staff_UpdateStaffDuty' ||
      action === 'Staff_UpdateStaffWard' ||
      action === 'Staff_UpdateStaffConsult'
    ) {
      const invalid =
        action === 'Staff_SubmitForm'
          ? validateStaffSubmit(payload)
          : action === 'Staff_UpdateStaffDuty'
            ? validateStaffRelationSubmit(payload, 'dutyList', 'vị trí nhân viên')
            : action === 'Staff_UpdateStaffWard'
              ? validateStaffRelationSubmit(payload, 'wardList', 'khu bệnh')
              : validateStaffRelationSubmit(payload, 'zsCode', 'phòng khám');
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2490 (review 64 slice 2, A211/A222): GetFormPicture
    // thiếu keyValue trả image:null giả, orgId cơ sở khác bị API
    // bỏ qua lặng lẽ; checkEamil alias email/đệm trắng thành
    // valid 1 lệch gốc. Ép tham số gốc fail-closed phía server;
    // upload A208 vẫn BLOCKED.
    if (
      action === 'Staff_GetFormPicture' ||
      action === 'Staff_CheckEamil'
    ) {
      const invalid = validateStaffCheckRead(
        action,
        payload,
        ctx.organizeId,
      );
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2794 (review143 A211/A208): upload ảnh chữ ký lưu
    // thật — validator strict base64/đuôi/MIME/cấu trúc ảnh +
    // scope cơ sở con như GetFormPicture; backend validate lại.
    if (action === 'Staff_FileUpLoad') {
      const invalid = validateStaffPictureUpload(payload, ctx.organizeId);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2445 review44 User batch 81 (A497-A499/A338-A354): Form
    // gốc bắt buộc Tài khoản + Mật khẩu ban đầu nhưng API không
    // Require Account — gọi thẳng tạo user Account null/rỗng, sửa
    // explicit rỗng xóa Account cũ, zt/LanguageType lạ lặng lẽ;
    // quan hệ vai trò/nhân viên/nhà thuốc vắng list = xóa sạch
    // lặng lẽ. Ép required/cờ/list tường minh phía server.
    if (
      action === 'User_SubmitForm' ||
      action === 'User_UpdateUserRole' ||
      action === 'User_SubmitUserStaff' ||
      action === 'User_SubmitUserYfbm'
    ) {
      const invalid =
        action === 'User_SubmitForm'
          ? validateUserSubmit(payload)
          : action === 'User_UpdateUserRole'
            ? validateUserRelationSubmit(payload, 'roleList', 'vai trò')
            : action === 'User_SubmitUserStaff'
              ? validateUserRelationSubmit(payload, 'staffIds', 'nhân viên')
              : validateUserRelationSubmit(payload, 'yfbmCode', 'nhà thuốc');
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2446 (review 46, Duty A383/A384): form gốc bắt buộc
    // Tên/Mã nhưng API không Require — gọi thẳng /api/base tạo
    // Sys_Duty Tên/Mã null, sửa explicit rỗng xóa Tên/Mã cũ, zt
    // lạ thành 0 lặng lẽ. Ép required + px/zt/khóa phía server.
    // dot-2613 (review105 slice2, X-22/X-23): validator dot-2446
    // chưa cắt audit/identity/entity/top-level thừa, chưa gộp
    // alias lệch, entity.Id khi tạo lọt, sửa chỉ audit ghi chạm
    // audit giả — allowlist form gốc + alias khớp fail-closed
    // TRƯỚC validator dot-2446 phía dưới (lib duty-audit-submit;
    // nối dispatch là thật cần, không nối thì validator không
    // caller; union khi merge: 1 import sau
    // pharmacy-window-audit-submit + khối if này ngay trước khối
    // Duty_SubmitForm validator cũ).
    if (action === 'Duty_SubmitForm') {
      const invalid = validateDutyAuditWrite(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'Duty_SubmitForm') {
      const invalid = validateDutySubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2447 (review 47, ProductUnit A420/A421): form gốc bắt
    // buộc Tên đơn vị nhưng API không Require — gọi thẳng
    // /api/base tạo wz_unit name null, sửa explicit rỗng xóa tên
    // cũ, zt lạ thành 0 lặng lẽ. Ép required + remark/zt/khóa
    // phía server.
    // dot-2616 (review106 slice2, X-22/X-23): validator dot-2447
    // chưa cắt audit/identity/entity/top-level thừa, chưa gộp
    // alias lệch, entity.Id khi tạo lọt, sửa chỉ audit ghi chạm
    // audit giả — allowlist form gốc + alias khớp fail-closed
    // TRƯỚC validator dot-2447 phía dưới (lib
    // product-unit-audit-submit; nối dispatch là thật cần, không
    // nối thì validator không caller; union khi merge: 1 import
    // sau duty-audit-submit + khối if này ngay trước khối
    // ProductUnit_SubmitForm validator cũ).
    if (action === 'ProductUnit_SubmitForm') {
      const invalid = validateProductUnitAuditWrite(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'ProductUnit_SubmitForm') {
      const invalid = validateProductUnitSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2619 (review107 slice2, X-22/X-23): validator dot-2448
    // chưa cắt audit/identity/entity/top-level thừa, chưa gộp
    // alias lệch, entity.Id khi tạo lọt, sửa chỉ audit ghi chạm
    // audit giả — allowlist form gốc + alias khớp fail-closed
    // TRƯỚC validator dot-2448 phía dưới (lib
    // product-type-audit-submit; nối dispatch là thật cần, không
    // nối thì validator không caller; union khi merge: 1 import
    // sau product-unit-audit-submit + khối if này ngay trước khối
    // ProductType_SubmitForm validator cũ).
    if (action === 'ProductType_SubmitForm') {
      const invalid = validateProductTypeAuditWrite(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2448 (review 48, ProductType A417/A418): form gốc bắt
    // buộc Tên loại nhưng API không Require — gọi thẳng /api/base
    // tạo wz_type name null, sửa explicit rỗng xóa tên cũ, tự-làm-
    // cha tạo vòng cây, px/zt lạ lọt Ent/ApplyFlag. Ép required +
    // parentId/remark/px/zt/khóa phía server.
    if (action === 'ProductType_SubmitForm') {
      const invalid = validateProductTypeSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2622 (review108 slice2, X-22/X-23 ProductCrkfs):
    // validator dot-2449 chưa cắt audit/identity/entity/
    // top-level thừa, chưa gộp alias lệch, entity.Id khi tạo
    // lọt, sửa chỉ audit ghi chạm audit giả — allowlist form
    // gốc + alias khớp fail-closed TRƯỚC validator dot-2449
    // phía dưới (lib product-crkfs-audit-submit; nối dispatch
    // là thật cần, không nối thì validator không caller; union
    // khi merge: 1 import sau product-type-audit-submit + khối
    // if này ngay trước khối ProductCrkfs_SubmitForm validator
    // cũ).
    if (action === 'ProductCrkfs_SubmitForm') {
      const invalid = validateProductCrkfsAuditWrite(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2449 (review 49, ProductCrkfs A414/A415): form gốc bắt
    // buộc Tên phương thức + Cờ xuất/nhập kho (crkbz 0/1) nhưng
    // API không Require — gọi thẳng /api/base tạo wz_crkfs tên/cờ
    // null, crkbz lạ hiển thị Nhập kho lặng lẽ, sửa explicit rỗng
    // xóa tên cũ, zt lạ thành 0 lặng lẽ. Ép required + crkbz/zt/
    // khóa phía server.
    if (action === 'ProductCrkfs_SubmitForm') {
      const invalid = validateProductCrkfsSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2450 (review 50, ItemsType A389/A390): form gốc bắt
    // buộc Tên + Mã nhưng API không Require (repo chỉ chặn trùng
    // Code) — gọi thẳng /api/base tạo Sys_Items tên/mã null,
    // tự-làm-cha tạo vòng cây, sửa explicit rỗng xóa tên/mã cũ,
    // px/zt lạ lọt Ent/ApplyFlag. Ép required + ParentId/
    // Description/px/zt/khóa phía server.
    if (action === 'ItemsType_SubmitForm') {
      const invalid = validateItemsTypeSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2470 (review 58, ItemsData A386/A387): form gốc bắt
    // buộc Tên + Mã, ItemId ép từ nút cây loại đã chọn nhưng
    // API không Require (repo chỉ chặn trùng Code trong
    // ItemId) — gọi thẳng /api/base tạo Sys_ItemsDetail
    // tên/mã/loại null, sửa explicit rỗng xóa cũ, ParentId
    // tự-làm-cha, px/zt lạ lọt Ent/ApplyFlag. Ép required +
    // ParentId/Description/px/zt/khóa phía server; đọc
    // GetGridJson/GetSelectJson/GetFormJson thiếu
    // itemId/code/khóa trả toàn bộ/rỗng/null giả nên chặn
    // đúng guard chọn nhóm từ điển của Index gốc.
    if (action === 'ItemsData_SubmitForm') {
      const invalid = validateItemsDataSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (
      action === 'ItemsData_GetGridJson' ||
      action === 'ItemsData_GetSelectJson' ||
      action === 'ItemsData_GetFormJson'
    ) {
      const invalid = validateItemsDataRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2484 (review62 slice2, A348/A344): Selector gốc param
    // from/keyValue/isShowEmpty/isExpand/isContansChildOrg —
    // PBool upstream biến bool lạ thành false im lặng, from lạ/
    // thiếu keyValue trả cây không checkstate như thật. Ép
    // bool/from/keyValue fail-closed phía BFF.
    if (action === 'User_GetSysUserSelectorTree') {
      const invalid = validateUserSelectorRead(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2512 (review71 A111/A117): GetAuthOrganizeList hai
    // nhánh gốc appid (Areas) / authType+keyValue (non-Areas)
    // — thiếu khóa trả unchecked giả, authType rác thành
    // module lặng lẽ, hai nhánh xung đột ưu tiên appid. Ép
    // đúng một nhánh fail-closed phía BFF.
    if (action === 'Organize_GetAuthOrganizeList') {
      const invalid = validateOrganizeAuthRead(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2502 (review 68 slice 2, SysTCMSyndrome A490/A491):
    // đọc chưa validator — keyword alias lệch ưu tiên lặng lẽ,
    // page/rows rác ép thầm, GetFormJson thiếu/lệch khóa row
    // null giả, field lạ lên upstream; lưới rỗng 0 dòng thật
    // qua nguyên trạng. Ép keyword/khóa/page/rows fail-closed,
    // chỉ giữ tham số gốc.
    if (
      action === 'SysTCMSyndrome_GetGridJson' ||
      action === 'SysTCMSyndrome_GetFormJson'
    ) {
      const invalid = validateSysTCMSyndromeRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2451 (review 51, SysTCMSyndrome A490/A491): form gốc
    // bắt buộc Tên + Mã + Mã đầu chữ nhưng API không Require
    // (repo chỉ chặn trùng zhCode) — gọi thẳng /api/base tạo
    // xt_zyzh tên/mã/mã đầu chữ null, sửa explicit rỗng xóa cũ,
    // wb/px/zt lạ lọt Ent/ApplyFlag, keyValue<=0 lệch nhánh
    // tạo/sửa. Ép required + wb/px/zt/khóa phía server.
    // dot-2502: thêm cắt audit-date/OrganizeId client khai +
    // khóa alias entity nhất quán + chặn field lạ Ent bỏ lặng.
    if (action === 'SysTCMSyndrome_SubmitForm') {
      const invalid = validateSysTCMSyndromeSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2452 (review 52, SysWardRoom A494/A495): form gốc
    // bắt buộc Khu bệnh + Số phòng + Mã phòng nhưng API không
    // Require (repo chỉ chặn trùng bfCode) — gọi thẳng /api/base
    // tạo xt_bf khu/số/mã null, sửa explicit rỗng xóa cũ,
    // ksCode/bz/px/zt lạ lọt Ent/ApplyFlag, keyValue<=0 lệch
    // nhánh tạo/sửa. Ép required + ksCode/bz/px/zt/khóa server.
    if (action === 'SysWardRoom_SubmitForm') {
      const invalid = validateSysWardRoomSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2506 (review 69 slice 3, SysWardBed A328/A332): đọc
    // lưới/form/select khu chưa validator — keyword alias lệch
    // ưu tiên lặng lẽ, page/rows rác ép thầm, GetFormJson thiếu
    // khóa trả giường đầu tiên của org như bản ghi thật, orgId/
    // field lạ lên upstream. Ép keyword/khóa/page/rows
    // fail-closed, chỉ giữ tham số gốc (org phiên).
    if (
      action === 'SysWardBed_GetGridJson' ||
      action === 'SysWardBed_GetFormJson' ||
      action === 'SysWardBed_GetWardBindSelect'
    ) {
      const invalid = validateSysWardBedRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2461 (review 55, SysWardBed A328/A332): form gốc bắt
    // buộc Mã khu bệnh + Phòng bệnh + Mã + Tên + Loại giường
    // bệnh (1/2/3) + Cấp giường bệnh nhưng API không Require
    // (repo chỉ chặn trùng cwCode) — gọi thẳng /api/base tạo
    // xt_cw khu/phòng/mã/tên/loại/cấp null, sửa explicit rỗng
    // xóa cũ, phí/jcbz/px/zt/sfzy lạ lọt Ent/ApplyFlag,
    // cwId<=0 lệch nhánh tạo/sửa. Ép required + cwlx/phí/
    // jcbz/px/zt/sfzy/khóa phía server.
    // dot-2506: thêm cắt audit/identity client khai + alias
    // nhất quán + chặn field lạ Ent bỏ lặng + nhãn Mã/Tên gốc.
    if (action === 'SysWardBed_SubmitForm') {
      const invalid = validateSysWardBedSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2605 (review102 slice3, X-22/X-23 PARTIAL, A358):
    // validator dot-2453 chưa cắt audit/identity/entity/
    // top-level thừa + alias khác hoa/thường lệch mơ hồ ở
    // KeyInt/Ent/ApplyFlag. Ép allowlist {keyValue,entity
    // form gốc} + alias khớp fail-closed TRƯỚC validator
    // dot-2453 phía dưới (lib ward-audit-submit; nối dispatch
    // là thật cần, không nối thì validator không caller).
    // Union khi merge: 1 import sau
    // sys-global-config-audit-submit + khối if này ngay trước
    // khối dot-2453 Ward_SubmitForm.
    if (action === 'Ward_SubmitForm') {
      const invalid = validateWardAuditWrite(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2453 (review 52, Ward A500/A501): form gốc bắt buộc
    // Tên + Mã + Mã đầu chữ nhưng API không Require (repo chỉ
    // chặn trùng bqCode + dừng khu khi còn bệnh nhân) — gọi
    // thẳng /api/base tạo xt_bq tên/mã/mã đầu chữ null, sửa
    // explicit rỗng xóa cũ, *_gh/px/zt lạ lọt Ent/ApplyFlag,
    // keyValue<=0 lệch nhánh tạo/sửa. Ép required + *_gh/px/
    // zt/khóa phía server.
    if (action === 'Ward_SubmitForm') {
      const invalid = validateWardSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2577 (review93 slice2, X-22/X-23 residual r92):
    // validator dot-2454 chưa cắt audit/identity/entity/
    // top-level thừa + alias khác hoa/thường lệch mơ hồ ở
    // Key/Ent/ApplyFlag. Ép allowlist {keyValue,entity form
    // gốc} + alias khớp fail-closed TRƯỚC validator dot-2454
    // phía dưới (lib sys-global-config-audit-submit; nối
    // dispatch là thật cần, không nối thì validator không
    // caller). Union khi merge: 1 import sau
    // sys-charge-item-audit-submit + khối if này ngay trước
    // khối dot-2454 SysGlobalConfig_SubmitForm.
    if (action === 'SysGlobalConfig_SubmitForm') {
      const invalid = validateSysGlobalConfigAuditWrite(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2454 (review 52, SysGlobalConfig A458/A459): form gốc
    // bắt buộc Tên + Mã + Giá trị nhưng API không Require (repo
    // chỉ chặn trùng Code) — gọi thẳng /api/base tạo
    // Sys_GlobalConfig tên/mã/giá trị null, sửa explicit rỗng
    // xóa cũ, Memo/px/zt lạ lọt Ent/ApplyFlag. Ép required +
    // Memo/px/zt/khóa phía server; lỗi không echo Giá trị.
    if (action === 'SysGlobalConfig_SubmitForm') {
      const invalid = validateSysGlobalConfigSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2462 (review 55, SysChargeClassification A449/A450):
    // form gốc bắt buộc Mã phân loại + Tên phân loại nhưng API
    // không Require (repo chỉ chặn trùng flCode) — gọi thẳng
    // /api/base tạo xt_sffl mã/tên null, ParentId tự-làm-cha,
    // sửa explicit rỗng xóa cũ, py/ParentId/px/zt lạ lọt Ent/
    // ApplyFlag, keyValue<=0 lệch nhánh tạo/sửa. Ép required +
    // py/ParentId/px/zt/khóa phía server.
    // dot-2589 (review97 slice2, A449): đọc lưới/form/select
    // chưa validator — keyword alias lệch ưu tiên lặng lẽ,
    // GetFormJson thiếu khóa row null giả, treeidFieldName lạ
    // thành nhánh Id (lưu flId thay flCode), page/rows rác ép
    // thầm. Ép fail-closed chỉ giữ tham số gốc (ChargeCategory
    // đọc dot-2496); 502 lưới live là xt_sffl vắng vendor DDL.
    if (
      action === 'SysChargeClassification_GetTreeGridJson' ||
      action === 'SysChargeClassification_GetFormJson' ||
      action === 'SysChargeClassification_GetTreeSelectJson'
    ) {
      const invalid = validateSysChargeClassificationRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'SysChargeClassification_SubmitForm') {
      const invalid = validateSysChargeClassificationSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2480 (review 61 slice 1, A443/A444 + A462/A463): form
    // gốc bắt buộc Tên + Mã + Mã đầu chữ (+ Cờ ngoại trú/nội trú
    // 0/1/2 với BH nông nghiệp) nhưng API không Require (repo
    // chỉ chặn trùng dlCode) — gọi thẳng /api/base tạo
    // xt_nbsfdl/xt_basfdl tên/mã/mã đầu chữ null, mzzybz lạ
    // thành Nội trú lặng lẽ, sửa explicit rỗng xóa cũ, px/zt lạ
    // lọt Ent/ApplyFlag, keyValue<=0 lệch nhánh tạo/sửa. Ép
    // required + mzzybz/px/zt/khóa phía server.
    if (
      action === 'SysAgriInsuranceChargeCategory_SubmitForm' ||
      action === 'SysMedicalRecordChargeCategory_SubmitForm'
    ) {
      const invalid =
        action === 'SysAgriInsuranceChargeCategory_SubmitForm'
          ? validateSysAgriInsuranceChargeCategorySubmit(payload)
          : validateSysMedicalRecordChargeCategorySubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2485 (review 62 slice 3, A446/A447): form gốc bắt buộc
    // Loại + Nhóm thu phí lớn nhưng API không Require (repo
    // insert/update thẳng xt_sfdl_lx) — gọi thẳng /api/base tạo
    // quan hệ Loại/Nhóm null, sửa explicit rỗng xóa cũ, px/zt
    // lạ lọt Ent/ApplyFlag, keyValue lệch entity.Id đè bản ghi
    // khác. Ép required + px/zt/khóa phía server.
    if (action === 'SysChargeCategoryTypeRelation_SubmitForm') {
      const invalid = validateSysChargeCategoryTypeRelationSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2494 (review 65 slice 3, A362/A363): form gốc bắt buộc
    // Tên + Url nhưng API không Require (repo insert/update thẳng
    // Sys_Application) — gọi thẳng /api/base tạo ứng dụng Tên/Url
    // null, sửa explicit rỗng xóa cũ, zt lạ thành "0" lặng lẽ,
    // keyValue lệch entity.Id đè bản ghi khác. Ép required +
    // zt/khóa phía server.
    if (action === 'Application_SubmitForm') {
      const invalid = validateApplicationSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2497 (review 66 slice 3, A359/A360): form gốc bắt
    // buộc Tên phân loại + cấp 1/2 theo lưới + qxjb 0/1/2 +
    // cha theo nhóm lớn nhưng API không Require typeName/
    // qxjb (repo insert/update thẳng xt_kssType) — gọi thẳng
    // /api/base tạo tên null, qxjb lạ giữ qxjbmc tự khai,
    // khóa lệch ghi đè bản ghi khác, xóa khóa lệch dạng ép
    // chuỗi/csv, đọc cấp thiếu/lạ trả []/dòng mồ côi giả.
    // Ép required/enum/cha/khóa + đọc fail-closed phía server.
    if (
      action === 'AntibioticType_SubmitForm_AntibioticType' ||
      action === 'AntibioticType_DeleteData' ||
      action === 'AntibioticType_SelectGridList' ||
      action === 'AntibioticType_GetById' ||
      action === 'AntibioticType_GetSelectJson'
    ) {
      const invalid =
        action === 'AntibioticType_SubmitForm_AntibioticType'
          ? validateAntibioticTypeSubmit(payload)
          : action === 'AntibioticType_DeleteData'
            ? validateAntibioticTypeDelete(payload)
            : validateAntibioticTypeRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2465 (review 56 slice 2, A281/A282 + A283/A288): form
    // ủy quyền gốc bắt buộc Mã quyền/Tên quyền/Loại + select
    // điều kiện theo loại nhưng API không Require (repo chỉ
    // chặn trùng) — gọi thẳng /api/base tạo xt_qxkz mã/tên/
    // loại/giá trị null, rel_lxyw* lệch loại, sửa explicit
    // rỗng xóa cũ/đổi loại giữ derived cũ; UpdateAuthority
    // vắng AuthorityList giữ nguyên mà Success giả, gh/csv
    // lệch dạng ép lặng lẽ. Ép required + enum/derived/gh/csv
    // phía server; Relation_SubmitForm vẫn chặn typed dot-2518.
    if (action === 'SysMedicineAuthority_SubmitForm') {
      const invalid = validateSysMedicineAuthoritySubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2493 (review 65 slice 2, A283/A285/A288): đọc quan hệ
    // chưa validator — GetGridQx/GetAuthorityList gh vắng trả
    // []/cây checkstate 0 giả (lưu tiếp xóa hết ủy quyền),
    // GetFormJson thiếu khóa row null giả, keyword alias lệch
    // ưu tiên lặng lẽ, page/rows rác ép thầm. Ép gh/khóa/
    // keyword/page/rows fail-closed, chỉ giữ tham số gốc;
    // Relation_SubmitForm vẫn chặn typed dot-2518.
    if (
      action === 'SysMedicineAuthorityRelation_GetGridJson' ||
      action === 'SysMedicineAuthorityRelation_GetGridQx' ||
      action === 'SysMedicineAuthorityRelation_GetAuthorityList' ||
      action === 'SysMedicineAuthorityRelation_GetFormJson'
    ) {
      const invalid = validateSysMedicineAuthorityRelationRead(
        action,
        payload,
      );
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'SysMedicineAuthorityRelation_UpdateAuthority') {
      const invalid =
        validateSysMedicineAuthorityRelationUpdateAuthority(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2456 (review 53, GzybBaseInfo A073/A074): đọc danh mục
    // BHYT gốc chỉ 13 mã #XZNR nhưng API mã lạ trả bbh "0"/lưới
    // rỗng giả — gọi thẳng /api/base tbname thiếu/1304/bảng thô
    // qua lặng lẽ, key/page/rows rác ép thầm. Ép tbname/key/
    // page/rows fail-closed phía server, chỉ giữ tham số gốc;
    // ghi đối chiếu mã/BHYT ngoài vẫn chặn như cũ.
    if (
      action === 'GzybBaseInfo_GetVer' ||
      action === 'GzybBaseInfo_CatalogueData' ||
      action === 'GzybBaseInfo_GetGzybItemCode_MaxLsh'
    ) {
      const invalid = validateGzybBaseInfoRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2492 (review 65 slice 1, Combination A021/A029/A033/
    // A034): 7 action đọc đối mã BHYT type/dataSource lạ thành
    // qb/SQL rỗng/lưới rỗng giả, lọc lệch dạng thành chuỗi tìm
    // kiếm rác — ép enum/text/page/rows fail-closed phía server,
    // chỉ giữ tham số gốc; ghi đối chiếu BHYT vẫn chặn như cũ.
    if (
      action === 'Combination_GetYpxxList' ||
      action === 'Combination_GetMldzxxList' ||
      action === 'Combination_GetYpypxxList' ||
      action === 'Combination_GetClxxList' ||
      action === 'Combination_GetYbclxxList' ||
      action === 'Combination_GetXmxxList' ||
      action === 'Combination_GetYbxmxxList'
    ) {
      const invalid = validateCombinationRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2488 (review 63 slice 3, A295/A296): select gốc
    // listType ''/101/102 + zt ''/0/1 nhưng service LIKE
    // %listType%/%zt% nên gọi thẳng /api/base '10'/'%' khớp mọi
    // loại/cờ, page/rows rác ép thầm 1/20. Ép enum/text/page/
    // rows fail-closed phía server, chỉ giữ tham số gốc.
    if (action === 'SysMedicineElectronicPrescription_GetGridJson') {
      const invalid = validateSysMedicineElectronicPrescriptionRead(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2478 review60 (A060/A062 WardInfo): modal gốc luôn gửi
    // keyValue + wardList csv ('' = xóa hết) nhưng API vắng wardList
    // = xóa toàn bộ liên kết khoa-khu + Success, lệch dạng thành
    // bqCode rác — ép tường minh phía server như Staff ward.
    // dot-2511 review71 slice2: khóa alias keyValue/id + cắt
    // audit/field lạ ở submit; đọc GetWardInfo thiếu khoa trả []
    // giả + alias departmentId/keyValue ưu tiên lặng lẽ nên ép
    // khoa tường minh nhất quán, chỉ giữ departmentId.
    if (action === 'Department_GetWardInfo') {
      const invalid = validateDepartmentWardRead(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'Department_UpdateDeptWard') {
      const invalid = validateDepartmentWardSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'Department_SubmitForm') {
      const invalid = validateDepartmentSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2487 (review 63 slice 2, SysMedicalOrderFrequency
    // A253/A255/A256): GetFormJson thiếu/lệch khóa trả null giả,
    // DeleteForm khóa lệch chỉ Fail upstream, GetGridJson
    // keyword xung đột lặng lẽ ưu tiên — ép khóa yzpcId/keyValue
    // nguyên dương + keyword nhất quán phía server (SubmitForm
    // khóa/enum trong validateSysMedicalOrderFrequencySubmit).
    if (
      action === 'SysMedicalOrderFrequency_GetFormJson' ||
      action === 'SysMedicalOrderFrequency_DeleteForm' ||
      action === 'SysMedicalOrderFrequency_GetGridJson'
    ) {
      const invalid = validateSysMedicalOrderFrequencyRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2496 (review 66 slice 2, ChargeCategory A365/A366):
    // đọc/toggle chưa validator — GetTreeGridJson zt lạ thành
    // lưới rỗng giả, keyword alias lệch ưu tiên lặng lẽ,
    // GetFormJson thiếu khóa row null giả, GetTreeSelectJson
    // treeidFieldName lạ thành nhánh dlId (lưu dlId thay
    // dlCode), UpdateZt zt bất kỳ ghi thẳng entity. Ép
    // keyword/zt/khóa/treeidFieldName/page/rows fail-closed,
    // chỉ giữ tham số gốc; SubmitForm giữ validator dot-2457.
    if (
      action === 'ChargeCategory_GetTreeGridJson' ||
      action === 'ChargeCategory_GetFormJson' ||
      action === 'ChargeCategory_GetTreeSelectJson' ||
      action === 'ChargeCategory_UpdateZt'
    ) {
      const invalid = validateChargeCategoryRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2504 (review69 slice1, A035): đọc lưới/form hạng mục
    // thu phí chưa validator — keyword alias xung đột, zt lạ
    // lưới rỗng giả, sfdl object ép chuỗi, page/rows rác ép
    // thầm, GetFormJson thiếu khóa row null giả. Ép fail-closed
    // chỉ giữ tham số gốc (ChargeCategory đọc dot-2496).
    if (
      action === 'SysChargeItem_GetGridJson' ||
      action === 'SysChargeItem_GetFormJson'
    ) {
      const invalid = validateSysChargeItemRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2507 (review70 slice1, A042/A043): đọc lưới/form
    // thuốc + thư viện chung chưa validator — keyword alias
    // xung đột, zt/zxyfl lạ lưới rỗng giả, dlCode/zxyfl ghi
    // đè lặng lẽ, object ép chuỗi, page/rows rác ép thầm,
    // GetFormJson thiếu khóa null giả. Ép fail-closed chỉ giữ
    // tham số gốc từng action.
    if (
      action === 'SysMedicine_GetGridJson' ||
      action === 'SysMedicine_GetFormJson' ||
      action === 'CommonLibrary_GetGridJson' ||
      action === 'CommonLibrary_GetFormJson'
    ) {
      const invalid = validateSysMedicineRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2457 (review 53, CommonLibrary A035/A041/A042/A043/
    // A044): form thư viện chung submit sang entity controller
    // + Sync; API chỉ Ent overlay không Require required gốc —
    // gọi thẳng /api/base tạo bản ghi thiếu required/xóa cũ/
    // enum-số lệch dạng/Sync idList-Type lệch dạng. Ép required
    // từng form gốc phía server (ssdj/kssType1 điều kiện).
    const commonLibraryValidator =
      action === 'CommonLibrary_Sync'
        ? validateCommonLibrarySync
        : action === 'SysMedicine_SubmitForm'
          ? validateSysMedicineSubmit
          : action === 'SysMedicine_SubmitKssForm'
            ? validateSysMedicineKssSubmit
            : action === 'ChargeCategory_SubmitForm'
              ? validateChargeCategorySubmit
              : action === 'SysChargeItem_SubmitForm'
                ? validateSysChargeItemSubmit
                : action === 'SysMedicalOrderFrequency_SubmitForm'
                  ? validateSysMedicalOrderFrequencySubmit
                  : null;
    if (commonLibraryValidator) {
      const invalid = commonLibraryValidator(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2574 (review92 slice2 X-22/X-23): UpdateZt/SaveYbblValue
    // mới có validator dot-2468 đọc đúng case — alias EntityList=[]
    // đặt trước entityList hợp lệ qua BFF rồi API ExtraToken lấy
    // token rỗng đầu tiên xóa sạch Sh_Ybfyxzbl, XMBM/xmbm +
    // sfxmId/keyValue lệch mơ hồ đích ghi, dòng kèm Id/audit/
    // identity client khai lọt (service không ghi đè Id/
    // LastModifierCode/LastModifyTime). Ép allowlist param gốc +
    // alias khớp fail-closed TRƯỚC validator dot-2468 phía dưới
    // (lib sys-charge-item-audit-submit; nối dispatch là thật
    // cần, không nối thì validator không caller).
    if (
      action === 'SysChargeItem_UpdateZt' ||
      action === 'SysChargeItem_SaveYbblValue'
    ) {
      const invalid = validateSysChargeItemAuditWrite(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2468 (review 57, SysChargeItem A240/A452): UpdateZt
    // zt bất kỳ, SaveYbblValue entityList rỗng xóa cấu hình cũ,
    // GetYbbxblData keyValue rỗng trả lưới mẫu — ép fail-closed
    // đúng toggle 0/1 + lưới tỉ lệ 0-100 của view gốc.
    const sysChargeItemValidator =
      action === 'SysChargeItem_UpdateZt'
        ? validateSysChargeItemUpdateZt
        : action === 'SysChargeItem_SaveYbblValue'
          ? validateSysChargeItemSaveYbbl
          : action === 'SysChargeItem_GetYbbxblData'
            ? validateSysChargeItemYbbxblRead
            : null;
    if (sysChargeItemValidator) {
      const invalid = sysChargeItemValidator(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2469 (review 57, A276/A465): ủy quyền khoa dược
    // riêng không validator — p vắng/rỗng backend trả "" =
    // Success giả, keyValue/ypCode/p lệch dạng lọt PList/PDS.
    if (action === 'SysMedicine_SubmitEmpowermentPharmacyDepartment') {
      const invalid = validateSysMedicineEmpowermentSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2471 (review 58 slice 2, MedicineSupplier A396/A397):
    // form gốc bắt buộc Tên/Mã/Địa chỉ/Số điện thoại liên hệ/Mã
    // đầu chữ nhưng API không Require — gọi thẳng /api/base tạo
    // xt_ypgys mồ côi/xóa tên mã cũ/zt lạ thành 0 lặng lẽ. Ép
    // required + Bz/px/zt/khóa phía server.
    // dot-3052 pilot live vòng 41: đọc lưới/form nhà cung cấp
    // thuốc khóa/keyword/page-rows fail-closed phía BFF, không
    // để keyValue rác lọt upstream thành 502.
    if (
      action === 'MedicineSupplier_GetGridJson' ||
      action === 'MedicineSupplier_GetFormJson'
    ) {
      const invalid = validateMedicineSupplierRead(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    if (action === 'MedicineSupplier_SubmitForm') {
      const invalid = validateMedicineSupplierSubmit(payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2566 (review89 slice3 X-22/X-23): 5 action ghi
    // ReportManagement chưa validator, đi generic — API Ent VO
    // không Require, service int.Parse/Insert thẳng nên gọi
    // thẳng /api/base tạo báo cáo thiếu required/mồ côi, Type
    // lạ tạo trùng, ReportStatus bất kỳ ghi thẳng, entity kèm
    // audit/identity client khai lọt tới Ent. Ép required form
    // gốc + allowlist trường VO fail-closed (lib
    // report-management-submit; nối dispatch là thật cần, không
    // nối thì validator không caller).
    if (
      action === 'ReportManagement_SubmitForm' ||
      action === 'ReportManagement_SubmitFormMain' ||
      action === 'ReportManagement_ReportStopOrON' ||
      action === 'ReportManagement_ReportDel' ||
      action === 'ReportManagement_ReportDelMain'
    ) {
      const invalid = validateReportManagementWrite(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2568 (review90 slice2 X-22/X-23): 2 action ghi Consult
    // chưa validator, đi generic — API CreateExpert không kiểm
    // ksCode/khoa tồn tại (Insert xt_zs ksCode null/khoa mã mồ
    // côi, gh lạ giữa csv ghi dở), CreateNormal zssl thiếu/0 =
    // Success giả 0 phòng, payload phẳng kèm audit/identity/
    // entity-only client khai lọt tới API. Ép required form gốc
    // + allowlist param fail-closed (lib consult-submit; nối
    // dispatch là thật cần, không nối thì validator không caller).
    if (
      action === 'Consult_CreateExpertConsult' ||
      action === 'Consult_CreateNormalConsult'
    ) {
      const invalid = validateConsultWrite(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2571 (review91 slice2 X-22/X-23): 6 action ghi
    // Application/ModuleButton auth-organize chưa validator, đi
    // generic — ModuleButton_Update vắng orgList thành xóa sạch
    // ủy quyền, PList bỏ phần tử rỗng lặng, alias keyValue/id +
    // orgList lệch mơ hồ theo thứ tự khóa, payload kèm audit/
    // identity/itemType client khai lọt tới API. Ép param gốc
    // fail-closed (lib auth-organize-submit; nối dispatch là
    // thật cần, không nối thì validator không caller).
    if (
      action === 'Application_UpdateAuthOrganizeList' ||
      action === 'Application_AuthAllOrganize' ||
      action === 'Application_AuthCancelAllOrganize' ||
      action === 'ModuleButton_UpdateAuthOrganizeList' ||
      action === 'ModuleButton_AuthAllOrganize' ||
      action === 'ModuleButton_AuthCancelAllOrganize'
    ) {
      const invalid = validateAuthOrganizeWrite(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2601 (review101 slice2 X-22/X-23): 11 DeleteForm chưa
    // validator, đi generic — P/Key/KeyInt backend chọn lặng
    // alias đầu, mảng/bool/object ép chuỗi thành đích xóa, entity
    // kèm audit/identity + scope/list thừa lọt tới API. Ép đích
    // xóa duy nhất + allowlist {keyValue,entity?} fail-closed
    // (lib delete-form-submit; nối dispatch là thật cần, không
    // nối thì validator không caller; union khi merge: 1 import
    // sau auth-organize-submit + khối if này ngay sau khối
    // AuthOrganize, trước normalizePageParams).
    if (
      action === 'Organize_DeleteForm' ||
      action === 'Role_DeleteForm' ||
      action === 'Module_DeleteForm' ||
      action === 'ModuleButton_DeleteForm' ||
      action === 'SysMedicineStorageIOMode_DeleteForm' ||
      action === 'SysWardBed_DeleteForm' ||
      action === 'RehabChargeClassification_DeleteForm' ||
      action === 'RehabChargeItem_DeleteForm' ||
      action === 'ProductType_DeleteForm' ||
      action === 'ProductUnit_DeleteForm' ||
      action === 'ProductCrkfs_DeleteForm'
    ) {
      const invalid = validateDeleteFormWrite(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2604 (review102 slice2): 3 action ghi cuối chưa
    // validator — Department_UpdateYbUpload (vắng uploadYB API
    // ?? 0 hạ cờ BHYT lặng, cờ ngoài 0/1 lưu nguyên) + User
    // khóa/mở (P chọn lặng alias lệch, entity/audit/identity
    // thừa lọt tới API). Ép đích ghi duy nhất + uploadYB 0/1
    // tường minh + allowlist fail-closed (lib
    // department-user-submit; nối dispatch là thật cần, không
    // nối thì validator không caller; union khi merge: 1 import
    // sau delete-form-submit + khối if này ngay sau khối
    // DeleteForm, trước normalizePageParams).
    if (
      action === 'Department_UpdateYbUpload' ||
      action === 'User_DisabledAccount' ||
      action === 'User_EnabledAccount'
    ) {
      const invalid = validateDeptUserWrite(action, payload);
      if (invalid) {
        return applySessionCookie(
          req,
          resolution,
          NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
        );
      }
    }
    // dot-2533 (review78 X-12): page/rows chuẩn hóa mirror Page()
    // gốc (lib/pagination) — cả chuỗi query lẫn số POST, mặc định
    // rows=15 như backend (bỏ lệch 20), cap rows=500/page int32.
    normalizePageParams(payload);
    // dot-2412: marker chọn cơ sở của lưới nhân viên (xem
    // ORG_SCOPE_READ_ACTIONS) — luôn bỏ khỏi payload upstream;
    // chỉ đổi envelope khi org đích thuộc cây con của org phiên.
    let callCtx = ctx;
    const scopeRaw = payload.scopeOrganizeId;
    delete payload.scopeOrganizeId;
    if (typeof scopeRaw === 'string' && scopeRaw.trim()) {
      const scopeOrganizeId = scopeRaw.trim();
      if (
        (ORG_SCOPE_READ_ACTIONS.has(action) ||
          ORG_SCOPE_WRITE_ACTIONS.has(action)) &&
        scopeOrganizeId !== ctx.organizeId
      ) {
        const childRows = await callBase(
          'Organize_GetChildTreeSelectJson',
          {},
          ctx,
          'rows',
        );
        const childIds = childOrgIdsFromRows(childRows);
        if (!childIds || !childIds.has(scopeOrganizeId)) {
          return applySessionCookie(
            req,
            resolution,
            NextResponse.json(
              {
                ok: false,
                kind: 'ORG_SCOPE_FORBIDDEN',
                error:
                  'Cơ sở đã chọn không thuộc phạm vi tổ chức của phiên đăng nhập.',
              },
              { status: 403 },
            ),
          );
        }
        callCtx = { ...ctx, organizeId: scopeOrganizeId };
      }
    }
    const data = await callBase(action, payload, callCtx, kind);
    // dot-2865 (X-26): tự đổi mật khẩu qua /api/base thành công đã
    // xóa cờ DB — xóa cờ session BFF + operator SSO Redis để phiên
    // hết hạn chế ngay, không chờ login lại.
    if (action === 'User_SubmitPersonalPassword') {
      await clearMustChangeSession(req, resolution);
    }
    return clearStaffExportCookie(
      applySessionCookie(
        req,
        resolution,
        NextResponse.json({ ok: true, data, count: baseResultCount(data) }),
      ),
      staffExportCookieConsumed,
    );
  } catch (e) {
    // dot-3075 (pilot vòng 37/38): bảng/view vendor BHYT vắng
    // (xt_mldz, vw_gb_/G_yb_) — HOSP.API Fail tường minh
    // VENDOR_TABLE_MISSING, BFF map đúng 4 action đọc đối mã
    // thành rỗng + ghi chú thân thiện thay 502 đỏ; lỗi khác giữ
    // nguyên đường dưới (không nuốt lỗi DB, không giả dữ liệu).
    const vendorMissing = combinationVendorMissingEmpty(action, e);
    if (vendorMissing) {
      return clearStaffExportCookie(
        applySessionCookie(
          req,
          resolution,
          NextResponse.json({
            ok: true,
            data: vendorMissing.data,
            count: 0,
            kind: vendorMissing.kind,
            notice: vendorMissing.notice,
          }),
        ),
        staffExportCookieConsumed,
      );
    }
    return clearStaffExportCookie(
      applySessionCookie(
        req,
        resolution,
        NextResponse.json(
          { ok: false, error: friendlyErrorMessage(e, 'Không gọi được API gốc') },
          // dot-3064: DeleteForm FAIL nghiệp vụ 40004 -> 400,
          // lỗi hệ thống/mạng vẫn 502 (xem baseBffErrorStatus).
          { status: baseBffErrorStatus(action, e) },
        ),
      ),
      staffExportCookieConsumed,
    );
  }
}

export async function baseBffGet(req: NextRequest): Promise<NextResponse> {
  const params = Object.fromEntries(req.nextUrl.searchParams.entries());
  const { action, ...rest } = params;
  return dispatch(req, BASE_READ_ACTIONS, action ?? '', rest);
}

export async function baseBffPost(req: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    // dot-2416: guard adopt như dispatch — BFF hết hạn + SSO sống thì
    // 400 kèm Set-Cookie session mới, không văng 401.
    const resolution = await getOrAdoptSession(req);
    if (!resolution) {
      return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
    }
    return applySessionCookie(req, resolution, NextResponse.json({ ok: false, error: 'Tham số không hợp lệ (dữ liệu gửi lên không đúng định dạng)' }, { status: 400 }));
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    const resolution = await getOrAdoptSession(req);
    if (!resolution) {
      return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
    }
    return applySessionCookie(req, resolution, NextResponse.json({ ok: false, error: 'Tham số không hợp lệ (dữ liệu gửi lên phải là đối tượng)' }, { status: 400 }));
  }
  const { action, ...rest } = body as Record<string, unknown>;
  return dispatch(req, BASE_WRITE_ACTIONS, typeof action === 'string' ? action : '', rest);
}
