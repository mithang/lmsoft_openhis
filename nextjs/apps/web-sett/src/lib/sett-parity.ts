import { stripDeniedDynamicColumns } from './dynamic-columns';
import { settApiUrl } from './env';
import { settErrorMessage } from './settapi';
import { bffNoteText, bffObject } from './bff-envelope';

/**
 * dot-154 Sett parity phần 1 — BFF client gọi Sett.API /api/Parity/{action}.
 * Allowlist đúng 415 action (149 dot-154..157 + 266 dot-158) backend ParityService; ngoài allowlist BFF trả 403.
 * OrganizeId/operator do BFF inject từ session, client không override được
 * (strip các key identity khỏi params trước khi gửi).
 */
export const SETT_PARITY_ACTIONS = [
  'OutpatientReg_SelectRegisterlist',
  'OutpatientReg_GetRegListJson',
  'OutpatientReg_PatSearchInfo',
  'OutpatientReg_GetRegScheduleList',
  'OutpatientReg_Save',
  'CancelOutpatientReg_SaveCancelRegister',
  'OutpatCharge_GetpatientAccountList',
  'OutpatCharge_GetpatientAccountInfo',
  'OutpatCharge_GetUnSettedPrescriptionBymzh',
  'OutpatCharge_GetOutpatientSettDetailGridJson',
  'OutpatCharge_GetSettPatientInfo',
  'Inpatient_GetInpatientListJson',
  'Inpatient_GridInPatientGridJson',
  'Inpatient_SaveAdmission',
  'Inpatient_CancelAdmission',
  'AccountManage_PatSearchInfo',
  'AccountManage_GetZhyeByPatid',
  'AccountManage_GetBasicZhInfoJson',
  'AccountManage_AddReserveAccount',
  'AccountManage_PayDepositPost',
  'AccountManage_ExitDepositPost',
  'DischargeSettle_GetZybrInfo',
  'DischargeSettle_GetInpatientSettleStatusDetail',
  'DischargeSettle_GetDetailedQuery',
  'DischargeSettle_GetHospPreSettInfo',
  'BookkeepInHos_GetGridJson',
  'BookkeepInHos_GetAccountingStatusDetail',
  'OutpatientReg_SaveChargeFee',
  'OutpatCharge_CancelCharge',
  'OutpatCharge_SubmitForm',
  'Refund_btnQueryFph',
  'Refund_GetMZJSByJsnm',
  'Refund_GetGridViewMxByJsnm',
  'Refund_btnReturn',
  'InpatientRefund_InpatientRefundQuery',
  'InpatientRefund_SaveRefund',
  'DischargeSettle_SaveSettle',
  'DischargeSettle_DoCancel',
  'DaySettle_GetDaySettListJson',
  'DaySettle_GetLastDaySettTime',
  'DaySettle_SaveOutpatientDaySettle',
  'DaySettle_SaveInpatientDaySettle',
  'DaySettle_CancleDaySettleInfo',
  'Report_GetRevenueByDay',
  'Report_GetRevenueByDept',
  'Report_GetRevenueByMonth',
  'SystemManage_GetCatalogList',
  // dot-156 phần 3
  'PatientCenter_PatSearchInfo',
  'PatientCenter_PatZyInfo',
  'PatientCenter_GetFeeInfoGridList',
  'PatientCenter_GetFeeInfobySfdl',
  'PatientCenter_GetAdvancePayment',
  'PatientCenter_GetZdGridList',
  'HospiterRes_GetGridJson',
  'HospiterRes_GetFormJson',
  'HospiterRes_SubmitForm',
  'HospiterRes_GetCardNoInfo',
  'HospiterRes_SubmitCard',
  'HospiterRes_CardVoids',
  'KPI_MedicalOrg_GetConfigGridJson',
  'KPI_MedicalOrg_SubmitConfig',
  'KPI_MedicalOrg_DeleteConfig',
  'KPI_MedicalOrg_CheckIsGenerated',
  'KPI_MedicalOrg_DoGenerate',
  'KPI_Therapeutist_GetConfigGridJson',
  'KPI_Therapeutist_SubmitConfig',
  'KPI_Therapeutist_DeleteConfig',
  'KPI_Therapeutist_CheckIsGenerated',
  'KPI_Therapeutist_DoGenerate',
  'CommercialInsurance_GetListJson',
  'CommercialInsurance_SubmitForm',
  'CommercialInsurance_DeleteForm',
  'CommercialInsuranceFiling_SelectList',
  'CommercialInsuranceFiling_SubmitForm',
  'CommercialInsuranceFiling_DeleteForm',
  'MedicalInsurance_SelectFilingList',
  'MedicalInsurance_SubmitForm',
  'MedicalInsurance_DeleteForm',
  'FeeConfirm_GetFeeList',
  'SystemManage_SubmitCatalog',
  'SystemManage_DeleteCatalog',
  'SystemManage_GetConfigList',
  'SystemManage_SubmitConfig',
  'BusinessManage_SelectRegChargeQuery',
  'BusinessManage_GetRecordsByJsnm',
  'DeanInquiry_GetDailySummary',
  'DeanInquiry_GetDeptRanking',
  'DeanInquiry_GetDoctorRanking',
  'Highcharts_GetVisitNum',
  'Highcharts_GetInpatientVisitNum',
  'Therapeutist_GetStaffHourList',
  'NonTreatment_SelectPatientInfo',
  'NonTreatment_SelectList',
  'IssueTreat_GetListJson',
  'IssueTreat_Involid',
  'SystemSecurity_GetLogList',
  'DRG_GetUploadList',
  'DRG_Upload',
  // dot-157 phần 4
  'Treatment_Tjchaxun','Treatment_Codecx','Treatment_tianjia','Treatment_deleteid','Treatment_deletemc',
  'MicroPay_GetTradeInfo','MicroPay_MicroTradeQuery','MicroPay_TradeRefundList','MicroPay_MicroPaySubmit','MicroPay_Opr_TradeRefund',
  'Echarts_SelectPerformanceIndicator','Echarts_PerformanceMonthIndicator',
  'HospiterRes_CatalogueData','HospiterRes_GetBrxzbyxzlx','HospiterRes_S03submit','HospiterRes_S04submit','HospiterRes_S06submit','HospiterRes_XnhCancelRybl',
  'DealGuiAnNotConfirm_GetJyyzmByJylsh',
  'FilterIP_GetGridJson','FilterIP_SubmitForm','FilterIP_DeleteForm',
  'DbBackup_GetGridJson','DbBackup_SubmitForm','DbBackup_DownloadBackup',
  'SysRole_GetGridJson','SysRole_SubmitForm','SysRole_DeleteForm',
  'OutPatient_LoadPatientInfo','OutPatient_SelectZdList','OutPatient_GetOutpatientFees','OutPatient_GetSettledFeesList','OutPatient_GetLastSettleInfo','OutPatient_GetJZXH',
  'OutpatientRegSchedule_GetList','OutpatientRegSchedule_SubmitForm','OutpatientRegSchedule_DeleteForm','OutpatientRegSchedule_GetStaffByDutyCode',
  'TherapeutistCompleteList_GetGridJson','TherapeutistCompleteList_GetStaffReport','TherapeutistCompleteList_GetAllRehabDoctor',
  'SysPatientMedicalRecord_GetTreeGridJson','SysPatientMedicalRecord_GetFormJson','SysPatientMedicalRecord_SubmitForm','SysPatientMedicalRecord_DeleteForm',
  'SiteStatistics_GetIndexGridJson','SiteStatistics_GetMoneyDetailGridJson','SiteStatistics_updateshzt','SiteStatistics_DeleteForm',
  'NonTreatment_SaveBilling','NonTreatment_SaveRefund',
  // dot-158 phần 5
  'BusinessRanking_GetMzysgzl','BusinessRanking_GetMzkssr','BusinessRanking_GetZyywks',
  'BusinessRanking_GetYsyw','DailyUpdates_GetQysr','DailyUpdates_GetJRDTBanner',
  'DailyUpdates_GetJrdt','DailyUpdates_GetMzcf','DailyUpdates_GetMzfy',
  'DailyUpdates_GetZyzcl','DailyUpdates_GetMzghtj','DailyUpdates_GetZyhztj',
  'DrugTracking_GetDrugTracking','DrugTracking_Profitandlossranking','DrugTracking_DoctorBillingRanking',
  'ConsumableTracking_Consumablestatistics','ConsumableTracking_DoctorBillingJHCRanking','ConsumableTracking_ProfitandlossrankingHC',
  'HospitalizationWorkload_Consumablestatistics','HospitalizationWorkload_ConsumePersonNumber','HospitalizationWorkload_DepartmentWorkload',
  'HospitalizationWorkload_StaffWorkload','InpatientCostAnalysis_GetTitleData','InpatientCostAnalysis_ZYFYFX_KSFYFXDTO',
  'InpatientCostAnalysis_GetCYHZFYFData','InpatientCostAnalysis_GetCYHZFYFTJData','OutpatientBenefits_GetMzxymx',
  'OutpatientBenefits_GetYsxy','OutpatientBenefits_GetLsqs','OutpatientBenefits_GetKSXYPM',
  'OutpatientComprehensiveAnalysis_GetTitleData','OutpatientComprehensiveAnalysis_GetMzhzfx','OutpatientCostAnalysis_GetMzfyflfx',
  'OutpatientCostAnalysis_GetMzfyflfx_tb','OutpatientCostAnalysis_GetHzrjfyfx','OutpatientCostAnalysis_GetHzrjfyfx_tb',
  'OutpatientWorkload_GetMzksgzl','OutpatientWorkload_GetYsgzl','DataAnalysis_GetSummary',
  'ExpenseManage_GetSummary','HighchartsCommon_GetSalaryNumCompared','PatientCharacteristics_GetTreeGridJson',
  'PatientCharacteristics_GetTreeSelectJson','PatientCharacteristics_GetFormJson','PatientCharacteristics_SubmitForm',
  'PatientCharacteristics_DeleteForm','SysChargeCategory_GetListJson','SysChargeCategory_GetsfdlJson',
  'SysChargeMajorClass_GetdlGridJson','SysChargeMajorClass_GetsfdlSelect','SysChargeMajorClass_GetFormJson',
  'SysChargeMajorClass_SubmitForm','SysChargeMajorClass_DeleteForm','SysPatiChargeLogic_GetdlSelect',
  'SysChargeAddCateg_GetGridJson','SysChargeAddCateg_GetSysChargeAddCategSelect','SysChargeAddCateg_SubmitForm',
  'SysChargeAddCateg_DeleteForm','SysPatiChargeAdd_GetfjsfdlList','SysAgInsurChargeCateg_GetGridJson',
  'SysAgInsurChargeCateg_GetFormJson','SysAgInsurChargeCateg_SubmitForm','SysAgInsurChargeCateg_DeleteForm',
  'SysMRChargeClass_GetGridJson','SysMRChargeClass_GetFormJson','SysMRChargeClass_SubmitForm',
  'SysMRChargeClass_DeleteForm','SysMRChargeClass_GetSpell','SysMSItemCompared_GetdzGridJson',
  'SysMSItemCompared_GetFormJson','SysMSItemCompared_SubmitForm','SysMSItemCompared_DeleteForm',
  'SysPatiChargeAdd_GetGridJson','SysPatiChargeAdd_GetFormJson','SysPatiChargeAdd_SubmitForm',
  'SysPatiChargeAdd_DeleteForm','SysPatiChargeLogic_GetsfGridJson','SysPatiChargeLogic_GetFormJson',
  'SysPatiChargeLogic_SubmitForm','SysPatiChargeLogic_DeleteForm','SysPatiChargeRange_GetGridJson',
  'SysPatiChargeRange_GetFormJson','SysPatiChargeRange_SubmitForm','SysPatiChargeRange_DeleteForm',
  'SysPatiChargeWaiver_GetGridJson','SysPatiChargeWaiver_GetFormJson','SysPatiChargeWaiver_SubmitForm',
  'SysPatiChargeWaiver_DeleteForm','SysCIRemindContent_GetnrGridJson','SysCIRemindContent_GetFormJson',
  'SysCIRemindContent_SubmitForm','SysCIRemindContent_DeleteForm','SysCISpecialMark_GetbzGridJson',
  'SysCISpecialMark_GetFormJson','SysCISpecialMark_SubmitForm','SysCISpecialMark_DeleteForm',
  'SysForCashPay_GetdlGridJson','SysForCashPay_GetdlSelect','SysForCashPay_GetfsGridJson',
  'SysForCashPay_GetFormJson','SysForCashPay_SubmitForm','SysForCashPay_DeleteForm',
  'SysDepartmentBinding_GetSysDepartmentBindingList','SysDepartmentBinding_GetFormJson','SysDepartmentBinding_SubmitForm',
  'SysDepartmentBinding_DeleteForm','SysParameterConfig_ChargeTemplate_GetGridJson','SysParameterConfig_ChargeTemplate_EditForm_Data',
  'SysParameterConfig_ChargeTemplate_SubmitForm','SysParameterConfig_deleteid','SysChargeProjPriceAdj_GetGridJson',
  'SysChargeProjPriceAdj_GetFormJson','SysChargeProjPriceAdj_SubmitForm','SysChargeProjPriceAdj_DeleteForm',
  'Module_GetTreeGridJson','Module_GetTreeSelectJson','Module_GetModuleTreeJsonByName',
  'Module_GetFormJson','Module_SubmitForm','Module_DeleteForm',
  'ModuleButton_GetGridJson','ModuleButton_GetFormJson','ModuleButton_SubmitForm',
  'ModuleButton_DeleteForm','Duty_GetListJson','Duty_GetGridJson',
  'Duty_GetFormJson','Duty_SubmitForm','Duty_DeleteForm',
  'ItemsData_GetGridJson','ItemsData_GetSelectJson','ItemsData_GetFormJson',
  'ItemsData_SubmitForm','ItemsData_DeleteForm','ItemsType_GetTreeGridJson',
  'ItemsType_GetTreeJson','ItemsType_GetTreeSelectJson','ItemsType_GetFormJson',
  'ItemsType_SubmitForm','ItemsType_DeleteForm','TTCataloguesComparison_GetMainGridJson',
  'TTCataloguesComparison_GetMainSelectJson','TTCataloguesComparison_GetMainFormJson','TTCataloguesComparison_MainSubmitForm',
  'TTCataloguesComparison_MainDeleteForm','TTCataloguesComparison_GetDetailGridJson','TTCataloguesComparison_GetDetailFormJson',
  'TTCataloguesComparison_DetailSubmitForm','TTCataloguesComparison_DetailDeleteForm','FinancialInvoice_GetFinancialInvoiceList',
  'FinancialInvoice_GetCwfpList','FinancialInvoice_InvoiceQuery','FinancialInvoice_GetFormJson',
  'FinancialInvoice_SubmitForm','FinancialInvoice_DeleteForm','FinanicalReceipt_GetFinancialInvoiceList',
  'FinanicalReceipt_GetFormJson','FinanicalReceipt_SubmitForm','FinanicalReceipt_DeleteForm',
  'MoneyUpperLimitReminder_GetAllList','MoneyUpperLimitReminder_GetFormJson','MoneyUpperLimitReminder_SubmitForm',
  'MoneyUpperLimitReminder_DeleteForm','TherapistAdvice_SaveData','PatientInHosList_LoadData',
  'PatientOutOfHosList_LoadData','OutpatientChargeQuery_SelectZFRegChargeQuery','OutpatientChargeQuery_LoadMzjsRecords',
  'OutpatientChargeQuery_LoadMzjsMXRecords','OutpatientChargeQuery_PrintMxData','OutpatientChargeQuery_CheckPintInfo',
  'QueryForSettle_QueryForJs','QueryForSettle_DenyReg','InpatientAccountManage_PatAccountInfo',
  'InpatientAccountManage_GetZyAccount','InpatientAccountManage_GetBasicZhInfoJson','HospitalRefund_GetPatInfoByZyh',
  'HospitalRefund_BtnQuery','HospitalRefund_Detail','HospitalRefund_btnTuiFei',
  'SettlementHosp_GetPaginationSettlementList','SettlementHosp_GetPaginationZFSettlementList','SettlementHosp_GetSettlementDetails',
  'SettlementHosp_GetSettlementItems','SettlementHosp_InPatientSettQuery','SettlementHosp_UpdateSettInvoiceNo',
  'SettlementOutp_GetSettlementGridJson','SettlementOutp_SettlementExportExcel','ComfirmIssue_GetListJson',
  'ComfirmIssue_Involid','OutBook_GetPagintionList','OutBook_GetStaffList',
  'OutBook_getArrangeInfo','OutBook_getDateInfo','OutBook_GetSchedule',
  'OutBook_getStaffByKs','Order_GetList','SysChargeItem_GetChargeItemSelectData',
  'SysChargeItem_GetChargeItemAndMedicineSelectData','SysChargeItem_GetChargeItemSelecotrTree','SysMSItemCompared_GetksSelect',
  'SysMSItemCompared_GetxmSelect','SysPatiChargeLogic_GetbrxzSelect','SysPatiChargeLogic_GetSFXMItemInfoByDlCode',
  'SysPatiChargeRange_GetYpSelectJsonData','SysCIRemindContent_GetxmSelect','SysParameterConfig_GetUsages',
  'Module_Organizes','ModuleButton_Organizes','Organize_GetChildTreeSelectJson',
  'Organize_GetAuthOrganizeList','Staff_Selector','Staff_GetStaffByDutyCode',
  'SysStaff_Selector','SysStaff_GetStaffSelecotrTree','Department_GetTreeSelectJson',
  'BaseData_SelectSfxmYp','BaseData_GetAuthedWardSelectJson','BaseData_GetSfxmZxksSelectJson',
  'Com_GetSelectItemsDetailListByItemCode','Com_GetSysNowDate','Com_GetMedicineClassificationList',
  'Com_GetChargetItemClassificationList','APILog_GetListJson','BarCode_GetBarCode',
  'Print_GetPrintData','Print_GetReportList','Signet_GetSignetList',
  'ServerMonitoring_GetStatus','TherapistAdvice_GetPatZLJYInfo','User_GetSysUserSelectorTree',
  'User_Details','User_PersonalInfo','User_Roles',
  'User_Selector','RoleAuthorize_GetPermissionTree','Role_GetGridJson',
  'Role_GetRoleList','Role_GetFormJson','Role_submitRoleUser',
  'SysUser_Selector','SysUser_GetSysUserSelectorTree','MoneyUpperLimitReminder_SelectDepartmentList',
  'MoneyUpperLimitReminder_SelectTherapistList','AccoutManage_PatAccountInfo','AccoutManage_GetZhyeByPatid',
  'SysConfig_GetGridJson','SysConfig_GetFormJson','SysConfig_SubmitForm',
  'OutpatientChargeQuery_PrintInvoice','SettlementHosp_SubmitSett','OutBook_PatBookGh',
  'OutBook_CancalBook','SysChargeClassify_GetdlGridJson','SysChargeClassify_GetFormJson',
  'SysChargeClassify_SubmitForm','SysChargeClassify_DeleteForm','Area_GetTreeGridJson',
  'Area_GetTreeSelectJson','Area_GetFormJson','Area_SubmitForm',
  'Area_DeleteForm','SendMail_SendMail','SendMessages_Send',
  'SysPatientMedicalRecord_Upload','SiteStatistics_Upload',
] as const;

export type SettParityAction = (typeof SETT_PARITY_ACTIONS)[number];

const IDENTITY_KEYS = new Set([
  'organizeid',
  'toporganizeid',
  'user',
  'usercode',
  'creatorcode',
  'lastmodifiercode',
  'appid',
]);

// dot-524: key prototype client khai (kể cả biến thể hoa-thường) không được
// đi vào paradata — __proto__ qua phép gán sẽ đổi prototype object kết quả.
const PROTOTYPE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeParityValue(v: unknown): unknown {
  // dot-524: đệ quy mọi cấp mảng — [[{OrganizeId}]] trước đây được giữ nguyên.
  if (Array.isArray(v)) return v.map((item) => sanitizeParityValue(item));
  if (v && typeof v === 'object') {
    return sanitizeParityParams(v as Record<string, unknown>);
  }
  return v;
}

export function sanitizeParityParams(
  params: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(params)) {
    const lower = k.toLowerCase();
    if (IDENTITY_KEYS.has(lower) || PROTOTYPE_KEYS.has(lower)) continue;
    if (v === undefined || v === null || v === '') continue;
    // dot-244: entity/mảng lồng nhau cũng bỏ identity client khai.
    out[k] = sanitizeParityValue(v);
  }
  return out;
}

export interface ParityResult {
  code: number;
  msg: string;
  data: unknown;
  /** dot-469: giữ nguyên sub_code/sub_msg của envelope (trước đây bị bỏ). */
  subCode: string | null;
  subMsg: string | null;
}

/** dot-469: message lỗi parity không mất sub_msg/sub_code (xem settapi). */
export function parityErrorMessage(result: ParityResult): string {
  return settErrorMessage({
    code: result.code,
    msg: result.msg,
    sub_code: result.subCode,
    sub_msg: result.subMsg,
  });
}

/**
 * dot-1359: action parity duy nhất strip denylist khỏi payload trả browser.
 * Order_GetList (order_info: Id/OrderNo/OrderType/CardNo/VisitNo/OrderStu/
 * OrderAmt/PayFee/PayWay/PayLsh/PayTime/patid/CreatorCode/CreateTime) chỉ
 * nuôi section 'Danh sách đơn hàng' ở /don-hang — không rowAction/hideWhen,
 * cột hiển thị còn lại (OrderNo/OrderType/VisitNo/OrderStu/OrderAmt/PayFee)
 * không thuộc denylist, nên strip CardNo/Id/patid/CreatorCode... an toàn,
 * nhất quán chính sách số thẻ dot-1353 (orders).
 * KHÔNG strip diện rộng mọi parity action: HospiterRes_GetCardNoInfo cần
 * CardNo/patid cho rowAction 'Hủy thẻ' (ho-so-benh-nhan), các action danh
 * tính/đăng ký giữ field tường minh (contact-identity) — strip mù sẽ vỡ.
 *
 * dot-1378 rà cột tường minh nhạy cảm/kỹ thuật còn lại toàn SettParityPanel:
 * không còn cột sfzh/zjh/organizeid/email/mobile/lxrdh/jkkh/sbkh nào; cột
 * thừa duy nhất là kh 'Số thẻ' ở danh sách đăng ký khám (rowAction mzh,
 * hideWhen ghzt) + danh sách nội trú (rowAction zyh) — đã bỏ cột ở 3 trang,
 * strip payload hẹp theo action dưới đây (denylist + key phụ kh/csny không
 * thuộc denylist chung; KHÔNG thêm kh vào denylist chung vì bảng động/
 * khối danh tính khác còn dùng kh nghiệp vụ). Alias cùng backend RegList/
 * InpatientList (không consumer UI) strip cùng để không lách qua BFF.
 * Cột giữ có consumer/mục đích thật, khóa test dot1378: CardNo/cardNo
 * (Hủy thẻ/cấp thẻ), patid/patId + csny + phone (tra cứu/nhận diện bệnh
 * nhân, nhập patid đăng ký), jyyzm (mục đích section tra mã xác thực),
 * Id/id/CreatorCode/Account/IP (quản trị/audit, rowAction Id).
 * dot-1471 ngoại lệ hẹp: cột zjh 'Số giấy tờ' ở list BHYT
 * (bao-hiem-y-te) là cột hiện đúng gốc MedicalInsurance/Index.cshtml:68,
 * action MedicalInsurance_SelectFilingList không nằm trong map strip
 * dưới đây nên zjh/nlshow giữ nguyên payload khi backend trả về.
 * Map: action -> key phụ strip thêm ngoài denylist (hạ thường).
 */
const STRIP_DENIED_PARITY_ACTIONS = new Map<string, readonly string[]>([
  ['Order_GetList', []],
  // RegList: ghnm/mzh/blh/kh/xm/xb/csny/ks/ys/.../CreatorCode — cột còn lại
  // mzh/xm/blh/ks/ys/ghf/zlf/ghzt/ghrq + rowKey mzh + hideWhen ghzt an toàn.
  ['OutpatientReg_SelectRegisterlist', ['kh', 'csny']],
  ['OutpatientReg_GetRegListJson', ['kh', 'csny']],
  // InpatientList: syxh/zyh/patid/xm/xb/blh/kh/.../CreatorCode — cột còn lại
  // zyh/xm/blh/ks/bq/cw/zybz/ryrq/cyrq + rowKey zyh an toàn.
  ['Inpatient_GetInpatientListJson', ['kh']],
  ['Inpatient_GridInPatientGridJson', ['kh']],
  ['AccountManage_PatSearchInfo', ['kh']],
  ['PatientInHosList_LoadData', ['kh']],
]);

/**
 * dot-1408: đóng residual dot-1398 — rybl21 (HospiterRes_CatalogueData,
 * ParityService.YbCatalogue) trước đây chỉ ẩn hiển thị prm_aac001/
 * prm_aac002 (định danh cá nhân BHYT) + jyyzm (mã xác thực giao dịch),
 * payload BFF vẫn mang đủ 3 field về browser. Grep toàn web-sett: không
 * consumer FE nào đọc prm_aac001/prm_aac002; jyyzm chỉ có consumer ở
 * section tra mã xác thực riêng (DealGuiAnNotConfirm_GetJyyzmByJylsh,
 * dot-1378 giữ nguyên) — section rybl21 chỉ hiện prm_ykc010/prm_aac003/
 * jylsh, không rowAction/hideWhen dùng 3 field trên. Strip hẹp đúng
 * action + đúng loại rybl21 (rỗng/thiếu catalog = mặc định rybl21 của
 * backend, chuẩn hóa Trim + hạ thường như backend/panel dot-1398; key
 * catalog khớp không phân biệt hoa/thường, bất kỳ biến thể nào chỉ về
 * rybl21/rỗng cũng strip để không lách qua case). Mọi action khác — gồm
 * lookup jyyzm và các action ghi HospiterRes_S0xsubmit/XnhCancelRybl —
 * không strip theo nhánh này (dic_sfdl strip từ dot-1438, xem dưới).
 * dot-1420 (verify W371): .NET Trim coi U+0085 (NEL) là whitespace, JS
 * trim() thì không — catalog "\u0085rybl21\u0085" lách strip trong khi
 * backend vẫn chuẩn hóa thành rybl21. Chuẩn hóa thêm \u0085 ở hai đầu
 * (lệch duy nhất trong tập whitespace .NET; U+FEFF lệch ngược hướng
 * over-strip an toàn, U+200B cả hai đều không coi là whitespace).
 *
 * dot-1432: đóng residual zdinfo/dic_jx của dot-1398/1408. Backend
 * YbCatalogue `select top 50 *` từ yb_zdinfo/yb_upload_dic_jx, schema
 * không có trong repo (chỉ biết yb_zdinfo.label qua discovery DB) nên
 * KHÔNG bịa thêm denylist/allowlist cột. Chỉ strip đúng tập key đã có
 * bằng chứng không consumer ở hai loại này: hiển thị dot-1398 đã là cột
 * động qua denylist chung (dynamic-columns: OrganizeId/Id/CreatorCode/
 * sfzh/CardNo/token-pattern...) + cấm phụ prm_aac001/prm_aac002/jyyzm,
 * và cả hai section CatalogueData (bao-hiem-y-te, dang-ky-giu-cho) đều
 * không rowAction/hideWhen/rowKey — key bị ẩn hiển thị không có consumer
 * FE nào khác, nên bỏ khỏi payload BFF không đổi hành vi. Key nghiệp vụ
 * ngoài denylist (label, cột catalog thật khác) giữ nguyên cả hiển thị
 * lẫn payload; cột lạ nhạy cảm ngoài denylist vẫn là residual cần schema
 * thật. Gate đúng action + loại zdinfo/dic_jx, chuẩn hóa như rybl21
 * (Trim + U+0085 + hạ thường, key catalog không phân biệt hoa/thường,
 * bất kỳ biến thể nào chỉ về zdinfo/dic_jx cũng strip).
 *
 * dot-1438: cùng audit cho dic_sfdl (`select top 50 *` từ
 * yb_upload_dic_sfdl) — loại select * cuối cùng của YbCatalogue còn
 * nguyên payload. Cột tường minh dlmc/ybmc (dot-1331) ngoài denylist nên
 * giữ nguyên; nếu row thiếu cả hai, cột hiển thị rơi về cột động qua
 * đúng denylist chung + cấm phụ (sett-catalog-columns) nên tập key đó
 * không có consumer hiển thị, và 2 section CatalogueData không
 * rowAction/hideWhen/rowKey — strip khỏi payload không đổi hành vi.
 * Key nghiệp vụ khác ngoài denylist giữ nguyên (fallback cột động còn
 * cần); không bịa thêm denylist, cột lạ nhạy cảm ngoài denylist vẫn là
 * residual cần schema thật. Gate đúng action + loại dic_sfdl, chuẩn hóa
 * Trim + U+0085 + hạ thường, key catalog không phân biệt hoa/thường.
 *
 * dot-1514: đóng residual akc* của dot-1398/1408/1420. Đối chiếu gốc:
 * prm_akc190 = "Số hiệu khám" (Sett.Web DischargeSettle/Index.cshtml:1231,
 * CancelIndex.cshtml:558), được gán zyh/mzh/jzbh (CIS DoctorserviceDmnService
 * :615, MedicalRecordDmnService:2799, Sett DealGuiAnNotConfirm.cshtml:90)
 * — định danh lượt khám, không phải cột danh mục. prm_akc021 (string) /
 * prm_akc023 (int) chỉ xuất hiện ở GuianRybl21OutInfoEntity
 * (VOs_PatientManage.cs:119-120), toàn repo không nhãn/comment/consumer
 * nào khác — không đoán nhãn, không hiển thị. Cả ba đều không nằm trong
 * cột rybl21 hiển thị (prm_ykc010/prm_aac003/jylsh), 2 section
 * CatalogueData không rowAction/hideWhen/rowKey, FE không gửi akc* đi
 * (grep src) — strip khỏi payload BFF catalogue (rybl21 + select* dùng
 * chung hằng này, gương CATALOG_EXTRA_DENIED ở sett-catalog-columns)
 * không đổi hành vi/money/write; lookup jyyzm + action ghi giữ nguyên.
 */
const RYBL21_STRIP_KEYS = ['prm_aac001', 'prm_aac002', 'jyyzm', 'prm_akc190', 'prm_akc021', 'prm_akc023'] as const;

/**
 * dot-2071: catalog không phải chuỗi -> sentinel fail-closed strip
 * rộng nhất (isSelectStarCatalogue). Bằng chứng backend:
 * ParityService.YbCatalogue cat=(S(para,"catalog")??"rybl21")
 * .ToLowerInvariant(), S() Trim + whitespace->null; ParaData.Get
 * (BookingModels.cs) chuỗi trả nguyên văn, còn lại trả JSON nén
 * nên mảng/object/bool/số thành '["zdinfo"]'/'{"x":1}'/'true'/
 * '123' -> switch default Fail data=null; riêng NaN/Infinity bị
 * JSON.stringify thành null -> S() null -> backend chạy rybl21
 * THẬT, trong khi String(v) cũ cho 'infinity'/'nan' không khớp
 * nhánh strip nào và payload rybl21 lọt nguyên. Gốc
 * HospiterResController.CatalogueData(pagination, string tbname,
 * string key) cũng chỉ nhận chuỗi. Catalog hợp lệ luôn là chuỗi
 * (panel field), nên giá trị không phải chuỗi là input hỏng:
 * strip rộng (denylist chung + key rybl21) không đổi hành vi
 * hợp lệ, chỉ đóng đường lọt nếu backend đổi cách hiểu.
 */
const INVALID_CATALOGUE_VALUE = '\u0000invalid-catalogue';

/** Giá trị catalog đã chuẩn hóa như backend; null nếu không phải action. */
function catalogueValues(
  action: SettParityAction,
  params: Record<string, unknown>,
): string[] | null {
  if (action !== 'HospiterRes_CatalogueData') return null;
  return Object.entries(params)
    .filter(([k]) => k.toLowerCase() === 'catalog')
    .map(([, v]) =>
      typeof v === 'string'
        ? v.replace(/^[\s\u0085]+|[\s\u0085]+$/g, '').toLowerCase()
        : INVALID_CATALOGUE_VALUE,
    );
}

function isRybl21Catalogue(
  action: SettParityAction,
  params: Record<string, unknown>,
): boolean {
  const values = catalogueValues(action, params);
  if (values === null) return false;
  return values.length === 0 || values.some((v) => v === '' || v === 'rybl21');
}

function isSelectStarCatalogue(
  action: SettParityAction,
  params: Record<string, unknown>,
): boolean {
  const values = catalogueValues(action, params);
  if (values === null) return false;
  return values.some(
    (v) =>
      v === 'zdinfo' || v === 'dic_jx' || v === 'dic_sfdl' || v === INVALID_CATALOGUE_VALUE,
  );
}

/** Strip key phụ theo action (đệ quy, không phân biệt hoa/thường, không mutate). */
function stripExtraParityKeys<T>(value: T, extra: readonly string[]): T {
  if (extra.length === 0) return value;
  const denied = new Set(extra.map((k) => k.toLowerCase()));
  const strip = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(strip);
    if (v !== null && typeof v === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
        if (denied.has(k.toLowerCase())) continue;
        out[k] = strip(val);
      }
      return out;
    }
    return v;
  };
  return strip(value) as T;
}

export async function callSettParity(
  organizeId: string,
  userCode: string,
  action: SettParityAction,
  params: Record<string, unknown>,
): Promise<ParityResult> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const key = process.env.SETT_PARITY_KEY?.trim();
  if (key) headers['X-Parity-Key'] = key;
  let res: Response;
  try {
    res = await fetch(`${settApiUrl()}/api/Parity/${action}`, {
    method: 'POST',
    headers,
    signal: AbortSignal.timeout(60000),
    body: JSON.stringify({
      AppId: 'Sett',
      OrganizeId: typeof organizeId === 'string' ? organizeId.trim() : '',
      user: typeof userCode === 'string' ? userCode.trim() : '',
      methodcode: action,
      paradata: sanitizeParityParams(params),
    }),
    });
  } catch {
    throw new Error('Không kết nối được Sett.API (mất kết nối hoặc quá thời gian chờ), vui lòng thử lại');
  }
  // dot-1621: envelope null/mảng/chuỗi -> null; msg/sub_msg/sub_code chỉ
  // chuỗi có nội dung (object/số crash .trim() hoặc lọt object ra route);
  // code chỉ số nguyên hữu hạn, còn lại 20000 fail-closed.
  const raw = bffObject(await res.json().catch(() => null));
  const json = raw
    ? {
        code:
          typeof raw.code === 'number' && Number.isInteger(raw.code) ? raw.code : undefined,
        msg: bffNoteText(raw.msg) ?? undefined,
        data: raw.data,
        sub_code: bffNoteText(raw.sub_code),
        sub_msg: bffNoteText(raw.sub_msg),
      }
    : null;
  if (!res.ok) {
    // dot-469: HTTP lỗi kèm envelope thì giữ msg/sub_code/sub_msg qua
    // ParityResult để route map thành lỗi, không nuốt thành "HTTP <status>"
    // và không bao giờ coi HTTP lỗi là thành công kể cả khi code=10000.
    if (json && (json.msg?.trim() || json.sub_msg?.trim() || json.sub_code?.trim())) {
      return {
        code: json.code && json.code !== 10000 ? json.code : 20000,
        msg: json.msg ?? '',
        data: null,
        subCode: json.sub_code ?? null,
        subMsg: json.sub_msg ?? null,
      };
    }
    throw new Error(`Sett.API trả HTTP ${res.status}`);
  }
  if (!json) throw new Error('Sett.API trả dữ liệu không hợp lệ');
  return {
    code: json.code ?? 20000,
    msg: json.msg ?? '',
    // dot-1359/dot-1378: chỉ action trong map strip denylist + key phụ
    // (xem STRIP_DENIED_PARITY_ACTIONS); dot-1408: rybl21 strip hẹp 3 key
    // định danh/mã xác thực (isRybl21Catalogue); dot-1432/dot-1438:
    // zdinfo/dic_jx/dic_sfdl strip denylist chung + cùng 3 key cấm phụ
    // (isSelectStarCatalogue),
    // còn lại nguyên payload.
    data: STRIP_DENIED_PARITY_ACTIONS.has(action)
      ? stripExtraParityKeys(
          stripDeniedDynamicColumns(json.data ?? null),
          STRIP_DENIED_PARITY_ACTIONS.get(action) ?? [],
        )
      : isSelectStarCatalogue(action, params)
        ? stripExtraParityKeys(
            stripDeniedDynamicColumns(json.data ?? null),
            RYBL21_STRIP_KEYS,
          )
        : isRybl21Catalogue(action, params)
          ? stripExtraParityKeys(json.data ?? null, RYBL21_STRIP_KEYS)
          : (json.data ?? null),
    subCode: json.sub_code ?? null,
    subMsg: json.sub_msg ?? null,
  };
}
