import type { BaseResultKind } from './base-api';

/**
 * Allowlist action BaseController (HOSP.API, dot-147) cho web-base-hosp — BFF chỉ
 * gọi action khai tại đây, GET cho đọc, POST cho ghi. Tên action theo contract
 * `<Controller>_<ActionGốc>` (vd SysMedicineUnit_GetGridJson), đối chiếu
 * CONVERSION-INVENTORY-2026-12-15 §3 (controller/action gốc .NET Base).
 * KHÔNG khai allowlist generic: User_SubmitRevisePassword (A351
 * đặt lại mật khẩu người khác — dot-2764 mở riêng trong base-bff
 * qua gate admin bộ ba + chặn reset IsRoot + audit, không đi
 * đường generic),
 * YibaoUploadApi/SyncYbyp (gọi BHYT ngoài),
 * SaveYpYb/SaveYpcl/SaveYpxm + SaveCodeConstrast (ghi đối chiếu BHYT),
 * Registor_GetAccessKey (lộ khóa truy cập),
 * DataMedicalInsurance (controller gốc chỉ có view, không action dữ liệu),
 * SysMedicineAuthorityRelation_SubmitForm (dot-2411 + dot-2518
 * review73 A289: Index/Form gốc không gọi — Form lưu
 * UpdateAuthority {gh, AuthorityList}; SubmitForm ghi entity thô
 * xt_qxkz_rel không kiểm gh/qxId/trùng, mở BFF là bypass cây gán
 * quyền; KHÔNG khai allowlist, BFF chặn tường minh typed
 * BLOCKED_DEAD_AT_ORIGIN + validator submit fail-closed trước
 * chặn, không fake form/UI caller bịa flow).
 * dot-160 mở thêm UI thật: SysChargeItem_SaveYbblValue (tỉ lệ BHYT, đảo
 * ngược được), Department_UpdateYbUpload (cờ UploadYB 1/0), và
 * Staff_OutpatientExport (xuất .xls, không ghi DB).
 */
// dot-2125 (partial-fix79, mẫu herp dot-2124): action trả List<Node>/
// IList<entity> theo spec BaseController (ItemsType_GetTreeJson +
// SysMedicineFormulation_GetDosageTree + RoleAuthorize_GetPermissionTree
// Select Node ToList, Project_TreeViewdata List<object> Node,
// SysMedicine_GetUsageFloat IList<SysMedicineUsageEntity>) khai 'rows'
// (BaseRowsSchema dot-2114, dot-2182 fail-closed dòng object/non-array);
// object đơn {image}/{valid}/{orgId,...} (Staff_GetFormPicture/
// Staff_CheckEamil/Consult_InitConsultInfo) khai 'row'. Giữ 'any':
// ReportManagement tree. Staff_OutpatientExport typed 'row'
// dot-2482 ({fileName,contentType,contentBase64}). Gzyb* typed
// dot-2456 (review 53); floating BHYT SysMedicine + GetItemDetails
// typed dot-2469 (review 57, null floating giữ nguyên).
export const BASE_READ_ACTIONS: Record<string, BaseResultKind> = {
  'Organize_GetGridJson': 'paged',
  'Organize_GetFormJson': 'row',
  'Organize_GetAuthOrganizeList': 'rows',
  'Organize_GetTreeSelectJson': 'rows',
  'Organize_GetChildTreeSelectJson': 'rows',
  'Organize_GetTreeGridJson': 'paged',
  'Department_GetTreeSelectJson': 'rows',
  'Department_GetTreeGridJson': 'paged',
  'Department_GetFormJson': 'row',
  'Department_GetWardInfo': 'rows',
  'Staff_GetGridJson': 'paged',
  'Staff_GetFormJson': 'row',
  'Staff_GetFormPicture': 'row',
  'Staff_GetStaffSelecotrTree': 'rows',
  'Staff_GetWardInfo': 'rows',
  'Staff_CheckEamil': 'row',
  'Staff_GetConsultInfo': 'rows',
  'Duty_GetGridJson': 'paged',
  'Duty_GetFormJson': 'row',
  'Duty_GetDutyList': 'rows',
  'Role_GetGridJson': 'paged',
  'Role_GetFormJson': 'row',
  'Role_GetRoleList': 'rows',
  'RoleAuthorize_GetPermissionTree': 'rows',
  'User_GetGridJson': 'paged',
  'User_GetFormJson': 'row',
  'User_GetSysUserSelectorTree': 'rows',
  'User_GetPharmacyTree': 'rows',
  'Module_GetTreeSelectJson': 'rows',
  'Module_GetTreeGridJson': 'paged',
  'Module_GetFormJson': 'row',
  'ModuleButton_GetGridJson': 'paged',
  'ModuleButton_GetFormJson': 'row',
  'Application_GetGridJson': 'paged',
  'Application_GetFormJson': 'row',
  'Combination_GetYpxxList': 'paged',
  'Combination_GetMldzxxList': 'paged',
  'Combination_GetYpypxxList': 'paged',
  'Combination_GetClxxList': 'paged',
  'Combination_GetYbclxxList': 'paged',
  'Combination_GetXmxxList': 'paged',
  'Combination_GetYbxmxxList': 'paged',
  'Project_TreeViewdata': 'rows',
  'Project_GetProjectMx': 'rows',
  'Project_GetXmandYp': 'rows',
  'Project_GetMlByKmdm': 'rows',
  'Project_GetSjdm': 'rows',
  'ItemsData_GetSelectJson': 'rows',
  'ItemsData_GetGridJson': 'paged',
  'ItemsData_GetFormJson': 'row',
  'ItemsType_GetTreeSelectJson': 'rows',
  'ItemsType_GetTreeJson': 'rows',
  'ItemsType_GetTreeGridJson': 'paged',
  'ItemsType_GetFormJson': 'row',
  'SysGlobalConfig_GetGridJson': 'paged',
  'SysGlobalConfig_GetFormJson': 'row',
  'Registor_GetRegistorList': 'paged',
  'Registor_GetRegistorForm': 'row',
  'ReportManagement_GetReportMXTree': 'any',
  // dot-2401: GetReportMXData tra VO don FirstOrDefault (khong phai
  // list) nen 'any' nhu GetReportMXTree; parser report.ts fail-closed.
  'ReportManagement_GetReportMXData': 'any',
  'ReportManagement_GetReportTree': 'any',
  'CommonLibrary_GetGridJson': 'paged',
  'CommonLibrary_GetPcSelectJson': 'rows',
  'CommonLibrary_GetFormJson': 'row',
  'Consult_GetDeptList': 'rows',
  'Consult_GetConsultListByDept': 'rows',
  'Consult_InitConsultInfo': 'row',
  'Consult_GetExpertListByDept': 'rows',
  'SysNation_GetGridJson': 'paged',
  'SysNation_GetFormJson': 'row',
  'SysNationality_GetGridJson': 'paged',
  'SysNationality_GetFormJson': 'row',
  'SysDiagnosis_GetGridJson': 'paged',
  'SysDiagnosis_SurgeryGetGridJson': 'paged',
  'SysDiagnosis_SurgeryUpGetGridJson': 'row',
  'SysDiagnosis_GetFormJson': 'row',
  'SysTCMSyndrome_GetGridJson': 'paged',
  'SysTCMSyndrome_GetFormJson': 'row',
  'SysMedicineUsage_GetGridJson': 'paged',
  'SysMedicineUsage_GetFormJson': 'row',
  'SysMedicineFormulation_GetGridJson': 'paged',
  'SysMedicineFormulation_GetFormJson': 'row',
  'SysMedicineFormulation_GetDosageTree': 'rows',
  'SysMedicineFormulation_GetListSelectJson': 'rows',
  'SysMedicineUnit_GetGridJson': 'paged',
  'SysMedicineUnit_GetFormJson': 'row',
  'SysMedicineUnit_GetListSelectJson': 'rows',
  'SysMedicineClassification_GetListSelectJson': 'rows',
  'SysMedicineClassification_GetGridJson': 'paged',
  'SysMedicineClassification_GetFormJson': 'row',
  'SysMedicineStorageIOMode_GetGridJson': 'paged',
  'SysMedicineStorageIOMode_GetFormJson': 'row',
  'SysMedicine_GetGridJson': 'paged',
  'SysMedicine_GetFormJson': 'row',
  'SysMedicine_GetFloatingYPXXJson': 'rows',
  'SysMedicine_GetYbName': 'rows',
  'SysMedicine_GetFloatingYPXNHXXJson': 'rows',
  'SysMedicine_GetPcSelectJson': 'rows',
  'SysMedicine_GetKssById': 'row',
  'SysMedicine_GetAllYfbm': 'rows',
  'SysMedicine_GetEmpowermentPharmacyDepartment': 'rows',
  'SysMedicine_GetItemDetailsByCode': 'row',
  'SysMedicine_GetUsageFloat': 'rows',
  'MedicineSupplier_GetGridJson': 'paged',
  'MedicineSupplier_GetFormJson': 'row',
  'PharmacyDepartment_GetGridJson': 'paged',
  'PharmacyDepartment_GetFormJson': 'row',
  'PharmacyDepartment_GetOpenMedicineGridJson': 'paged',
  'PharmacyDepartment_GetOpenMedicineFormJson': 'row',
  'PharmacyWindow_GetWindowsInformation': 'paged',
  'PharmacyWindow_GetFormJson': 'row',
  'PharmacyWindow_PharmacyDepartmentList': 'rows',
  'AntibioticType_SelectGridList': 'paged',
  'AntibioticType_GetById': 'row',
  'AntibioticType_GetSelectJson': 'rows',
  'SysMedicineElectronicPrescription_GetGridJson': 'paged',
  'ChargeCategory_GetTreeSelectJson': 'rows',
  'ChargeCategory_GetTreeGridJson': 'paged',
  'ChargeCategory_GetFormJson': 'row',
  'SysChargeClassification_GetTreeSelectJson': 'rows',
  'SysChargeClassification_GetTreeGridJson': 'paged',
  'SysChargeClassification_GetFormJson': 'row',
  'SysChargeItem_GetGridJson': 'paged',
  'SysChargeItem_GetFormJson': 'row',
  'SysChargeItem_GetYbbxblData': 'rows',
  'SysChargeCategoryTypeRelation_GetGridJson': 'paged',
  'SysChargeCategoryTypeRelation_GetFormJson': 'row',
  'SysMedicalOrderFrequency_GetGridJson': 'paged',
  'SysMedicalOrderFrequency_GetFormJson': 'row',
  'SysAgriInsuranceChargeCategory_GetListSelectJson': 'rows',
  'SysAgriInsuranceChargeCategory_GetGridJson': 'paged',
  'SysAgriInsuranceChargeCategory_GetFormJson': 'row',
  'SysMedicalRecordChargeCategory_GetListSelectJson': 'rows',
  'SysMedicalRecordChargeCategory_GetGridJson': 'paged',
  'SysMedicalRecordChargeCategory_GetFormJson': 'row',
  'SysMedicineAuthority_GetGridJson': 'paged',
  'SysMedicineAuthority_GetFormJson': 'row',
  'SysMedicineAuthorityRelation_GetGridJson': 'paged',
  'SysMedicineAuthorityRelation_GetGridQx': 'rows',
  'SysMedicineAuthorityRelation_GetFormJson': 'row',
  'SysMedicineAuthorityRelation_GetAuthorityList': 'rows',
  'Ward_GetGridJson': 'paged',
  'Ward_Selectzccx': 'rows',
  'Ward_GetFormJson': 'row',
  'SysWardRoom_GetGridJson': 'paged',
  'SysWardRoom_GetFormJson': 'row',
  'SysWardRoom_GetWardRoomValidSelect': 'rows',
  'SysWardBed_GetWardBindSelect': 'rows',
  'SysWardBed_GetGridJson': 'paged',
  'SysWardBed_GetFormJson': 'row',
  // dot-2456 (review 53): {maxlsh}/{bbh} object đơn typed 'row'
  // (base-api GzybMaxLshSchema/GzybVerSchema), thôi 'any'.
  'GzybBaseInfo_GetGzybItemCode_MaxLsh': 'row',
  'GzybBaseInfo_GetVer': 'row',
  'GzybBaseInfo_CatalogueData': 'paged',
  'RehabChargeClassification_GetRehabChargeClassificationList': 'paged',
  'RehabChargeClassification_GetFormJson': 'row',
  'RehabChargeItem_GetsfflBindSelect': 'rows',
  'RehabChargeItem_GetRehabChargeItemList': 'paged',
  'RehabChargeItem_GetFormJson': 'row',
  'RehabChargeItemComparison_GetRehabChargeItemComparisonList': 'paged',
  'RehabChargeItemComparison_GetFormJson': 'row',
  'RehabChargeItemComparison_GetRehabBindSelect': 'rows',
  'RehabChargeItemComparison_GetHisBindSelect': 'rows',
  'ProductType_GetTypeGridJson': 'paged',
  'ProductType_GetFormJson': 'row',
  'ProductType_GetPatientTreeSelectJson': 'rows',
  'ProductUnit_GetUnitGridJson': 'paged',
  'ProductUnit_GetProductUnitSelectJson': 'rows',
  'ProductUnit_GetFormJson': 'row',
  'ProductCrkfs_GetCrkfsGridJson': 'paged',
  'ProductCrkfs_GetFormJson': 'row',
};

export const BASE_WRITE_ACTIONS: Record<string, BaseResultKind> = {
  'Organize_DeleteForm': 'ack',
  'Organize_SubmitForm': 'ack',
  'Department_SubmitForm': 'ack',
  'Department_UpdateDeptWard': 'ack',
  'Department_UpdateYbUpload': 'ack',
  'Staff_SubmitForm': 'ack',
  // dot-2794 (review143 A211/A208): upload ảnh chữ ký lưu thật
  // base64 có trần (validator strict staff-submit + backend
  // validate lại), không multipart/file vật lý như gốc.
  'Staff_FileUpLoad': 'ack',
  'Staff_UpdateStaffConsult': 'ack',
  'Staff_UpdateStaffDuty': 'ack',
  'Staff_UpdateStaffWard': 'ack',
  'Staff_OutpatientExport': 'row',
  'Duty_SubmitForm': 'ack',
  'Role_DeleteForm': 'ack',
  'Role_SubmitForm': 'ack',
  'Role_SubmitRoleUser': 'ack',
  'User_DisabledAccount': 'ack',
  'User_EnabledAccount': 'ack',
  'User_SubmitForm': 'ack',
  'User_SubmitPersonalPassword': 'ack',
  'User_UpdateUserRole': 'ack',
  'User_SubmitUserStaff': 'ack',
  'User_SubmitUserYfbm': 'ack',
  'Module_DeleteForm': 'ack',
  'Module_SubmitForm': 'ack',
  'ModuleButton_AuthAllOrganize': 'ack',
  'ModuleButton_AuthCancelAllOrganize': 'ack',
  'ModuleButton_DeleteForm': 'ack',
  'ModuleButton_SubmitForm': 'ack',
  'ModuleButton_UpdateAuthOrganizeList': 'ack',
  'Application_AuthAllOrganize': 'ack',
  'Application_AuthCancelAllOrganize': 'ack',
  'Application_SubmitForm': 'ack',
  'Application_UpdateAuthOrganizeList': 'ack',
  'Project_InsertProjectMx': 'ack',
  'Project_UpdateProjectMx': 'ack',
  'Project_DeleteMl': 'ack',
  'Project_InsertMl': 'ack',
  'Project_UpdateMl': 'ack',
  'ItemsData_SubmitForm': 'ack',
  'ItemsType_SubmitForm': 'ack',
  'SysGlobalConfig_SubmitForm': 'ack',
  'Registor_SubmitForm': 'ack',
  'ReportManagement_ReportDel': 'ack',
  'ReportManagement_ReportDelMain': 'ack',
  'ReportManagement_ReportStopOrON': 'ack',
  'ReportManagement_SubmitForm': 'ack',
  'ReportManagement_SubmitFormMain': 'ack',
  'CommonLibrary_Sync': 'ack',
  'Consult_CreateExpertConsult': 'ack',
  'Consult_CreateNormalConsult': 'ack',
  'SysNation_SubmitForm': 'ack',
  'SysNationality_SubmitForm': 'ack',
  'SysDiagnosis_SubmitForm': 'ack',
  'SysDiagnosis_SurSubmitForm': 'ack',
  'SysTCMSyndrome_SubmitForm': 'ack',
  'SysMedicineUsage_DeleteForm': 'ack',
  'SysMedicineUsage_SubmitForm': 'ack',
  'SysMedicineFormulation_SubmitForm': 'ack',
  'SysMedicineFormulation_SubmitUsage': 'ack',
  'SysMedicineUnit_SubmitForm': 'ack',
  'SysMedicineClassification_SubmitForm': 'ack',
  'SysMedicineStorageIOMode_DeleteForm': 'ack',
  'SysMedicineStorageIOMode_SubmitForm': 'ack',
  'SysMedicine_SubmitEmpowermentPharmacyDepartment': 'ack',
  'SysMedicine_SubmitKssForm': 'ack',
  'SysMedicine_SubmitForm': 'ack',
  'MedicineSupplier_SubmitForm': 'ack',
  'PharmacyDepartment_OpenMedicineSubmitForm': 'ack',
  'PharmacyDepartment_SubmitForm': 'ack',
  'PharmacyWindow_SubmitForm': 'ack',
  'AntibioticType_DeleteData': 'ack',
  'AntibioticType_SubmitForm_AntibioticType': 'ack',
  'ChargeCategory_SubmitForm': 'ack',
  'ChargeCategory_UpdateZt': 'ack',
  'SysChargeClassification_SubmitForm': 'ack',
  'SysChargeItem_SubmitForm': 'ack',
  'SysChargeItem_UpdateZt': 'ack',
  'SysChargeItem_SaveYbblValue': 'ack',
  'SysChargeCategoryTypeRelation_SubmitForm': 'ack',
  'SysMedicalOrderFrequency_DeleteForm': 'ack',
  'SysMedicalOrderFrequency_SubmitForm': 'ack',
  'SysAgriInsuranceChargeCategory_SubmitForm': 'ack',
  'SysMedicalRecordChargeCategory_SubmitForm': 'ack',
  'SysMedicineAuthority_SubmitForm': 'ack',
  'SysMedicineAuthorityRelation_UpdateAuthority': 'ack',
  'Ward_SubmitForm': 'ack',
  'SysWardRoom_SubmitForm': 'ack',
  'SysWardBed_DeleteForm': 'ack',
  'SysWardBed_SubmitForm': 'ack',
  'RehabChargeClassification_DeleteForm': 'ack',
  'RehabChargeClassification_SubmitForm': 'ack',
  'RehabChargeItem_DeleteForm': 'ack',
  'RehabChargeItem_SubmitForm': 'ack',
  'RehabChargeItemComparison_DeleteForm': 'ack',
  'RehabChargeItemComparison_SubmitForm': 'ack',
  'ProductType_DeleteForm': 'ack',
  'ProductType_SubmitForm': 'ack',
  'ProductUnit_DeleteForm': 'ack',
  'ProductUnit_SubmitForm': 'ack',
  'ProductCrkfs_DeleteForm': 'ack',
  'ProductCrkfs_SubmitForm': 'ack',
};

/** Trường identity/envelope client không được khai (BFF tự truyền từ session).
 * dot-285: khóa thường hóa chữ thường, so không phân biệt hoa-thường như
 * Sett/MRMS/OR/PDS (dot-244) — backend .NET bind JSON không phân biệt
 * hoa-thường nên `ORGANIZEID`/`creatorcode` lồng trong entity vẫn phải bỏ. */
export const BASE_FORBIDDEN_FIELDS = new Set([
  'appid', 'token', 'tokentype', 'timestamp',
  'organizeid', 'toporganizeid',
  'usercode', 'rygh', 'username', 'creatorcode', 'lastmodifiercode', 'orgscope',
  // dot-2547 (review83 X-23): audit thời gian cũng do backend đóng
  // (EntityBase.Create/Modify), ForceIdentity chỉ ép mã người/org —
  // client khai createtime/lastmodifytime (kể cả lồng entity/mảng,
  // khác hoa/thường) bị cắt như creatorcode, thay vì từng validator
  // tự cắt tay. Không caller UI nào gửi hai trường này làm tham số
  // nghiệp vụ (chỉ cột hideInForm hiển thị).
  'createtime', 'lastmodifytime',
  // dot-2553 (review85 X-09): identity operator còn lại mà
  // HOSP.API SeedOperatorContext từng đọc từ body (deptCode/
  // deptName) + cờ quyền/vai trò OperatorModel — client khai
  // không được thành danh tính/quyền operator phía domain.
  // Không caller UI nào gửi các trường này làm param nghiệp vụ
  // qua /api/base (menu/authority đi đường BFF riêng từ session).
  // userId/staffId xử lý riêng theo action ở sanitizeBasePayload
  // vì 6 action gốc dùng chúng làm param nghiệp vụ cấp cao nhất.
  'deptcode', 'deptname', 'departmentcode', 'departmentname',
  'isroot', 'isadministrator', 'ishospadministrator',
  'roleidlist', 'rolecodelist', 'yfbmcodelist',
]);

/**
 * dot-2553 (review85 X-09): action gốc dùng userId/staffId cấp
 * cao nhất làm param nghiệp vụ (đối chiếu HOSP.API P(r,...)):
 * Role_GetRoleList/User_SubmitUserStaff/User_SubmitUserYfbm đọc
 * userId đích; Duty_GetDutyList/Staff_GetWardInfo/
 * Staff_GetConsultInfo/Staff_FileUpLoad (dot-2794) đọc staffId
 * đích. Ngoài các action này,
 * userId/staffId client khai chỉ còn tác dụng giả danh tính
 * operator ở SeedOperatorContext (UserId/StaffId) nên phải cắt;
 * lồng entity/mảng cắt ở mọi action như identity khác.
 */
export const BASE_USER_ID_PARAM_ACTIONS = new Set([
  'Role_GetRoleList',
  'User_SubmitUserStaff',
  'User_SubmitUserYfbm',
]);
export const BASE_STAFF_ID_PARAM_ACTIONS = new Set([
  'Duty_GetDutyList',
  'Staff_GetWardInfo',
  'Staff_GetConsultInfo',
  // dot-2794: staffId đích của FileUpLoad gốc (staffId, orgId).
  'Staff_FileUpLoad',
]);

/** dot-522 (carry C2 dot-516): đệ quy cả mảng lồng trong mảng
 * (`[[{organizeId}]]`) — trước đây chỉ object trực tiếp trong mảng mới
 * được lọc, identity lồng sâu hơn giữ nguyên lên upstream. Mỗi cấp mảng
 * vẫn giới hạn 1000 phần tử; primitive giữ nguyên như hành vi cũ. */
function sanitizeArray(arr: unknown[], key: string): unknown[] {
  if (arr.length > 1000) throw new Error(`Tham số ${key} quá nhiều phần tử`);
  return arr.map((item) => {
    if (Array.isArray(item)) return sanitizeArray(item, key);
    if (item && typeof item === 'object') {
      return sanitizeRecord(item as Record<string, unknown>);
    }
    return item;
  });
}

interface SanitizeTopAllow {
  appId?: boolean;
  userId?: boolean;
  staffId?: boolean;
}

function sanitizeRecord(
  input: Record<string, unknown>,
  allowTop: SanitizeTopAllow = {},
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    const lower = k.toLowerCase();
    // dot-2398: ngoại lệ — appid cấp cao nhất của
    // Organize_GetAuthOrganizeList (xem sanitizeBasePayload); mọi
    // field cấm khác và appid lồng sâu vẫn bỏ như cũ.
    if (allowTop.appId && lower === 'appid') {
      if (typeof v === 'string' && v.length <= 200_000) out[k] = v;
      else if (typeof v === 'number' || typeof v === 'boolean') out[k] = v;
      continue;
    }
    // dot-2553 X-09: userId/staffId chỉ giữ ở cấp cao nhất của
    // đúng action param nghiệp vụ; còn lại (kể cả lồng sâu, vì
    // đệ quy không truyền allowTop) cắt như identity cấm.
    if (lower === 'userid' && !allowTop.userId) continue;
    if (lower === 'staffid' && !allowTop.staffId) continue;
    if (BASE_FORBIDDEN_FIELDS.has(lower)) continue;
    if (v === undefined || v === null) continue;
    if (typeof v === 'string') {
      if (v.length > 200_000) throw new Error(`Tham số ${k} quá dài`);
      // Ngày rỗng bỏ khỏi payload: backend DateTime? binding '' fail (dot-145).
      if (v === '' && /(sj|rq|time|date)$/i.test(k)) continue;
      out[k] = v;
    } else if (typeof v === 'number' || typeof v === 'boolean') {
      out[k] = v;
    } else if (Array.isArray(v)) {
      // dot-183 + dot-522: entity trong mảng/object lồng (kể cả mảng
      // lồng mảng) cũng bỏ identity client khai.
      out[k] = sanitizeArray(v, k);
    } else if (typeof v === 'object') {
      // entity lồng nhau cũng phải bỏ identity/OrganizeId client khai.
      out[k] = sanitizeRecord(v as Record<string, unknown>);
    }
  }
  return out;
}

/** Lọc payload client: bỏ trường cấm (kể cả trong entity), ngày rỗng, giới hạn kích thước.
 * dot-2398 (verify388 mục 5): `appid` là identity envelope bị cấm toàn
 * cục, nhưng với Organize_GetAuthOrganizeList nó là param nghiệp vụ gốc
 * Areas (Organizes.cshtml {appid:keyValue} -> GetAuthOrganizeList(appid),
 * HOSP.API P(r,"appid","appId") chọn nhánh Areas mọi tổ chức zt=1 +
 * checkstate; thiếu appid rơi nhánh non-Areas trả [] giả trên demo).
 * Chỉ action này được giữ appid/appId ở cấp cao nhất; action khác và
 * appid lồng entity/mảng vẫn strip, field cấm còn lại giữ nguyên.
 * dot-2553 (review85 X-09): cùng cơ chế ngoại lệ cấp cao nhất cho
 * userId/staffId ở đúng 6 action param nghiệp vụ gốc (xem
 * BASE_USER_ID_PARAM_ACTIONS/BASE_STAFF_ID_PARAM_ACTIONS); action
 * khác/thiếu action và lồng entity/mảng đều cắt, không cho client
 * giả UserId/StaffId operator qua SeedOperatorContext. */
export function sanitizeBasePayload(
  input: Record<string, unknown>,
  action?: string,
): Record<string, unknown> {
  return sanitizeRecord(input, {
    appId: action === 'Organize_GetAuthOrganizeList',
    userId: action !== undefined && BASE_USER_ID_PARAM_ACTIONS.has(action),
    staffId: action !== undefined && BASE_STAFF_ID_PARAM_ACTIONS.has(action),
  });
}
