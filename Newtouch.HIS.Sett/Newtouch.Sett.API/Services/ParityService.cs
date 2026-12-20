using System.Data;
using Microsoft.Data.SqlClient;
using Newtouch.Sett.API.Models;

namespace Newtouch.Sett.API.Services
{
    /// <summary>
    /// dot-154 Sett parity phần 1: endpoint bọc đúng bảng/cột/trạng thái gốc của
    /// Sett Web (OutpatientReg/CancelOutpatientReg/OutpatCharge/Inpatient/
    /// AccountManage/DischargeSettle/BookkeepInHos). Domain Sett gốc trong repo
    /// phần lớn là stub nên không bọc domain được; SQL ADO parameterized theo
    /// mẫu BookingService/OrderService hiện có của Sett.API.
    /// Trạng thái gốc đã xác minh schema/demo: mz_gh.ghzt 0=chưa thu,1=đã thu,
    /// 2=đã hủy; zy_brjbxx.zybz (EnumZYBZ) 0=nhập viện mới,1=ở khoa,3=ra viện;
    /// mz_cf.cfzt 0=chưa quyết toán; xt_zh/xt_zhszjl = tài khoản tạm ứng.
    /// OrganizeId/operator do BFF inject từ session; client không override.
    /// Ghi tiền (tạm ứng) chạy transaction + guard số dư không âm.
    /// SaveSettle quyết toán ra viện (logic BHYT/tiền gốc chỉ có stub) cố tình
    /// KHÔNG giả lập ở vòng này — chỉ đọc chi tiết/tiền quyết toán.
    /// </summary>
    public class ParityService
    {
        private readonly SettDb _db;
        public ParityService(SettDb db) { _db = db; }

        public static readonly string[] Actions =
        {
            "OutpatientReg_SelectRegisterlist", "OutpatientReg_GetRegListJson",
            "OutpatientReg_PatSearchInfo", "OutpatientReg_GetRegScheduleList",
            "OutpatientReg_Save", "CancelOutpatientReg_SaveCancelRegister",
            "OutpatCharge_GetpatientAccountList", "OutpatCharge_GetpatientAccountInfo",
            "OutpatCharge_GetUnSettedPrescriptionBymzh", "OutpatCharge_GetOutpatientSettDetailGridJson",
            "OutpatCharge_GetSettPatientInfo",
            "Inpatient_GetInpatientListJson", "Inpatient_GridInPatientGridJson",
            "Inpatient_SaveAdmission", "Inpatient_CancelAdmission",
            "AccountManage_PatSearchInfo", "AccountManage_GetZhyeByPatid",
            "AccountManage_GetBasicZhInfoJson", "AccountManage_AddReserveAccount",
            "AccountManage_PayDepositPost", "AccountManage_ExitDepositPost",
            "DischargeSettle_GetZybrInfo", "DischargeSettle_GetInpatientSettleStatusDetail",
            "DischargeSettle_GetDetailedQuery", "DischargeSettle_GetHospPreSettInfo",
            "BookkeepInHos_GetGridJson", "BookkeepInHos_GetAccountingStatusDetail",
            // dot-155 phần 2
            "OutpatientReg_SaveChargeFee", "OutpatCharge_CancelCharge",
            "OutpatCharge_SubmitForm",
            "Refund_btnQueryFph", "Refund_GetMZJSByJsnm", "Refund_GetGridViewMxByJsnm", "Refund_btnReturn",
            "InpatientRefund_InpatientRefundQuery", "InpatientRefund_SaveRefund",
            "DischargeSettle_SaveSettle", "DischargeSettle_DoCancel",
            "DaySettle_GetDaySettListJson", "DaySettle_GetLastDaySettTime",
            "DaySettle_SaveOutpatientDaySettle", "DaySettle_SaveInpatientDaySettle", "DaySettle_CancleDaySettleInfo",
            "Report_GetRevenueByDay", "Report_GetRevenueByDept", "Report_GetRevenueByMonth",
            "SystemManage_GetCatalogList",
            // dot-156 phần 3
            "PatientCenter_PatSearchInfo", "PatientCenter_PatZyInfo",
            "PatientCenter_GetFeeInfoGridList", "PatientCenter_GetFeeInfobySfdl",
            "PatientCenter_GetAdvancePayment", "PatientCenter_GetZdGridList",
            "HospiterRes_GetGridJson", "HospiterRes_GetFormJson", "HospiterRes_SubmitForm",
            "HospiterRes_GetCardNoInfo", "HospiterRes_SubmitCard", "HospiterRes_CardVoids",
            "KPI_MedicalOrg_GetConfigGridJson", "KPI_MedicalOrg_SubmitConfig",
            "KPI_MedicalOrg_DeleteConfig", "KPI_MedicalOrg_CheckIsGenerated", "KPI_MedicalOrg_DoGenerate",
            "KPI_Therapeutist_GetConfigGridJson", "KPI_Therapeutist_SubmitConfig",
            "KPI_Therapeutist_DeleteConfig", "KPI_Therapeutist_CheckIsGenerated", "KPI_Therapeutist_DoGenerate",
            "CommercialInsurance_GetListJson", "CommercialInsurance_SubmitForm", "CommercialInsurance_DeleteForm",
            "CommercialInsuranceFiling_SelectList", "CommercialInsuranceFiling_SubmitForm", "CommercialInsuranceFiling_DeleteForm",
            "MedicalInsurance_SelectFilingList", "MedicalInsurance_SubmitForm", "MedicalInsurance_DeleteForm",
            "FeeConfirm_GetFeeList",
            "SystemManage_SubmitCatalog", "SystemManage_DeleteCatalog",
            "SystemManage_GetConfigList", "SystemManage_SubmitConfig",
            "BusinessManage_SelectRegChargeQuery", "BusinessManage_GetRecordsByJsnm",
            "DeanInquiry_GetDailySummary", "DeanInquiry_GetDeptRanking", "DeanInquiry_GetDoctorRanking",
            "Highcharts_GetVisitNum", "Highcharts_GetInpatientVisitNum",
            "Therapeutist_GetStaffHourList",
            "NonTreatment_SelectPatientInfo", "NonTreatment_SelectList",
            "IssueTreat_GetListJson", "IssueTreat_Involid",
            "SystemSecurity_GetLogList",
            "DRG_GetUploadList", "DRG_Upload",
            // dot-157 phần 4
            "Treatment_Tjchaxun", "Treatment_Codecx", "Treatment_tianjia",
            "Treatment_deleteid", "Treatment_deletemc",
            "MicroPay_GetTradeInfo", "MicroPay_MicroTradeQuery", "MicroPay_TradeRefundList",
            "MicroPay_MicroPaySubmit", "MicroPay_Opr_TradeRefund",
            "Echarts_SelectPerformanceIndicator", "Echarts_PerformanceMonthIndicator",
            "HospiterRes_CatalogueData", "HospiterRes_GetBrxzbyxzlx",
            "HospiterRes_S03submit", "HospiterRes_S04submit", "HospiterRes_S06submit", "HospiterRes_XnhCancelRybl",
            "DealGuiAnNotConfirm_GetJyyzmByJylsh",
            "FilterIP_GetGridJson", "FilterIP_SubmitForm", "FilterIP_DeleteForm",
            "DbBackup_GetGridJson", "DbBackup_SubmitForm", "DbBackup_DownloadBackup",
            "SysRole_GetGridJson", "SysRole_SubmitForm", "SysRole_DeleteForm",
            "OutPatient_LoadPatientInfo", "OutPatient_SelectZdList", "OutPatient_GetOutpatientFees",
            "OutPatient_GetSettledFeesList", "OutPatient_GetLastSettleInfo", "OutPatient_GetJZXH",
            "OutpatientRegSchedule_GetList", "OutpatientRegSchedule_SubmitForm", "OutpatientRegSchedule_DeleteForm",
            "OutpatientRegSchedule_GetStaffByDutyCode",
            "TherapeutistCompleteList_GetGridJson", "TherapeutistCompleteList_GetStaffReport",
            "TherapeutistCompleteList_GetAllRehabDoctor",
            "SysPatientMedicalRecord_GetTreeGridJson", "SysPatientMedicalRecord_GetFormJson",
            "SysPatientMedicalRecord_SubmitForm", "SysPatientMedicalRecord_DeleteForm",
            "SiteStatistics_GetIndexGridJson", "SiteStatistics_GetMoneyDetailGridJson",
            "SiteStatistics_updateshzt", "SiteStatistics_DeleteForm",
            "NonTreatment_SaveBilling", "NonTreatment_SaveRefund",
            // dot-158 phần 5
            "BusinessRanking_GetMzysgzl", "BusinessRanking_GetMzkssr", "BusinessRanking_GetZyywks",
            "BusinessRanking_GetYsyw", "DailyUpdates_GetQysr", "DailyUpdates_GetJRDTBanner",
            "DailyUpdates_GetJrdt", "DailyUpdates_GetMzcf", "DailyUpdates_GetMzfy",
            "DailyUpdates_GetZyzcl", "DailyUpdates_GetMzghtj", "DailyUpdates_GetZyhztj",
            "DrugTracking_GetDrugTracking", "DrugTracking_Profitandlossranking", "DrugTracking_DoctorBillingRanking",
            "ConsumableTracking_Consumablestatistics", "ConsumableTracking_DoctorBillingJHCRanking", "ConsumableTracking_ProfitandlossrankingHC",
            "HospitalizationWorkload_Consumablestatistics", "HospitalizationWorkload_ConsumePersonNumber", "HospitalizationWorkload_DepartmentWorkload",
            "HospitalizationWorkload_StaffWorkload", "InpatientCostAnalysis_GetTitleData", "InpatientCostAnalysis_ZYFYFX_KSFYFXDTO",
            "InpatientCostAnalysis_GetCYHZFYFData", "InpatientCostAnalysis_GetCYHZFYFTJData", "OutpatientBenefits_GetMzxymx",
            "OutpatientBenefits_GetYsxy", "OutpatientBenefits_GetLsqs", "OutpatientBenefits_GetKSXYPM",
            "OutpatientComprehensiveAnalysis_GetTitleData", "OutpatientComprehensiveAnalysis_GetMzhzfx", "OutpatientCostAnalysis_GetMzfyflfx",
            "OutpatientCostAnalysis_GetMzfyflfx_tb", "OutpatientCostAnalysis_GetHzrjfyfx", "OutpatientCostAnalysis_GetHzrjfyfx_tb",
            "OutpatientWorkload_GetMzksgzl", "OutpatientWorkload_GetYsgzl", "DataAnalysis_GetSummary",
            "ExpenseManage_GetSummary", "HighchartsCommon_GetSalaryNumCompared", "PatientCharacteristics_GetTreeGridJson",
            "PatientCharacteristics_GetTreeSelectJson", "PatientCharacteristics_GetFormJson", "PatientCharacteristics_SubmitForm",
            "PatientCharacteristics_DeleteForm", "SysChargeCategory_GetListJson", "SysChargeCategory_GetsfdlJson",
            "SysChargeMajorClass_GetdlGridJson", "SysChargeMajorClass_GetsfdlSelect", "SysChargeMajorClass_GetFormJson",
            "SysChargeMajorClass_SubmitForm", "SysChargeMajorClass_DeleteForm", "SysPatiChargeLogic_GetdlSelect",
            "SysChargeAddCateg_GetGridJson", "SysChargeAddCateg_GetSysChargeAddCategSelect", "SysChargeAddCateg_SubmitForm",
            "SysChargeAddCateg_DeleteForm", "SysPatiChargeAdd_GetfjsfdlList", "SysAgInsurChargeCateg_GetGridJson",
            "SysAgInsurChargeCateg_GetFormJson", "SysAgInsurChargeCateg_SubmitForm", "SysAgInsurChargeCateg_DeleteForm",
            "SysMRChargeClass_GetGridJson", "SysMRChargeClass_GetFormJson", "SysMRChargeClass_SubmitForm",
            "SysMRChargeClass_DeleteForm", "SysMRChargeClass_GetSpell", "SysMSItemCompared_GetdzGridJson",
            "SysMSItemCompared_GetFormJson", "SysMSItemCompared_SubmitForm", "SysMSItemCompared_DeleteForm",
            "SysPatiChargeAdd_GetGridJson", "SysPatiChargeAdd_GetFormJson", "SysPatiChargeAdd_SubmitForm",
            "SysPatiChargeAdd_DeleteForm", "SysPatiChargeLogic_GetsfGridJson", "SysPatiChargeLogic_GetFormJson",
            "SysPatiChargeLogic_SubmitForm", "SysPatiChargeLogic_DeleteForm", "SysPatiChargeRange_GetGridJson",
            "SysPatiChargeRange_GetFormJson", "SysPatiChargeRange_SubmitForm", "SysPatiChargeRange_DeleteForm",
            "SysPatiChargeWaiver_GetGridJson", "SysPatiChargeWaiver_GetFormJson", "SysPatiChargeWaiver_SubmitForm",
            "SysPatiChargeWaiver_DeleteForm", "SysCIRemindContent_GetnrGridJson", "SysCIRemindContent_GetFormJson",
            "SysCIRemindContent_SubmitForm", "SysCIRemindContent_DeleteForm", "SysCISpecialMark_GetbzGridJson",
            "SysCISpecialMark_GetFormJson", "SysCISpecialMark_SubmitForm", "SysCISpecialMark_DeleteForm",
            "SysForCashPay_GetdlGridJson", "SysForCashPay_GetdlSelect", "SysForCashPay_GetfsGridJson",
            "SysForCashPay_GetFormJson", "SysForCashPay_SubmitForm", "SysForCashPay_DeleteForm",
            "SysDepartmentBinding_GetSysDepartmentBindingList", "SysDepartmentBinding_GetFormJson", "SysDepartmentBinding_SubmitForm",
            "SysDepartmentBinding_DeleteForm", "SysParameterConfig_ChargeTemplate_GetGridJson", "SysParameterConfig_ChargeTemplate_EditForm_Data",
            "SysParameterConfig_ChargeTemplate_SubmitForm", "SysParameterConfig_deleteid", "SysChargeProjPriceAdj_GetGridJson",
            "SysChargeProjPriceAdj_GetFormJson", "SysChargeProjPriceAdj_SubmitForm", "SysChargeProjPriceAdj_DeleteForm",
            "Module_GetTreeGridJson", "Module_GetTreeSelectJson", "Module_GetModuleTreeJsonByName",
            "Module_GetFormJson", "Module_SubmitForm", "Module_DeleteForm",
            "ModuleButton_GetGridJson", "ModuleButton_GetFormJson", "ModuleButton_SubmitForm",
            "ModuleButton_DeleteForm", "Duty_GetListJson", "Duty_GetGridJson",
            "Duty_GetFormJson", "Duty_SubmitForm", "Duty_DeleteForm",
            "ItemsData_GetGridJson", "ItemsData_GetSelectJson", "ItemsData_GetFormJson",
            "ItemsData_SubmitForm", "ItemsData_DeleteForm", "ItemsType_GetTreeGridJson",
            "ItemsType_GetTreeJson", "ItemsType_GetTreeSelectJson", "ItemsType_GetFormJson",
            "ItemsType_SubmitForm", "ItemsType_DeleteForm", "TTCataloguesComparison_GetMainGridJson",
            "TTCataloguesComparison_GetMainSelectJson", "TTCataloguesComparison_GetMainFormJson", "TTCataloguesComparison_MainSubmitForm",
            "TTCataloguesComparison_MainDeleteForm", "TTCataloguesComparison_GetDetailGridJson", "TTCataloguesComparison_GetDetailFormJson",
            "TTCataloguesComparison_DetailSubmitForm", "TTCataloguesComparison_DetailDeleteForm", "FinancialInvoice_GetFinancialInvoiceList",
            "FinancialInvoice_GetCwfpList", "FinancialInvoice_InvoiceQuery", "FinancialInvoice_GetFormJson",
            "FinancialInvoice_SubmitForm", "FinancialInvoice_DeleteForm", "FinanicalReceipt_GetFinancialInvoiceList",
            "FinanicalReceipt_GetFormJson", "FinanicalReceipt_SubmitForm", "FinanicalReceipt_DeleteForm",
            "MoneyUpperLimitReminder_GetAllList", "MoneyUpperLimitReminder_GetFormJson", "MoneyUpperLimitReminder_SubmitForm",
            "MoneyUpperLimitReminder_DeleteForm", "TherapistAdvice_SaveData", "PatientInHosList_LoadData",
            "PatientOutOfHosList_LoadData", "OutpatientChargeQuery_SelectZFRegChargeQuery", "OutpatientChargeQuery_LoadMzjsRecords",
            "OutpatientChargeQuery_LoadMzjsMXRecords", "OutpatientChargeQuery_PrintMxData", "OutpatientChargeQuery_CheckPintInfo",
            "QueryForSettle_QueryForJs", "QueryForSettle_DenyReg", "InpatientAccountManage_PatAccountInfo",
            "InpatientAccountManage_GetZyAccount", "InpatientAccountManage_GetBasicZhInfoJson", "HospitalRefund_GetPatInfoByZyh",
            "HospitalRefund_BtnQuery", "HospitalRefund_Detail", "HospitalRefund_btnTuiFei",
            "SettlementHosp_GetPaginationSettlementList", "SettlementHosp_GetPaginationZFSettlementList", "SettlementHosp_GetSettlementDetails",
            "SettlementHosp_GetSettlementItems", "SettlementHosp_InPatientSettQuery", "SettlementHosp_UpdateSettInvoiceNo",
            "SettlementOutp_GetSettlementGridJson", "SettlementOutp_SettlementExportExcel", "ComfirmIssue_GetListJson",
            "ComfirmIssue_Involid", "OutBook_GetPagintionList", "OutBook_GetStaffList",
            "OutBook_getArrangeInfo", "OutBook_getDateInfo", "OutBook_GetSchedule",
            "OutBook_getStaffByKs", "Order_GetList", "SysChargeItem_GetChargeItemSelectData",
            "SysChargeItem_GetChargeItemAndMedicineSelectData", "SysChargeItem_GetChargeItemSelecotrTree", "SysMSItemCompared_GetksSelect",
            "SysMSItemCompared_GetxmSelect", "SysPatiChargeLogic_GetbrxzSelect", "SysPatiChargeLogic_GetSFXMItemInfoByDlCode",
            "SysPatiChargeRange_GetYpSelectJsonData", "SysCIRemindContent_GetxmSelect", "SysParameterConfig_GetUsages",
            "Module_Organizes", "ModuleButton_Organizes", "Organize_GetChildTreeSelectJson",
            "Organize_GetAuthOrganizeList", "Staff_Selector", "Staff_GetStaffByDutyCode",
            "SysStaff_Selector", "SysStaff_GetStaffSelecotrTree", "Department_GetTreeSelectJson",
            "BaseData_SelectSfxmYp", "BaseData_GetAuthedWardSelectJson", "BaseData_GetSfxmZxksSelectJson",
            "Com_GetSelectItemsDetailListByItemCode", "Com_GetSysNowDate", "Com_GetMedicineClassificationList",
            "Com_GetChargetItemClassificationList", "APILog_GetListJson", "BarCode_GetBarCode",
            "Print_GetPrintData", "Print_GetReportList", "Signet_GetSignetList",
            "ServerMonitoring_GetStatus", "TherapistAdvice_GetPatZLJYInfo", "User_GetSysUserSelectorTree",
            "User_Details", "User_PersonalInfo", "User_Roles",
            "User_Selector", "RoleAuthorize_GetPermissionTree", "Role_GetGridJson",
            "Role_GetRoleList", "Role_GetFormJson", "Role_submitRoleUser",
            "SysUser_Selector", "SysUser_GetSysUserSelectorTree", "MoneyUpperLimitReminder_SelectDepartmentList",
            "MoneyUpperLimitReminder_SelectTherapistList", "AccoutManage_PatAccountInfo", "AccoutManage_GetZhyeByPatid",
            "SysConfig_GetGridJson", "SysConfig_GetFormJson", "SysConfig_SubmitForm",
            "OutpatientChargeQuery_PrintInvoice", "SettlementHosp_SubmitSett", "OutBook_PatBookGh",
            "OutBook_CancalBook", "SysChargeClassify_GetdlGridJson", "SysChargeClassify_GetFormJson",
            "SysChargeClassify_SubmitForm", "SysChargeClassify_DeleteForm", "Area_GetTreeGridJson",
            "Area_GetTreeSelectJson", "Area_GetFormJson", "Area_SubmitForm",
            "Area_DeleteForm", "SendMail_SendMail", "SendMessages_Send",
            "SysPatientMedicalRecord_Upload", "SiteStatistics_Upload",

        };

        public ResponseBaseOld Dispatch(string action, BookingRequest req, ParaData para)
        {
            if (string.IsNullOrWhiteSpace(req.OrganizeId)) return ResponseBaseOld.Fail("Thiếu OrganizeId");
            var org = req.OrganizeId.Trim();
            var user = string.IsNullOrWhiteSpace(req.user) ? "000000" : req.user.Trim();
            switch (action)
            {
                case "OutpatientReg_SelectRegisterlist":
                case "OutpatientReg_GetRegListJson": return RegList(org, para);
                case "OutpatientReg_PatSearchInfo": return PatSearch(org, para);
                case "OutpatientReg_GetRegScheduleList": return RegSchedule(org, para);
                case "OutpatientReg_Save": return RegSave(org, user, para);
                case "CancelOutpatientReg_SaveCancelRegister": return RegCancel(org, user, para);
                case "OutpatCharge_GetpatientAccountList": return ChargeAccountList(org, para);
                case "OutpatCharge_GetpatientAccountInfo":
                case "OutpatCharge_GetSettPatientInfo": return ChargePatientInfo(org, para);
                case "OutpatCharge_GetUnSettedPrescriptionBymzh": return UnsettedPrescription(org, para);
                case "OutpatCharge_GetOutpatientSettDetailGridJson": return OutpSettDetail(org, para);
                case "Inpatient_GetInpatientListJson":
                case "Inpatient_GridInPatientGridJson": return InpatientList(org, para);
                case "Inpatient_SaveAdmission": return AdmissionSave(org, user, para);
                case "Inpatient_CancelAdmission": return AdmissionCancel(org, user, para);
                case "AccountManage_PatSearchInfo": return InpatientList(org, para);
                case "AccountManage_GetZhyeByPatid": return Zhye(org, para);
                case "AccountManage_GetBasicZhInfoJson": return ZhLedger(org, para);
                case "AccountManage_AddReserveAccount": return AddReserveAccount(org, user, para);
                case "AccountManage_PayDepositPost": return Deposit(org, user, para, true);
                case "AccountManage_ExitDepositPost": return Deposit(org, user, para, false);
                case "DischargeSettle_GetZybrInfo": return ZybrInfo(org, para);
                case "DischargeSettle_GetInpatientSettleStatusDetail": return ZySettleList(org, para);
                case "DischargeSettle_GetDetailedQuery": return ZySettleDetail(org, para);
                case "DischargeSettle_GetHospPreSettInfo": return HospPreSett(org, para);
                case "BookkeepInHos_GetGridJson": return BookkeepGrid(org, para);
                case "BookkeepInHos_GetAccountingStatusDetail": return AccountingPlan(org, para);
                case "OutpatientReg_SaveChargeFee": return RegChargeFee(org, user, para);
                case "OutpatCharge_CancelCharge": return CancelCharge(org, user, para);
                case "OutpatCharge_SubmitForm": return ChargeSubmit(org, user, para);
                case "Refund_btnQueryFph": return RefundQueryFph(org, para);
                case "Refund_GetMZJSByJsnm": return RefundMzjs(org, para);
                case "Refund_GetGridViewMxByJsnm": return OutpSettDetail(org, para);
                case "Refund_btnReturn": return RefundReturn(org, user, para);
                case "InpatientRefund_InpatientRefundQuery": return ZySettleList(org, para);
                case "InpatientRefund_SaveRefund": return InpatientRefundSave(org, user, para);
                case "DischargeSettle_SaveSettle": return ResponseBaseOld.Fail("Chức năng này chưa được chuyển đổi sang .NET Core trong giai đoạn này (tích hợp BHYT GuiAn / xuất Excel / CIS).");
                case "DischargeSettle_DoCancel": return DischargeDoCancel(org, user, para);
                case "DaySettle_GetDaySettListJson": return DaySettList(org, para);
                case "DaySettle_GetLastDaySettTime": return DaySettLast(org, para);
                case "DaySettle_SaveOutpatientDaySettle": return DaySettSave(org, user, para, "0");
                case "DaySettle_SaveInpatientDaySettle": return DaySettSave(org, user, para, "1");
                case "DaySettle_CancleDaySettleInfo": return DaySettCancel(org, user, para);
                case "Report_GetRevenueByDay": return ReportRevenue(org, para, "day");
                case "Report_GetRevenueByDept": return ReportRevenue(org, para, "dept");
                case "Report_GetRevenueByMonth": return ReportRevenue(org, para, "month");
                case "SystemManage_GetCatalogList": return CatalogList(org, para);
                // dot-156 phần 3
                case "PatientCenter_PatSearchInfo": return PcSearch(org, para);
                case "PatientCenter_PatZyInfo": return ZybrInfo(org, para);
                case "PatientCenter_GetFeeInfoGridList": return PcFeeList(org, para);
                case "PatientCenter_GetFeeInfobySfdl": return PcFeeBySfdl(org, para);
                case "PatientCenter_GetAdvancePayment": return PcAdvance(org, para);
                case "PatientCenter_GetZdGridList": return PcDiag(org, para);
                case "HospiterRes_GetGridJson": return PatSearch(org, para);
                case "HospiterRes_GetFormJson": return HospForm(org, para);
                case "HospiterRes_SubmitForm": return HospSubmit(org, user, para);
                case "HospiterRes_GetCardNoInfo": return CardInfo(org, para);
                case "HospiterRes_SubmitCard": return CardSubmit(org, user, para);
                case "HospiterRes_CardVoids": return CardVoids(org, user, para);
                case "KPI_MedicalOrg_GetConfigGridJson": return KpiConfigList(org, para, false);
                case "KPI_MedicalOrg_SubmitConfig": return KpiConfigSubmit(org, user, para, false);
                case "KPI_MedicalOrg_DeleteConfig": return KpiConfigDelete(org, user, para, false);
                case "KPI_MedicalOrg_CheckIsGenerated": return KpiCheck(org, para, false);
                case "KPI_Therapeutist_GetConfigGridJson": return KpiConfigList(org, para, true);
                case "KPI_Therapeutist_SubmitConfig": return KpiConfigSubmit(org, user, para, true);
                case "KPI_Therapeutist_DeleteConfig": return KpiConfigDelete(org, user, para, true);
                case "KPI_Therapeutist_CheckIsGenerated": return KpiCheck(org, para, true);
                case "KPI_MedicalOrg_DoGenerate":
                case "KPI_Therapeutist_DoGenerate":
                    return ResponseBaseOld.Fail("Sinh KPI chia lợi nhuận tháng: logic gốc là stub/thiếu tích hợp trong repo — không giả lập. Chỉ cấu hình + kiểm tra trạng thái sinh.");
                case "CommercialInsurance_GetListJson": return SybxList(org, para);
                case "CommercialInsurance_SubmitForm": return SybxSubmit(org, user, para);
                case "CommercialInsurance_DeleteForm": return SoftDelete(org, user, para, "xt_sybx", "Id");
                case "CommercialInsuranceFiling_SelectList": return FilingList(org, para, false);
                case "CommercialInsuranceFiling_SubmitForm": return FilingSubmit(org, user, para, false);
                case "CommercialInsuranceFiling_DeleteForm": return SoftDelete(org, user, para, "xt_sbbab", "sbbabId");
                case "MedicalInsurance_SelectFilingList": return FilingList(org, para, true);
                case "MedicalInsurance_SubmitForm": return FilingSubmit(org, user, para, true);
                case "MedicalInsurance_DeleteForm": return SoftDelete(org, user, para, "xt_ybbab", "ybbabId");
                case "FeeConfirm_GetFeeList": return PcFeeList(org, para);
                case "SystemManage_SubmitCatalog": return CatalogSubmit(org, user, para);
                case "SystemManage_DeleteCatalog": return CatalogDelete(org, user, para);
                case "SystemManage_GetConfigList": return SysConfigList(org, para);
                case "SystemManage_SubmitConfig": return SysConfigSubmit(org, user, para);
                case "BusinessManage_SelectRegChargeQuery": return RegChargeQuery(org, para);
                case "BusinessManage_GetRecordsByJsnm": return OutpSettDetail(org, para);
                case "DeanInquiry_GetDailySummary": return DailySummary(org, para);
                case "DeanInquiry_GetDeptRanking": return ReportRevenue(org, para, "dept");
                case "DeanInquiry_GetDoctorRanking": return DoctorRanking(org, para);
                case "Highcharts_GetVisitNum": return VisitNum(org, para, false);
                case "Highcharts_GetInpatientVisitNum": return VisitNum(org, para, true);
                case "Therapeutist_GetStaffHourList": return StaffHourList(org, para);
                case "NonTreatment_SelectPatientInfo": return PcSearch(org, para);
                case "NonTreatment_SelectList": return PcFeeList(org, para);
                case "IssueTreat_GetListJson": return IssueTreatList(org, para);
                case "IssueTreat_Involid": return IssueTreatInvolid(org, user, para);
                case "SystemSecurity_GetLogList": return SysLogList(org, para);
                case "DRG_GetUploadList": return DrgUploadList(org, para);
                case "DRG_Upload":
                    return ResponseBaseOld.Fail("Upload DRG/JG/BHYT: gốc stub/thiếu tích hợp cơ quan giám định — không giả lập. Chỉ đọc danh sách drg_upload.");

                // dot-157 phần 4
                case "Treatment_Tjchaxun": return TreatmentList(org, para);
                case "Treatment_Codecx": return TreatmentCode(org, para);
                case "Treatment_tianjia": return TreatmentSubmit(org, user, para);
                case "Treatment_deleteid": return TreatmentDelete(org, user, para, false);
                case "Treatment_deletemc": return TreatmentDelete(org, user, para, true);
                case "MicroPay_GetTradeInfo":
                case "MicroPay_MicroTradeQuery": return MicroPayList(org, para, false);
                case "MicroPay_TradeRefundList": return MicroPayList(org, para, true);
                case "MicroPay_MicroPaySubmit":
                case "MicroPay_Opr_TradeRefund":
                    return ResponseBaseOld.Fail("Thanh toán/hoàn tiền ví (Alipay/WeChat SDK gốc Framework-only) chưa khả dụng — không giả lập giao dịch tiền. Chỉ đọc Order_PayInfo/Order_RefundInfo.");
                case "Echarts_SelectPerformanceIndicator": return EchartsPerf(org, para, false);
                case "Echarts_PerformanceMonthIndicator": return EchartsPerf(org, para, true);
                case "HospiterRes_CatalogueData": return YbCatalogue(org, para);
                case "HospiterRes_GetBrxzbyxzlx": return BrxzByInsutype(org, para);
                case "HospiterRes_S03submit":
                case "HospiterRes_S04submit":
                case "HospiterRes_S06submit":
                case "HospiterRes_XnhCancelRybl":
                    return ResponseBaseOld.Fail("Đăng ký BHYT/XNH S03/S04/S05/S06: cổng GuiAn gốc stub/thiếu contract WCF — không giả lập. Chỉ đọc danh mục BHYT + mã xác thực đã lưu.");
                case "DealGuiAnNotConfirm_GetJyyzmByJylsh": return Jyyzm(org, para);
                case "FilterIP_GetGridJson": return FilterIpList(para);
                case "FilterIP_SubmitForm": return FilterIpSubmit(user, para);
                case "FilterIP_DeleteForm": return FilterIpDelete(user, para);
                case "DbBackup_GetGridJson": return DbBackupList(para);
                case "DbBackup_SubmitForm":
                case "DbBackup_DownloadBackup":
                    return ResponseBaseOld.Fail("Sao lưu/tải file .bak: gốc không có logic BACKUP DATABASE trong repo, cần quyết định vận hành+bảo mật riêng — không giả lập. Chỉ đọc danh sách Sys_DbBackup.");
                case "SysRole_GetGridJson": return SysRoleList(org, para);
                case "SysRole_SubmitForm": return SysRoleSubmit(org, user, para);
                case "SysRole_DeleteForm": return SysRoleDelete(org, user, para);
                case "OutPatient_LoadPatientInfo": return PatSearch(org, para);
                case "OutPatient_SelectZdList": return ZdList(org, para);
                case "OutPatient_GetOutpatientFees": return OutpFees(org, para, false);
                case "OutPatient_GetSettledFeesList": return OutpFees(org, para, true);
                case "OutPatient_GetLastSettleInfo": return LastSettle(org, para);
                case "OutPatient_GetJZXH": return Jzxh(org, para);
                case "OutpatientRegSchedule_GetList": return RegSchedList(org, para);
                case "OutpatientRegSchedule_SubmitForm": return RegSchedSubmit(org, user, para);
                case "OutpatientRegSchedule_DeleteForm": return RegSchedDelete(org, user, para);
                case "OutpatientRegSchedule_GetStaffByDutyCode": return StaffByDuty(org, para);
                case "TherapeutistCompleteList_GetGridJson": return IssueTreatList(org, para);
                case "TherapeutistCompleteList_GetStaffReport": return StaffHourList(org, para);
                case "TherapeutistCompleteList_GetAllRehabDoctor": return RehabDoctors(org, para);
                case "SysPatientMedicalRecord_GetTreeGridJson": return MedRecordTree(org, para);
                case "SysPatientMedicalRecord_GetFormJson": return MedRecordForm(org, para);
                case "SysPatientMedicalRecord_SubmitForm": return MedRecordSubmit(org, user, para);
                case "SysPatientMedicalRecord_DeleteForm": return MedRecordDelete(org, user, para);
                case "SiteStatistics_GetIndexGridJson": return SiteStatList(para, false);
                case "SiteStatistics_GetMoneyDetailGridJson": return SiteStatList(para, true);
                case "SiteStatistics_updateshzt": return SiteStatApprove(user, para);
                case "SiteStatistics_DeleteForm": return SiteStatDelete(user, para);
                case "NonTreatment_SaveBilling":
                case "NonTreatment_SaveRefund":
                    return ResponseBaseOld.Fail("Ghi sổ khoản mục không điều trị: bảng billing gốc không tồn tại trong DB demo/STG (đã verify schema) — không bịa bảng/sổ tiền. Chỉ đọc phí zy_xmjfb/zy_ypjfb như dot-156.");
                // dot-158 phần 5
                case "BusinessRanking_GetMzysgzl": return Analytics158(org, para, action);
                case "BusinessRanking_GetMzkssr": return Analytics158(org, para, action);
                case "BusinessRanking_GetZyywks": return Analytics158(org, para, action);
                case "BusinessRanking_GetYsyw": return Analytics158(org, para, action);
                case "DailyUpdates_GetQysr": return Analytics158(org, para, action);
                case "DailyUpdates_GetJRDTBanner": return Analytics158(org, para, action);
                case "DailyUpdates_GetJrdt": return Analytics158(org, para, action);
                case "DailyUpdates_GetMzcf": return Analytics158(org, para, action);
                case "DailyUpdates_GetMzfy": return Analytics158(org, para, action);
                case "DailyUpdates_GetZyzcl": return Analytics158(org, para, action);
                case "DailyUpdates_GetMzghtj": return Analytics158(org, para, action);
                case "DailyUpdates_GetZyhztj": return Analytics158(org, para, action);
                case "DrugTracking_GetDrugTracking": return Analytics158(org, para, action);
                case "DrugTracking_Profitandlossranking": return Analytics158(org, para, action);
                case "DrugTracking_DoctorBillingRanking": return Analytics158(org, para, action);
                case "ConsumableTracking_Consumablestatistics": return Analytics158(org, para, action);
                case "ConsumableTracking_DoctorBillingJHCRanking": return Analytics158(org, para, action);
                case "ConsumableTracking_ProfitandlossrankingHC": return Analytics158(org, para, action);
                case "HospitalizationWorkload_Consumablestatistics": return Analytics158(org, para, action);
                case "HospitalizationWorkload_ConsumePersonNumber": return Analytics158(org, para, action);
                case "HospitalizationWorkload_DepartmentWorkload": return Analytics158(org, para, action);
                case "HospitalizationWorkload_StaffWorkload": return Analytics158(org, para, action);
                case "InpatientCostAnalysis_GetTitleData": return Analytics158(org, para, action);
                case "InpatientCostAnalysis_ZYFYFX_KSFYFXDTO": return Analytics158(org, para, action);
                case "InpatientCostAnalysis_GetCYHZFYFData": return Analytics158(org, para, action);
                case "InpatientCostAnalysis_GetCYHZFYFTJData": return Analytics158(org, para, action);
                case "OutpatientBenefits_GetMzxymx": return Analytics158(org, para, action);
                case "OutpatientBenefits_GetYsxy": return Analytics158(org, para, action);
                case "OutpatientBenefits_GetLsqs": return Analytics158(org, para, action);
                case "OutpatientBenefits_GetKSXYPM": return Analytics158(org, para, action);
                case "OutpatientComprehensiveAnalysis_GetTitleData": return Analytics158(org, para, action);
                case "OutpatientComprehensiveAnalysis_GetMzhzfx": return Analytics158(org, para, action);
                case "OutpatientCostAnalysis_GetMzfyflfx": return Analytics158(org, para, action);
                case "OutpatientCostAnalysis_GetMzfyflfx_tb": return Analytics158(org, para, action);
                case "OutpatientCostAnalysis_GetHzrjfyfx": return Analytics158(org, para, action);
                case "OutpatientCostAnalysis_GetHzrjfyfx_tb": return Analytics158(org, para, action);
                case "OutpatientWorkload_GetMzksgzl": return Analytics158(org, para, action);
                case "OutpatientWorkload_GetYsgzl": return Analytics158(org, para, action);
                case "DataAnalysis_GetSummary": return Analytics158(org, para, action);
                case "ExpenseManage_GetSummary": return Analytics158(org, para, action);
                case "HighchartsCommon_GetSalaryNumCompared": return Analytics158(org, para, action);
                case "PatientCharacteristics_GetTreeGridJson": return Generic158(org, user, para, "brxz", "list");
                case "PatientCharacteristics_GetTreeSelectJson": return Generic158(org, user, para, "brxz", "list");
                case "PatientCharacteristics_GetFormJson": return Generic158(org, user, para, "brxz", "form");
                case "PatientCharacteristics_SubmitForm": return Generic158(org, user, para, "brxz", "submit");
                case "PatientCharacteristics_DeleteForm": return Generic158(org, user, para, "brxz", "delete");
                case "SysChargeCategory_GetListJson": return Generic158(org, user, para, "sfdlbase2", "list");
                case "SysChargeCategory_GetsfdlJson": return Generic158(org, user, para, "sfdlbase2", "list");
                case "SysChargeMajorClass_GetdlGridJson": return Generic158(org, user, para, "sfdlbase2", "list");
                case "SysChargeMajorClass_GetsfdlSelect": return Generic158(org, user, para, "sfdlbase2", "list");
                case "SysChargeMajorClass_GetFormJson": return Generic158(org, user, para, "sfdlbase2", "form");
                case "SysChargeMajorClass_SubmitForm": return Generic158(org, user, para, "sfdlbase2", "submit");
                case "SysChargeMajorClass_DeleteForm": return Generic158(org, user, para, "sfdlbase2", "delete");
                case "SysPatiChargeLogic_GetdlSelect": return Generic158(org, user, para, "sfdlbase2", "list");
                case "SysChargeAddCateg_GetGridJson": return Generic158(org, user, para, "fjsfdl", "list");
                case "SysChargeAddCateg_GetSysChargeAddCategSelect": return Generic158(org, user, para, "fjsfdl", "list");
                case "SysChargeAddCateg_SubmitForm": return Generic158(org, user, para, "fjsfdl", "submit");
                case "SysChargeAddCateg_DeleteForm": return Generic158(org, user, para, "fjsfdl", "delete");
                case "SysPatiChargeAdd_GetfjsfdlList": return Generic158(org, user, para, "fjsfdl", "list");
                case "SysAgInsurChargeCateg_GetGridJson": return Generic158(org, user, para, "nbsfdl2", "list");
                case "SysAgInsurChargeCateg_GetFormJson": return Generic158(org, user, para, "nbsfdl2", "form");
                case "SysAgInsurChargeCateg_SubmitForm": return Generic158(org, user, para, "nbsfdl2", "submit");
                case "SysAgInsurChargeCateg_DeleteForm": return Generic158(org, user, para, "nbsfdl2", "delete");
                case "SysMRChargeClass_GetGridJson": return Generic158(org, user, para, "basfdl2", "list");
                case "SysMRChargeClass_GetFormJson": return Generic158(org, user, para, "basfdl2", "form");
                case "SysMRChargeClass_SubmitForm": return Generic158(org, user, para, "basfdl2", "submit");
                case "SysMRChargeClass_DeleteForm": return Generic158(org, user, para, "basfdl2", "delete");
                case "SysMRChargeClass_GetSpell": return Generic158(org, user, para, "basfdl2", "list");
                case "SysMSItemCompared_GetdzGridJson": return Generic158(org, user, para, "mldz", "list");
                case "SysMSItemCompared_GetFormJson": return Generic158(org, user, para, "mldz", "form");
                case "SysMSItemCompared_SubmitForm": return Generic158(org, user, para, "mldz", "submit");
                case "SysMSItemCompared_DeleteForm": return Generic158(org, user, para, "mldz", "delete");
                case "SysPatiChargeAdd_GetGridJson": return Generic158(org, user, para, "brsffj", "list");
                case "SysPatiChargeAdd_GetFormJson": return Generic158(org, user, para, "brsffj", "form");
                case "SysPatiChargeAdd_SubmitForm": return Generic158(org, user, para, "brsffj", "submit");
                case "SysPatiChargeAdd_DeleteForm": return Generic158(org, user, para, "brsffj", "delete");
                case "SysPatiChargeLogic_GetsfGridJson": return Generic158(org, user, para, "brsfsf", "list");
                case "SysPatiChargeLogic_GetFormJson": return Generic158(org, user, para, "brsfsf", "form");
                case "SysPatiChargeLogic_SubmitForm": return Generic158(org, user, para, "brsfsf", "submit");
                case "SysPatiChargeLogic_DeleteForm": return Generic158(org, user, para, "brsfsf", "delete");
                case "SysPatiChargeRange_GetGridJson": return Generic158(org, user, para, "brsffw", "list");
                case "SysPatiChargeRange_GetFormJson": return Generic158(org, user, para, "brsffw", "form");
                case "SysPatiChargeRange_SubmitForm": return Generic158(org, user, para, "brsffw", "submit");
                case "SysPatiChargeRange_DeleteForm": return Generic158(org, user, para, "brsffw", "delete");
                case "SysPatiChargeWaiver_GetGridJson": return Generic158(org, user, para, "brsfjm", "list");
                case "SysPatiChargeWaiver_GetFormJson": return Generic158(org, user, para, "brsfjm", "form");
                case "SysPatiChargeWaiver_SubmitForm": return Generic158(org, user, para, "brsfjm", "submit");
                case "SysPatiChargeWaiver_DeleteForm": return Generic158(org, user, para, "brsfjm", "delete");
                case "SysCIRemindContent_GetnrGridJson": return Generic158(org, user, para, "sfxmjsnr", "list");
                case "SysCIRemindContent_GetFormJson": return Generic158(org, user, para, "sfxmjsnr", "form");
                case "SysCIRemindContent_SubmitForm": return Generic158(org, user, para, "sfxmjsnr", "submit");
                case "SysCIRemindContent_DeleteForm": return Generic158(org, user, para, "sfxmjsnr", "delete");
                case "SysCISpecialMark_GetbzGridJson": return Generic158(org, user, para, "sfxmtsbz", "list");
                case "SysCISpecialMark_GetFormJson": return Generic158(org, user, para, "sfxmtsbz", "form");
                case "SysCISpecialMark_SubmitForm": return Generic158(org, user, para, "sfxmtsbz", "submit");
                case "SysCISpecialMark_DeleteForm": return Generic158(org, user, para, "sfxmtsbz", "delete");
                case "SysForCashPay_GetdlGridJson": return Generic158(org, user, para, "xjzffs", "list");
                case "SysForCashPay_GetdlSelect": return Generic158(org, user, para, "xjzffs", "list");
                case "SysForCashPay_GetfsGridJson": return Generic158(org, user, para, "xjzffs", "list");
                case "SysForCashPay_GetFormJson": return Generic158(org, user, para, "xjzffs", "form");
                case "SysForCashPay_SubmitForm": return Generic158(org, user, para, "xjzffs", "submit");
                case "SysForCashPay_DeleteForm": return Generic158(org, user, para, "xjzffs", "delete");
                case "SysDepartmentBinding_GetSysDepartmentBindingList": return Generic158(org, user, para, "deptbind", "list");
                case "SysDepartmentBinding_GetFormJson": return Generic158(org, user, para, "deptbind", "form");
                case "SysDepartmentBinding_SubmitForm": return Generic158(org, user, para, "deptbind", "submit");
                case "SysDepartmentBinding_DeleteForm": return Generic158(org, user, para, "deptbind", "delete");
                case "SysParameterConfig_ChargeTemplate_GetGridJson": return Generic158(org, user, para, "sfmb", "list");
                case "SysParameterConfig_ChargeTemplate_EditForm_Data": return Generic158(org, user, para, "sfmb", "form");
                case "SysParameterConfig_ChargeTemplate_SubmitForm": return Generic158(org, user, para, "sfmb", "submit");
                case "SysParameterConfig_deleteid": return Generic158(org, user, para, "sfmb", "delete");
                case "SysChargeProjPriceAdj_GetGridJson": return Generic158(org, user, para, "sfxmtj", "list");
                case "SysChargeProjPriceAdj_GetFormJson": return Generic158(org, user, para, "sfxmtj", "form");
                case "SysChargeProjPriceAdj_SubmitForm": return Generic158(org, user, para, "sfxmtj", "submit");
                case "SysChargeProjPriceAdj_DeleteForm": return Generic158(org, user, para, "sfxmtj", "delete");
                case "Module_GetTreeGridJson": return Generic158(org, user, para, "module", "list");
                case "Module_GetTreeSelectJson": return Generic158(org, user, para, "module", "list");
                case "Module_GetModuleTreeJsonByName": return Generic158(org, user, para, "module", "list");
                case "Module_GetFormJson": return Generic158(org, user, para, "module", "form");
                case "Module_SubmitForm": return Generic158(org, user, para, "module", "submit");
                case "Module_DeleteForm": return Generic158(org, user, para, "module", "delete");
                case "ModuleButton_GetGridJson": return Generic158(org, user, para, "modulebutton", "list");
                case "ModuleButton_GetFormJson": return Generic158(org, user, para, "modulebutton", "form");
                case "ModuleButton_SubmitForm": return Generic158(org, user, para, "modulebutton", "submit");
                case "ModuleButton_DeleteForm": return Generic158(org, user, para, "modulebutton", "delete");
                case "Duty_GetListJson": return Generic158(org, user, para, "duty2", "list");
                case "Duty_GetGridJson": return Generic158(org, user, para, "duty2", "list");
                case "Duty_GetFormJson": return Generic158(org, user, para, "duty2", "form");
                case "Duty_SubmitForm": return Generic158(org, user, para, "duty2", "submit");
                case "Duty_DeleteForm": return Generic158(org, user, para, "duty2", "delete");
                case "ItemsData_GetGridJson": return Generic158(org, user, para, "itemsdetail", "list");
                case "ItemsData_GetSelectJson": return Generic158(org, user, para, "itemsdetail", "list");
                case "ItemsData_GetFormJson": return Generic158(org, user, para, "itemsdetail", "form");
                case "ItemsData_SubmitForm": return Generic158(org, user, para, "itemsdetail", "submit");
                case "ItemsData_DeleteForm": return Generic158(org, user, para, "itemsdetail", "delete");
                case "ItemsType_GetTreeGridJson": return Generic158(org, user, para, "items", "list");
                case "ItemsType_GetTreeJson": return Generic158(org, user, para, "items", "list");
                case "ItemsType_GetTreeSelectJson": return Generic158(org, user, para, "items", "list");
                case "ItemsType_GetFormJson": return Generic158(org, user, para, "items", "form");
                case "ItemsType_SubmitForm": return Generic158(org, user, para, "items", "submit");
                case "ItemsType_DeleteForm": return Generic158(org, user, para, "items", "delete");
                case "TTCataloguesComparison_GetMainGridJson": return Generic158(org, user, para, "ttmain", "list");
                case "TTCataloguesComparison_GetMainSelectJson": return Generic158(org, user, para, "ttmain", "list");
                case "TTCataloguesComparison_GetMainFormJson": return Generic158(org, user, para, "ttmain", "form");
                case "TTCataloguesComparison_MainSubmitForm": return Generic158(org, user, para, "ttmain", "submit");
                case "TTCataloguesComparison_MainDeleteForm": return Generic158(org, user, para, "ttmain", "delete");
                case "TTCataloguesComparison_GetDetailGridJson": return Generic158(org, user, para, "ttdetail", "list");
                case "TTCataloguesComparison_GetDetailFormJson": return Generic158(org, user, para, "ttdetail", "form");
                case "TTCataloguesComparison_DetailSubmitForm": return Generic158(org, user, para, "ttdetail", "submit");
                case "TTCataloguesComparison_DetailDeleteForm": return Generic158(org, user, para, "ttdetail", "delete");
                case "FinancialInvoice_GetFinancialInvoiceList": return Generic158(org, user, para, "cwfp", "list");
                case "FinancialInvoice_GetCwfpList": return Generic158(org, user, para, "cwfp", "list");
                case "FinancialInvoice_InvoiceQuery": return Generic158(org, user, para, "cwfp", "list");
                case "FinancialInvoice_GetFormJson": return Generic158(org, user, para, "cwfp", "form");
                case "FinancialInvoice_SubmitForm": return Generic158(org, user, para, "cwfp", "submit");
                case "FinancialInvoice_DeleteForm": return Generic158(org, user, para, "cwfp", "delete");
                case "FinanicalReceipt_GetFinancialInvoiceList": return Generic158(org, user, para, "cwsj", "list");
                case "FinanicalReceipt_GetFormJson": return Generic158(org, user, para, "cwsj", "form");
                case "FinanicalReceipt_SubmitForm": return Generic158(org, user, para, "cwsj", "submit");
                case "FinanicalReceipt_DeleteForm": return Generic158(org, user, para, "cwsj", "delete");
                case "MoneyUpperLimitReminder_GetAllList": return Generic158(org, user, para, "jesxtx", "list");
                case "MoneyUpperLimitReminder_GetFormJson": return Generic158(org, user, para, "jesxtx", "form");
                case "MoneyUpperLimitReminder_SubmitForm": return Generic158(org, user, para, "jesxtx", "submit");
                case "MoneyUpperLimitReminder_DeleteForm": return Generic158(org, user, para, "jesxtx", "delete");
                case "TherapistAdvice_SaveData": return TherapistAdviceSave(org, user, para);
                case "PatientInHosList_LoadData": return InpatientList(org, para);
                case "PatientOutOfHosList_LoadData": return PatientOutList(org, para);
                case "OutpatientChargeQuery_SelectZFRegChargeQuery": return ZfRegChargeQuery(org, para);
                case "OutpatientChargeQuery_LoadMzjsRecords": return MzjsRecords(org, para);
                case "OutpatientChargeQuery_LoadMzjsMXRecords": return OutpSettDetail(org, para);
                case "OutpatientChargeQuery_PrintMxData": return PrintMxData(org, para);
                case "OutpatientChargeQuery_CheckPintInfo": return CheckPrintInfo(org, para);
                case "QueryForSettle_QueryForJs": return QueryForJs(org, para);
                case "QueryForSettle_DenyReg": return DenyRegList(org, para);
                case "InpatientAccountManage_PatAccountInfo": return ZyAccount(org, para);
                case "InpatientAccountManage_GetZyAccount": return ZyAccount(org, para);
                case "InpatientAccountManage_GetBasicZhInfoJson": return ZyZhLedger(org, para);
                case "HospitalRefund_GetPatInfoByZyh": return HospRefundPat(org, para);
                case "HospitalRefund_BtnQuery": return HospRefundQuery(org, para);
                case "HospitalRefund_Detail": return HospRefundDetail(org, para);
                case "HospitalRefund_btnTuiFei": return HospRefundSave(org, user, para);
                case "SettlementHosp_GetPaginationSettlementList": return ZySettlePage(org, para, false);
                case "SettlementHosp_GetPaginationZFSettlementList": return ZySettlePage(org, para, true);
                case "SettlementHosp_GetSettlementDetails": return ZySettleDetail(org, para);
                case "SettlementHosp_GetSettlementItems": return ZySettleItems(org, para);
                case "SettlementHosp_InPatientSettQuery": return ZySettleList(org, para);
                case "SettlementHosp_UpdateSettInvoiceNo": return UpdateSettInvoiceNo(org, user, para);
                case "SettlementOutp_GetSettlementGridJson": return ChargeAccountList(org, para);
                case "SettlementOutp_SettlementExportExcel": return ChargeAccountList(org, para);
                case "ComfirmIssue_GetListJson": return IssueTreatList(org, para);
                case "ComfirmIssue_Involid": return IssueTreatInvolid(org, user, para);
                case "OutBook_GetPagintionList": return OutBookList(org, para);
                case "OutBook_GetStaffList": return StaffList158(org, para);
                case "OutBook_getArrangeInfo": return OutBookArrange(org, para);
                case "OutBook_getDateInfo": return OutBookDateInfo(org, para);
                case "OutBook_GetSchedule": return RegSchedule(org, para);
                case "OutBook_getStaffByKs": return StaffList158(org, para);
                case "Order_GetList": return OrderList158(org, para);
                case "SysChargeItem_GetChargeItemSelectData": return ChargeItemSelect(org, para, false);
                case "SysChargeItem_GetChargeItemAndMedicineSelectData": return ChargeItemSelect(org, para, true);
                case "SysChargeItem_GetChargeItemSelecotrTree": return ChargeItemTree(org, para);
                case "SysMSItemCompared_GetksSelect": return DeptTree(org, para);
                case "SysMSItemCompared_GetxmSelect": return ChargeItemSelect(org, para, false);
                case "SysPatiChargeLogic_GetbrxzSelect": return CatalogList158(org, para, "brxz");
                case "SysPatiChargeLogic_GetSFXMItemInfoByDlCode": return ChargeItemSelect(org, para, false);
                case "SysPatiChargeRange_GetYpSelectJsonData": return MedicineSelect(org, para);
                case "SysCIRemindContent_GetxmSelect": return ChargeItemSelect(org, para, false);
                case "SysParameterConfig_GetUsages": return UsagesList(org, para);
                case "Module_Organizes": return ModuleOrganizes(org, para);
                case "ModuleButton_Organizes": return ModuleOrganizes(org, para);
                case "Organize_GetChildTreeSelectJson": return OrganizeList(org, para);
                case "Organize_GetAuthOrganizeList": return OrganizeList(org, para);
                case "Staff_Selector": return StaffList158(org, para);
                case "Staff_GetStaffByDutyCode": return StaffByDuty(org, para);
                case "SysStaff_Selector": return StaffList158(org, para);
                case "SysStaff_GetStaffSelecotrTree": return StaffList158(org, para);
                case "Department_GetTreeSelectJson": return DeptTree(org, para);
                case "BaseData_SelectSfxmYp": return ChargeItemSelect(org, para, true);
                case "BaseData_GetAuthedWardSelectJson": return WardList(org, para);
                case "BaseData_GetSfxmZxksSelectJson": return DeptTree(org, para);
                case "Com_GetSelectItemsDetailListByItemCode": return ItemsDetailByCode(org, para);
                case "Com_GetSysNowDate": return SysNowDate();
                case "Com_GetMedicineClassificationList": return MedicineClassList(org, para);
                case "Com_GetChargetItemClassificationList": return CatalogList158(org, para, "sfdlbase");
                case "APILog_GetListJson": return IssueTreatList(org, para);
                case "BarCode_GetBarCode": return BarCode158(org, para);
                case "Print_GetPrintData": return PrintData158(org, para);
                case "Print_GetReportList": return ReportList158(para);
                case "Signet_GetSignetList": return SignetList(org, para);
                case "ServerMonitoring_GetStatus": return ServerStatus158(org);
                case "TherapistAdvice_GetPatZLJYInfo": return TherapistAdviceInfo(org, para);
                case "User_GetSysUserSelectorTree": return UserTree158(org, para);
                case "User_Details": return UserDetail158(org, para, user);
                case "User_PersonalInfo": return UserDetail158(org, para, user);
                case "User_Roles": return UserRoles158(org, para, user);
                case "User_Selector": return UserTree158(org, para);
                case "RoleAuthorize_GetPermissionTree": return PermissionTree158(org, para);
                case "Role_GetGridJson": return SysRoleList(org, para);
                case "Role_GetRoleList": return SysRoleList(org, para);
                case "Role_GetFormJson": return RoleForm158(org, para);
                case "Role_submitRoleUser": return SubmitRoleUser(org, user, para);
                case "SysUser_Selector": return UserTree158(org, para);
                case "SysUser_GetSysUserSelectorTree": return UserTree158(org, para);
                case "MoneyUpperLimitReminder_SelectDepartmentList": return DeptTree(org, para);
                case "MoneyUpperLimitReminder_SelectTherapistList": return StaffList158(org, para);
                case "AccoutManage_PatAccountInfo": return PcSearch(org, para);
                case "AccoutManage_GetZhyeByPatid": return Zhye(org, para);
                case "SysConfig_GetGridJson": return SysConfigList(org, para);
                case "SysConfig_GetFormJson": return SysConfigList(org, para);
                case "SysConfig_SubmitForm": return SysConfigSubmit(org, user, para);
                case "OutpatientChargeQuery_PrintInvoice": return ResponseBaseOld.Fail("In hóa đơn tài chính: mẫu in/Report Server gốc chưa có trong repo — không giả lập in. Chỉ đọc PrintMxData/CheckPintInfo + cw_fp.");
                case "SettlementHosp_SubmitSett": return ResponseBaseOld.Fail("Quyết toán ra viện SubmitSett: logic BHYT/tiền gốc stub (như DischargeSettle_SaveSettle) — không giả lập sổ tiền. Chỉ đọc danh sách/chi tiết quyết toán.");
                case "OutBook_PatBookGh": return ResponseBaseOld.Fail("Đặt lịch khám ghi (PatBookGh/BookingESB Y022) chờ quyết methodcode #138 — không tự quyết, không ghi. Chỉ đọc lịch trực/lịch hẹn mz_gh_book.");
                case "OutBook_CancalBook": return ResponseBaseOld.Fail("Hủy đặt lịch ghi chờ quyết methodcode #138 — không tự quyết, không ghi. Chỉ đọc mz_gh_book.");
                case "SysChargeClassify_GetdlGridJson": return ResponseBaseOld.Fail("Bảng gốc xt_sffl (SysChargeClassification) không tồn tại trong DB Sett/Base STG (đã verify schema) — không bịa bảng. Đại loại phí thật ở xt_sfdl (SysChargeMajorClass).");
                case "SysChargeClassify_GetFormJson": return ResponseBaseOld.Fail("Bảng gốc xt_sffl không tồn tại trong DB STG — không bịa bảng.");
                case "SysChargeClassify_SubmitForm": return ResponseBaseOld.Fail("Bảng gốc xt_sffl không tồn tại trong DB STG — không bịa bảng/ghi.");
                case "SysChargeClassify_DeleteForm": return ResponseBaseOld.Fail("Bảng gốc xt_sffl không tồn tại trong DB STG — không bịa bảng/ghi.");
                case "Area_GetTreeGridJson": return ResponseBaseOld.Fail("Bảng gốc Sys_Area không tồn tại trong DB Sett/Base STG (đã verify schema) — không bịa bảng địa bàn.");
                case "Area_GetTreeSelectJson": return ResponseBaseOld.Fail("Bảng gốc Sys_Area không tồn tại trong DB STG — không bịa bảng.");
                case "Area_GetFormJson": return ResponseBaseOld.Fail("Bảng gốc Sys_Area không tồn tại trong DB STG — không bịa bảng.");
                case "Area_SubmitForm": return ResponseBaseOld.Fail("Bảng gốc Sys_Area không tồn tại trong DB STG — không bịa bảng/ghi.");
                case "Area_DeleteForm": return ResponseBaseOld.Fail("Bảng gốc Sys_Area không tồn tại trong DB STG — không bịa bảng/ghi.");
                case "SendMail_SendMail": return ResponseBaseOld.Fail("Gửi mail: gốc SendMailController chỉ có code MailHelper bị comment, trả Success giả — không giả lập gửi. Cần cấu hình SMTP/quyết vận hành riêng.");
                case "SendMessages_Send": return ResponseBaseOld.Fail("Gửi tin nhắn: gốc SendMessages chỉ có View ví dụ, không có gateway SMS trong repo — không giả lập gửi.");
                case "SysPatientMedicalRecord_Upload": return ResponseBaseOld.Fail("Upload file hồ sơ bệnh án là multipart ngoài parity JSON/BFF hiện tại — chưa mở đường lưu trữ an toàn, không giả lập. Metadata xt_brlsbl đã có ở dot-157.");
                case "SiteStatistics_Upload": return ResponseBaseOld.Fail("Upload đính kèm SiteStatistics là multipart ngoài parity JSON/BFF hiện tại — chưa mở đường lưu trữ an toàn, không giả lập. Đọc/duyệt jgss_* đã có ở dot-157.");
                default: return ResponseBaseOld.Fail("Endpoint parity không tồn tại: " + action);
            }
        }

        // ---- helpers ----
        private List<Dictionary<string, object>> Q(string sql, params SqlParameter[] ps)
        {
            using (var conn = _db.OpenSett())
            using (var cmd = new SqlCommand(sql, conn))
            {
                foreach (var par in ps) cmd.Parameters.Add(new SqlParameter(par.ParameterName, par.Value ?? DBNull.Value));
                return SettDb.Read(cmd);
            }
        }
        private static int Page(ParaData p) { int v; return int.TryParse(p.Get("page"), out v) && v > 0 ? v : 1; }
        private static int Rows(ParaData p) { int v; return int.TryParse(p.Get("rows"), out v) && v > 0 ? Math.Min(v, 100) : 20; }
        private static string S(ParaData p, string k) { var v = p.Get(k); return string.IsNullOrWhiteSpace(v) ? null : v.Trim(); }
        private static object Grid(List<Dictionary<string, object>> rows, int page, int rowsPerPage, int records)
        {
            return new { rows = rows, total = (int)Math.Ceiling(records / (double)rowsPerPage), page = page, records = records };
        }

        // ---- đăng ký khám ----
        private ResponseBaseOld RegList(string org, ParaData para)
        {
            var page = Page(para); var rows = Rows(para);
            var where = "gh.OrganizeId=@org and gh.zt='1'";
            var ps = new List<SqlParameter> { SettDb.P("@org", org) };
            var kw = S(para, "keyword") ?? S(para, "xm") ?? S(para, "blh");
            if (kw != null) { where += " and (gh.xm like @kw or gh.blh=@kw2 or gh.mzh=@kw2 or gh.kh=@kw2)"; ps.Add(SettDb.P("@kw", "%" + kw + "%")); ps.Add(SettDb.P("@kw2", kw)); }
            if (S(para, "kssj") != null) { where += " and gh.ghrq>=@kssj"; ps.Add(SettDb.P("@kssj", S(para, "kssj"))); }
            if (S(para, "jssj") != null) { where += " and gh.ghrq<dateadd(day,1,@jssj)"; ps.Add(SettDb.P("@jssj", S(para, "jssj"))); }
            var total = Q("select count(*) c from mz_gh gh with(nolock) where " + where, ps.ToArray());
            ps.Add(SettDb.P("@off", (page - 1) * rows)); ps.Add(SettDb.P("@rows", rows));
            var list = Q(@"select gh.ghnm,gh.mzh,gh.blh,gh.kh,gh.xm,gh.xb,gh.csny,gh.ks,gh.ys,gh.mjzbz,gh.brxz,
gh.ghf,gh.zlf,gh.ghrq,gh.ghzt,gh.jzxh,gh.CreatorCode,gh.CreateTime
from mz_gh gh with(nolock) where " + where + " order by gh.ghrq desc,gh.ghnm desc offset @off rows fetch next @rows rows only", ps.ToArray());
            return ResponseBaseOld.Ok(Grid(list, page, rows, Convert.ToInt32(total[0]["c"])));
        }

        private ResponseBaseOld PatSearch(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? "";
            var list = Q(@"select top 50 patid,blh,xm,xb,csny,zjlx,zjh,phone,dh,CreatorCode,CreateTime
from xt_brjbxx with(nolock) where OrganizeId=@org and zt='1'
and (@kw='' or xm like @like or blh=@kw or zjh=@kw) order by patid desc",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld RegSchedule(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? "";
            var list = Q(@"select top 50 ScheduId,ghpbId,OutDate,ysgh,ysxm,czks,czksmc,RegType,Title,Period,PeriodDesc,TotalNum,YYNum,RegFee,ghlx
from mz_ghpb_schedule with(nolock) where OrganizeId=@org and zt='1'
and (@kw='' or ysxm like @like or czksmc like @like or czks=@kw or ysgh=@kw)
order by OutDate desc,Period", SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld RegSave(string org, string user, ParaData para)
        {
            int patid;
            if (!int.TryParse(S(para, "patid"), out patid)) return ResponseBaseOld.Fail("Thiếu patid bệnh nhân");
            var ks = S(para, "ks"); if (ks == null) return ResponseBaseOld.Fail("Thiếu khoa khám (ks)");
            using (var conn = _db.OpenSett())
            {
                Dictionary<string, object> br;
                using (var cmd = new SqlCommand("select top 1 * from xt_brjbxx with(nolock) where patid=@patid and zt='1' and OrganizeId=@org", conn))
                { cmd.Parameters.Add(SettDb.P("@patid", patid)); cmd.Parameters.Add(SettDb.P("@org", org)); br = SettDb.ReadOne(cmd); }
                if (br == null) return ResponseBaseOld.Fail("Không tìm thấy bệnh nhân patid=" + patid);
                using (var tx = conn.BeginTransaction())
                {
                    try
                    {
                        var ghnm = SettDb.GetNewId(conn, tx, "mz_gh");
                        // mzh gốc: yyMMdd + ghpbId + jzxh(4). Không có lịch trực thì ghpbId=000, jzxh=ghnm%10000.
                        var mzh = DateTime.Now.ToString("yyMMdd") + "000" + (ghnm % 10000).ToString("D4");
                        using (var cmd = new SqlCommand(@"insert into mz_gh
(ghnm,OrganizeId,patid,brxz,ghly,mjzbz,ks,ys,jzbz,jzxh,ghlx,ghf,zlf,ckf,gbf,ghxz,fzbz,kh,zt,mzh,xm,xb,csny,blh,zjlx,zjh,ghzt,ghrq,CardType,CardTypeName,CreatorCode,CreateTime)
values (@ghnm,@org,@patid,@brxz,@ghly,@mjzbz,@ks,@ys,'1',@jzxh,@ghlx,0,0,0,0,'0',0,@kh,'1',@mzh,@xm,@xb,@csny,@blh,@zjlx,@zjh,'0',getdate(),'','',@user,getdate())", conn, tx))
                        {
                            cmd.Parameters.Add(SettDb.P("@ghnm", ghnm));
                            cmd.Parameters.Add(SettDb.P("@org", org));
                            cmd.Parameters.Add(SettDb.P("@patid", patid));
                            cmd.Parameters.Add(SettDb.P("@brxz", S(para, "brxz") ?? "0"));
                            cmd.Parameters.Add(SettDb.P("@ghly", S(para, "ghly") ?? "0"));
                            cmd.Parameters.Add(SettDb.P("@mjzbz", S(para, "mjzbz") ?? "1"));
                            cmd.Parameters.Add(SettDb.P("@ks", ks));
                            cmd.Parameters.Add(SettDb.P("@ys", S(para, "ys")));
                            cmd.Parameters.Add(SettDb.P("@jzxh", (short)(ghnm % 10000)));
                            cmd.Parameters.Add(SettDb.P("@ghlx", S(para, "ghlx")));
                            cmd.Parameters.Add(SettDb.P("@kh", S(para, "kh") ?? ""));
                            cmd.Parameters.Add(SettDb.P("@mzh", mzh));
                            cmd.Parameters.Add(SettDb.P("@xm", SettDb.Str(br, "xm")));
                            cmd.Parameters.Add(SettDb.P("@xb", SettDb.Str(br, "xb") ?? ""));
                            cmd.Parameters.Add(SettDb.P("@csny", br["csny"]));
                            cmd.Parameters.Add(SettDb.P("@blh", SettDb.Str(br, "blh") ?? ""));
                            cmd.Parameters.Add(SettDb.P("@zjlx", SettDb.Str(br, "zjlx")));
                            cmd.Parameters.Add(SettDb.P("@zjh", SettDb.Str(br, "zjh")));
                            cmd.Parameters.Add(SettDb.P("@user", user));
                            cmd.ExecuteNonQuery();
                        }
                        tx.Commit();
                        return ResponseBaseOld.Ok(new { ghnm = ghnm, mzh = mzh, ghzt = "0" }, "Đăng ký khám thành công (chưa thu phí)");
                    }
                    catch { tx.Rollback(); throw; }
                }
            }
        }

        private ResponseBaseOld RegCancel(string org, string user, ParaData para)
        {
            var mzh = S(para, "mzh"); var ghnm = S(para, "ghnm");
            if (mzh == null && ghnm == null) return ResponseBaseOld.Fail("Thiếu mzh/ghnm cần hủy");
            using (var conn = _db.OpenSett())
            using (var cmd = new SqlCommand(@"update mz_gh set ghzt='2',LastModifierCode=@user,LastModifyTime=getdate()
where OrganizeId=@org and zt='1' and ghzt<>'2' and (@mzh is null or mzh=@mzh) and (@ghnm is null or ghnm=@ghnm)", conn))
            {
                cmd.Parameters.Add(SettDb.P("@user", user));
                cmd.Parameters.Add(SettDb.P("@org", org));
                cmd.Parameters.Add(SettDb.P("@mzh", mzh));
                int g; cmd.Parameters.Add(SettDb.P("@ghnm", int.TryParse(ghnm, out g) ? (object)g : DBNull.Value));
                var n = cmd.ExecuteNonQuery();
                return n > 0 ? ResponseBaseOld.Ok(new { cancelled = n }, "Đã hủy đăng ký khám")
                             : ResponseBaseOld.Fail("Không có đăng ký nào còn hiệu lực để hủy");
            }
        }

        // ---- thu ngân ngoại trú ----
        private ResponseBaseOld ChargeAccountList(string org, ParaData para)
        {
            var page = Page(para); var rows = Rows(para);
            var where = "js.OrganizeId=@org and js.zt='1'";
            var ps = new List<SqlParameter> { SettDb.P("@org", org) };
            var kw = S(para, "kh") ?? S(para, "keyword");
            if (kw != null) { where += " and (js.xm like @like or js.blh=@kw or cast(js.jsnm as varchar)=@kw)"; ps.Add(SettDb.P("@like", "%" + kw + "%")); ps.Add(SettDb.P("@kw", kw)); }
            if (S(para, "kssj") != null) { where += " and js.CreateTime>=@kssj"; ps.Add(SettDb.P("@kssj", S(para, "kssj"))); }
            if (S(para, "jssj") != null) { where += " and js.CreateTime<dateadd(day,1,@jssj)"; ps.Add(SettDb.P("@jssj", S(para, "jssj"))); }
            var total = Q("select count(*) c from mz_js js with(nolock) where " + where, ps.ToArray());
            ps.Add(SettDb.P("@off", (page - 1) * rows)); ps.Add(SettDb.P("@rows", rows));
            var list = Q(@"select js.jsnm,js.ghnm,js.patid,js.xm,js.blh,js.brxz,js.jslx,js.zje,js.zlfy,js.zffy,js.jzfy,
js.xjzf,js.xjzffs,js.fph,js.jszt,js.CreatorCode,js.CreateTime
from mz_js js with(nolock) where " + where + " order by js.CreateTime desc,js.jsnm desc offset @off rows fetch next @rows rows only", ps.ToArray());
            return ResponseBaseOld.Ok(Grid(list, page, rows, Convert.ToInt32(total[0]["c"])));
        }

        private ResponseBaseOld ChargePatientInfo(string org, ParaData para)
        {
            var mzh = S(para, "mzh");
            if (mzh == null) return ResponseBaseOld.Fail("Thiếu mzh");
            var gh = Q(@"select ghnm,mzh,patid,xm,blh,kh,ks,ys,mjzbz,brxz,ghf,zlf,ghzt,ghrq
from mz_gh with(nolock) where OrganizeId=@org and zt='1' and mzh=@mzh", SettDb.P("@org", org), SettDb.P("@mzh", mzh));
            if (gh.Count == 0) return ResponseBaseOld.Fail("Không tìm thấy đăng ký mzh=" + mzh);
            var js = Q(@"select jsnm,zje,zlfy,zffy,jzfy,xjzf,xjzffs,fph,jszt,CreateTime from mz_js with(nolock)
where OrganizeId=@org and zt='1' and ghnm=@ghnm order by jsnm", SettDb.P("@org", org), SettDb.P("@ghnm", gh[0]["ghnm"]));
            return ResponseBaseOld.Ok(new { registration = gh[0], settlements = js });
        }

        private ResponseBaseOld UnsettedPrescription(string org, ParaData para)
        {
            var mzh = S(para, "mzh");
            if (mzh == null) return ResponseBaseOld.Fail("Thiếu mzh");
            var list = Q(@"select cf.cfnm,cf.cfh,cf.cflx,cf.cflxmc,cf.ks,cf.ksmc,cf.ys,cf.ysmc,cf.zje,cf.cfzt,cf.CreateTime
from mz_cf cf with(nolock) inner join mz_gh gh with(nolock) on gh.ghnm=cf.ghnm and gh.OrganizeId=cf.OrganizeId and gh.zt='1'
where cf.OrganizeId=@org and cf.zt='1' and cf.cfzt='0' and gh.mzh=@mzh order by cf.cfnm",
                SettDb.P("@org", org), SettDb.P("@mzh", mzh));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld OutpSettDetail(string org, ParaData para)
        {
            int jsnm;
            if (!int.TryParse(S(para, "jsnm"), out jsnm)) return ResponseBaseOld.Fail("Thiếu jsnm");
            var list = Q(@"select jsmxnm,jsnm,mxnm,cf_mxnm,sl,jslx,jyje,jyfwje,CreatorCode,CreateTime
from mz_jsmx with(nolock) where OrganizeId=@org and zt='1' and jsnm=@jsnm order by jsmxnm",
                SettDb.P("@org", org), SettDb.P("@jsnm", jsnm));
            return ResponseBaseOld.Ok(list);
        }

        // ---- nhập viện ----
        private ResponseBaseOld InpatientList(string org, ParaData para)
        {
            var page = Page(para); var rows = Rows(para);
            var where = "zy.OrganizeId=@org and zy.zt='1'";
            var ps = new List<SqlParameter> { SettDb.P("@org", org) };
            var zybz = S(para, "zybz") ?? S(para, "brzybzType");
            if (zybz != null) { where += " and zy.zybz=@zybz"; ps.Add(SettDb.P("@zybz", zybz)); }
            var kw = S(para, "keyword") ?? S(para, "xm") ?? S(para, "zyh");
            if (kw != null) { where += " and (zy.xm like @like or zy.zyh=@kw or zy.blh=@kw or zy.kh=@kw)"; ps.Add(SettDb.P("@like", "%" + kw + "%")); ps.Add(SettDb.P("@kw", kw)); }
            var total = Q("select count(*) c from zy_brjbxx zy with(nolock) where " + where, ps.ToArray());
            ps.Add(SettDb.P("@off", (page - 1) * rows)); ps.Add(SettDb.P("@rows", rows));
            var list = Q(@"select zy.syxh,zy.zyh,zy.patid,zy.xm,zy.xb,zy.blh,zy.kh,zy.brxz,zy.zybz,zy.ks,zy.bq,zy.cw,
zy.ryrq,zy.cyrq,zy.ys,zy.CreatorCode,zy.CreateTime
from zy_brjbxx zy with(nolock) where " + where + " order by zy.ryrq desc,zy.syxh desc offset @off rows fetch next @rows rows only", ps.ToArray());
            return ResponseBaseOld.Ok(Grid(list, page, rows, Convert.ToInt32(total[0]["c"])));
        }

        private ResponseBaseOld AdmissionSave(string org, string user, ParaData para)
        {
            int patid;
            if (!int.TryParse(S(para, "patid"), out patid)) return ResponseBaseOld.Fail("Thiếu patid bệnh nhân");
            var ks = S(para, "ks"); if (ks == null) return ResponseBaseOld.Fail("Thiếu khoa nhập viện (ks)");
            using (var conn = _db.OpenSett())
            {
                Dictionary<string, object> br;
                using (var cmd = new SqlCommand("select top 1 * from xt_brjbxx with(nolock) where patid=@patid and zt='1' and OrganizeId=@org", conn))
                { cmd.Parameters.Add(SettDb.P("@patid", patid)); cmd.Parameters.Add(SettDb.P("@org", org)); br = SettDb.ReadOne(cmd); }
                if (br == null) return ResponseBaseOld.Fail("Không tìm thấy bệnh nhân patid=" + patid);
                using (var tx = conn.BeginTransaction())
                {
                    try
                    {
                        int nextZyh;
                        using (var cmd = new SqlCommand("select isnull(max(cast(zyh as int)),0)+1 from zy_brjbxx with(updlock,holdlock) where OrganizeId=@org and isnumeric(zyh)=1", conn, tx))
                        { cmd.Parameters.Add(SettDb.P("@org", org)); nextZyh = Convert.ToInt32(cmd.ExecuteScalar()); }
                        var zyh = nextZyh.ToString("D5");
                        var syxh = SettDb.GetNewId(conn, tx, "zy_brjbxx");
                        using (var cmd = new SqlCommand(@"insert into zy_brjbxx
(syxh,OrganizeId,zyh,patid,brxz,zybz,ks,bq,ryrq,rytj,ys,kh,cw,zt,xm,xb,blh,csny,zjh,zjlx,CardType,CardTypeName,CreatorCode,CreateTime)
values (@syxh,@org,@zyh,@patid,@brxz,'0',@ks,@bq,getdate(),@rytj,@ys,@kh,@cw,'1',@xm,@xb,@blh,@csny,@zjh,@zjlx,'','',@user,getdate())", conn, tx))
                        {
                            cmd.Parameters.Add(SettDb.P("@syxh", syxh));
                            cmd.Parameters.Add(SettDb.P("@org", org));
                            cmd.Parameters.Add(SettDb.P("@zyh", zyh));
                            cmd.Parameters.Add(SettDb.P("@patid", patid));
                            cmd.Parameters.Add(SettDb.P("@brxz", S(para, "brxz") ?? "0"));
                            cmd.Parameters.Add(SettDb.P("@ks", ks));
                            cmd.Parameters.Add(SettDb.P("@bq", S(para, "bq") ?? ""));
                            cmd.Parameters.Add(SettDb.P("@rytj", S(para, "rytj")));
                            cmd.Parameters.Add(SettDb.P("@ys", S(para, "ys")));
                            cmd.Parameters.Add(SettDb.P("@kh", S(para, "kh") ?? ""));
                            cmd.Parameters.Add(SettDb.P("@cw", S(para, "cw")));
                            cmd.Parameters.Add(SettDb.P("@xm", SettDb.Str(br, "xm")));
                            cmd.Parameters.Add(SettDb.P("@xb", SettDb.Str(br, "xb")));
                            cmd.Parameters.Add(SettDb.P("@blh", SettDb.Str(br, "blh")));
                            cmd.Parameters.Add(SettDb.P("@csny", br["csny"]));
                            cmd.Parameters.Add(SettDb.P("@zjh", SettDb.Str(br, "zjh")));
                            cmd.Parameters.Add(SettDb.P("@zjlx", SettDb.Str(br, "zjlx")));
                            cmd.Parameters.Add(SettDb.P("@user", user));
                            cmd.ExecuteNonQuery();
                        }
                        tx.Commit();
                        return ResponseBaseOld.Ok(new { syxh = syxh, zyh = zyh, zybz = "0" }, "Đăng ký nhập viện thành công");
                    }
                    catch { tx.Rollback(); throw; }
                }
            }
        }

        private ResponseBaseOld AdmissionCancel(string org, string user, ParaData para)
        {
            var zyh = S(para, "zyh");
            if (zyh == null) return ResponseBaseOld.Fail("Thiếu zyh");
            using (var conn = _db.OpenSett())
            using (var cmd = new SqlCommand(@"update zy_brjbxx set zt='0',LastModifierCode=@user,LastModifyTime=getdate()
where OrganizeId=@org and zt='1' and zyh=@zyh and zybz='0'
and not exists (select 1 from zy_js with(nolock) where OrganizeId=@org and zyh=@zyh and zt='1')", conn))
            {
                cmd.Parameters.Add(SettDb.P("@user", user));
                cmd.Parameters.Add(SettDb.P("@org", org));
                cmd.Parameters.Add(SettDb.P("@zyh", zyh));
                var n = cmd.ExecuteNonQuery();
                return n > 0 ? ResponseBaseOld.Ok(new { cancelled = n }, "Đã hủy đăng ký nhập viện")
                             : ResponseBaseOld.Fail("Chỉ hủy được hồ sơ nhập viện mới (zybz=0) chưa quyết toán");
            }
        }

        // ---- tạm ứng / tài khoản ----
        private ResponseBaseOld Zhye(string org, ParaData para)
        {
            int patid;
            if (!int.TryParse(S(para, "patid"), out patid)) return ResponseBaseOld.Fail("Thiếu patid");
            var list = Q(@"select zhCode,patid,zhye,zhxz,CreatorCode,CreateTime,LastModifyTime
from xt_zh with(nolock) where OrganizeId=@org and zt='1' and patid=@patid order by zhCode",
                SettDb.P("@org", org), SettDb.P("@patid", patid));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld ZhLedger(string org, ParaData para)
        {
            int zh;
            if (!int.TryParse(S(para, "zh") ?? S(para, "zhCode"), out zh)) return ResponseBaseOld.Fail("Thiếu zh (mã tài khoản)");
            var list = Q(@"select zhCode,patid,szje,zhye,pzh,szxz,xjzffs,jsnm,CreatorCode,CreateTime
from xt_zhszjl with(nolock) where OrganizeId=@org and zt='1' and zhCode=@zh order by CreateTime,Id",
                SettDb.P("@org", org), SettDb.P("@zh", zh));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld AddReserveAccount(string org, string user, ParaData para)
        {
            int patid;
            if (!int.TryParse(S(para, "patid"), out patid)) return ResponseBaseOld.Fail("Thiếu patid");
            using (var conn = _db.OpenSett())
            using (var tx = conn.BeginTransaction())
            {
                try
                {
                    using (var cmd = new SqlCommand("select count(*) from xt_zh with(updlock,holdlock) where OrganizeId=@org and zt='1' and patid=@patid", conn, tx))
                    {
                        cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@patid", patid));
                        if (Convert.ToInt32(cmd.ExecuteScalar()) > 0) { tx.Rollback(); return ResponseBaseOld.Fail("Bệnh nhân đã có tài khoản tạm ứng"); }
                    }
                    int zhCode;
                    using (var cmd = new SqlCommand("select isnull(max(zhCode),0)+1 from xt_zh with(updlock,holdlock) where OrganizeId=@org", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@org", org)); zhCode = Convert.ToInt32(cmd.ExecuteScalar()); }
                    using (var cmd = new SqlCommand(@"insert into xt_zh (Id,OrganizeId,zhCode,patid,zhye,zhxz,CreateTime,CreatorCode,zt)
values (@id,@org,@zh,@patid,0,@zhxz,getdate(),@user,'1')", conn, tx))
                    {
                        cmd.Parameters.Add(SettDb.P("@id", Guid.NewGuid().ToString()));
                        cmd.Parameters.Add(SettDb.P("@org", org));
                        cmd.Parameters.Add(SettDb.P("@zh", zhCode));
                        cmd.Parameters.Add(SettDb.P("@patid", patid));
                        int xz; cmd.Parameters.Add(SettDb.P("@zhxz", int.TryParse(S(para, "zhxz"), out xz) ? (object)xz : DBNull.Value));
                        cmd.Parameters.Add(SettDb.P("@user", user));
                        cmd.ExecuteNonQuery();
                    }
                    tx.Commit();
                    return ResponseBaseOld.Ok(new { zhCode = zhCode, patid = patid, zhye = 0 }, "Đã tạo tài khoản tạm ứng");
                }
                catch { tx.Rollback(); throw; }
            }
        }

        private ResponseBaseOld Deposit(string org, string user, ParaData para, bool isPay)
        {
            int patid; decimal amount;
            if (!int.TryParse(S(para, "patid"), out patid)) return ResponseBaseOld.Fail("Thiếu patid");
            if (!decimal.TryParse(S(para, "zfje") ?? S(para, "szje"), System.Globalization.NumberStyles.Any,
                    System.Globalization.CultureInfo.InvariantCulture, out amount) || amount <= 0)
                return ResponseBaseOld.Fail("Số tiền phải lớn hơn 0");
            using (var conn = _db.OpenSett())
            using (var tx = conn.BeginTransaction())
            {
                try
                {
                    Dictionary<string, object> acc;
                    using (var cmd = new SqlCommand("select top 1 zhCode,zhye from xt_zh with(updlock,holdlock) where OrganizeId=@org and zt='1' and patid=@patid order by zhCode", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@patid", patid)); acc = SettDb.ReadOne(cmd); }
                    if (acc == null) { tx.Rollback(); return ResponseBaseOld.Fail("Bệnh nhân chưa có tài khoản tạm ứng"); }
                    var zhCode = Convert.ToInt32(acc["zhCode"]);
                    var balance = Convert.ToDecimal(acc["zhye"]);
                    var delta = isPay ? amount : -amount;
                    if (balance + delta < 0) { tx.Rollback(); return ResponseBaseOld.Fail("Số dư tạm ứng không đủ để rút/hoàn"); }
                    var newBalance = balance + delta;
                    using (var cmd = new SqlCommand("update xt_zh set zhye=@bal,LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and zt='1' and zhCode=@zh", conn, tx))
                    {
                        cmd.Parameters.Add(SettDb.P("@bal", newBalance));
                        cmd.Parameters.Add(SettDb.P("@user", user));
                        cmd.Parameters.Add(SettDb.P("@org", org));
                        cmd.Parameters.Add(SettDb.P("@zh", zhCode));
                        cmd.ExecuteNonQuery();
                    }
                    var szId = Guid.NewGuid().ToString();
                    using (var cmd = new SqlCommand(@"insert into xt_zhszjl
(Id,OrganizeId,zhCode,patid,szje,zhye,pzh,szxz,xjzffs,CreateTime,CreatorCode,zt)
values (@id,@org,@zh,@patid,@szje,@bal,@pzh,@szxz,@zffs,getdate(),@user,'1')", conn, tx))
                    {
                        cmd.Parameters.Add(SettDb.P("@id", szId));
                        cmd.Parameters.Add(SettDb.P("@org", org));
                        cmd.Parameters.Add(SettDb.P("@zh", zhCode));
                        cmd.Parameters.Add(SettDb.P("@patid", patid));
                        cmd.Parameters.Add(SettDb.P("@szje", delta));
                        cmd.Parameters.Add(SettDb.P("@bal", newBalance));
                        cmd.Parameters.Add(SettDb.P("@pzh", S(para, "pzh")));
                        // AccSzxz gốc: 5 = nhập viện tài khoản gửi/rút.
                        int szxz; cmd.Parameters.Add(SettDb.P("@szxz", int.TryParse(S(para, "szxz"), out szxz) ? szxz : 5));
                        cmd.Parameters.Add(SettDb.P("@zffs", S(para, "zffsmc") ?? S(para, "xjzffs")));
                        cmd.Parameters.Add(SettDb.P("@user", user));
                        cmd.ExecuteNonQuery();
                    }
                    tx.Commit();
                    return ResponseBaseOld.Ok(new { flag = true, szId = szId, zhCode = zhCode, zhye = newBalance },
                        isPay ? "Nạp tạm ứng thành công" : "Rút/hoàn tạm ứng thành công");
                }
                catch { tx.Rollback(); throw; }
            }
        }

        // ---- quyết toán ra viện (đọc) ----
        private ResponseBaseOld ZybrInfo(string org, ParaData para)
        {
            var zyh = S(para, "zyh");
            if (zyh == null) return ResponseBaseOld.Fail("Thiếu zyh");
            var list = Q(@"select syxh,zyh,patid,xm,blh,kh,brxz,zybz,ks,bq,cw,ryrq,cyrq,ys
from zy_brjbxx with(nolock) where OrganizeId=@org and zt='1' and zyh=@zyh",
                SettDb.P("@org", org), SettDb.P("@zyh", zyh));
            return list.Count > 0 ? ResponseBaseOld.Ok(list[0]) : ResponseBaseOld.Fail("Không tìm thấy hồ sơ nội trú zyh=" + zyh);
        }

        private ResponseBaseOld ZySettleList(string org, ParaData para)
        {
            var zyh = S(para, "zyh");
            if (zyh == null) return ResponseBaseOld.Fail("Thiếu zyh");
            var list = Q(@"select jsnm,zyh,brxz,zyts,zje,zlfy,zffy,flzffy,jzfy,xjzf,xjzffs,fph,jszt,jsxz,
jsksrq,jsjsrq,CreatorCode,CreateTime,sfrq
from zy_js with(nolock) where OrganizeId=@org and zt='1' and zyh=@zyh order by jsnm",
                SettDb.P("@org", org), SettDb.P("@zyh", zyh));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld ZySettleDetail(string org, ParaData para)
        {
            int jsnm;
            if (!int.TryParse(S(para, "jsnm"), out jsnm)) return ResponseBaseOld.Fail("Thiếu jsnm");
            var list = Q(@"select jsmxbh,jsnm,xmjfbbh,ypjfbbh,yzlx,jyje,jyfwje,CreatorCode,CreateTime
from zy_jsmx with(nolock) where OrganizeId=@org and zt='1' and jsnm=@jsnm order by jsmxbh",
                SettDb.P("@org", org), SettDb.P("@jsnm", jsnm));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld HospPreSett(string org, ParaData para)
        {
            var zyh = S(para, "zyh");
            if (zyh == null) return ResponseBaseOld.Fail("Thiếu zyh");
            var list = Q(@"select @zyh zyh,
(select count(*) from zy_js with(nolock) where OrganizeId=@org and zt='1' and zyh=@zyh) settleCount,
(select isnull(sum(zje),0) from zy_js with(nolock) where OrganizeId=@org and zt='1' and zyh=@zyh) totalSettled,
(select isnull(sum(xjzf),0) from zy_js with(nolock) where OrganizeId=@org and zt='1' and zyh=@zyh) totalSelfPay,
(select isnull(sum(zhye),0) from xt_zh zh with(nolock) inner join zy_brjbxx zy with(nolock)
   on zy.patid=zh.patid and zy.OrganizeId=zh.OrganizeId and zy.zt='1'
 where zh.OrganizeId=@org and zh.zt='1' and zy.zyh=@zyh) depositBalance",
                SettDb.P("@org", org), SettDb.P("@zyh", zyh));
            return ResponseBaseOld.Ok(list[0]);
        }

        // ---- ghi sổ nội trú (đọc) ----
        private ResponseBaseOld BookkeepGrid(string org, ParaData para)
        {
            var kw = S(para, "zyh") ?? S(para, "kh") ?? S(para, "keyword") ?? "";
            var list = Q(@"select top 50 zy.zyh,zy.patid,zy.xm,zy.blh,zy.kh,zy.zybz,zy.ks,zy.bq,zy.cw,zy.ryrq,zy.cyrq,
(select count(*) from zy_js js with(nolock) where js.OrganizeId=zy.OrganizeId and js.zt='1' and js.zyh=zy.zyh) settleCount,
(select isnull(sum(js.zje),0) from zy_js js with(nolock) where js.OrganizeId=zy.OrganizeId and js.zt='1' and js.zyh=zy.zyh) totalSettled
from zy_brjbxx zy with(nolock) where zy.OrganizeId=@org and zy.zt='1'
and (@kw='' or zy.zyh=@kw or zy.kh=@kw or zy.xm like @like) order by zy.ryrq desc",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld AccountingPlan(string org, ParaData para)
        {
            var zyh = S(para, "zyh");
            if (zyh == null) return ResponseBaseOld.Fail("Thiếu zyh");
            var list = Q(@"select jzjhId,zyh,CreatorCode,CreateTime,LastModifierCode,LastModifyTime
from zy_jzjh with(nolock) where OrganizeId=@org and zt='1' and zyh=@zyh order by CreateTime desc",
                SettDb.P("@org", org), SettDb.P("@zyh", zyh));
            return ResponseBaseOld.Ok(list);
        }
        // ---- dot-155: thu phí đăng ký / thu tiền / hoàn tiền / quyết toán ngày / báo cáo / danh mục ----
        // Mẫu hoàn tiền demo đã verify: bản sao mz_js/zy_js với jszt=2, cxjsnm=jsnm gốc, số tiền dương.
        // SaveSettle gốc tự trả Error BHYT (stub) — Dispatch trả đúng lỗi đó, không giả lập.
        private static decimal Dec(ParaData p, string k, decimal dflt)
        { decimal v; return decimal.TryParse(S(p, k), System.Globalization.NumberStyles.Any, System.Globalization.CultureInfo.InvariantCulture, out v) ? v : dflt; }

        private ResponseBaseOld RegChargeFee(string org, string user, ParaData para)
        {
            var mzh = S(para, "mzh"); if (mzh == null) return ResponseBaseOld.Fail("Thiếu mzh");
            using (var conn = _db.OpenSett())
            using (var tx = conn.BeginTransaction())
            {
                try
                {
                    Dictionary<string, object> gh;
                    using (var cmd = new SqlCommand("select top 1 * from mz_gh with(updlock,holdlock) where OrganizeId=@org and zt='1' and mzh=@mzh", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@mzh", mzh)); gh = SettDb.ReadOne(cmd); }
                    if (gh == null) { tx.Rollback(); return ResponseBaseOld.Fail("Không tìm thấy đăng ký mzh=" + mzh); }
                    if (SettDb.Str(gh, "ghzt") != "0") { tx.Rollback(); return ResponseBaseOld.Fail("Đăng ký không ở trạng thái chưa thu phí (ghzt=" + SettDb.Str(gh, "ghzt") + ")"); }
                    var fee = Dec(para, "zfje", Convert.ToDecimal(gh["ghf"]) + Convert.ToDecimal(gh["zlf"]));
                    if (fee < 0) { tx.Rollback(); return ResponseBaseOld.Fail("Phí đăng ký không được âm"); }
                    var jsnm = SettDb.GetNewId(conn, tx, "mz_js");
                    using (var cmd = new SqlCommand(@"insert into mz_js
(jsnm,OrganizeId,patid,brxz,jslx,zje,zlfy,zffy,flzffy,jzfy,xjzf,xjwc,zhjz,xjzffs,fph,jszt,cxjsnm,CreatorCode,CreateTime,zt,ghnm,xm,xb,blh,csny,zjh,zjlx)
values (@jsnm,@org,@patid,@brxz,'0',@fee,@fee,@fee,0,0,@fee,0,0,@zffs,@fph,1,0,@user,getdate(),'1',@ghnm,@xm,@xb,@blh,@csny,@zjh,@zjlx)", conn, tx))
                    {
                        cmd.Parameters.Add(SettDb.P("@jsnm", jsnm)); cmd.Parameters.Add(SettDb.P("@org", org));
                        cmd.Parameters.Add(SettDb.P("@patid", gh["patid"])); cmd.Parameters.Add(SettDb.P("@brxz", SettDb.Str(gh, "brxz") ?? "0"));
                        cmd.Parameters.Add(SettDb.P("@fee", fee)); cmd.Parameters.Add(SettDb.P("@zffs", S(para, "xjzffs") ?? "0"));
                        cmd.Parameters.Add(SettDb.P("@fph", S(para, "fph"))); cmd.Parameters.Add(SettDb.P("@user", user));
                        cmd.Parameters.Add(SettDb.P("@ghnm", gh["ghnm"])); cmd.Parameters.Add(SettDb.P("@xm", SettDb.Str(gh, "xm")));
                        cmd.Parameters.Add(SettDb.P("@xb", SettDb.Str(gh, "xb"))); cmd.Parameters.Add(SettDb.P("@blh", SettDb.Str(gh, "blh")));
                        cmd.Parameters.Add(SettDb.P("@csny", gh["csny"])); cmd.Parameters.Add(SettDb.P("@zjh", SettDb.Str(gh, "zjh")));
                        cmd.Parameters.Add(SettDb.P("@zjlx", SettDb.Str(gh, "zjlx"))); cmd.ExecuteNonQuery();
                    }
                    using (var cmd = new SqlCommand("update mz_gh set ghzt='1',ghf=@fee,LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and mzh=@mzh", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@fee", fee)); cmd.Parameters.Add(SettDb.P("@user", user)); cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@mzh", mzh)); cmd.ExecuteNonQuery(); }
                    tx.Commit();
                    return ResponseBaseOld.Ok(new { jsnm = jsnm, mzh = mzh, zje = fee, ghzt = "1" }, "Thu phí đăng ký thành công");
                }
                catch { tx.Rollback(); throw; }
            }
        }

        private ResponseBaseOld CancelCharge(string org, string user, ParaData para)
        {
            int jsnm; if (!int.TryParse(S(para, "jsnm"), out jsnm)) return ResponseBaseOld.Fail("Thiếu jsnm");
            using (var conn = _db.OpenSett())
            using (var tx = conn.BeginTransaction())
            {
                try
                {
                    Dictionary<string, object> js;
                    using (var cmd = new SqlCommand("select top 1 * from mz_js with(updlock,holdlock) where OrganizeId=@org and zt='1' and jsnm=@jsnm", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@jsnm", jsnm)); js = SettDb.ReadOne(cmd); }
                    if (js == null) { tx.Rollback(); return ResponseBaseOld.Fail("Không tìm thấy quyết toán jsnm=" + jsnm); }
                    if (Convert.ToInt32(js["jszt"]) != 1) { tx.Rollback(); return ResponseBaseOld.Fail("Chỉ hủy thu được quyết toán đang hiệu lực (jszt=1)"); }
                    using (var cmd = new SqlCommand("update mz_js set zt='0',LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and jsnm=@jsnm", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@user", user)); cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@jsnm", jsnm)); cmd.ExecuteNonQuery(); }
                    using (var cmd = new SqlCommand("update mz_cf set cfzt='0',jsnm=null,LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and zt='1' and jsnm=@jsnm", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@user", user)); cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@jsnm", jsnm)); cmd.ExecuteNonQuery(); }
                    if (SettDb.Str(js, "jslx") == "0")
                        using (var cmd = new SqlCommand("update mz_gh set ghzt='0',LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and ghnm=@ghnm and ghzt='1'", conn, tx))
                        { cmd.Parameters.Add(SettDb.P("@user", user)); cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@ghnm", js["ghnm"])); cmd.ExecuteNonQuery(); }
                    tx.Commit();
                    return ResponseBaseOld.Ok(new { jsnm = jsnm, cancelled = 1 }, "Đã hủy thu (đảo ngược an toàn, khôi phục trạng thái trước thu)");
                }
                catch { tx.Rollback(); throw; }
            }
        }

        private ResponseBaseOld ChargeSubmit(string org, string user, ParaData para)
        {
            var mzh = S(para, "mzh"); if (mzh == null) return ResponseBaseOld.Fail("Thiếu mzh");
            using (var conn = _db.OpenSett())
            using (var tx = conn.BeginTransaction())
            {
                try
                {
                    Dictionary<string, object> gh;
                    using (var cmd = new SqlCommand("select top 1 * from mz_gh with(nolock) where OrganizeId=@org and zt='1' and mzh=@mzh", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@mzh", mzh)); gh = SettDb.ReadOne(cmd); }
                    if (gh == null) { tx.Rollback(); return ResponseBaseOld.Fail("Không tìm thấy đăng ký mzh=" + mzh); }
                    List<Dictionary<string, object>> cfs;
                    using (var cmd = new SqlCommand("select cfnm,zje from mz_cf with(updlock,holdlock) where OrganizeId=@org and zt='1' and cfzt='0' and ghnm=@ghnm", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@ghnm", gh["ghnm"])); cfs = SettDb.Read(cmd); }
                    if (cfs.Count == 0) { tx.Rollback(); return ResponseBaseOld.Fail("Không có đơn chưa quyết toán cho mzh=" + mzh); }
                    decimal total = 0; foreach (var cf in cfs) total += Convert.ToDecimal(cf["zje"]);
                    var pay = Dec(para, "zfje", total);
                    var jsnm = SettDb.GetNewId(conn, tx, "mz_js");
                    using (var cmd = new SqlCommand(@"insert into mz_js
(jsnm,OrganizeId,patid,brxz,jslx,zje,zlfy,zffy,flzffy,jzfy,xjzf,xjwc,zhjz,xjzffs,fph,jszt,cxjsnm,CreatorCode,CreateTime,zt,ghnm,xm,xb,blh,csny,zjh,zjlx)
values (@jsnm,@org,@patid,@brxz,'2',@total,@total,@total,0,0,@pay,0,0,@zffs,@fph,1,0,@user,getdate(),'1',@ghnm,@xm,@xb,@blh,@csny,@zjh,@zjlx)", conn, tx))
                    {
                        cmd.Parameters.Add(SettDb.P("@jsnm", jsnm)); cmd.Parameters.Add(SettDb.P("@org", org));
                        cmd.Parameters.Add(SettDb.P("@patid", gh["patid"])); cmd.Parameters.Add(SettDb.P("@brxz", SettDb.Str(gh, "brxz") ?? "0"));
                        cmd.Parameters.Add(SettDb.P("@total", total)); cmd.Parameters.Add(SettDb.P("@pay", pay));
                        cmd.Parameters.Add(SettDb.P("@zffs", S(para, "xjzffs") ?? "0")); cmd.Parameters.Add(SettDb.P("@fph", S(para, "fph")));
                        cmd.Parameters.Add(SettDb.P("@user", user)); cmd.Parameters.Add(SettDb.P("@ghnm", gh["ghnm"]));
                        cmd.Parameters.Add(SettDb.P("@xm", SettDb.Str(gh, "xm"))); cmd.Parameters.Add(SettDb.P("@xb", SettDb.Str(gh, "xb")));
                        cmd.Parameters.Add(SettDb.P("@blh", SettDb.Str(gh, "blh"))); cmd.Parameters.Add(SettDb.P("@csny", gh["csny"]));
                        cmd.Parameters.Add(SettDb.P("@zjh", SettDb.Str(gh, "zjh"))); cmd.Parameters.Add(SettDb.P("@zjlx", SettDb.Str(gh, "zjlx")));
                        cmd.ExecuteNonQuery();
                    }
                    using (var cmd = new SqlCommand("update mz_cf set cfzt='1',jsnm=@jsnm,jsrq=getdate(),sfrq=getdate(),LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and zt='1' and cfzt='0' and ghnm=@ghnm", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@jsnm", jsnm)); cmd.Parameters.Add(SettDb.P("@user", user)); cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@ghnm", gh["ghnm"])); cmd.ExecuteNonQuery(); }
                    tx.Commit();
                    return ResponseBaseOld.Ok(new { jsnm = jsnm, mzh = mzh, cfCount = cfs.Count, zje = total, xjzf = pay }, "Thu tiền quyết toán ngoại trú thành công (tự trả, chưa qua BHYT)");
                }
                catch { tx.Rollback(); throw; }
            }
        }

        private ResponseBaseOld RefundQueryFph(string org, ParaData para)
        {
            var kw = S(para, "kh") ?? S(para, "keyword") ?? "";
            var list = Q(@"select top 50 jsnm,ghnm,patid,xm,blh,jslx,zje,xjzf,fph,jszt,cxjsnm,CreateTime
from mz_js with(nolock) where OrganizeId=@org and zt='1'
and (@kw='' or fph=@kw or blh=@kw or xm like @like or cast(jsnm as varchar)=@kw)
order by CreateTime desc,jsnm desc", SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld RefundMzjs(string org, ParaData para)
        {
            int jsnm; if (!int.TryParse(S(para, "jsnm"), out jsnm)) return ResponseBaseOld.Fail("Thiếu jsnm");
            var list = Q(@"select jsnm,ghnm,patid,xm,blh,brxz,jslx,zje,zlfy,zffy,jzfy,xjzf,xjzffs,fph,jszt,cxjsnm,CreatorCode,CreateTime
from mz_js with(nolock) where OrganizeId=@org and zt='1' and jsnm=@jsnm", SettDb.P("@org", org), SettDb.P("@jsnm", jsnm));
            return list.Count > 0 ? ResponseBaseOld.Ok(list[0]) : ResponseBaseOld.Fail("Không tìm thấy quyết toán jsnm=" + jsnm);
        }

        private ResponseBaseOld RefundReturn(string org, string user, ParaData para)
        {
            int jsnm; if (!int.TryParse(S(para, "jsnm"), out jsnm)) return ResponseBaseOld.Fail("Thiếu jsnm");
            using (var conn = _db.OpenSett())
            using (var tx = conn.BeginTransaction())
            {
                try
                {
                    Dictionary<string, object> js;
                    using (var cmd = new SqlCommand("select top 1 * from mz_js with(updlock,holdlock) where OrganizeId=@org and zt='1' and jsnm=@jsnm", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@jsnm", jsnm)); js = SettDb.ReadOne(cmd); }
                    if (js == null) { tx.Rollback(); return ResponseBaseOld.Fail("Không tìm thấy quyết toán jsnm=" + jsnm); }
                    if (Convert.ToInt32(js["jszt"]) != 1) { tx.Rollback(); return ResponseBaseOld.Fail("Quyết toán không còn hiệu lực để hoàn (jszt=" + js["jszt"] + ")"); }
                    using (var cmd = new SqlCommand("select count(*) from mz_js with(updlock,holdlock) where OrganizeId=@org and zt='1' and cxjsnm=@jsnm and jszt=2", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@jsnm", jsnm));
                      if (Convert.ToInt32(cmd.ExecuteScalar()) > 0) { tx.Rollback(); return ResponseBaseOld.Fail("Quyết toán đã được hoàn trước đó"); } }
                    var newJsnm = SettDb.GetNewId(conn, tx, "mz_js");
                    using (var cmd = new SqlCommand(@"insert into mz_js
(jsnm,OrganizeId,patid,brxz,jslx,zje,zlfy,zffy,flzffy,jzfy,xjzf,xjwc,zhjz,xjzffs,fph,jszt,cxjsnm,CreatorCode,CreateTime,zt,ghnm,xm,xb,blh,csny,zjh,zjlx)
select @newJsnm,OrganizeId,patid,brxz,jslx,zje,zlfy,zffy,flzffy,jzfy,xjzf,xjwc,zhjz,xjzffs,fph,2,@jsnm,@user,getdate(),'1',ghnm,xm,xb,blh,csny,zjh,zjlx
from mz_js where OrganizeId=@org and jsnm=@jsnm", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@newJsnm", newJsnm)); cmd.Parameters.Add(SettDb.P("@jsnm", jsnm));
                      cmd.Parameters.Add(SettDb.P("@user", user)); cmd.Parameters.Add(SettDb.P("@org", org)); cmd.ExecuteNonQuery(); }
                    using (var cmd = new SqlCommand("update mz_cf set cfzt='0',jsnm=null,LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and zt='1' and jsnm=@jsnm", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@user", user)); cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@jsnm", jsnm)); cmd.ExecuteNonQuery(); }
                    tx.Commit();
                    return ResponseBaseOld.Ok(new { refundJsnm = newJsnm, cxjsnm = jsnm, zje = js["zje"] },
                        "Hoàn tiền ghi sổ thành công (hoàn qua cổng thanh toán gốc chưa khả dụng — đối soát thủ công)");
                }
                catch { tx.Rollback(); throw; }
            }
        }

        private ResponseBaseOld InpatientRefundSave(string org, string user, ParaData para)
        { return ZyCopyCancel(org, user, para, "Hoàn tiền nội trú ghi sổ thành công (hoàn qua cổng thanh toán gốc chưa khả dụng)"); }

        private ResponseBaseOld DischargeDoCancel(string org, string user, ParaData para)
        { return ZyCopyCancel(org, user, para, "Hủy quyết toán ra viện ghi sổ thành công (chưa đồng bộ CIS/BHYT như gốc stub)"); }

        private ResponseBaseOld ZyCopyCancel(string org, string user, ParaData para, string okMsg)
        {
            int jsnm;
            if (!int.TryParse(S(para, "jsnm") ?? S(para, "expectedjsnm"), out jsnm)) return ResponseBaseOld.Fail("Thiếu jsnm/expectedjsnm");
            using (var conn = _db.OpenSett())
            using (var tx = conn.BeginTransaction())
            {
                try
                {
                    Dictionary<string, object> js;
                    using (var cmd = new SqlCommand("select top 1 * from zy_js with(updlock,holdlock) where OrganizeId=@org and zt='1' and jsnm=@jsnm", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@jsnm", jsnm)); js = SettDb.ReadOne(cmd); }
                    if (js == null) { tx.Rollback(); return ResponseBaseOld.Fail("Không tìm thấy quyết toán nội trú jsnm=" + jsnm); }
                    if (SettDb.Str(js, "jszt") != "1") { tx.Rollback(); return ResponseBaseOld.Fail("Quyết toán nội trú không còn hiệu lực (jszt=" + SettDb.Str(js, "jszt") + ")"); }
                    using (var cmd = new SqlCommand("select count(*) from zy_js with(updlock,holdlock) where OrganizeId=@org and zt='1' and cxjsnm=@jsnm and jszt='2'", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@jsnm", jsnm));
                      if (Convert.ToInt32(cmd.ExecuteScalar()) > 0) { tx.Rollback(); return ResponseBaseOld.Fail("Quyết toán đã bị hủy/hoàn trước đó"); } }
                    int newJsnm;
                    using (var cmd = new SqlCommand("select isnull(max(jsnm),0)+1 from zy_js with(updlock,holdlock)", conn, tx))
                    { newJsnm = Convert.ToInt32(cmd.ExecuteScalar()); }
                    using (var cmd = new SqlCommand(@"insert into zy_js
(jsnm,OrganizeId,zyh,brxz,zyts,zje,zlfy,zffy,flzffy,jzfy,xjzf,zhjz,xjzffs,fph,jszt,cxjsnm,jsxz,jsksrq,jsjsrq,CreatorCode,CreateTime,zt,sfrq)
select @newJsnm,OrganizeId,zyh,brxz,zyts,zje,zlfy,zffy,flzffy,jzfy,xjzf,zhjz,xjzffs,fph,'2',@jsnm,jsxz,jsksrq,jsjsrq,@user,getdate(),'1',getdate()
from zy_js where OrganizeId=@org and jsnm=@jsnm", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@newJsnm", newJsnm)); cmd.Parameters.Add(SettDb.P("@jsnm", jsnm));
                      cmd.Parameters.Add(SettDb.P("@user", user)); cmd.Parameters.Add(SettDb.P("@org", org)); cmd.ExecuteNonQuery(); }
                    tx.Commit();
                    return ResponseBaseOld.Ok(new { cancelJsnm = newJsnm, cxjsnm = jsnm, zyh = SettDb.Str(js, "zyh"), zje = js["zje"] }, okMsg);
                }
                catch { tx.Rollback(); throw; }
            }
        }

        private ResponseBaseOld DaySettList(string org, ParaData para)
        {
            var mzzybz = S(para, "mzzybz") ?? "";
            var list = Q(@"select top 50 Id,mzzybz,bcje,ybzfje,qtzfje,fphs,LastJsTime,CreatorCode,CreateTime,zt
from xt_daysettle with(nolock) where OrganizeId=@org and zt='1' and (@bz='' or mzzybz=@bz)
order by CreateTime desc", SettDb.P("@org", org), SettDb.P("@bz", mzzybz));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld DaySettLast(string org, ParaData para)
        {
            var mzzybz = S(para, "mzzybz") ?? "0";
            var list = Q(@"select top 1 Id,mzzybz,bcje,LastJsTime,CreateTime from xt_daysettle with(nolock)
where OrganizeId=@org and zt='1' and mzzybz=@bz order by CreateTime desc",
                SettDb.P("@org", org), SettDb.P("@bz", mzzybz));
            return ResponseBaseOld.Ok(list.Count > 0 ? (object)list[0] : new { mzzybz = mzzybz, LastJsTime = (string)null });
        }

        private ResponseBaseOld DaySettSave(string org, string user, ParaData para, string mzzybz)
        {
            using (var conn = _db.OpenSett())
            using (var tx = conn.BeginTransaction())
            {
                try
                {
                    DateTime? last = null;
                    using (var cmd = new SqlCommand("select top 1 LastJsTime from xt_daysettle with(updlock,holdlock) where OrganizeId=@org and zt='1' and mzzybz=@bz order by CreateTime desc", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@bz", mzzybz));
                      var v = cmd.ExecuteScalar(); if (v != null && v != DBNull.Value) last = Convert.ToDateTime(v); }
                    var table = mzzybz == "0" ? "mz_js" : "zy_js";
                    var jsztCond = mzzybz == "0" ? "jszt=1" : "jszt='1'";
                    List<Dictionary<string, object>> rows;
                    using (var cmd = new SqlCommand("select jsnm,zje,xjzf,fph from " + table + " with(nolock) where OrganizeId=@org and zt='1' and " + jsztCond +
                        " and (@last is null or CreateTime>@last) and CreateTime<=getdate()", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@last", last.HasValue ? (object)last.Value : DBNull.Value)); rows = SettDb.Read(cmd); }
                    decimal bcje = 0; var jsnms = new List<string>(); var fphs = new List<string>();
                    foreach (var r in rows) { bcje += Convert.ToDecimal(r["xjzf"]); jsnms.Add(r["jsnm"].ToString());
                        var f = SettDb.Str(r, "fph"); if (!string.IsNullOrEmpty(f)) fphs.Add(f); }
                    var id = Guid.NewGuid().ToString();
                    using (var cmd = new SqlCommand(@"insert into xt_daysettle
(Id,bcje,CreatorCode,CreateTime,LastJsTime,zt,ybzfje,qtzfje,OrganizeId,mzzybz,jsnms,fphs)
values (@id,@bcje,@user,getdate(),getdate(),'1',0,0,@org,@bz,@jsnms,@fphs)", conn, tx))
                    { cmd.Parameters.Add(SettDb.P("@id", id)); cmd.Parameters.Add(SettDb.P("@bcje", bcje));
                      cmd.Parameters.Add(SettDb.P("@user", user)); cmd.Parameters.Add(SettDb.P("@org", org));
                      cmd.Parameters.Add(SettDb.P("@bz", mzzybz)); cmd.Parameters.Add(SettDb.P("@jsnms", string.Join(",", jsnms)));
                      cmd.Parameters.Add(SettDb.P("@fphs", string.Join(",", fphs))); cmd.ExecuteNonQuery(); }
                    tx.Commit();
                    return ResponseBaseOld.Ok(new { Id = id, mzzybz = mzzybz, bcje = bcje, jsCount = rows.Count },
                        mzzybz == "0" ? "Quyết toán ngày ngoại trú thành công" : "Quyết toán ngày nội trú thành công");
                }
                catch { tx.Rollback(); throw; }
            }
        }

        private ResponseBaseOld DaySettCancel(string org, string user, ParaData para)
        {
            var id = S(para, "Id") ?? S(para, "id"); if (id == null) return ResponseBaseOld.Fail("Thiếu Id quyết toán ngày");
            using (var conn = _db.OpenSett())
            using (var cmd = new SqlCommand("update xt_daysettle set zt='0',LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and zt='1' and Id=@id", conn))
            { cmd.Parameters.Add(SettDb.P("@user", user)); cmd.Parameters.Add(SettDb.P("@org", org)); cmd.Parameters.Add(SettDb.P("@id", id));
              var n = cmd.ExecuteNonQuery();
              return n > 0 ? ResponseBaseOld.Ok(new { Id = id, cancelled = n }, "Đã hủy quyết toán ngày")
                           : ResponseBaseOld.Fail("Không có quyết toán ngày hiệu lực với Id này"); }
        }

        private ResponseBaseOld ReportRevenue(string org, ParaData para, string mode)
        {
            var kssj = S(para, "kssj") ?? S(para, "ksrq"); var jssj = S(para, "jssj") ?? S(para, "jsrq");
            string sql;
            if (mode == "dept")
                sql = @"select isnull(gh.ks,'') ks, count(*) jsCount, sum(js.zje) zje, sum(js.xjzf) xjzf
from mz_js js with(nolock) left join mz_gh gh with(nolock) on gh.ghnm=js.ghnm and gh.OrganizeId=js.OrganizeId
where js.OrganizeId=@org and js.zt='1' and js.jszt=1
and (@kssj is null or js.CreateTime>=@kssj) and (@jssj is null or js.CreateTime<dateadd(day,1,@jssj))
group by gh.ks order by zje desc";
            else if (mode == "month")
                sql = @"select convert(varchar(7),CreateTime,120) thang, count(*) jsCount, sum(zje) zje, sum(xjzf) xjzf
from mz_js with(nolock) where OrganizeId=@org and zt='1' and jszt=1
and (@kssj is null or CreateTime>=@kssj) and (@jssj is null or CreateTime<dateadd(day,1,@jssj))
group by convert(varchar(7),CreateTime,120) order by thang desc";
            else
                sql = @"select convert(varchar(10),CreateTime,120) ngay, count(*) jsCount, sum(zje) zje, sum(xjzf) xjzf
from mz_js with(nolock) where OrganizeId=@org and zt='1' and jszt=1
and (@kssj is null or CreateTime>=@kssj) and (@jssj is null or CreateTime<dateadd(day,1,@jssj))
group by convert(varchar(10),CreateTime,120) order by ngay desc";
            var list = Q(sql, SettDb.P("@org", org), SettDb.P("@kssj", kssj), SettDb.P("@jssj", jssj));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld CatalogList(string org, ParaData para)
        {
            var catalog = (S(para, "catalog") ?? "department").ToLowerInvariant();
            var kw = S(para, "keyword") ?? "";
            string sql;
            switch (catalog)
            {
                case "brxz":
                    sql = "select top 100 brxz code,brxzmc name,py from xt_brxz with(nolock) where OrganizeId=@org and zt='1' and (@kw='' or brxzmc like @like or brxz=@kw) order by px,brxz"; break;
                case "xjzffs":
                    sql = "select top 100 xjzffsbh code,xjzffsmc name,xjzffs from xt_xjzffs with(nolock) where zt='1' and (@kw='' or xjzffsmc like @like) order by px"; break;
                case "sfdl":
                    sql = "select top 100 dl code,dlmc name,py,mzzybz from xt_fjsfdl with(nolock) where OrganizeId=@org and zt='1' and (@kw='' or dlmc like @like or dl=@kw) order by px,dl"; break;
                case "staff":
                    sql = "select top 100  gh code,Name name,DepartmentCode from [" + _db.BaseDbName + "].dbo.Sys_Staff with(nolock) where OrganizeId=@org and zt='1' and (@kw='' or gh like @like or gh=@kw) order by gh"; break;
                // dot-157: danh mục SystemManage còn lại (bảng Base/Sett đã verify schema)
                case "sfdlbase":
                    sql = "select top 100 dlCode code,dlmc name,py,mzzybz from [" + _db.BaseDbName + "].dbo.xt_sfdl with(nolock) where OrganizeId=@org and zt='1' and (@kw='' or dlmc like @like or dlCode=@kw) order by px,dlCode"; break;
                case "nbsfdl":
                    sql = "select top 100 dlCode code,dlmc name,py,mzzybz from [" + _db.BaseDbName + "].dbo.xt_nbsfdl with(nolock) where OrganizeId=@org and zt='1' and (@kw='' or dlmc like @like or dlCode=@kw) order by px,dlCode"; break;
                case "basfdl":
                    sql = "select top 100 dlCode code,dlmc name,py from [" + _db.BaseDbName + "].dbo.xt_basfdl with(nolock) where OrganizeId=@org and zt='1' and (@kw='' or dlmc like @like or dlCode=@kw) order by px,dlCode"; break;
                case "duty":
                    sql = "select top 100 Code code,Name name,Description from [" + _db.BaseDbName + "].dbo.Sys_Duty with(nolock) where zt='1' and (@kw='' or Name like @like or Code=@kw) order by px,Code"; break;
                case "items":
                    sql = "select top 100 Code code,Name name,Description from [" + _db.BaseDbName + "].dbo.Sys_Items with(nolock) where zt='1' and (@kw='' or Name like @like or Code=@kw) order by px,Code"; break;
                case "itemsdetail":
                    sql = "select top 100 Code code,Name name,ItemId,Description from [" + _db.BaseDbName + "].dbo.Sys_ItemsDetail with(nolock) where (OrganizeId=@org or OrganizeId is null) and zt='1' and (@kw='' or Name like @like or Code=@kw) order by px,Code"; break;
                case "failedcode":
                    sql = "select top 100 code,msg name from [" + _db.BaseDbName + "].dbo.Sys_FailedCodeMessageMapp with(nolock) where (OrganizeId=@org or OrganizeId is null) and (@kw='' or msg like @like or code=@kw) order by px,code"; break;
                case "sfxmtsbz":
                    sql = "select top 100 sfxmtsbzbh code,sfxm name,brxz from xt_sfxmtsbz with(nolock) where OrganizeId=@org and zt='1' and (@kw='' or sfxm like @like) order by px"; break;
                case "chargeitem":
                    sql = "select top 100 sfxmCode code,sfxmmc name,sfdlCode,dw,dj,py from [" + _db.BaseDbName + "].dbo.xt_sfxm with(nolock) where OrganizeId=@org and zt='1' and (@kw='' or sfxmmc like @like or sfxmCode=@kw) order by sfxmCode"; break;
                default:
                    sql = "select top 100 Code code,Name name,py from [" + _db.BaseDbName + "].dbo.Sys_Department with(nolock) where OrganizeId=@org and zt='1' and (@kw='' or Name like @like or Code=@kw) order by Code"; break;
            }
            var list = Q(sql, SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }

        // ---- dot-156 phần 3 ----
        // PatientCenter/HospiterRes/KPI/Insurance/FeeConfirm/SystemManage CRUD/
        // BusinessManage/DeanInquiry/Highcharts/Therapeutist/NonTreatment/
        // IssueTreat/SystemSecurity/DRG đọc. Bảng gốc đã verify schema STG:
        // zy_xmjfb/zy_ypjfb (phí nội trú), zy_rydzd (chẩn đoán), xt_card (thẻ),
        // medicalorgps_m_config/zlsps_m_config (KPI), xt_sybx/xt_sbbab/xt_ybbab
        // (bảo hiểm thương mại/hồ sơ SB/hồ sơ YB), TB_Sync_TreatmentServiceRecord,
        // Sys_Config/Sys_Log, drg_upload. DoGenerate KPI + Upload DRG/JG/BHYT gốc
        // stub -> trả lỗi rõ, không giả lập (Dispatch). FeeConfirm gốc chỉ View
        // gọi URL placeholder "///" -> chỉ đọc phí thật để xác nhận, không ghi giả.
        private int Exec(string sql, params SqlParameter[] ps)
        {
            using (var conn = _db.OpenSett())
            using (var cmd = new SqlCommand(sql, conn))
            {
                foreach (var par in ps) cmd.Parameters.Add(new SqlParameter(par.ParameterName, par.Value ?? DBNull.Value));
                return cmd.ExecuteNonQuery();
            }
        }

        private ResponseBaseOld PcSearch(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "xm") ?? S(para, "zyh") ?? S(para, "blh") ?? "";
            var list = Q(@"select top 50 zy.zyh,zy.patid,zy.xm,zy.xb,zy.blh,zy.kh,zy.brxz,zy.zybz,zy.ks,zy.bq,zy.cw,zy.ryrq,zy.cyrq,zy.ys
from zy_brjbxx zy with(nolock) where zy.OrganizeId=@org and zy.zt='1'
and (@kw='' or zy.xm like @like or zy.zyh=@kw or zy.blh=@kw or zy.kh=@kw or cast(zy.patid as varchar)=@kw)
order by zy.ryrq desc,zy.syxh desc",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld PcFeeList(string org, ParaData para)
        {
            var zyh = S(para, "zyh") ?? S(para, "keyword") ?? "";
            var sfdl = S(para, "sfdl") ?? "";
            var list = Q(@"select top 100 'xmjfb' nguon,jfbbh,zyh,sfxm,dl,ksmc,ysmc,sl,price,dj,ssrq,zt
from zy_xmjfb with(nolock) where OrganizeId=@org and zt='1'
and (@zyh='' or zyh=@zyh) and (@sfdl='' or dl=@sfdl)
union all
select top 100 'ypjfb',jfbbh,zyh,yp,dl,ksmc,ysmc,sl,price,dj,pyrq,zt
from zy_ypjfb with(nolock) where OrganizeId=@org and zt='1'
and (@zyh='' or zyh=@zyh) and (@sfdl='' or dl=@sfdl)
order by ssrq desc",
                SettDb.P("@org", org), SettDb.P("@zyh", zyh), SettDb.P("@sfdl", sfdl));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld PcFeeBySfdl(string org, ParaData para)
        {
            var zyh = S(para, "zyh") ?? "";
            var list = Q(@"select dl sfdl, count(*) soDong, sum(sl) tongSl,
sum(isnull(price,0)*isnull(sl,0)) tongTien
from zy_xmjfb with(nolock) where OrganizeId=@org and zt='1' and (@zyh='' or zyh=@zyh)
group by dl order by tongTien desc",
                SettDb.P("@org", org), SettDb.P("@zyh", zyh));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld PcAdvance(string org, ParaData para)
        {
            var zyh = S(para, "zyh"); if (zyh == null) return ResponseBaseOld.Fail("Thiếu zyh");
            var list = Q(@"select zh.zhCode,zh.patid,zh.zhye,zh.zhxz,zy.zyh,zy.xm
from xt_zh zh with(nolock)
inner join zy_brjbxx zy with(nolock) on zy.patid=zh.patid and zy.OrganizeId=zh.OrganizeId and zy.zt='1'
where zh.OrganizeId=@org and zh.zt='1' and zy.zyh=@zyh order by zh.zhCode",
                SettDb.P("@org", org), SettDb.P("@zyh", zyh));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld PcDiag(string org, ParaData para)
        {
            var zyh = S(para, "zyh") ?? S(para, "bah") ?? "";
            var list = Q(@"select top 50 rydzdId,zyh,zdCode,icd10,zdmc,zdpx,CreatorCode,CreateTime
from zy_rydzd with(nolock) where OrganizeId=@org and zt='1' and (@zyh='' or zyh=@zyh)
order by zdpx,CreateTime", SettDb.P("@org", org), SettDb.P("@zyh", zyh));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld HospForm(string org, ParaData para)
        {
            int patid; if (!int.TryParse(S(para, "patid"), out patid)) return ResponseBaseOld.Fail("Thiếu patid");
            var list = Q(@"select patid,blh,xm,xb,csny,zjlx,zjh,phone,dh,email,brly,bz,CreatorCode,CreateTime
from xt_brjbxx with(nolock) where OrganizeId=@org and zt='1' and patid=@patid",
                SettDb.P("@org", org), SettDb.P("@patid", patid));
            return list.Count > 0 ? ResponseBaseOld.Ok(list[0]) : ResponseBaseOld.Fail("Không tìm thấy bệnh nhân patid=" + patid);
        }

        private ResponseBaseOld HospSubmit(string org, string user, ParaData para)
        {
            int patid; if (!int.TryParse(S(para, "patid"), out patid)) return ResponseBaseOld.Fail("Thiếu patid");
            var xm = S(para, "xm");
            var phone = para.Has("phone") ? (para.Get("phone") ?? "") : null;
            if (xm == null && phone == null) return ResponseBaseOld.Fail("Thiếu xm/phone cần cập nhật");
            var n = Exec(@"update xt_brjbxx set xm=isnull(@xm,xm), phone=isnull(@phone,phone),
LastModifierCode=@user, LastModifyTime=getdate()
where OrganizeId=@org and zt='1' and patid=@patid",
                SettDb.P("@xm", xm), SettDb.P("@phone", phone), SettDb.P("@user", user),
                SettDb.P("@org", org), SettDb.P("@patid", patid));
            return n > 0 ? ResponseBaseOld.Ok(new { patid = patid, updated = n }, "Đã cập nhật hồ sơ bệnh nhân")
                         : ResponseBaseOld.Fail("Không tìm thấy bệnh nhân để cập nhật");
        }

        private ResponseBaseOld CardInfo(string org, ParaData para)
        {
            var kw = S(para, "CardNo") ?? S(para, "keyword") ?? S(para, "patid") ?? "";
            var list = Q(@"select top 50 CardId,CardNo,CardType,CardTypeName,hzxm,patid,brxz,accountattr,CreatorCode,CreateTime,zt
from xt_card with(nolock) where OrganizeId=@org and zt='1'
and (@kw='' or CardNo=@kw or cast(patid as varchar)=@kw or hzxm like @like)
order by CreateTime desc",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld CardSubmit(string org, string user, ParaData para)
        {
            int patid; if (!int.TryParse(S(para, "patid"), out patid)) return ResponseBaseOld.Fail("Thiếu patid");
            var cardNo = S(para, "CardNo"); if (cardNo == null) return ResponseBaseOld.Fail("Thiếu CardNo");
            var dup = Q("select count(*) c from xt_card with(nolock) where OrganizeId=@org and zt='1' and CardNo=@no",
                SettDb.P("@org", org), SettDb.P("@no", cardNo));
            if (Convert.ToInt32(dup[0]["c"]) > 0) return ResponseBaseOld.Fail("Thẻ đã tồn tại: " + cardNo);
            var br = Q("select top 1 xm from xt_brjbxx with(nolock) where OrganizeId=@org and zt='1' and patid=@patid",
                SettDb.P("@org", org), SettDb.P("@patid", patid));
            if (br.Count == 0) return ResponseBaseOld.Fail("Không tìm thấy bệnh nhân patid=" + patid);
            var id = Guid.NewGuid().ToString();
            Exec(@"insert into xt_card (CardId,OrganizeId,CardNo,CardType,CardTypeName,hzxm,patid,brxz,CreatorCode,CreateTime,zt)
values (@id,@org,@no,@type,@typeName,@xm,@patid,@brxz,@user,getdate(),'1')",
                SettDb.P("@id", id), SettDb.P("@org", org), SettDb.P("@no", cardNo),
                SettDb.P("@type", S(para, "CardType") ?? "1"), SettDb.P("@typeName", S(para, "CardTypeName") ?? "The kham"),
                SettDb.P("@xm", SettDb.Str(br[0], "xm")), SettDb.P("@patid", patid),
                SettDb.P("@brxz", S(para, "brxz") ?? "0"), SettDb.P("@user", user));
            return ResponseBaseOld.Ok(new { CardId = id, CardNo = cardNo, patid = patid }, "Đã cấp thẻ bệnh nhân");
        }

        private ResponseBaseOld CardVoids(string org, string user, ParaData para)
        {
            var cardNo = S(para, "CardNo") ?? S(para, "keyValue");
            if (cardNo == null) return ResponseBaseOld.Fail("Thiếu CardNo cần hủy");
            var n = Exec(@"update xt_card set zt='0',LastModifierCode=@user,LastModifyTime=getdate()
where OrganizeId=@org and zt='1' and CardNo=@no",
                SettDb.P("@user", user), SettDb.P("@org", org), SettDb.P("@no", cardNo));
            return n > 0 ? ResponseBaseOld.Ok(new { CardNo = cardNo, voided = n }, "Đã hủy thẻ")
                         : ResponseBaseOld.Fail("Không có thẻ hiệu lực: " + cardNo);
        }

        // KPI cấu hình chia lợi nhuận: medicalorgps_m_config / zlsps_m_config
        private ResponseBaseOld KpiConfigList(string org, ParaData para, bool therapist)
        {
            var kw = S(para, "keyword") ?? "";
            var sql = therapist
                ? @"select top 100 Id,gh,sfxmCode,dlCode,bl,blhgdje,yce,ycebl,nce,ncebl,bz,CreatorCode,CreateTime,zt
from zlsps_m_config with(nolock) where OrganizeId=@org and zt='1'
and (@kw='' or gh=@kw or sfxmCode like @like or dlCode=@kw) order by px,CreateTime desc"
                : @"select top 100 Id,sfxmCode,dlCode,bl,blhgdje,xmgdcb,bz,CreatorCode,CreateTime,zt
from medicalorgps_m_config with(nolock) where OrganizeId=@org and zt='1'
and (@kw='' or sfxmCode like @like or dlCode=@kw) order by px,CreateTime desc";
            return ResponseBaseOld.Ok(Q(sql, SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%")));
        }

        private ResponseBaseOld KpiConfigSubmit(string org, string user, ParaData para, bool therapist)
        {
            var sfxm = S(para, "sfxmCode"); if (sfxm == null) return ResponseBaseOld.Fail("Thiếu sfxmCode");
            var id = S(para, "Id") ?? S(para, "keyValue");
            var table = therapist ? "zlsps_m_config" : "medicalorgps_m_config";
            if (id != null)
            {
                var n = Exec("update " + table + @" set sfxmCode=@sfxm, dlCode=@dl, bl=@bl, bz=@bz,
LastModifierCode=@user, LastModifyTime=getdate() where OrganizeId=@org and zt='1' and Id=@id",
                    SettDb.P("@sfxm", sfxm), SettDb.P("@dl", S(para, "dlCode")),
                    SettDb.P("@bl", Dec(para, "bl", 0)), SettDb.P("@bz", S(para, "bz")),
                    SettDb.P("@user", user), SettDb.P("@org", org), SettDb.P("@id", id));
                return n > 0 ? ResponseBaseOld.Ok(new { Id = id, updated = n }, "Đã cập nhật cấu hình KPI")
                             : ResponseBaseOld.Fail("Không tìm thấy cấu hình KPI Id=" + id);
            }
            id = Guid.NewGuid().ToString();
            if (therapist)
                Exec(@"insert into zlsps_m_config (Id,OrganizeId,gh,sfxmCode,dlCode,bl,blhgdje,bz,px,CreatorCode,CreateTime,zt)
values (@id,@org,@gh,@sfxm,@dl,@bl,0,@bz,0,@user,getdate(),'1')",
                    SettDb.P("@id", id), SettDb.P("@org", org), SettDb.P("@gh", S(para, "gh")),
                    SettDb.P("@sfxm", sfxm), SettDb.P("@dl", S(para, "dlCode")),
                    SettDb.P("@bl", Dec(para, "bl", 0)), SettDb.P("@bz", S(para, "bz")), SettDb.P("@user", user));
            else
                Exec(@"insert into medicalorgps_m_config (Id,OrganizeId,sfxmCode,dlCode,bl,blhgdje,xmgdcb,bz,px,CreatorCode,CreateTime,zt)
values (@id,@org,@sfxm,@dl,@bl,0,0,@bz,0,@user,getdate(),'1')",
                    SettDb.P("@id", id), SettDb.P("@org", org), SettDb.P("@sfxm", sfxm),
                    SettDb.P("@dl", S(para, "dlCode")), SettDb.P("@bl", Dec(para, "bl", 0)),
                    SettDb.P("@bz", S(para, "bz")), SettDb.P("@user", user));
            return ResponseBaseOld.Ok(new { Id = id, sfxmCode = sfxm }, "Đã thêm cấu hình KPI");
        }

        private ResponseBaseOld KpiConfigDelete(string org, string user, ParaData para, bool therapist)
        {
            var id = S(para, "Id") ?? S(para, "keyValue"); if (id == null) return ResponseBaseOld.Fail("Thiếu Id cấu hình KPI");
            var table = therapist ? "zlsps_m_config" : "medicalorgps_m_config";
            var n = Exec("update " + table + " set zt='0',LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and zt='1' and Id=@id",
                SettDb.P("@user", user), SettDb.P("@org", org), SettDb.P("@id", id));
            return n > 0 ? ResponseBaseOld.Ok(new { Id = id, deleted = n }, "Đã xóa cấu hình KPI")
                         : ResponseBaseOld.Fail("Không có cấu hình KPI hiệu lực Id=" + id);
        }

        private ResponseBaseOld KpiCheck(string org, ParaData para, bool therapist)
        {
            int year, month;
            int.TryParse(S(para, "year"), out year); int.TryParse(S(para, "month"), out month);
            if (!therapist)
            {
                var c = Q("select count(*) c from medicalorgps_m_config with(nolock) where OrganizeId=@org and zt='1'",
                    SettDb.P("@org", org));
                return ResponseBaseOld.Ok(new { year = year, month = month, configCount = c[0]["c"], generated = false },
                    "Chưa sinh KPI tổ chức y tế (bảng kết quả sinh gốc không có trong DB/demo; DoGenerate gốc stub)");
            }
            var list = Q(@"select count(*) c from zlsps_m_main with(nolock)
where OrganizeId=@org and zt='1' and (@y=0 or year=@y) and (@m=0 or month=@m)",
                SettDb.P("@org", org), SettDb.P("@y", year), SettDb.P("@m", month));
            var cnt = Convert.ToInt32(list[0]["c"]);
            return ResponseBaseOld.Ok(new { year = year, month = month, generatedCount = cnt, generated = cnt > 0 });
        }

        // Bảo hiểm thương mại xt_sybx + hồ sơ xt_sbbab/xt_ybbab
        private ResponseBaseOld SybxList(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "code") ?? S(para, "engName") ?? "";
            var list = Q(@"select top 100 Id,bxCode,Name,EnglishName,bxbl,remark,CreatorCode,CreateTime,zt
from xt_sybx with(nolock) where OrganizeId=@org and zt='1'
and (@kw='' or bxCode=@kw or Name like @like or EnglishName like @like) order by px,CreateTime desc",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld SybxSubmit(string org, string user, ParaData para)
        {
            var code = S(para, "bxCode") ?? S(para, "code"); var name = S(para, "Name") ?? S(para, "name");
            if (code == null || name == null) return ResponseBaseOld.Fail("Thiếu bxCode/Name bảo hiểm thương mại");
            var id = S(para, "Id") ?? S(para, "keyValue");
            if (id != null)
            {
                var n = Exec(@"update xt_sybx set bxCode=@code,Name=@name,EnglishName=@eng,bxbl=@bl,remark=@remark,
LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and zt='1' and Id=@id",
                    SettDb.P("@code", code), SettDb.P("@name", name), SettDb.P("@eng", S(para, "EnglishName") ?? S(para, "engName")),
                    SettDb.P("@bl", Dec(para, "bxbl", 0)), SettDb.P("@remark", S(para, "remark")),
                    SettDb.P("@user", user), SettDb.P("@org", org), SettDb.P("@id", id));
                return n > 0 ? ResponseBaseOld.Ok(new { Id = id, updated = n }, "Đã cập nhật bảo hiểm thương mại")
                             : ResponseBaseOld.Fail("Không tìm thấy bảo hiểm Id=" + id);
            }
            id = Guid.NewGuid().ToString();
            Exec(@"insert into xt_sybx (Id,OrganizeId,bxCode,Name,EnglishName,bxbl,remark,px,CreatorCode,CreateTime,zt)
values (@id,@org,@code,@name,@eng,@bl,@remark,0,@user,getdate(),'1')",
                SettDb.P("@id", id), SettDb.P("@org", org), SettDb.P("@code", code), SettDb.P("@name", name),
                SettDb.P("@eng", S(para, "EnglishName") ?? S(para, "engName") ?? name), SettDb.P("@bl", Dec(para, "bxbl", 0)),
                SettDb.P("@remark", S(para, "remark") ?? ""), SettDb.P("@user", user));
            return ResponseBaseOld.Ok(new { Id = id, bxCode = code }, "Đã thêm bảo hiểm thương mại");
        }

        private ResponseBaseOld FilingList(string org, ParaData para, bool medical)
        {
            var kw = S(para, "keyword") ?? "";
            // dot-1478 (medical) + dot-1479 (commercial): cả hai nhánh bổ
            // sung br.csny/br.zjh (xt_brjbxx, cùng nguồn PatSearch/HospForm
            // trong file này) đúng gốc MedicalInsurance/Index.cshtml:64-68
            // và CommercialInsuranceFiling/Index.cshtml:65-69: zjh 'Số giấy
            // tờ' đọc thẳng, nlshow 'Tuổi' formatter
            // getAgeFromBirthTime({begin: b.csny}).text — tính ở backend
            // theo đúng thuật toán gốc (AgeTextFromBirthTime, dùng lại
            // dot-1478) vì panel Next.js hiện key nlshow trực tiếp; csny
            // giữ nguyên trong payload như gốc cần cho formatter. Chỉ
            // select đọc, không ghi tiền/BHYT.
            // dot-1505: keyword khớp thêm br.blh đúng — ô tìm gốc cả hai
            // Index.cshtml:26 placeholder 'số hồ sơ bệnh án' nhưng trước
            // đây keyword chỉ khớp xm/patId(/bxCode) nên gõ đúng blh ra
            // 0 dòng; khớp đúng như PatSearch blh=@kw trong file này,
            // giữ nguyên các khớp cũ.
            var sql = medical
                ? @"select top 100 f.ybbabId id,f.patId,br.xm,br.blh,br.csny,br.zjh,f.ksrq,f.jsrq,f.zcs,f.sycs,f.CreatorCode,f.CreateTime
from xt_ybbab f with(nolock) left join xt_brjbxx br with(nolock) on br.patid=f.patId and br.OrganizeId=f.OrganizeId
where f.OrganizeId=@org and f.zt='1' and (@kw='' or br.blh=@kw or br.xm like @like or cast(f.patId as varchar)=@kw)
order by f.CreateTime desc"
                : @"select top 100 f.sbbabId id,f.patId,br.xm,br.blh,br.csny,br.zjh,f.bxCode,sb.Name bxName,f.ksrq,f.jsrq,f.zcs,f.sycs,f.CreatorCode,f.CreateTime
from xt_sbbab f with(nolock) left join xt_brjbxx br with(nolock) on br.patid=f.patId and br.OrganizeId=f.OrganizeId
left join xt_sybx sb with(nolock) on sb.bxCode=f.bxCode and sb.OrganizeId=f.OrganizeId and sb.zt='1'
where f.OrganizeId=@org and f.zt='1' and (@kw='' or br.blh=@kw or br.xm like @like or cast(f.patId as varchar)=@kw or f.bxCode=@kw)
order by f.CreateTime desc";
            var list = Q(sql, SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            foreach (var row in list)
            {
                object csny;
                row["nlshow"] = AgeTextFromBirthTime(
                    row.TryGetValue("csny", out csny) ? csny : null, DateTime.Now);
            }
            return ResponseBaseOld.Ok(list);
        }

        // dot-1478: sao đúng getAgeFromBirthTime gốc (Newtouch-ui.source.js):
        // csny trống/không parse được/>= hiện tại -> ''; mượn 30 ngày khi
        // ngày âm, mượn 12 tháng khi tháng âm; >=1 năm -> 'N tuổi' (tháng
        // dư >=6 làm tròn lên 1), >=1 tháng -> 'N tháng', >=3 ngày ->
        // 'N ngày', còn lại 'N giờ' (tối thiểu 1).
        private static string AgeTextFromBirthTime(object csny, DateTime end)
        {
            DateTime begin;
            if (csny is DateTime) begin = (DateTime)csny;
            else if (csny == null || !DateTime.TryParse(csny.ToString(),
                System.Globalization.CultureInfo.InvariantCulture,
                System.Globalization.DateTimeStyles.None, out begin)) return "";
            if (begin >= end) return "";
            var days = end.Day - begin.Day;
            var month = 0;
            if (days < 0) { month = -1; days = 30 + days; }
            month += end.Month - begin.Month;
            var year = 0;
            if (month < 0) { year = -1; month = 12 + month; }
            year += end.Year - begin.Year;
            if (year < 0) return "";
            if (year >= 1) return (year + (month >= 6 ? 1 : 0)) + " tuổi";
            if (month >= 1) return month + " tháng";
            if (days >= 3) return days + " ngày";
            var between = (end - begin).TotalSeconds;
            var wholeDays = (int)Math.Floor(between / (24 * 3600));
            var hours = (int)Math.Floor(between / 3600 - wholeDays * 24);
            var nl = wholeDays * 24 + hours;
            if (nl == 0) nl = 1;
            return nl + " giờ";
        }

        private ResponseBaseOld FilingSubmit(string org, string user, ParaData para, bool medical)
        {
            int patid; if (!int.TryParse(S(para, "patId") ?? S(para, "patid"), out patid)) return ResponseBaseOld.Fail("Thiếu patId");
            var id = Guid.NewGuid().ToString();
            if (medical)
                Exec(@"insert into xt_ybbab (ybbabId,OrganizeId,patId,ksrq,jsrq,zcs,sycs,px,CreatorCode,CreateTime,zt)
values (@id,@org,@patid,@ksrq,@jsrq,@zcs,@sycs,0,@user,getdate(),'1')",
                    SettDb.P("@id", id), SettDb.P("@org", org), SettDb.P("@patid", patid),
                    SettDb.P("@ksrq", S(para, "ksrq") ?? DateTime.Now.ToString("yyyy-MM-dd")), SettDb.P("@jsrq", S(para, "jsrq") ?? DateTime.Now.AddYears(1).ToString("yyyy-MM-dd")),
                    SettDb.P("@zcs", Dec(para, "zcs", 0)), SettDb.P("@sycs", Dec(para, "sycs", 0)), SettDb.P("@user", user));
            else
            {
                var bx = S(para, "bxCode"); if (bx == null) return ResponseBaseOld.Fail("Thiếu bxCode");
                Exec(@"insert into xt_sbbab (sbbabId,OrganizeId,patId,bxCode,ksrq,jsrq,zcs,sycs,px,CreatorCode,CreateTime,zt)
values (@id,@org,@patid,@bx,@ksrq,@jsrq,@zcs,@sycs,0,@user,getdate(),'1')",
                    SettDb.P("@id", id), SettDb.P("@org", org), SettDb.P("@patid", patid), SettDb.P("@bx", bx),
                    SettDb.P("@ksrq", S(para, "ksrq") ?? DateTime.Now.ToString("yyyy-MM-dd")), SettDb.P("@jsrq", S(para, "jsrq") ?? DateTime.Now.AddYears(1).ToString("yyyy-MM-dd")),
                    SettDb.P("@zcs", Dec(para, "zcs", 0)), SettDb.P("@sycs", Dec(para, "sycs", 0)), SettDb.P("@user", user));
            }
            return ResponseBaseOld.Ok(new { id = id, patId = patid },
                medical ? "Đã thêm hồ sơ bảo hiểm y tế" : "Đã thêm hồ sơ bảo hiểm thương mại");
        }

        private ResponseBaseOld SoftDelete(string org, string user, ParaData para, string table, string idCol)
        {
            var id = S(para, "Id") ?? S(para, "keyValue") ?? S(para, "sbbabId") ?? S(para, "ybbabId") ?? S(para, "id");
            if (id == null) return ResponseBaseOld.Fail("Thiếu Id cần xóa");
            // table/idCol chỉ từ Dispatch cố định, không từ client.
            var n = Exec("update " + table + " set zt='0',LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and zt='1' and " + idCol + "=@id",
                SettDb.P("@user", user), SettDb.P("@org", org), SettDb.P("@id", id));
            return n > 0 ? ResponseBaseOld.Ok(new { id = id, deleted = n }, "Đã xóa (mềm zt=0)")
                         : ResponseBaseOld.Fail("Không có bản ghi hiệu lực Id=" + id);
        }

        // SystemManage CRUD danh mục allowlist: brxz/xt_brxz, sfdl/xt_fjsfdl, xjzffs/xt_xjzffs
        private ResponseBaseOld CatalogSubmit(string org, string user, ParaData para)
        {
            var catalog = (S(para, "catalog") ?? "").ToLowerInvariant();
            var code = S(para, "code"); var name = S(para, "name");
            if (code == null || name == null) return ResponseBaseOld.Fail("Thiếu code/name danh mục");
            string table, codeCol, nameCol; bool hasOrg = true;
            switch (catalog)
            {
                case "brxz": table = "xt_brxz"; codeCol = "brxz"; nameCol = "brxzmc"; break;
                case "sfdl": table = "xt_fjsfdl"; codeCol = "dl"; nameCol = "dlmc"; break;
                case "xjzffs": table = "xt_xjzffs"; codeCol = "xjzffs"; nameCol = "xjzffsmc"; hasOrg = false; break;
                case "sfdlbase": table = BaseT("xt_sfdl"); codeCol = "dlCode"; nameCol = "dlmc"; break;
                case "nbsfdl": table = BaseT("xt_nbsfdl"); codeCol = "dlCode"; nameCol = "dlmc"; break;
                case "basfdl": table = BaseT("xt_basfdl"); codeCol = "dlCode"; nameCol = "dlmc"; break;
                case "duty": table = BaseT("Sys_Duty"); codeCol = "Code"; nameCol = "Name"; hasOrg = false; break;
                case "failedcode": table = BaseT("Sys_FailedCodeMessageMapp"); codeCol = "code"; nameCol = "msg"; break;
                default: return ResponseBaseOld.Fail("Danh mục ngoài allowlist CRUD (brxz/sfdl/xjzffs/sfdlbase/nbsfdl/basfdl/duty/failedcode): " + catalog);
            }
            var orgCond = hasOrg ? " and OrganizeId=@org" : "";
            var ztCond = catalog == "failedcode" ? "" : "zt='1' and ";
            var existing = Q("select count(*) c from " + table + " with(nolock) where " + ztCond + codeCol + "=@code" + orgCond,
                SettDb.P("@code", code), SettDb.P("@org", org));
            if (Convert.ToInt32(existing[0]["c"]) > 0)
            {
                var updSql = catalog == "failedcode"
                    ? "update " + table + " set " + nameCol + "=@name where " + codeCol + "=@code" + orgCond
                    : "update " + table + " set " + nameCol + "=@name,LastModifierCode=@user,LastModifyTime=getdate() where zt='1' and " + codeCol + "=@code" + orgCond;
                var n = Exec(updSql,
                    SettDb.P("@name", name), SettDb.P("@user", user), SettDb.P("@code", code), SettDb.P("@org", org));
                // dot-477: existing check là nolock, dòng có thể bị xóa mềm giữa chừng -> n=0 không được Ok im lặng.
                return n > 0 ? ResponseBaseOld.Ok(new { catalog = catalog, code = code, updated = n }, "Đã cập nhật danh mục")
                             : ResponseBaseOld.Fail("Không có danh mục hiệu lực code=" + code);
            }
            if (catalog == "brxz")
                Exec(@"insert into xt_brxz (brxzbh,OrganizeId,brxz,brxzmc,py,pzbz,mzzybz,zt,CreatorCode,CreateTime,px)
values ((select isnull(max(brxzbh),0)+1 from xt_brxz),@org,@code,@name,@py,'0',@mzzybz,'1',@user,getdate(),0)",
                    SettDb.P("@org", org), SettDb.P("@code", code), SettDb.P("@name", name),
                    SettDb.P("@py", S(para, "py") ?? ""), SettDb.P("@mzzybz", S(para, "mzzybz") ?? "0"), SettDb.P("@user", user));
            else if (catalog == "sfdl")
                Exec(@"insert into xt_fjsfdl (dlbh,OrganizeId,dl,dlmc,py,mzzybz,px,zt,CreatorCode,CreateTime)
values ((select isnull(max(dlbh),0)+1 from xt_fjsfdl),@org,@code,@name,@py,@mzzybz,0,'1',@user,getdate())",
                    SettDb.P("@org", org), SettDb.P("@code", code), SettDb.P("@name", name),
                    SettDb.P("@py", S(para, "py") ?? ""), SettDb.P("@mzzybz", S(para, "mzzybz") ?? "0"), SettDb.P("@user", user));
            else if (catalog == "basfdl")
                Exec("insert into " + table + @" (dlCode,dlmc,OrganizeId,py,CreatorCode,CreateTime,px,zt)
values (@code,@name,@org,@py,@user,getdate(),0,'1')",
                    SettDb.P("@code", code), SettDb.P("@name", name),
                    SettDb.P("@org", org), SettDb.P("@py", S(para, "py") ?? ""), SettDb.P("@user", user));
            else if (catalog == "sfdlbase")
                Exec("insert into " + table + @" (dlCode,dlmc,OrganizeId,py,mzzybz,mzprintreportcode,mzprintbillcode,CreatorCode,CreateTime,px,zt)
values (@code,@name,@org,@py,@mzzybz,'','',@user,getdate(),0,'1')",
                    SettDb.P("@code", code), SettDb.P("@name", name),
                    SettDb.P("@org", org), SettDb.P("@py", S(para, "py") ?? ""),
                    SettDb.P("@mzzybz", S(para, "mzzybz") ?? "0"), SettDb.P("@user", user));
            else if (catalog == "nbsfdl")
                Exec("insert into " + table + @" (dlCode,dlmc,OrganizeId,py,mzzybz,CreatorCode,CreateTime,px,zt)
values (@code,@name,@org,@py,@mzzybz,@user,getdate(),0,'1')",
                    SettDb.P("@code", code), SettDb.P("@name", name),
                    SettDb.P("@org", org), SettDb.P("@py", S(para, "py") ?? ""),
                    SettDb.P("@mzzybz", S(para, "mzzybz") ?? "0"), SettDb.P("@user", user));
            else if (catalog == "duty")
                Exec("insert into " + table + @" (Id,Name,Code,Description,px,CreateTime,CreatorCode,zt)
values (@id,@name,@code,@desc,0,getdate(),@user,'1')",
                    SettDb.P("@id", Guid.NewGuid().ToString()), SettDb.P("@name", name), SettDb.P("@code", code),
                    SettDb.P("@desc", S(para, "Description") ?? ""), SettDb.P("@user", user));
            else if (catalog == "failedcode")
                Exec("insert into " + table + @" (Id,OrganizeId,code,msg,px,CreateTime)
values (@id,@org,@code,@name,0,getdate())",
                    SettDb.P("@id", Guid.NewGuid().ToString()), SettDb.P("@org", org),
                    SettDb.P("@code", code), SettDb.P("@name", name));
            else
                Exec(@"insert into xt_xjzffs (xjzffsbh,xjzffs,xjzffsmc,zt,CreatorCode,CreateTime,px)
values ((select isnull(max(xjzffsbh),0)+1 from xt_xjzffs),@code,@name,'1',@user,getdate(),0)",
                    SettDb.P("@code", code), SettDb.P("@name", name), SettDb.P("@user", user));
            return ResponseBaseOld.Ok(new { catalog = catalog, code = code }, "Đã thêm danh mục");
        }

        private ResponseBaseOld CatalogDelete(string org, string user, ParaData para)
        {
            var catalog = (S(para, "catalog") ?? "").ToLowerInvariant();
            var code = S(para, "code"); if (code == null) return ResponseBaseOld.Fail("Thiếu code danh mục");
            string table, codeCol; bool hasOrg = true;
            switch (catalog)
            {
                case "brxz": table = "xt_brxz"; codeCol = "brxz"; break;
                case "sfdl": table = "xt_fjsfdl"; codeCol = "dl"; break;
                case "xjzffs": table = "xt_xjzffs"; codeCol = "xjzffs"; hasOrg = false; break;
                case "sfdlbase": table = BaseT("xt_sfdl"); codeCol = "dlCode"; break;
                case "nbsfdl": table = BaseT("xt_nbsfdl"); codeCol = "dlCode"; break;
                case "basfdl": table = BaseT("xt_basfdl"); codeCol = "dlCode"; break;
                case "duty": table = BaseT("Sys_Duty"); codeCol = "Code"; hasOrg = false; break;
                case "failedcode":
                    var nf = Exec("delete from " + BaseT("Sys_FailedCodeMessageMapp") + " where OrganizeId=@org and code=@code",
                        SettDb.P("@org", org), SettDb.P("@code", code));
                    return nf > 0 ? ResponseBaseOld.Ok(new { catalog = catalog, code = code, deleted = nf }, "Đã xóa danh mục")
                                  : ResponseBaseOld.Fail("Không có danh mục code=" + code);
                default: return ResponseBaseOld.Fail("Danh mục ngoài allowlist CRUD (brxz/sfdl/xjzffs/sfdlbase/nbsfdl/basfdl/duty/failedcode): " + catalog);
            }
            var orgCond = hasOrg ? " and OrganizeId=@org" : "";
            var n = Exec("update " + table + " set zt='0',LastModifierCode=@user,LastModifyTime=getdate() where zt='1' and " + codeCol + "=@code" + orgCond,
                SettDb.P("@user", user), SettDb.P("@code", code), SettDb.P("@org", org));
            return n > 0 ? ResponseBaseOld.Ok(new { catalog = catalog, code = code, deleted = n }, "Đã xóa danh mục (mềm)")
                         : ResponseBaseOld.Fail("Không có danh mục hiệu lực code=" + code);
        }

        private ResponseBaseOld SysConfigList(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "code") ?? "";
            var list = Q(@"select top 100 Id,Code,Name,Value,Memo,CreatorCode,CreateTime
from Sys_Config with(nolock) where OrganizeId=@org and zt='1'
and (@kw='' or Code like @like or Name like @like) order by px,Code",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld SysConfigSubmit(string org, string user, ParaData para)
        {
            var code = S(para, "code") ?? S(para, "Code"); var value = S(para, "value") ?? S(para, "Value");
            if (code == null || value == null) return ResponseBaseOld.Fail("Thiếu code/value cấu hình");
            var n = Exec(@"update Sys_Config set Value=@value,LastModifierCode=@user,LastModifyTime=getdate()
where OrganizeId=@org and zt='1' and Code=@code",
                SettDb.P("@value", value), SettDb.P("@user", user), SettDb.P("@org", org), SettDb.P("@code", code));
            return n > 0 ? ResponseBaseOld.Ok(new { code = code, updated = n }, "Đã cập nhật cấu hình hệ thống")
                         : ResponseBaseOld.Fail("Không tìm thấy cấu hình Code=" + code);
        }

        private ResponseBaseOld RegChargeQuery(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "xm") ?? S(para, "mzh") ?? "";
            var list = Q(@"select top 50 gh.mzh,gh.xm,gh.blh,gh.ks,gh.ys,gh.ghf,gh.zlf,gh.ghzt,gh.ghrq,
js.jsnm,js.zje,js.xjzf,js.fph,js.jszt
from mz_gh gh with(nolock)
left join mz_js js with(nolock) on js.ghnm=gh.ghnm and js.OrganizeId=gh.OrganizeId and js.zt='1'
where gh.OrganizeId=@org and gh.zt='1'
and (@kw='' or gh.xm like @like or gh.mzh=@kw or gh.blh=@kw)
order by gh.ghrq desc,gh.ghnm desc",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld DailySummary(string org, ParaData para)
        {
            var day = S(para, "ngay") ?? S(para, "kssj");
            var list = Q(@"select
(select count(*) from mz_gh with(nolock) where OrganizeId=@org and zt='1' and ghzt<>'2'
  and (@day is null or convert(varchar(10),ghrq,120)=@day)) dangKyKham,
(select count(*) from mz_js with(nolock) where OrganizeId=@org and zt='1' and jszt=1
  and (@day is null or convert(varchar(10),CreateTime,120)=@day)) quyetToanNgoaiTru,
(select isnull(sum(zje),0) from mz_js with(nolock) where OrganizeId=@org and zt='1' and jszt=1
  and (@day is null or convert(varchar(10),CreateTime,120)=@day)) doanhThuNgoaiTru,
(select count(*) from zy_brjbxx with(nolock) where OrganizeId=@org and zt='1' and zybz in ('0','1')) benhNhanNoiTru,
(select count(*) from zy_js with(nolock) where OrganizeId=@org and zt='1' and jszt='1'
  and (@day is null or convert(varchar(10),CreateTime,120)=@day)) quyetToanNoiTru,
(select isnull(sum(zje),0) from zy_js with(nolock) where OrganizeId=@org and zt='1' and jszt='1'
  and (@day is null or convert(varchar(10),CreateTime,120)=@day)) doanhThuNoiTru",
                SettDb.P("@org", org), SettDb.P("@day", day));
            return ResponseBaseOld.Ok(list[0]);
        }

        private ResponseBaseOld DoctorRanking(string org, ParaData para)
        {
            var list = Q(@"select top 50 isnull(gh.ys,'') ys, count(*) luotKham,
isnull(sum(js.zje),0) zje
from mz_gh gh with(nolock)
left join mz_js js with(nolock) on js.ghnm=gh.ghnm and js.OrganizeId=gh.OrganizeId and js.zt='1' and js.jszt=1
where gh.OrganizeId=@org and gh.zt='1' and gh.ghzt<>'2'
group by gh.ys order by zje desc, luotKham desc", SettDb.P("@org", org));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld VisitNum(string org, ParaData para, bool inpatient)
        {
            var sql = inpatient
                ? @"select convert(varchar(7),ryrq,120) thang, count(*) luot
from zy_brjbxx with(nolock) where OrganizeId=@org and zt='1' and ryrq is not null
group by convert(varchar(7),ryrq,120) order by thang desc"
                : @"select convert(varchar(7),ghrq,120) thang, count(*) luot
from mz_gh with(nolock) where OrganizeId=@org and zt='1' and ghzt<>'2'
group by convert(varchar(7),ghrq,120) order by thang desc";
            return ResponseBaseOld.Ok(Q(sql, SettDb.P("@org", org)));
        }

        private ResponseBaseOld StaffHourList(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? "";
            var list = Q(@"select top 50 therapistId,therapistName,count(*) soBanGhi,
sum(isnull(minutes,0)) tongPhut,sum(isnull(units,0)) tongDonVi
from TB_Sync_TreatmentServiceRecord with(nolock)
where zt='1' and (@kw='' or therapistName like @like or therapistId=@kw)
group by therapistId,therapistName order by tongPhut desc",
                SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld IssueTreatList(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "xm") ?? S(para, "blh") ?? "";
            var list = Q(@"select top 50 Id,patientId,patientName,patientType,serviceCode,serviceDescription,
serviceDate,therapistId,therapistName,minutes,units,clzt,zt,CreatedDate
from TB_Sync_TreatmentServiceRecord with(nolock)
where zt='1' and (@kw='' or patientName like @like or patientId=@kw)
order by serviceDate desc,CreatedDate desc",
                SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld IssueTreatInvolid(string org, string user, ParaData para)
        {
            var id = S(para, "Id") ?? S(para, "id") ?? S(para, "keyValue");
            if (id == null) return ResponseBaseOld.Fail("Thiếu Id bản ghi điều trị");
            var n = Exec("update TB_Sync_TreatmentServiceRecord set zt='0',ModifiedDate=getdate() where zt='1' and Id=@id",
                SettDb.P("@id", id));
            return n > 0 ? ResponseBaseOld.Ok(new { Id = id, invalidated = n }, "Đã hủy bản ghi phát hành điều trị")
                         : ResponseBaseOld.Fail("Không có bản ghi điều trị hiệu lực Id=" + id);
        }

        private ResponseBaseOld SysLogList(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "account") ?? "";
            var list = Q(@"select top 50 Id,Date,Account,NickName,Type,ModuleName,Result,Description,CreateTime
from Sys_Log with(nolock) where (OrganizeId=@org or OrganizeId is null)
and (@kw='' or Account=@kw or ModuleName like @like or Type=@kw)
order by CreateTime desc",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld DrgUploadList(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "zyh") ?? "";
            var list = Q(@"select top 50 id,setl_id,mdtrt_id,zyh,brxm,ryrq,cyrq,jsrq,ksdm,ksmc,ysdm,ysmc,jsqd_sclsh,jsqd_scrq
from drg_upload with(nolock) where (@kw='' or zyh=@kw or brxm like @like)
order by jsqd_scrq desc",
                SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }

    
        // ---- dot-157 phần 4 ----
        // Treatment/MicroPay đọc/Echarts/HospiterRes BHYT đọc/FilterIP/DbBackup đọc/
        // SysRole/OutPatient đọc/RegSchedule/TherapeutistCompleteList/
        // SysPatientMedicalRecord (xt_brlsbl/mx)/SiteStatistics (jgss_*).
        // Schema STG đã verify 2026-12-16: mz_gh_zlxmzh, Order_PayInfo/RefundInfo,
        // Sys_FilterIP, Sys_DbBackup, Gzyb_OutRYBL_21, mz_ghpb, xt_brlsbl(+mx),
        // jgss_srxx/srxxdetail/cbxx; Base: Sys_Role, xt_sfdl/nbsfdl/basfdl,
        // Sys_Duty, Sys_Items(+Detail), Sys_FailedCodeMessageMapp, xt_sfxm.
        // Không có bảng: G_yb_*_b, NonTreatment billing, Sys_Area, Sys_ShortcutMenu
        // -> không bịa. Stub gốc (ví/S03-S06/backup) trả Fail rõ ở Dispatch.
        private string BaseT(string t) { return "[" + _db.BaseDbName + "].dbo." + t; }

        private ResponseBaseOld TreatmentList(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "zhmc") ?? "";
            var list = Q(@"select top 100 Id,zhmc,zhcode,ord,zlxm,zlxmmc,price,zlxmpy,sfdl,CreatorCode,CreateTime
from mz_gh_zlxmzh with(nolock) where OrganizeId=@org and zt='1'
and (@kw='' or zhmc like @like or zhcode=@kw or zlxmmc like @like) order by zhcode,ord",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld TreatmentCode(string org, ParaData para)
        {
            var list = Q(@"select distinct zhcode,zhmc from mz_gh_zlxmzh with(nolock)
where OrganizeId=@org and zt='1' order by zhcode", SettDb.P("@org", org));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld TreatmentSubmit(string org, string user, ParaData para)
        {
            var zhcode = S(para, "zhcode"); var zlxmmc = S(para, "zlxmmc");
            if (zhcode == null || zlxmmc == null) return ResponseBaseOld.Fail("Thiếu zhcode/zlxmmc gói điều trị");
            decimal price; decimal.TryParse(S(para, "price") ?? "0", out price);
            var id = S(para, "Id") ?? S(para, "id");
            if (id != null)
            {
                var n = Exec(@"update mz_gh_zlxmzh set zhmc=@zhmc,zhcode=@zhcode,zlxm=@zlxm,zlxmmc=@zlxmmc,price=@price,sfdl=@sfdl,
LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and zt='1' and Id=@id",
                    SettDb.P("@zhmc", S(para, "zhmc") ?? ""), SettDb.P("@zhcode", zhcode), SettDb.P("@zlxm", S(para, "zlxm") ?? ""),
                    SettDb.P("@zlxmmc", zlxmmc), SettDb.P("@price", price), SettDb.P("@sfdl", S(para, "sfdl") ?? ""),
                    SettDb.P("@user", user), SettDb.P("@org", org), SettDb.P("@id", id));
                return n > 0 ? ResponseBaseOld.Ok(new { Id = id, updated = n }, "Đã cập nhật gói điều trị")
                             : ResponseBaseOld.Fail("Không có gói điều trị hiệu lực Id=" + id);
            }
            var dup = Q("select count(*) c from mz_gh_zlxmzh with(nolock) where OrganizeId=@org and zt='1' and zhcode=@zhcode and zlxmmc=@zlxmmc",
                SettDb.P("@org", org), SettDb.P("@zhcode", zhcode), SettDb.P("@zlxmmc", zlxmmc));
            if (Convert.ToInt32(dup[0]["c"]) > 0) return ResponseBaseOld.Fail("Gói điều trị đã tồn tại (zhcode+zlxmmc trùng, gốc bỏ qua dòng trùng)");
            var newId = Guid.NewGuid().ToString();
            Exec(@"insert into mz_gh_zlxmzh (OrganizeId,Id,zhmc,zhcode,ord,zlxm,zlxmmc,zt,price,CreatorCode,CreateTime,zlxmpy,sfdl)
values (@org,@id,@zhmc,@zhcode,0,@zlxm,@zlxmmc,'1',@price,@user,getdate(),@py,@sfdl)",
                SettDb.P("@org", org), SettDb.P("@id", newId), SettDb.P("@zhmc", S(para, "zhmc") ?? ""),
                SettDb.P("@zhcode", zhcode), SettDb.P("@zlxm", S(para, "zlxm") ?? ""), SettDb.P("@zlxmmc", zlxmmc),
                SettDb.P("@price", price), SettDb.P("@user", user), SettDb.P("@py", S(para, "zlxmpy") ?? ""), SettDb.P("@sfdl", S(para, "sfdl") ?? ""));
            return ResponseBaseOld.Ok(new { Id = newId, zhcode = zhcode }, "Đã thêm gói điều trị");
        }
        private ResponseBaseOld TreatmentDelete(string org, string user, ParaData para, bool byName)
        {
            string sql; SqlParameter[] ps;
            if (byName)
            {
                var mc = S(para, "zlxmmc") ?? S(para, "mc"); if (mc == null) return ResponseBaseOld.Fail("Thiếu zlxmmc cần xóa");
                sql = "update mz_gh_zlxmzh set zt='0',LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and zt='1' and zlxmmc=@mc";
                ps = new[] { SettDb.P("@user", user), SettDb.P("@org", org), SettDb.P("@mc", mc) };
            }
            else
            {
                var id = S(para, "Id") ?? S(para, "id"); if (id == null) return ResponseBaseOld.Fail("Thiếu Id cần xóa");
                sql = "update mz_gh_zlxmzh set zt='0',LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and zt='1' and Id=@id";
                ps = new[] { SettDb.P("@user", user), SettDb.P("@org", org), SettDb.P("@id", id) };
            }
            var n = Exec(sql, ps);
            return n > 0 ? ResponseBaseOld.Ok(new { deleted = n }, "Đã xóa gói điều trị (mềm zt=0)")
                         : ResponseBaseOld.Fail("Không có gói điều trị hiệu lực để xóa");
        }

        private ResponseBaseOld MicroPayList(string org, ParaData para, bool refund)
        {
            var kw = S(para, "keyword") ?? S(para, "out_trade_no") ?? S(para, "OutTradeNo") ?? "";
            var sql = refund
                ? @"select top 50 r.Id,r.OutTradeNo,r.TradeNo,r.Amount,r.RefundStatus,r.RefundReason,r.RefundDate,r.OutRequestNo,r.CreateTime
from Order_RefundInfo r with(nolock) inner join Order_PayInfo p with(nolock) on p.OutTradeNo=r.OutTradeNo and p.OrganizeId=@org
where r.zt='1' and (@kw='' or r.OutTradeNo=@kw or r.TradeNo=@kw) order by r.CreateTime desc"
                : @"select top 50 Id,OutTradeNo,TradeNo,Amount,OrderDate,PayType,PayStatus,PayAccount,TradeDesc,CreatorCode,CreateTime
from Order_PayInfo with(nolock) where OrganizeId=@org and zt='1'
and (@kw='' or OutTradeNo=@kw or TradeNo=@kw) order by CreateTime desc";
            return ResponseBaseOld.Ok(Q(sql, SettDb.P("@org", org), SettDb.P("@kw", kw)));
        }

        private ResponseBaseOld EchartsPerf(string org, ParaData para, bool byDay)
        {
            // Định nghĩa tự chọn ghi rõ: lượt đăng ký khám mz_gh (ghzt<>'2') theo
            // tháng (năm) hoặc theo ngày (năm-tháng) + bình quân/ngày. Công thức
            // vendor gốc không còn trong repo (service stub) — không khẳng định khớp.
            string sql;
            if (byDay)
            {
                var ym = S(para, "yearmonth") ?? ((S(para, "year") ?? DateTime.Now.Year.ToString()) + "-" + (S(para, "month") ?? DateTime.Now.Month.ToString()).PadLeft(2, '0'));
                sql = @"select convert(varchar(10),ghrq,120) ngay, count(*) tongLuot
from mz_gh with(nolock) where OrganizeId=@org and zt='1' and ghzt<>'2' and convert(varchar(7),ghrq,120)=@ym
group by convert(varchar(10),ghrq,120) order by ngay";
                return ResponseBaseOld.Ok(Q(sql, SettDb.P("@org", org), SettDb.P("@ym", ym)));
            }
            var year = S(para, "year") ?? DateTime.Now.Year.ToString();
            sql = @"select convert(varchar(7),ghrq,120) thang, count(*) tongLuot,
cast(count(*) as decimal(18,2))/day(eomonth(min(ghrq))) binhQuanNgay
from mz_gh with(nolock) where OrganizeId=@org and zt='1' and ghzt<>'2' and convert(varchar(4),ghrq,120)=@year
group by convert(varchar(7),ghrq,120) order by thang";
            return ResponseBaseOld.Ok(Q(sql, SettDb.P("@org", org), SettDb.P("@year", year)));
        }

        private ResponseBaseOld YbCatalogue(string org, ParaData para)
        {
            // Bảng G_yb_*_b gốc không tồn tại trong DB demo/STG; chỉ đọc bảng BHYT
            // thật có mặt, allowlist cố định không nhận tên bảng từ client tự do.
            var cat = (S(para, "catalog") ?? "rybl21").ToLowerInvariant();
            string sql;
            switch (cat)
            {
                case "rybl21":
                    sql = @"select top 50 prm_ykc010,prm_akc190,prm_aac001,prm_aac003,prm_aac002,prm_akc021,prm_akc023,jylsh,jyyzm
from Gzyb_OutRYBL_21 with(nolock) where OrganizeId=@org"; break;
                case "zdinfo":
                    sql = "select top 50 * from yb_zdinfo with(nolock)"; break;
                case "dic_sfdl":
                    sql = "select top 50 * from yb_upload_dic_sfdl with(nolock)"; break;
                case "dic_jx":
                    sql = "select top 50 * from yb_upload_dic_jx with(nolock)"; break;
                default:
                    return ResponseBaseOld.Fail("Danh mục BHYT ngoài allowlist (rybl21/zdinfo/dic_sfdl/dic_jx); bảng G_yb_*_b gốc không có trong DB: " + cat);
            }
            return ResponseBaseOld.Ok(Q(sql, SettDb.P("@org", org)));
        }
        private ResponseBaseOld BrxzByInsutype(string org, ParaData para)
        {
            var t = S(para, "insutype") ?? S(para, "xzlx") ?? "";
            var list = Q(@"select brxz,brxzmc,insutype,ybjylx,mzzybz from xt_brxz with(nolock)
where OrganizeId=@org and zt='1' and (@t='' or insutype=@t) order by px,brxz",
                SettDb.P("@org", org), SettDb.P("@t", t));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld Jyyzm(string org, ParaData para)
        {
            var jylsh = S(para, "jylsh"); if (jylsh == null) return ResponseBaseOld.Fail("Thiếu jylsh giao dịch BHYT");
            var list = Q(@"select prm_ykc010,jylsh,jyyzm from Gzyb_OutRYBL_21 with(nolock)
where OrganizeId=@org and jylsh=@jylsh", SettDb.P("@org", org), SettDb.P("@jylsh", jylsh));
            return list.Count > 0 ? ResponseBaseOld.Ok(list[0])
                                  : ResponseBaseOld.Fail("Không có giao dịch GuiAn chưa xác nhận jylsh=" + jylsh + " (demo trống thật)");
        }

        private ResponseBaseOld FilterIpList(ParaData para)
        {
            var kw = S(para, "keyword") ?? "";
            var list = Q(@"select top 100 Id,F_Type,F_StartIP,F_EndIP,F_Description,CreatorCode,CreateTime
from Sys_FilterIP with(nolock) where zt='1' and (@kw='' or F_StartIP like @like or F_Description like @like) order by px,CreateTime desc",
                SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld FilterIpSubmit(string user, ParaData para)
        {
            var start = S(para, "F_StartIP") ?? S(para, "startIp"); var end = S(para, "F_EndIP") ?? S(para, "endIp");
            if (start == null || end == null) return ResponseBaseOld.Fail("Thiếu F_StartIP/F_EndIP");
            var id = S(para, "Id") ?? S(para, "id");
            if (id != null)
            {
                var n = Exec(@"update Sys_FilterIP set F_Type=@type,F_StartIP=@start,F_EndIP=@end,F_Description=@desc,
LastModifierCode=@user,LastModifyTime=getdate() where zt='1' and Id=@id",
                    SettDb.P("@type", S(para, "F_Type") ?? "0"), SettDb.P("@start", start), SettDb.P("@end", end),
                    SettDb.P("@desc", S(para, "F_Description") ?? ""), SettDb.P("@user", user), SettDb.P("@id", id));
                return n > 0 ? ResponseBaseOld.Ok(new { Id = id, updated = n }, "Đã cập nhật dải IP lọc (chỉ quản lý danh mục, chưa có lớp trung gian đọc)")
                             : ResponseBaseOld.Fail("Không có bản ghi FilterIP Id=" + id);
            }
            var newId = Guid.NewGuid().ToString();
            Exec(@"insert into Sys_FilterIP (Id,F_Type,F_StartIP,F_EndIP,px,F_Description,CreateTime,CreatorCode,zt)
values (@id,@type,@start,@end,0,@desc,getdate(),@user,'1')",
                SettDb.P("@id", newId), SettDb.P("@type", S(para, "F_Type") ?? "0"), SettDb.P("@start", start),
                SettDb.P("@end", end), SettDb.P("@desc", S(para, "F_Description") ?? ""), SettDb.P("@user", user));
            return ResponseBaseOld.Ok(new { Id = newId }, "Đã thêm dải IP lọc (chỉ quản lý danh mục, chưa có lớp trung gian đọc)");
        }
        private ResponseBaseOld FilterIpDelete(string user, ParaData para)
        {
            var id = S(para, "Id") ?? S(para, "id"); if (id == null) return ResponseBaseOld.Fail("Thiếu Id FilterIP");
            var n = Exec("update Sys_FilterIP set zt='0',LastModifierCode=@user,LastModifyTime=getdate() where zt='1' and Id=@id",
                SettDb.P("@user", user), SettDb.P("@id", id));
            return n > 0 ? ResponseBaseOld.Ok(new { Id = id, deleted = n }, "Đã xóa dải IP lọc (mềm)")
                         : ResponseBaseOld.Fail("Không có bản ghi FilterIP hiệu lực Id=" + id);
        }

        private ResponseBaseOld DbBackupList(ParaData para)
        {
            var list = Q(@"select top 50 Id,F_BackupType,F_DbName,F_FileName,F_FileSize,F_FilePath,F_BackupTime,F_Description,CreateTime
from Sys_DbBackup with(nolock) order by CreateTime desc");
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld SysRoleList(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "roleName") ?? "";
            var list = Q(@"select top 100 Id,OrganizeId,Name,Code,Description,CreatorCode,CreateTime,
(select count(*) from " + BaseT("Sys_UserRole") + @" ur with(nolock) where ur.RoleId=r.Id and ur.zt='1') soUser,
(select count(*) from " + BaseT("Sys_RoleAuthorize") + @" ra with(nolock) where ra.RoleId=r.Id and ra.zt='1') soQuyen
from " + BaseT("Sys_Role") + @" r with(nolock)
where r.zt='1' and (r.OrganizeId=@org or r.OrganizeId='*' or r.OrganizeId is null)
and (@kw='' or r.Name like @like or r.Code=@kw) order by r.px,r.Name",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld SysRoleSubmit(string org, string user, ParaData para)
        {
            var name = S(para, "Name") ?? S(para, "roleName"); var code = S(para, "Code") ?? S(para, "jsbm");
            if (name == null || code == null) return ResponseBaseOld.Fail("Thiếu Name/Code vai trò");
            if (string.Equals(code, "Administrator", StringComparison.OrdinalIgnoreCase))
                return ResponseBaseOld.Fail("Không tạo/sửa vai trò Administrator qua Sett parity (guard gốc)");
            var id = S(para, "Id") ?? S(para, "id");
            if (id != null)
            {
                var n = Exec("update " + BaseT("Sys_Role") + @" set Name=@name,Description=@desc,LastModifierCode=@user,LastModifyTime=getdate()
where zt='1' and Id=@id and isnull(Code,'')<>'Administrator'",
                    SettDb.P("@name", name), SettDb.P("@desc", S(para, "Description") ?? ""),
                    SettDb.P("@user", user), SettDb.P("@id", id));
                return n > 0 ? ResponseBaseOld.Ok(new { Id = id, updated = n }, "Đã cập nhật vai trò (không đổi gán quyền, gán quyền ở SSO)")
                             : ResponseBaseOld.Fail("Không có vai trò hiệu lực Id=" + id);
            }
            var dup = Q("select count(*) c from " + BaseT("Sys_Role") + " with(nolock) where zt='1' and OrganizeId=@org and Code=@code",
                SettDb.P("@org", org), SettDb.P("@code", code));
            if (Convert.ToInt32(dup[0]["c"]) > 0) return ResponseBaseOld.Fail("Mã vai trò đã tồn tại: " + code);
            var newId = Guid.NewGuid().ToString();
            Exec("insert into " + BaseT("Sys_Role") + @" (Id,OrganizeId,Name,Code,Description,px,CreateTime,CreatorCode,zt)
values (@id,@org,@name,@code,@desc,0,getdate(),@user,'1')",
                SettDb.P("@id", newId), SettDb.P("@org", org), SettDb.P("@name", name), SettDb.P("@code", code),
                SettDb.P("@desc", S(para, "Description") ?? ""), SettDb.P("@user", user));
            return ResponseBaseOld.Ok(new { Id = newId, Code = code }, "Đã thêm vai trò (chưa gán quyền, gán quyền ở SSO)");
        }
        private ResponseBaseOld SysRoleDelete(string org, string user, ParaData para)
        {
            var id = S(para, "Id") ?? S(para, "id"); if (id == null) return ResponseBaseOld.Fail("Thiếu Id vai trò");
            var role = Q("select Code from " + BaseT("Sys_Role") + " with(nolock) where zt='1' and Id=@id", SettDb.P("@id", id));
            if (role.Count == 0) return ResponseBaseOld.Fail("Không có vai trò hiệu lực Id=" + id);
            if (string.Equals(Convert.ToString(role[0]["Code"]), "Administrator", StringComparison.OrdinalIgnoreCase))
                return ResponseBaseOld.Fail("Không xóa vai trò Administrator (guard gốc)");
            var used = Q("select count(*) c from " + BaseT("Sys_UserRole") + " with(nolock) where zt='1' and RoleId=@id", SettDb.P("@id", id));
            if (Convert.ToInt32(used[0]["c"]) > 0) return ResponseBaseOld.Fail("Vai trò đang gán cho người dùng, không xóa");
            var n = Exec("update " + BaseT("Sys_Role") + " set zt='0',LastModifierCode=@user,LastModifyTime=getdate() where zt='1' and Id=@id",
                SettDb.P("@user", user), SettDb.P("@id", id));
            // dot-477: pre-check nolock, n=0 (đã bị xóa mềm giữa chừng) phải Fail như pre-check.
            return n > 0 ? ResponseBaseOld.Ok(new { Id = id, deleted = n }, "Đã xóa vai trò (mềm)")
                         : ResponseBaseOld.Fail("Không có vai trò hiệu lực Id=" + id);
        }

        private ResponseBaseOld ZdList(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? "";
            var list = Q(@"select top 50 zdCode,zdmc,py from " + BaseT("xt_zd") + @" with(nolock)
where OrganizeId=@org and zt='1' and (@kw='' or zdmc like @like or zdCode=@kw) order by zdCode",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld OutpFees(string org, ParaData para, bool settled)
        {
            var mzh = S(para, "mzh") ?? S(para, "keyword") ?? "";
            var list = Q(@"select top 100 js.jsnm,gh.mzh,js.xm,js.zje,js.xjzf,js.fph,js.jszt,js.CreateTime
from mz_js js with(nolock) left join mz_gh gh with(nolock) on gh.ghnm=js.ghnm and gh.OrganizeId=js.OrganizeId
where js.OrganizeId=@org and js.zt='1' and (@mzh='' or gh.mzh=@mzh or js.xm like @like)
and js.jszt " + (settled ? "=1" : "<>1") + " order by js.CreateTime desc",
                SettDb.P("@org", org), SettDb.P("@mzh", mzh), SettDb.P("@like", "%" + mzh + "%"));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld LastSettle(string org, ParaData para)
        {
            var mzh = S(para, "mzh") ?? S(para, "keyword") ?? "";
            var list = Q(@"select top 1 js.jsnm,gh.mzh,js.xm,js.zje,js.xjzf,js.fph,js.jszt,js.CreateTime
from mz_js js with(nolock) left join mz_gh gh with(nolock) on gh.ghnm=js.ghnm and gh.OrganizeId=js.OrganizeId
where js.OrganizeId=@org and js.zt='1' and (@mzh='' or gh.mzh=@mzh) order by js.CreateTime desc",
                SettDb.P("@org", org), SettDb.P("@mzh", mzh));
            return list.Count > 0 ? ResponseBaseOld.Ok(list[0]) : ResponseBaseOld.Fail("Chưa có quyết toán ngoại trú nào");
        }
        private ResponseBaseOld Jzxh(string org, ParaData para)
        {
            var ks = S(para, "ks") ?? "";
            var list = Q(@"select ks, count(*) soDangKy, isnull(max(jzxh),0) jzxhLonNhat
from mz_gh with(nolock) where OrganizeId=@org and zt='1' and ghzt<>'2'
and convert(varchar(10),ghrq,120)=convert(varchar(10),getdate(),120) and (@ks='' or ks=@ks)
group by ks order by ks", SettDb.P("@org", org), SettDb.P("@ks", ks));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld RegSchedList(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "ks") ?? "";
            var list = Q(@"select top 100 ghpbId,ks,ys,zyi,zer,zsan,zsi,zwu,zlv,zri,px,ghlx,zlxm,mjzbz,CreatorCode,CreateTime
from mz_ghpb with(nolock) where OrganizeId=@org and zt='1' and (@kw='' or ks=@kw or ys=@kw) order by px,ks,ys",
                SettDb.P("@org", org), SettDb.P("@kw", kw));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld RegSchedSubmit(string org, string user, ParaData para)
        {
            var ks = S(para, "ks"); var ys = S(para, "ys");
            if (ks == null || ys == null) return ResponseBaseOld.Fail("Thiếu ks/ys lịch trực đăng ký");
            string D(string k) { return S(para, k) ?? "0"; }
            var id = S(para, "ghpbId") ?? S(para, "Id");
            if (id != null)
            {
                var n = Exec(@"update mz_ghpb set ks=@ks,ys=@ys,zyi=@zyi,zer=@zer,zsan=@zsan,zsi=@zsi,zwu=@zwu,zlv=@zlv,zri=@zri,
ghlx=@ghlx,mjzbz=@mjzbz,LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and zt='1' and ghpbId=@id",
                    SettDb.P("@ks", ks), SettDb.P("@ys", ys), SettDb.P("@zyi", D("zyi")), SettDb.P("@zer", D("zer")),
                    SettDb.P("@zsan", D("zsan")), SettDb.P("@zsi", D("zsi")), SettDb.P("@zwu", D("zwu")), SettDb.P("@zlv", D("zlv")),
                    SettDb.P("@zri", D("zri")), SettDb.P("@ghlx", S(para, "ghlx") ?? "0"), SettDb.P("@mjzbz", S(para, "mjzbz") ?? "1"),
                    SettDb.P("@user", user), SettDb.P("@org", org), SettDb.P("@id", id));
                return n > 0 ? ResponseBaseOld.Ok(new { ghpbId = id, updated = n }, "Đã cập nhật lịch trực đăng ký")
                             : ResponseBaseOld.Fail("Không có lịch trực hiệu lực ghpbId=" + id);
            }
            var newId = Convert.ToInt32(Q("select isnull(max(ghpbId),0)+1 id from mz_ghpb with(nolock)")[0]["id"]);
            Exec(@"insert into mz_ghpb (ghpbId,OrganizeId,ks,ys,zyi,zer,zsan,zsi,zwu,zlv,zri,zt,ghzb,CreatorCode,CreateTime,px,ghlx,zlxm,mjzbz)
values (@id,@org,@ks,@ys,@zyi,@zer,@zsan,@zsi,@zwu,@zlv,@zri,'1','',@user,getdate(),0,@ghlx,'',@mjzbz)",
                SettDb.P("@id", newId), SettDb.P("@org", org), SettDb.P("@ks", ks), SettDb.P("@ys", ys),
                SettDb.P("@zyi", D("zyi")), SettDb.P("@zer", D("zer")), SettDb.P("@zsan", D("zsan")), SettDb.P("@zsi", D("zsi")),
                SettDb.P("@zwu", D("zwu")), SettDb.P("@zlv", D("zlv")), SettDb.P("@zri", D("zri")),
                SettDb.P("@user", user), SettDb.P("@ghlx", S(para, "ghlx") ?? "0"), SettDb.P("@mjzbz", S(para, "mjzbz") ?? "1"));
            return ResponseBaseOld.Ok(new { ghpbId = newId }, "Đã thêm lịch trực đăng ký");
        }
        private ResponseBaseOld RegSchedDelete(string org, string user, ParaData para)
        {
            var id = S(para, "ghpbId") ?? S(para, "Id"); if (id == null) return ResponseBaseOld.Fail("Thiếu ghpbId");
            var n = Exec("update mz_ghpb set zt='0',LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and zt='1' and ghpbId=@id",
                SettDb.P("@user", user), SettDb.P("@org", org), SettDb.P("@id", id));
            return n > 0 ? ResponseBaseOld.Ok(new { ghpbId = id, deleted = n }, "Đã xóa lịch trực đăng ký (mềm)")
                         : ResponseBaseOld.Fail("Không có lịch trực hiệu lực ghpbId=" + id);
        }
        private ResponseBaseOld StaffByDuty(string org, ParaData para)
        {
            var duty = S(para, "dutyCode") ?? S(para, "DutyCode") ?? "";
            var list = Q(@"select top 100 gh,Name,DepartmentCode,zc DutyCode from " + BaseT("Sys_Staff") + @" with(nolock)
where OrganizeId=@org and zt='1' and (@duty='' or zc=@duty) order by gh",
                SettDb.P("@org", org), SettDb.P("@duty", duty));
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld RehabDoctors(string org, ParaData para)
        {
            var list = Q(@"select distinct therapistId,therapistName from TB_Sync_TreatmentServiceRecord with(nolock)
where zt='1' and therapistId is not null order by therapistName");
            return ResponseBaseOld.Ok(list);
        }

        private ResponseBaseOld MedRecordTree(string org, ParaData para)
        {
            var blh = S(para, "blh") ?? S(para, "keyword") ?? "";
            var list = Q(@"select top 100 b.Id,b.blh,b.rq,b.bz,b.CreatorCode,b.CreateTime,
(select count(*) from xt_brlsblmx mx with(nolock) where mx.blId=b.Id and mx.zt='1') soDinhKem
from xt_brlsbl b with(nolock) where b.OrganizeId=@org and b.zt='1' and (@blh='' or b.blh=@blh)
order by b.rq desc,b.CreateTime desc", SettDb.P("@org", org), SettDb.P("@blh", blh));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld MedRecordForm(string org, ParaData para)
        {
            var id = S(para, "Id") ?? S(para, "id") ?? S(para, "blId");
            if (id == null) return ResponseBaseOld.Fail("Thiếu Id hồ sơ bệnh án");
            var head = Q("select Id,blh,rq,bz,CreatorCode,CreateTime from xt_brlsbl with(nolock) where OrganizeId=@org and zt='1' and Id=@id",
                SettDb.P("@org", org), SettDb.P("@id", id));
            if (head.Count == 0) return ResponseBaseOld.Fail("Không có hồ sơ bệnh án Id=" + id);
            var detail = Q(@"select Id,blId,attachType,attachName,attachPath,CreatorCode,CreateTime
from xt_brlsblmx with(nolock) where OrganizeId=@org and zt='1' and blId=@id order by px,CreateTime",
                SettDb.P("@org", org), SettDb.P("@id", id));
            return ResponseBaseOld.Ok(new { record = head[0], attachments = detail });
        }
        private ResponseBaseOld MedRecordSubmit(string org, string user, ParaData para)
        {
            // Chỉ metadata hồ sơ + đính kèm (tên/đường dẫn); upload file multipart
            // gốc không qua ParityService JSON — ghi rõ, không giả lập file.
            var blh = S(para, "blh"); if (blh == null) return ResponseBaseOld.Fail("Thiếu blh hồ sơ bệnh án");
            var id = S(para, "Id") ?? S(para, "id");
            if (id == null)
            {
                id = Guid.NewGuid().ToString();
                Exec(@"insert into xt_brlsbl (Id,blh,OrganizeId,rq,bz,CreatorCode,CreateTime,px,zt)
values (@id,@blh,@org,isnull(@rq,getdate()),@bz,@user,getdate(),0,'1')",
                    SettDb.P("@id", id), SettDb.P("@blh", blh), SettDb.P("@org", org),
                    SettDb.P("@rq", S(para, "rq")), SettDb.P("@bz", S(para, "bz") ?? ""), SettDb.P("@user", user));
            }
            else
            {
                var n = Exec(@"update xt_brlsbl set blh=@blh,bz=@bz,LastModifierCode=@user,LastModifyTime=getdate()
where OrganizeId=@org and zt='1' and Id=@id",
                    SettDb.P("@blh", blh), SettDb.P("@bz", S(para, "bz") ?? ""), SettDb.P("@user", user),
                    SettDb.P("@org", org), SettDb.P("@id", id));
                if (n == 0) return ResponseBaseOld.Fail("Không có hồ sơ bệnh án Id=" + id);
            }
            var attachName = S(para, "attachName");
            if (attachName != null)
                Exec(@"insert into xt_brlsblmx (Id,blId,OrganizeId,attachType,attachName,attachPath,CreatorCode,CreateTime,px,zt)
values (@id,@blId,@org,@type,@name,@path,@user,getdate(),0,'1')",
                    SettDb.P("@id", Guid.NewGuid().ToString()), SettDb.P("@blId", id), SettDb.P("@org", org),
                    SettDb.P("@type", S(para, "attachType") ?? ""), SettDb.P("@name", attachName),
                    SettDb.P("@path", S(para, "attachPath") ?? ""), SettDb.P("@user", user));
            return ResponseBaseOld.Ok(new { Id = id, blh = blh }, "Đã lưu metadata hồ sơ bệnh án (upload file gốc chưa qua parity)");
        }
        private ResponseBaseOld MedRecordDelete(string org, string user, ParaData para)
        {
            var id = S(para, "Id") ?? S(para, "id"); if (id == null) return ResponseBaseOld.Fail("Thiếu Id hồ sơ bệnh án");
            Exec("update xt_brlsblmx set zt='0',LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and zt='1' and blId=@id",
                SettDb.P("@user", user), SettDb.P("@org", org), SettDb.P("@id", id));
            var n = Exec("update xt_brlsbl set zt='0',LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and zt='1' and Id=@id",
                SettDb.P("@user", user), SettDb.P("@org", org), SettDb.P("@id", id));
            return n > 0 ? ResponseBaseOld.Ok(new { Id = id, deleted = n }, "Đã xóa hồ sơ bệnh án (mềm, kèm đính kèm)")
                         : ResponseBaseOld.Fail("Không có hồ sơ bệnh án hiệu lực Id=" + id);
        }

        private ResponseBaseOld SiteStatList(ParaData para, bool detail)
        {
            if (detail)
            {
                var srxxId = S(para, "srxxId") ?? "";
                var d = Q(@"select top 100 Id,srxxId,dlCode,dlmc,mzsfje,mzzxje,zysfje,zyzxje,hssr,ce,tzsm,zsr,fcbl
from jgss_srxxdetail with(nolock) where zt='1' and (@id='' or srxxId=@id) order by dlCode",
                    SettDb.P("@id", srxxId));
                return ResponseBaseOld.Ok(d);
            }
            var list = Q(@"select top 100 Id,siteId,year,month,zsr,jgss,grsss,shzt,shr,shsj,mzsfzje,zysfzje,CreatorCode,CreateTime
from jgss_srxx with(nolock) where zt='1' order by year desc,month desc,CreateTime desc");
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld SiteStatApprove(string user, ParaData para)
        {
            var id = S(para, "Id") ?? S(para, "id"); var shzt = S(para, "shzt");
            if (id == null || shzt == null) return ResponseBaseOld.Fail("Thiếu Id/shzt duyệt thống kê trạm");
            var n = Exec(@"update jgss_srxx set shzt=@shzt,shr=@user,shsj=getdate(),LastModifierCode=@user,LastModifyTime=getdate()
where zt='1' and Id=@id", SettDb.P("@shzt", shzt), SettDb.P("@user", user), SettDb.P("@id", id));
            return n > 0 ? ResponseBaseOld.Ok(new { Id = id, shzt = shzt }, "Đã cập nhật trạng thái duyệt thống kê trạm")
                         : ResponseBaseOld.Fail("Không có bản ghi thống kê trạm Id=" + id);
        }
        private ResponseBaseOld SiteStatDelete(string user, ParaData para)
        {
            var id = S(para, "Id") ?? S(para, "id"); if (id == null) return ResponseBaseOld.Fail("Thiếu Id thống kê trạm");
            var n = Exec("update jgss_srxx set zt='0',LastModifierCode=@user,LastModifyTime=getdate() where zt='1' and Id=@id",
                SettDb.P("@user", user), SettDb.P("@id", id));
            return n > 0 ? ResponseBaseOld.Ok(new { Id = id, deleted = n }, "Đã xóa thống kê trạm (mềm)")
                         : ResponseBaseOld.Fail("Không có bản ghi thống kê trạm hiệu lực Id=" + id);
        }


        // ---- dot-158 phần 5 ----
        // Controller chưa chạm: DeanInquiry phân tích/báo cáo, danh sách/tra cứu,
        // truy xuất thuốc/vật tư, SystemManage còn lại, APILog/BarCode/OutBook/
        // ServerMonitoring/Signet/TherapistAdvice/RoleAuthorize/Print đọc, đơn hàng.
        // Domain DeanInquiry gốc là stub trả null (Stubs_DeanInquiryManage) nên
        // analytics dưới đây là tổng hợp THẬT từ mz_gh/mz_js/mz_cf/mz_cfmx/
        // zy_brjbxx/zy_js/zy_xmjfb/zy_ypjfb với định nghĩa ghi rõ trong SQL —
        // không khẳng định khớp công thức vendor. "Lợi nhuận/lãi lỗ" gốc không
        // có dữ liệu giá vốn trong DB nên chỉ trả doanh thu/số lượng thật.
        // Schema STG verify 2026-12-16 trước khi viết: cw_fp/cw_sj, xt_brsf*,
        // xt_sfxmtsbz, xt_fjsfdl, xt_xjzffs, Sys_DepartmentBinding, xt_sfmb,
        // xt_sfxmtj, xt_mldz, Sys_Module(+Button Sett), TTCataloguesComparison*,
        // xt_jesxtx, zls_zljy, mz_gh_book, order_info, mz_fpdy; Base xt_sfdl/
        // nbsfdl/basfdl, xt_sfxmjsnr, Sys_Duty/Items/ItemsDetail/Organize/Staff/
        // Department/User/RoleAuthorize/UserRole/StaffSignature/Report, xt_yp,
        // xt_sfxm, xt_bq/xt_cw. Không có bảng: xt_sffl, Sys_Area -> Fail rõ.
        // Mapping entity->bảng theo SugarTable Base (SysAgInsur=xt_nbsfdl,
        // SysMRChargeClass=xt_basfdl, SysChargeCategory/MajorClass=xt_sfdl,
        // SysCIRemindContent=xt_sfxmjsnr, SysCISpecialMark=xt_sfxmtsbz,
        // PatientCharacteristics=xt_brxz) và tên bảng Sett (SysPatiChargeAdd=
        // xt_brsffj phụ thu, Waiver=xt_brsfjm miễn giảm, Range=xt_brsffw phạm vi,
        // Logic=xt_brsfsf, SysChargeAddCateg=xt_fjsfdl, SysForCashPay=xt_xjzffs,
        // SysMSItemCompared=xt_mldz, ChargeTemplate=xt_sfmb,
        // SysChargeProjPriceAdj=xt_sfxmtj, MoneyUpperLimit=xt_jesxtx,
        // TherapistAdvice=zls_zljy, FinancialInvoice=cw_fp, Receipt=cw_sj).

        private string DateCond(ParaData para, string col, List<SqlParameter> ps)
        {
            var cond = "";
            var kssj = S(para, "kssj") ?? S(para, "ksrq") ?? S(para, "startDate");
            var jssj = S(para, "jssj") ?? S(para, "jsrq") ?? S(para, "endDate");
            if (kssj != null) { cond += " and " + col + ">=@kssj"; ps.Add(SettDb.P("@kssj", kssj)); }
            if (jssj != null) { cond += " and " + col + "<dateadd(day,1,@jssj)"; ps.Add(SettDb.P("@jssj", jssj)); }
            return cond;
        }

        private ResponseBaseOld Analytics158(string org, ParaData para, string action)
        {
            var ps = new List<SqlParameter> { SettDb.P("@org", org) };
            string sql;
            switch (action)
            {
                case "BusinessRanking_GetMzysgzl":
                case "OutpatientWorkload_GetYsgzl":
                    sql = "select top 50 isnull(gh.ys,'') ys,gh.ks,count(*) luotKham,isnull(sum(gh.ghf+gh.zlf),0) phiDangKy from mz_gh gh with(nolock) where gh.OrganizeId=@org and gh.zt='1' and gh.ghzt<>'2'"
                        + DateCond(para, "gh.ghrq", ps)
                        + (S(para, "ks") != null ? " and gh.ks=@ks" : "") + " group by gh.ys,gh.ks order by luotKham desc";
                    if (S(para, "ks") != null) ps.Add(SettDb.P("@ks", S(para, "ks")));
                    break;
                case "BusinessRanking_GetMzkssr":
                case "OutpatientBenefits_GetKSXYPM":
                    sql = "select top 50 gh.ks,count(*) jsCount,isnull(sum(js.zje),0) zje,isnull(sum(js.xjzf),0) xjzf from mz_js js with(nolock) inner join mz_gh gh with(nolock) on gh.ghnm=js.ghnm and gh.OrganizeId=js.OrganizeId and gh.zt='1' where js.OrganizeId=@org and js.zt='1' and js.jszt=1"
                        + DateCond(para, "js.CreateTime", ps) + " group by gh.ks order by zje desc";
                    break;
                case "BusinessRanking_GetZyywks":
                case "HospitalizationWorkload_DepartmentWorkload":
                    sql = "select top 50 zy.ks,count(distinct zy.zyh) benhNhan,count(js.jsnm) jsCount,isnull(sum(js.zje),0) zje from zy_brjbxx zy with(nolock) left join zy_js js with(nolock) on js.zyh=zy.zyh and js.OrganizeId=zy.OrganizeId and js.zt='1' and js.jszt='1' where zy.OrganizeId=@org and zy.zt='1'"
                        + DateCond(para, "zy.ryrq", ps) + " group by zy.ks order by zje desc,benhNhan desc";
                    break;
                case "BusinessRanking_GetYsyw":
                case "HospitalizationWorkload_StaffWorkload":
                    sql = "select top 50 ys,count(*) dongPhi,isnull(sum(je),0) zje from (select ys,dj*sl je from zy_xmjfb with(nolock) where OrganizeId=@org and zt='1' union all select ys,dj*sl from zy_ypjfb with(nolock) where OrganizeId=@org and zt='1') t group by ys order by zje desc";
                    break;
                case "DailyUpdates_GetQysr":
                case "DataAnalysis_GetSummary":
                    sql = @"select
(select isnull(sum(zje),0) from mz_js with(nolock) where OrganizeId=@org and zt='1' and jszt=1) doanhThuNgoaiTru,
(select count(*) from mz_js with(nolock) where OrganizeId=@org and zt='1' and jszt=1) quyetToanNgoaiTru,
(select isnull(sum(zje),0) from zy_js with(nolock) where OrganizeId=@org and zt='1' and jszt='1') doanhThuNoiTru,
(select count(*) from zy_js with(nolock) where OrganizeId=@org and zt='1' and jszt='1') quyetToanNoiTru,
(select count(*) from mz_gh with(nolock) where OrganizeId=@org and zt='1' and ghzt<>'2') dangKyKham,
(select count(*) from zy_brjbxx with(nolock) where OrganizeId=@org and zt='1' and zybz in ('0','1')) benhNhanNoiTru";
                    break;
                case "DailyUpdates_GetJRDTBanner":
                case "DailyUpdates_GetJrdt":
                    var ngay = S(para, "ngay") ?? DateTime.Now.ToString("yyyy-MM-dd");
                    ps.Add(SettDb.P("@ngay", ngay));
                    sql = @"select @ngay ngay,
(select count(*) from mz_gh with(nolock) where OrganizeId=@org and zt='1' and ghzt<>'2' and convert(varchar(10),ghrq,120)=@ngay) dangKyKham,
(select count(*) from mz_cf with(nolock) where OrganizeId=@org and zt='1' and convert(varchar(10),CreateTime,120)=@ngay) donThuoc,
(select isnull(sum(zje),0) from mz_js with(nolock) where OrganizeId=@org and zt='1' and jszt=1 and convert(varchar(10),CreateTime,120)=@ngay) doanhThuNgoaiTru,
(select count(*) from zy_brjbxx with(nolock) where OrganizeId=@org and zt='1' and convert(varchar(10),ryrq,120)=@ngay) nhapVien,
(select count(*) from zy_brjbxx with(nolock) where OrganizeId=@org and zt='1' and zybz in ('0','1')) benhNhanNoiTru";
                    break;
                case "DailyUpdates_GetMzcf":
                    sql = "select cf.cflx,cf.cflxmc,count(*) soDon,isnull(sum(cf.zje),0) zje from mz_cf cf with(nolock) where cf.OrganizeId=@org and cf.zt='1'"
                        + DateCond(para, "cf.CreateTime", ps) + " group by cf.cflx,cf.cflxmc order by soDon desc";
                    break;
                case "DailyUpdates_GetMzfy":
                    sql = "select js.brxz,count(*) jsCount,isnull(sum(js.zje),0) zje,isnull(sum(js.zlfy),0) zlfy,isnull(sum(js.zffy),0) zffy,isnull(sum(js.xjzf),0) xjzf from mz_js js with(nolock) where js.OrganizeId=@org and js.zt='1' and js.jszt=1"
                        + DateCond(para, "js.CreateTime", ps) + " group by js.brxz order by zje desc";
                    break;
                case "DailyUpdates_GetZyzcl":
                    sql = "select (select count(*) from " + BaseT("xt_cw") + @" with(nolock) where OrganizeId=@org and zt='1') tongGiuong,
(select count(*) from zy_brjbxx with(nolock) where OrganizeId=@org and zt='1' and zybz in ('0','1')) benhNhanNoiTru,
case when (select count(*) from " + BaseT("xt_cw") + @" with(nolock) where OrganizeId=@org and zt='1')=0 then 0
else cast((select count(*) from zy_brjbxx with(nolock) where OrganizeId=@org and zt='1' and zybz in ('0','1')) as decimal(18,2))/(select count(*) from " + BaseT("xt_cw") + " with(nolock) where OrganizeId=@org and zt='1') end tyLeLapDay";
                    break;
                case "DailyUpdates_GetMzghtj":
                case "OutpatientWorkload_GetMzksgzl":
                    sql = "select gh.ks,count(*) luotKham,isnull(sum(gh.ghf+gh.zlf),0) phiDangKy from mz_gh gh with(nolock) where gh.OrganizeId=@org and gh.zt='1' and gh.ghzt<>'2'"
                        + DateCond(para, "gh.ghrq", ps) + " group by gh.ks order by luotKham desc";
                    break;
                case "DailyUpdates_GetZyhztj":
                    sql = "select zy.zybz,zy.ks,count(*) benhNhan from zy_brjbxx zy with(nolock) where zy.OrganizeId=@org and zy.zt='1' group by zy.zybz,zy.ks order by zy.zybz,benhNhan desc";
                    break;
                case "DrugTracking_GetDrugTracking":
                case "DrugTracking_Profitandlossranking":
                case "OutpatientBenefits_GetMzxymx":
                    if ((S(para, "type") ?? "") == "zy")
                        sql = "select top 50 yp,count(*) dongPhi,isnull(sum(sl),0) tongSl,isnull(sum(dj*sl),0) zje from zy_ypjfb with(nolock) where OrganizeId=@org and zt='1' group by yp order by zje desc";
                    else
                        sql = "select top 50 mx.yp,mx.dl,count(*) dongPhi,isnull(sum(mx.sl),0) tongSl,isnull(sum(mx.je),0) zje from mz_cfmx mx with(nolock) where mx.OrganizeId=@org and mx.zt='1'"
                            + DateCond(para, "mx.CreateTime", ps) + " group by mx.yp,mx.dl order by zje desc";
                    break;
                case "DrugTracking_DoctorBillingRanking":
                case "OutpatientBenefits_GetYsxy":
                    ps.Add(SettDb.P("@yp", S(para, "Ypcode") ?? S(para, "yp") ?? ""));
                    sql = "select top 50 cf.ys,cf.ysmc,count(*) dongPhi,isnull(sum(mx.je),0) zje from mz_cfmx mx with(nolock) inner join mz_cf cf with(nolock) on cf.cfnm=mx.cfnm and cf.OrganizeId=mx.OrganizeId and cf.zt='1' where mx.OrganizeId=@org and mx.zt='1' and (@yp='' or mx.yp=@yp)"
                        + DateCond(para, "mx.CreateTime", ps) + " group by cf.ys,cf.ysmc order by zje desc";
                    break;
                case "ConsumableTracking_Consumablestatistics":
                case "ConsumableTracking_ProfitandlossrankingHC":
                case "HospitalizationWorkload_Consumablestatistics":
                    sql = "select top 50 sfxm,dl,count(*) dongPhi,isnull(sum(sl),0) tongSl,isnull(sum(dj*sl),0) zje from zy_xmjfb with(nolock) where OrganizeId=@org and zt='1' group by sfxm,dl order by zje desc";
                    break;
                case "ConsumableTracking_DoctorBillingJHCRanking":
                    ps.Add(SettDb.P("@sfxm", S(para, "sfxmdm") ?? S(para, "sfxm") ?? ""));
                    sql = "select top 50 ys,ysmc,count(*) dongPhi,isnull(sum(dj*sl),0) zje from zy_xmjfb with(nolock) where OrganizeId=@org and zt='1' and (@sfxm='' or sfxm=@sfxm) group by ys,ysmc order by zje desc";
                    break;
                case "HospitalizationWorkload_ConsumePersonNumber":
                    sql = "select ks,count(distinct zyh) benhNhan,count(*) dongPhi,isnull(sum(dj*sl),0) zje from zy_xmjfb with(nolock) where OrganizeId=@org and zt='1' group by ks order by benhNhan desc";
                    break;
                case "InpatientCostAnalysis_GetTitleData":
                    sql = @"select (select count(*) from zy_js with(nolock) where OrganizeId=@org and zt='1' and jszt='1') jsCount,
(select isnull(sum(zje),0) from zy_js with(nolock) where OrganizeId=@org and zt='1' and jszt='1') zje,
(select isnull(avg(zje),0) from zy_js with(nolock) where OrganizeId=@org and zt='1' and jszt='1') binhQuan,
(select count(*) from zy_brjbxx with(nolock) where OrganizeId=@org and zt='1' and zybz in ('0','1')) benhNhanNoiTru";
                    break;
                case "InpatientCostAnalysis_ZYFYFX_KSFYFXDTO":
                    sql = "select top 50 ks,count(*) dongPhi,isnull(sum(je),0) zje from (select ks,dj*sl je from zy_xmjfb with(nolock) where OrganizeId=@org and zt='1' union all select ks,dj*sl from zy_ypjfb with(nolock) where OrganizeId=@org and zt='1') t group by ks order by zje desc";
                    break;
                case "InpatientCostAnalysis_GetCYHZFYFData":
                    sql = "select js.brxz,count(*) jsCount,isnull(sum(js.zje),0) zje,isnull(sum(js.xjzf),0) xjzf,isnull(avg(js.zyts),0) ngayNamTrungBinh from zy_js js with(nolock) where js.OrganizeId=@org and js.zt='1' and js.jszt='1'"
                        + DateCond(para, "js.CreateTime", ps) + " group by js.brxz order by zje desc";
                    break;
                case "InpatientCostAnalysis_GetCYHZFYFTJData":
                    sql = "select convert(varchar(7),js.CreateTime,120) thang,count(*) jsCount,isnull(sum(js.zje),0) zje from zy_js js with(nolock) where js.OrganizeId=@org and js.zt='1' and js.jszt='1' group by convert(varchar(7),js.CreateTime,120) order by thang desc";
                    break;
                case "OutpatientBenefits_GetLsqs":
                case "HighchartsCommon_GetSalaryNumCompared":
                    // "Salary" gốc hiểu là thu nhập/doanh thu: mz_js+zy_js theo tháng,
                    // kèm tháng trước để so sánh. Không có bảng lương trong DB.
                    sql = @"select thang,isnull(sum(zje),0) zje,lag(isnull(sum(zje),0)) over (order by thang) thangTruoc from (
select convert(varchar(7),CreateTime,120) thang,zje from mz_js with(nolock) where OrganizeId=@org and zt='1' and jszt=1
union all select convert(varchar(7),CreateTime,120),zje from zy_js with(nolock) where OrganizeId=@org and zt='1' and jszt='1') t group by thang order by thang desc";
                    break;
                case "OutpatientComprehensiveAnalysis_GetTitleData":
                    sql = @"select (select count(*) from mz_gh with(nolock) where OrganizeId=@org and zt='1' and ghzt<>'2') dangKyKham,
(select count(*) from mz_cf with(nolock) where OrganizeId=@org and zt='1') donThuoc,
(select isnull(sum(zje),0) from mz_js with(nolock) where OrganizeId=@org and zt='1' and jszt=1) doanhThu,
(select case when count(*)=0 then 0 else isnull(sum(zje),0)/count(*) end from mz_js with(nolock) where OrganizeId=@org and zt='1' and jszt=1) binhQuanLuot";
                    break;
                case "OutpatientComprehensiveAnalysis_GetMzhzfx":
                    sql = "select gh.ks,gh.brxz,count(*) luotKham,isnull(sum(js.zje),0) zje from mz_gh gh with(nolock) left join mz_js js with(nolock) on js.ghnm=gh.ghnm and js.OrganizeId=gh.OrganizeId and js.zt='1' and js.jszt=1 where gh.OrganizeId=@org and gh.zt='1' and gh.ghzt<>'2'"
                        + DateCond(para, "gh.ghrq", ps) + " group by gh.ks,gh.brxz order by luotKham desc";
                    break;
                case "OutpatientCostAnalysis_GetMzfyflfx":
                case "ExpenseManage_GetSummary":
                    sql = "select mx.dl,count(*) dongPhi,isnull(sum(mx.je),0) zje from mz_cfmx mx with(nolock) where mx.OrganizeId=@org and mx.zt='1'"
                        + DateCond(para, "mx.CreateTime", ps) + " group by mx.dl order by zje desc";
                    break;
                case "OutpatientCostAnalysis_GetMzfyflfx_tb":
                    sql = "select convert(varchar(7),mx.CreateTime,120) thang,mx.dl,isnull(sum(mx.je),0) zje from mz_cfmx mx with(nolock) where mx.OrganizeId=@org and mx.zt='1' group by convert(varchar(7),mx.CreateTime,120),mx.dl order by thang desc,zje desc";
                    break;
                case "OutpatientCostAnalysis_GetHzrjfyfx":
                    sql = "select convert(varchar(7),js.CreateTime,120) thang,count(*) jsCount,isnull(sum(js.zje),0) zje,isnull(avg(js.zje),0) binhQuanBenhNhan from mz_js js with(nolock) where js.OrganizeId=@org and js.zt='1' and js.jszt=1 group by convert(varchar(7),js.CreateTime,120) order by thang desc";
                    break;
                case "OutpatientCostAnalysis_GetHzrjfyfx_tb":
                    sql = "select gh.ks,count(*) jsCount,isnull(sum(js.zje),0) zje,isnull(avg(js.zje),0) binhQuanBenhNhan from mz_js js with(nolock) inner join mz_gh gh with(nolock) on gh.ghnm=js.ghnm and gh.OrganizeId=js.OrganizeId and gh.zt='1' where js.OrganizeId=@org and js.zt='1' and js.jszt=1 group by gh.ks order by binhQuanBenhNhan desc";
                    break;
                default:
                    return ResponseBaseOld.Fail("Analytics parity không tồn tại: " + action);
            }
            var list = Q(sql, ps.ToArray());
            // Endpoint tổng hợp 1 dòng trả object, còn lại trả list như gốc.
            if (action.EndsWith("GetQysr") || action.EndsWith("GetSummary") || action.EndsWith("GetJRDTBanner")
                || action.EndsWith("GetJrdt") || action.EndsWith("GetZyzcl") || action.EndsWith("GetTitleData"))
                return ResponseBaseOld.Ok(list.Count > 0 ? (object)list[0] : new Dictionary<string, object>());
            return ResponseBaseOld.Ok(list);
        }

        // ---- generic catalog CRUD dot-158 (allowlist bảng/cột cố định) ----
        private class CatCfg158
        {
            public string Table; public string IdCol; public string Cols; public string Search;
            public int OrgMode; // 1=OrganizeId=@org, 0=không org
            public string IdKind; // guid/intmax/code/identity
            public string Defaults; public bool Audit = true; // col=value;... @org/@user/@now hoặc literal
            public CatCfg158(string t, string id, string cols, string search, int org, string kind, string defs)
            { Table = t; IdCol = id; Cols = cols; Search = search; OrgMode = org; IdKind = kind; Defaults = defs; }
        }
        private CatCfg158 CatCfg(string key)
        {
            switch (key)
            {
                case "brxz": return new CatCfg158("xt_brxz", "brxzbh", "brxzbh,brxz,brxzmc,py,pzbz,mzzybz,px", "brxz,brxzmc", 1, "intmax", "py=;pzbz=0;mzzybz=0;brxz=;brxzmc=");
                case "sfdlbase2": return new CatCfg158(BaseT("xt_sfdl"), "dlCode", "dlCode,dlmc,py,mzzybz,px", "dlCode,dlmc", 1, "code", "py=;mzzybz=0;mzprintreportcode=;mzprintbillcode=;dlmc=");
                case "nbsfdl2": return new CatCfg158(BaseT("xt_nbsfdl"), "dlCode", "dlCode,dlmc,py,mzzybz,px", "dlCode,dlmc", 1, "code", "py=;mzzybz=0;dlmc=");
                case "basfdl2": return new CatCfg158(BaseT("xt_basfdl"), "dlCode", "dlCode,dlmc,py,px", "dlCode,dlmc", 1, "code", "py=;dlmc=");
                case "fjsfdl": return new CatCfg158("xt_fjsfdl", "dlbh", "dlbh,dl,dlmc,py,mzzybz,px", "dl,dlmc", 1, "intmax", "py=;mzzybz=0;dl=");
                case "xjzffs": return new CatCfg158("xt_xjzffs", "xjzffsbh", "xjzffsbh,xjzffs,xjzffsmc,px", "xjzffs,xjzffsmc", 0, "intmax", "xjzffs=;xjzffsmc=");
                case "sfxmjsnr": return new CatCfg158(BaseT("xt_sfxmjsnr"), "sfxjsnrId", "sfxjsnrId,sfxmCode,mzjsnr,zyjsnr,mzjsjb,zyjsjb,px", "sfxmCode,mzjsnr,zyjsnr", 1, "identity", "sfxmCode=;mzjsnr=;zyjsnr=;mzjsjb=0;zyjsjb=0");
                case "sfxmtsbz": return new CatCfg158("xt_sfxmtsbz", "sfxmtsbzbh", "sfxmtsbzbh,brxz,sfxm,px", "brxz,sfxm", 1, "intmax", "brxz=;sfxm=");
                case "brsffj": return new CatCfg158("xt_brsffj", "brsffjbh", "brsffjbh,brxz,fjxsdl,fwfbl,dl,sfxm,px", "brxz,dl,sfxm", 1, "intmax", "brxz=;fwfbl=0;dl=;sfxm=");
                case "brsfjm": return new CatCfg158("xt_brsfjm", "brsfjmbh", "brsfjmbh,brxz,dl,sfxm,jmbl,px", "brxz,dl,sfxm", 1, "intmax", "brxz=;dl=;jmbl=0");
                case "brsffw": return new CatCfg158("xt_brsffw", "brsffwbh", "brsffwbh,brxz,dl,sfxm,yp,px", "brxz,dl,sfxm,yp", 1, "intmax", "brxz=;dl=;sfxm=;yp=");
                case "brsfsf": return new CatCfg158("xt_brsfsf", "brsfsfbh", "brsfsfbh,brxz,dl,sfxm,sfjb,fyfw,zfbl,zfxz,fysx,mzzybz,px", "brxz,dl,sfxm", 1, "intmax", "brxz=;sfxm=;sfjb=0;fyfw=0;zfbl=0;zfxz=0;fysx=0;mzzybz=0");
                case "deptbind": return new CatCfg158("Sys_DepartmentBinding", "bddm", "bddm,ks,ksmc,gh,xm,xb,zjlx,zjh,px", "bddm,ks,ksmc,gh,xm", 1, "code", "ks=;ksmc=;gh=;xm=");
                case "sfmb": return new CatCfg158("xt_sfmb", "sfmbbh", "sfmbbh,sfmb,sfmbmc,mzzybz,kffw,ks,py,yfdm,yfmc,px", "sfmb,sfmbmc,ks", 1, "code", "sfmb=;mzzybz=0;kffw=0");
                case "sfxmtj": return new CatCfg158("xt_sfxmtj", "tjbh", "tjbh,sfxm,sfxmmc,dj,zfbl,zfxz,zxbz,zxrq,ddsxrq,sxbz,px", "sfxm,sfxmmc", 1, "intmax", "sfxm=;sfxmmc=;dj=0;zxbz=0;zxrq=@now;ddsxrq=@now;CreatorName=@user");
                case "mldz": return new CatCfg158("xt_mldz", "Id", "Id,Code,gjybdm,name,type,isdz", "Code,gjybdm,name", 1, "identity", "Code=;gjybdm=;name=;type=") { Audit = false };
                case "module": return new CatCfg158("Sys_Module", "Id", "Id,ParentId,Name,EnName,Code,Icon,UrlAddress,Target,px,Description,AppId,OrganizeId", "Name,Code,UrlAddress", 1, "guid", "Name=");
                case "modulebutton": return new CatCfg158("Sys_ModuleButton", "Id", "Id,ModuleId,Name,Code,UrlAddress,Description,px", "Name,Code,ModuleId", 0, "guid", "ModuleId=;Name=");
                case "duty2": return new CatCfg158(BaseT("Sys_Duty"), "Id", "Id,Name,Code,Description,px", "Name,Code", 0, "guid", "Name=;Code=");
                case "itemsdetail": return new CatCfg158(BaseT("Sys_ItemsDetail"), "Id", "Id,TopOrganizeId,ItemId,ParentId,Name,Code,Description,px", "Name,Code,ItemId", 1, "guid", "TopOrganizeId=@org;ItemId=;Name=;Code=");
                case "items": return new CatCfg158(BaseT("Sys_Items"), "Id", "Id,ParentId,Name,Code,Description,px", "Name,Code", 0, "guid", "Name=;Code=");
                case "ttmain": return new CatCfg158("TTCataloguesComparisonMain", "Id", "Id,Code,TTCode,TTMark,Description,px", "Code,TTCode,TTMark", 1, "guid", "Code=;TTCode=;TTMark=");
                case "ttdetail": return new CatCfg158("TTCataloguesComparisonDetail", "Id", "Id,MainId,Code,Name,TTCode,TTName,TTExplain,px", "Code,Name,TTCode,MainId", 1, "guid", "MainId=;Code=;TTCode=");
                case "cwfp": return new CatCfg158("cw_fp", "fpdm", "fpdm,szm,qsfph,jsfph,dqfph,lyrq,lyry,px,is_del", "fpdm,szm,lyry", 1, "code", "qsfph=0;jsfph=0;dqfph=0;lyrq=@now;lyry=@user");
                case "cwsj": return new CatCfg158("cw_sj", "cwsjId", "cwsjId,ry,szm,qssjh,dqsjh,jssjh,px", "cwsjId,ry,szm", 1, "guid", "ry=@user;qssjh=0;dqsjh=0");
                case "jesxtx": return new CatCfg158("xt_jesxtx", "sxtxId", "sxtxId,ks,ys,jesx,reminderType,px", "ks,ys", 1, "guid", "reminderType=0");
                case "zljy": return new CatCfg158("zls_zljy", "jyId", "jyId,blh,brlx,mzzyh,itemCode,mczll,sl,pc,zxksdm,bz,zhbz,bw,ts,kflb", "blh,mzzyh,itemCode", 1, "guid", "blh=;mzzyh=;itemCode=");
                default: return null;
            }
        }
        private string OrgCond158(CatCfg158 c) { return c.OrgMode == 1 ? " and OrganizeId=@org" : ""; }
        private ResponseBaseOld Generic158(string org, string user, ParaData para, string cfgKey, string op)
        {
            var c = CatCfg(cfgKey);
            if (c == null) return ResponseBaseOld.Fail("Danh mục parity không tồn tại: " + cfgKey);
            var cols = c.Cols.Split(',');
            if (op == "list")
            {
                var kw = S(para, "keyword") ?? S(para, "name") ?? "";
                var search = string.Join(" or ", System.Linq.Enumerable.Select(c.Search.Split(','), s => "cast(" + s + " as varchar(200)) like @like"));
                var extra = "";
                var ps = new List<SqlParameter> { SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%") };
                // Lọc phụ theo khóa ngoại thường dùng ở gốc (moduleId/itemId/MainId/dl/brxz/ks)
                foreach (var fk in new[] { "ModuleId", "moduleId", "ItemId", "itemId", "MainId", "mainId", "dl", "brxz", "ks", "ParentId" })
                {
                    var v = S(para, fk);
                    if (v != null && System.Linq.Enumerable.Contains(cols, fk, StringComparer.OrdinalIgnoreCase))
                    { extra += " and " + fk + "=@fk_" + fk; ps.Add(SettDb.P("@fk_" + fk, v)); }
                }
                var list = Q("select top 100 " + c.Cols + " from " + c.Table + " with(nolock) where zt='1'"
                    + OrgCond158(c) + " and (@kw='' or " + search + ")" + extra
                    + " order by " + c.IdCol, ps.ToArray());
                return ResponseBaseOld.Ok(list);
            }
            var idVal = S(para, c.IdCol) ?? S(para, "Id") ?? S(para, "id") ?? S(para, "keyValue");
            if (op == "form")
            {
                if (idVal == null) return ResponseBaseOld.Ok(new List<Dictionary<string, object>>());
                var list = Q("select top 1 " + c.Cols + " from " + c.Table + " with(nolock) where zt='1'"
                    + OrgCond158(c) + " and cast(" + c.IdCol + " as varchar(100))=@id",
                    SettDb.P("@org", org), SettDb.P("@id", idVal));
                return ResponseBaseOld.Ok(list);
            }
            if (op == "delete")
            {
                if (idVal == null) return ResponseBaseOld.Fail("Thiếu " + c.IdCol + " cần xóa");
                var n = Exec("update " + c.Table + " set zt='0'" + (c.Audit ? ",LastModifierCode=@user,LastModifyTime=getdate()" : "") + " where zt='1'"
                    + OrgCond158(c) + " and cast(" + c.IdCol + " as varchar(100))=@id",
                    SettDb.P("@user", user), SettDb.P("@org", org), SettDb.P("@id", idVal));
                return n > 0 ? ResponseBaseOld.Ok(new { id = idVal, deleted = n }, "Đã xóa (mềm zt=0)")
                             : ResponseBaseOld.Fail("Không có bản ghi hiệu lực " + c.IdCol + "=" + idVal);
            }
            // submit: upsert theo IdCol, chỉ cột trong allowlist Cols/Defaults
            var provided = new Dictionary<string, string>();
            foreach (var col in cols)
            {
                if (col == c.IdCol || col == "OrganizeId") continue;
                var v = S(para, col);
                if (v != null) provided[col] = v;
            }
            if (idVal != null)
            {
                var exist = Q("select count(*) c from " + c.Table + " with(nolock) where zt='1'"
                    + OrgCond158(c) + " and cast(" + c.IdCol + " as varchar(100))=@id",
                    SettDb.P("@org", org), SettDb.P("@id", idVal));
                if (Convert.ToInt32(exist[0]["c"]) > 0)
                {
                    if (provided.Count == 0) return ResponseBaseOld.Fail("Không có trường nào để cập nhật");
                    var sets = string.Join(",", System.Linq.Enumerable.Select(provided.Keys, k => k + "=@" + k));
                    var ps = new List<SqlParameter> { SettDb.P("@user", user), SettDb.P("@org", org), SettDb.P("@id", idVal) };
                    foreach (var kv in provided) ps.Add(SettDb.P("@" + kv.Key, kv.Value));
                    int n;
                    try { n = Exec("update " + c.Table + " set " + sets + (c.Audit ? ",LastModifierCode=@user,LastModifyTime=getdate()" : "") + " where zt='1'"
                        + OrgCond158(c) + " and cast(" + c.IdCol + " as varchar(100))=@id", ps.ToArray()); }
                    catch (SqlException ex) { return ResponseBaseOld.Fail("Không cập nhật được (dữ liệu vượt độ dài cột?): " + ex.Message); }
                    // dot-477: exist check nolock, n=0 phải Fail như nhánh delete của Generic158.
                    return n > 0 ? ResponseBaseOld.Ok(new { id = idVal, updated = n }, "Đã cập nhật")
                                 : ResponseBaseOld.Fail("Không có bản ghi hiệu lực " + c.IdCol + "=" + idVal);
                }
            }
            // insert
            var values = new Dictionary<string, object>();
            foreach (var d in (c.Defaults ?? "").Split(new[] { ';' }, StringSplitOptions.RemoveEmptyEntries))
            {
                var kv = d.Split(new[] { '=' }, 2);
                values[kv[0]] = kv[1] == "@org" ? org : kv[1] == "@user" ? user : kv[1] == "@now" ? (object)DateTime.Now : kv[1];
            }
            foreach (var kv in provided) values[kv.Key] = kv.Value;
            if (c.OrgMode == 1) values["OrganizeId"] = org;
            values["zt"] = "1"; if (c.Audit) { values["CreatorCode"] = user; values["CreateTime"] = DateTime.Now; }
            if (System.Linq.Enumerable.Contains(cols, "px") && !values.ContainsKey("px")) values["px"] = 0;
            string newId = idVal;
            if (c.IdKind == "guid") { newId = Guid.NewGuid().ToString(); values[c.IdCol] = newId; }
            else if (c.IdKind == "code")
            {
                if (newId == null) return ResponseBaseOld.Fail("Thiếu mã " + c.IdCol);
                values[c.IdCol] = newId;
            }
            else if (c.IdKind == "intmax")
            {
                var mx = Q("select isnull(max(" + c.IdCol + "),0)+1 v from " + c.Table + " with(nolock)");
                newId = Convert.ToString(mx[0]["v"]); values[c.IdCol] = Convert.ToInt32(mx[0]["v"]);
            }
            // identity: không insert IdCol
            var colNames = string.Join(",", values.Keys);
            var paramNames = string.Join(",", System.Linq.Enumerable.Select(values.Keys, k => "@" + k));
            var ips = new List<SqlParameter>();
            foreach (var kv in values) ips.Add(SettDb.P("@" + kv.Key, kv.Value));
            try { Exec("insert into " + c.Table + " (" + colNames + ") values (" + paramNames + ")", ips.ToArray()); }
            catch (SqlException ex) { return ResponseBaseOld.Fail("Không thêm được (dữ liệu vượt độ dài cột/khóa trùng?): " + ex.Message); }
            return ResponseBaseOld.Ok(new { id = newId }, "Đã thêm mới");
        }

        // ---- danh sách / tra cứu dot-158 ----
        private ResponseBaseOld PatientOutList(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "xm") ?? S(para, "zyh") ?? "";
            var list = Q(@"select top 50 syxh,zyh,patid,xm,xb,blh,kh,brxz,zybz,ks,bq,cw,ryrq,cyrq,ys
from zy_brjbxx with(nolock) where OrganizeId=@org and zt='1' and zybz='3'
and (@kw='' or xm like @like or zyh=@kw or blh=@kw) order by cyrq desc,syxh desc",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld ZfRegChargeQuery(string org, ParaData para)
        {
            // ZF = tự phí: quyết toán ngoại trú brxz tự phí (brxz='0' mặc định,
            // client truyền brxz để lọc đúng loại BN khác).
            var kw = S(para, "keyword") ?? S(para, "xm") ?? S(para, "mzh") ?? "";
            var brxz = S(para, "brxz") ?? "0";
            var list = Q(@"select top 50 gh.mzh,gh.xm,gh.blh,gh.ks,gh.ys,gh.brxz,gh.ghrq,js.jsnm,js.zje,js.xjzf,js.fph,js.jszt
from mz_gh gh with(nolock) inner join mz_js js with(nolock) on js.ghnm=gh.ghnm and js.OrganizeId=gh.OrganizeId and js.zt='1'
where gh.OrganizeId=@org and gh.zt='1' and gh.brxz=@brxz
and (@kw='' or gh.xm like @like or gh.mzh=@kw or gh.blh=@kw) order by js.CreateTime desc",
                SettDb.P("@org", org), SettDb.P("@brxz", brxz), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld MzjsRecords(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "xm") ?? S(para, "fph") ?? "";
            var list = Q(@"select top 50 jsnm,ghnm,patid,xm,blh,brxz,jslx,zje,zlfy,zffy,jzfy,xjzf,xjzffs,fph,fpdm,jszt,CreatorCode,CreateTime
from mz_js with(nolock) where OrganizeId=@org and zt='1'
and (@kw='' or xm like @like or fph=@kw or cast(jsnm as varchar)=@kw) order by CreateTime desc,jsnm desc",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld PrintMxData(string org, ParaData para)
        {
            int jsnm;
            if (!int.TryParse(S(para, "jsnm"), out jsnm)) return ResponseBaseOld.Fail("Thiếu jsnm");
            var head = Q(@"select jsnm,xm,blh,brxz,zje,xjzf,fph,fpdm,jszt,CreateTime from mz_js with(nolock)
where OrganizeId=@org and zt='1' and jsnm=@jsnm", SettDb.P("@org", org), SettDb.P("@jsnm", jsnm));
            if (head.Count == 0) return ResponseBaseOld.Fail("Không tìm thấy quyết toán jsnm=" + jsnm);
            var mx = Q(@"select jsmxnm,mxnm,cf_mxnm,sl,jslx,jyje,jyfwje from mz_jsmx with(nolock)
where OrganizeId=@org and zt='1' and jsnm=@jsnm order by jsmxnm", SettDb.P("@org", org), SettDb.P("@jsnm", jsnm));
            var fpdy = Q(@"select dybh,fph,xfph,zje,jsrq,dyfs,CreatorCode,CreateTime from mz_fpdy with(nolock)
where OrganizeId=@org and zt='1' and jsnm=@jsnm order by dybh", SettDb.P("@org", org), SettDb.P("@jsnm", jsnm));
            return ResponseBaseOld.Ok(new { settlement = head[0], details = mx, printLog = fpdy });
        }
        private ResponseBaseOld CheckPrintInfo(string org, ParaData para)
        {
            var fph = S(para, "fph") ?? S(para, "keyword") ?? "";
            var list = Q(@"select top 50 dybh,jsnm,fph,xfph,zje,jsrq,dyfs,CreatorCode,CreateTime
from mz_fpdy with(nolock) where OrganizeId=@org and zt='1' and (@fph='' or fph=@fph or xfph=@fph)
order by CreateTime desc", SettDb.P("@org", org), SettDb.P("@fph", fph));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld QueryForJs(string org, ParaData para)
        {
            // Đăng ký chưa quyết toán (ghzt<>'2', chưa có mz_js hiệu lực jszt=1)
            var kw = S(para, "keyword") ?? S(para, "xm") ?? S(para, "mzh") ?? "";
            var list = Q(@"select top 50 gh.ghnm,gh.mzh,gh.xm,gh.blh,gh.ks,gh.ys,gh.brxz,gh.ghf,gh.zlf,gh.ghzt,gh.ghrq
from mz_gh gh with(nolock) where gh.OrganizeId=@org and gh.zt='1' and gh.ghzt<>'2'
and not exists (select 1 from mz_js js with(nolock) where js.ghnm=gh.ghnm and js.OrganizeId=gh.OrganizeId and js.zt='1' and js.jszt=1)
and (@kw='' or gh.xm like @like or gh.mzh=@kw or gh.blh=@kw) order by gh.ghrq desc",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld DenyRegList(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "xm") ?? S(para, "mzh") ?? "";
            var list = Q(@"select top 50 ghnm,mzh,xm,blh,ks,ys,brxz,ghzt,ghrq,LastModifierCode,LastModifyTime
from mz_gh with(nolock) where OrganizeId=@org and zt='1' and ghzt='2'
and (@kw='' or xm like @like or mzh=@kw or blh=@kw) order by ghrq desc",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld ZyAccount(string org, ParaData para)
        {
            var zyh = S(para, "zyh") ?? S(para, "keyword") ?? "";
            var zhxz = S(para, "zhxz") ?? "";
            var list = Q(@"select top 50 Id,zhCode,zyh,patid,zhye,zhxz,memo,CreatorCode,CreateTime
from zy_zh with(nolock) where OrganizeId=@org and zt='1'
and (@zyh='' or zyh=@zyh) and (@zhxz='' or cast(zhxz as varchar)=@zhxz) order by CreateTime desc",
                SettDb.P("@org", org), SettDb.P("@zyh", zyh), SettDb.P("@zhxz", zhxz));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld ZyZhLedger(string org, ParaData para)
        {
            var zh = S(para, "zh") ?? S(para, "zhCode") ?? "";
            var list = Q(@"select top 100 Id,zhCode,zyh,szje,zhye,pzh,szxz,xjzffs,CreatorCode,CreateTime
from zy_zhszjl with(nolock) where OrganizeId=@org and zt='1' and (@zh='' or zhCode=@zh)
order by CreateTime desc", SettDb.P("@org", org), SettDb.P("@zh", zh));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld HospRefundPat(string org, ParaData para)
        {
            var zyh = S(para, "zyh"); if (zyh == null) return ResponseBaseOld.Fail("Thiếu zyh");
            var list = Q(@"select syxh,zyh,patid,xm,xb,blh,kh,brxz,zybz,ks,bq,cw,ryrq,cyrq,ys
from zy_brjbxx with(nolock) where OrganizeId=@org and zt='1' and zyh=@zyh",
                SettDb.P("@org", org), SettDb.P("@zyh", zyh));
            return list.Count > 0 ? ResponseBaseOld.Ok(list[0]) : ResponseBaseOld.Fail("Không tìm thấy hồ sơ nội trú zyh=" + zyh);
        }
        private ResponseBaseOld HospRefundQuery(string org, ParaData para)
        {
            var zyh = S(para, "zyh"); if (zyh == null) return ResponseBaseOld.Fail("Thiếu zyh (HOSP_ZYH_IS_EMPTY như gốc)");
            var xmmc = S(para, "xmmc") ?? S(para, "keyword") ?? "";
            var xm = Q(@"select top 100 jfbbh,zyh,sfxm,dl,ys,ks,cw,dj,sl,tdrq,yzzt,zt
from zy_xmjfb with(nolock) where OrganizeId=@org and zt='1' and zyh=@zyh
and (@kw='' or sfxm like @like) order by jfbbh",
                SettDb.P("@org", org), SettDb.P("@zyh", zyh), SettDb.P("@kw", xmmc), SettDb.P("@like", "%" + xmmc + "%"));
            var yp = Q(@"select top 100 jfbbh,zyh,yp,dl,ys,ks,cw,dj,sl,tdrq,yzzt,zt
from zy_ypjfb with(nolock) where OrganizeId=@org and zt='1' and zyh=@zyh
and (@kw='' or yp like @like) order by jfbbh",
                SettDb.P("@org", org), SettDb.P("@zyh", zyh), SettDb.P("@kw", xmmc), SettDb.P("@like", "%" + xmmc + "%"));
            return ResponseBaseOld.Ok(new { items = xm, medicines = yp });
        }
        private ResponseBaseOld HospRefundDetail(string org, ParaData para)
        {
            var zyh = S(para, "zyh"); if (zyh == null) return ResponseBaseOld.Fail("Thiếu zyh");
            var sfxm = S(para, "sfxm") ?? "";
            var isSfxm = S(para, "is_sfxm") ?? "1";
            var sql = isSfxm == "0"
                ? @"select jfbbh,zyh,yp code,dl,dj,sl,tdrq,CreatorCode,CreateTime from zy_ypjfb with(nolock)
where OrganizeId=@org and zt='1' and zyh=@zyh and (@code='' or yp=@code) order by jfbbh"
                : @"select jfbbh,zyh,sfxm code,dl,dj,sl,tdrq,CreatorCode,CreateTime from zy_xmjfb with(nolock)
where OrganizeId=@org and zt='1' and zyh=@zyh and (@code='' or sfxm=@code) order by jfbbh";
            return ResponseBaseOld.Ok(Q(sql, SettDb.P("@org", org), SettDb.P("@zyh", zyh), SettDb.P("@code", sfxm)));
        }
        private ResponseBaseOld HospRefundSave(string org, string user, ParaData para)
        {
            // Hoàn phí chi tiết nội trú: tạo dòng đảo ngược (sl âm, cxzyjfbbh trỏ
            // dòng gốc) như SaveReturnZyxm/Zyyp gốc; guard refundNum<=sl gốc,
            // không sửa/xóa dòng gốc. Đảo ngược probe bằng zt='0' dòng đảo.
            int jfbbh; int refundNum;
            if (!int.TryParse(S(para, "cxzyjfbbh") ?? S(para, "jfbbh"), out jfbbh)) return ResponseBaseOld.Fail("Thiếu cxzyjfbbh");
            if (!int.TryParse(S(para, "refundNum") ?? S(para, "sl"), out refundNum) || refundNum <= 0) return ResponseBaseOld.Fail("refundNum phải > 0");
            var isSfxm = S(para, "is_sfxm") ?? "1";
            var table = isSfxm == "0" ? "zy_ypjfb" : "zy_xmjfb";
            var src = Q("select top 1 * from " + table + " with(nolock) where OrganizeId=@org and zt='1' and jfbbh=@id",
                SettDb.P("@org", org), SettDb.P("@id", jfbbh));
            if (src.Count == 0) return ResponseBaseOld.Fail("Không tìm thấy dòng phí jfbbh=" + jfbbh);
            decimal srcSl = 0; decimal.TryParse(Convert.ToString(src[0]["sl"]), out srcSl);
            if (refundNum > srcSl) return ResponseBaseOld.Fail("Số lượng hoàn vượt số lượng gốc (" + srcSl + ")");
            var already = Q("select isnull(sum(-sl),0) v from " + table + " with(nolock) where OrganizeId=@org and zt='1' and cxzyjfbbh=@id",
                SettDb.P("@org", org), SettDb.P("@id", jfbbh));
            decimal done = 0; decimal.TryParse(Convert.ToString(already[0]["v"]), out done);
            if (done + refundNum > srcSl) return ResponseBaseOld.Fail("Đã hoàn " + done + ", hoàn thêm vượt số lượng gốc");
            using (var conn = _db.OpenSett())
            using (var tx = conn.BeginTransaction())
            {
                try
                {
                    var newId = SettDb.GetNewId(conn, tx, table);
                    // Copy dòng gốc qua SELECT INTO-style insert: liệt kê cột chung
                    // hai bảng; cột riêng để mặc định NULL.
                    var cols = isSfxm == "0"
                        ? "jfbbh,OrganizeId,zyh,yzwym,zxid,mxid,tdrq,yp,yfdm,bzdm,dl,ts,cls,zlff,ycqh,yl,yldw,ysmc,ys,ksmc,ks,cw,dj,fwfdj,sl,jfdw,jmje,jmbl,zfbl,zfxz,lyyf,pyry,pyrq,fyry,fyrq,zxks,yzxz,yzzt,cxry,cxrq,cxzyjfbbh,price,lb,ybbm,zltime,bdzxid,CreatorCode,CreateTime,px,bq,zt,jzjhmxId,kflb,zzfbz"
                        : "jfbbh,OrganizeId,zyh,yzwym,zxid,mxid,tdrq,sfxm,dl,ys,ks,cw,dj,fwfdj,sl,jfdw,jmje,jmbl,zfbl,zfxz,ssbz,ssry,ssrq,zxks,yzxz,yzzt,cxry,cxtdrq,cxzyjfbbh,price,lb,ybbm,zltime,bdzxid,clzhxmbh,CreatorCode,CreateTime,px,bq,zt,jzjhmxId,ysmc,ksmc,kflb,ttbz,duration,zzll,zzfbz";
                    var sel = string.Join(",", System.Linq.Enumerable.Select(cols.Split(','), col =>
                        col == "jfbbh" ? "@newId" : col == "sl" ? "-@refundNum" : col == "cxzyjfbbh" ? "@id"
                        : col == "CreatorCode" ? "@user" : col == "CreateTime" ? "getdate()" : col));
                    using (var cmd = new SqlCommand("insert into " + table + " (" + cols + ") select " + sel
                        + " from " + table + " where OrganizeId=@org and zt='1' and jfbbh=@id", conn, tx))
                    {
                        cmd.Parameters.Add(SettDb.P("@newId", newId));
                        cmd.Parameters.Add(SettDb.P("@refundNum", refundNum));
                        cmd.Parameters.Add(SettDb.P("@id", jfbbh));
                        cmd.Parameters.Add(SettDb.P("@user", user));
                        cmd.Parameters.Add(SettDb.P("@org", org));
                        if (cmd.ExecuteNonQuery() == 0) { tx.Rollback(); return ResponseBaseOld.Fail("Không tạo được dòng hoàn phí"); }
                    }
                    tx.Commit();
                    return ResponseBaseOld.Ok(new { jfbbh = newId, cxzyjfbbh = jfbbh, refundNum = refundNum, is_sfxm = isSfxm }, "Đã hoàn phí (dòng đảo ngược)");
                }
                catch { tx.Rollback(); throw; }
            }
        }
        private ResponseBaseOld ZySettlePage(string org, ParaData para, bool zfOnly)
        {
            var page = Page(para); var rows = Rows(para);
            var kw = S(para, "keyword") ?? S(para, "zyh") ?? "";
            var where = "js.OrganizeId=@org and js.zt='1'" + (zfOnly ? " and js.brxz='0'" : "")
                + " and (@kw='' or js.zyh=@kw or cast(js.jsnm as varchar)=@kw or js.fph=@kw)";
            var ps = new List<SqlParameter> { SettDb.P("@org", org), SettDb.P("@kw", kw) };
            var total = Q("select count(*) c from zy_js js with(nolock) where " + where, ps.ToArray());
            ps.Add(SettDb.P("@off", (page - 1) * rows)); ps.Add(SettDb.P("@rows", rows));
            var list = Q(@"select js.jsnm,js.zyh,js.brxz,js.zyts,js.zje,js.zlfy,js.zffy,js.jzfy,js.xjzf,js.xjzffs,js.fph,js.fpdm,js.jszt,js.jsxz,js.CreatorCode,js.CreateTime
from zy_js js with(nolock) where " + where + " order by js.CreateTime desc,js.jsnm desc offset @off rows fetch next @rows rows only", ps.ToArray());
            return ResponseBaseOld.Ok(Grid(list, page, rows, Convert.ToInt32(total[0]["c"])));
        }
        private ResponseBaseOld ZySettleItems(string org, ParaData para)
        {
            var zyh = S(para, "zyh"); if (zyh == null) return ResponseBaseOld.Fail("Thiếu zyh");
            var xm = Q(@"select jfbbh,sfxm code,dl,dj,sl,tdrq,ks,ys from zy_xmjfb with(nolock)
where OrganizeId=@org and zt='1' and zyh=@zyh order by jfbbh", SettDb.P("@org", org), SettDb.P("@zyh", zyh));
            var yp = Q(@"select jfbbh,yp code,dl,dj,sl,tdrq,ks,ys from zy_ypjfb with(nolock)
where OrganizeId=@org and zt='1' and zyh=@zyh order by jfbbh", SettDb.P("@org", org), SettDb.P("@zyh", zyh));
            return ResponseBaseOld.Ok(new { items = xm, medicines = yp });
        }
        private ResponseBaseOld UpdateSettInvoiceNo(string org, string user, ParaData para)
        {
            int jsnm; if (!int.TryParse(S(para, "jsnm"), out jsnm)) return ResponseBaseOld.Fail("Thiếu jsnm");
            if (!para.Has("fph")) return ResponseBaseOld.Fail("Thiếu fph mới"); var fph = S(para, "fph") ?? "";
            var table = (S(para, "mzzybz") ?? "zy") == "mz" ? "mz_js" : "zy_js";
            var n = Exec("update " + table + " set fph=@fph,LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and zt='1' and jsnm=@jsnm",
                SettDb.P("@fph", fph), SettDb.P("@user", user), SettDb.P("@org", org), SettDb.P("@jsnm", jsnm));
            return n > 0 ? ResponseBaseOld.Ok(new { jsnm = jsnm, fph = fph, updated = n }, "Đã cập nhật số hóa đơn quyết toán")
                         : ResponseBaseOld.Fail("Không tìm thấy quyết toán jsnm=" + jsnm);
        }
        private ResponseBaseOld OutBookList(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "xm") ?? S(para, "mzh") ?? "";
            var list = Q(@"select top 50 BookId,yyzt,ScheduId,patid,xm,xb,lxdh,kh,ks,ys,OutDate,RegType,Period,QueueNo,RegFee,PayFee,mzh,ghrq,CreatorCode,CreateTime
from mz_gh_book with(nolock) where OrganizeId=@org and zt='1'
and (@kw='' or xm like @like or mzh=@kw or kh=@kw) order by OutDate desc,CreateTime desc",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld OutBookArrange(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "ks") ?? S(para, "ys") ?? "";
            var list = Q(@"select top 50 ghpbId,ks,ys,zhl,ghzb,ghlx,zlxm,mjzbz,pbdesc,CreatorCode,CreateTime
from mz_ghpb_config with(nolock) where OrganizeId=@org and zt='1'
and (@kw='' or ks=@kw or ys=@kw or pbdesc like @like) order by ghpbId",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld OutBookDateInfo(string org, ParaData para)
        {
            var ghpbId = S(para, "ghpbId") ?? "";
            var list = Q(@"select top 100 Id,ghpbId,Weekdd,Weekddname,Period,TotalNum,IsBook,timeslot
from mz_ghpb_date with(nolock) where OrganizeId=@org and zt='1' and (@id='' or cast(ghpbId as varchar)=@id)
order by ghpbId,Weekdd,Period", SettDb.P("@org", org), SettDb.P("@id", ghpbId));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld OrderList158(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "OrderNo") ?? S(para, "CardNo") ?? "";
            var list = Q(@"select top 50 Id,OrderNo,OrderType,CardNo,VisitNo,OrderStu,OrderAmt,PayFee,PayWay,PayLsh,PayTime,patid,CreatorCode,CreateTime
from order_info with(nolock) where OrganizeId=@org and zt='1'
and (@kw='' or OrderNo=@kw or CardNo=@kw or VisitNo=@kw) order by CreateTime desc",
                SettDb.P("@org", org), SettDb.P("@kw", kw));
            return ResponseBaseOld.Ok(list);
        }

        // ---- SystemManage select / misc dot-158 ----
        private ResponseBaseOld CatalogList158(string org, ParaData para, string catalog)
        {
            var kw = S(para, "keyword") ?? "";
            var sql = catalog == "brxz"
                ? "select top 100 brxz code,brxzmc name,py from xt_brxz with(nolock) where OrganizeId=@org and zt='1' and (@kw='' or brxzmc like @like or brxz=@kw) order by px,brxz"
                : "select top 100 dlCode code,dlmc name,py,mzzybz from " + BaseT("xt_sfdl") + " with(nolock) where OrganizeId=@org and zt='1' and (@kw='' or dlmc like @like or dlCode=@kw) order by px,dlCode";
            return ResponseBaseOld.Ok(Q(sql, SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%")));
        }
        private ResponseBaseOld ChargeItemSelect(string org, ParaData para, bool withMedicine)
        {
            var kw = S(para, "keyword") ?? S(para, "dlCode") ?? "";
            var dl = S(para, "dlCode") ?? "";
            var items = Q(@"select top 50 sfxmCode code,sfxmmc name,sfdlCode,dw,dj,py,zxks from " + BaseT("xt_sfxm") + @" with(nolock)
where OrganizeId=@org and zt='1' and (@dl='' or sfdlCode=@dl)
and (@kw='' or sfxmmc like @like or sfxmCode=@kw) order by sfxmCode",
                SettDb.P("@org", org), SettDb.P("@dl", dl), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            if (!withMedicine) return ResponseBaseOld.Ok(items);
            var meds = Q(@"select top 50 ypCode code,ypmc name,dlCode,lsj dj,py from " + BaseT("xt_yp") + @" with(nolock)
where OrganizeId=@org and zt='1' and (@kw='' or ypmc like @like or ypCode=@kw) order by ypCode",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(new { items = items, medicines = meds });
        }
        private ResponseBaseOld ChargeItemTree(string org, ParaData para)
        {
            var list = Q(@"select dlCode code,dlmc name,py,mzzybz,
(select count(*) from " + BaseT("xt_sfxm") + @" x with(nolock) where x.OrganizeId=@org and x.zt='1' and x.sfdlCode=d.dlCode) itemCount
from " + BaseT("xt_sfdl") + @" d with(nolock) where d.OrganizeId=@org and d.zt='1' order by d.px,d.dlCode",
                SettDb.P("@org", org));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld MedicineSelect(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "keywrod") ?? "";
            var list = Q(@"select top 50 ypCode code,ypmc name,dlCode,lsj dj,py from " + BaseT("xt_yp") + @" with(nolock)
where OrganizeId=@org and zt='1' and (@kw='' or ypmc like @like or ypCode=@kw) order by ypCode",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld MedicineClassList(string org, ParaData para)
        {
            var list = Q(@"select dlCode,count(*) soThuoc from " + BaseT("xt_yp") + @" with(nolock)
where OrganizeId=@org and zt='1' group by dlCode order by soThuoc desc", SettDb.P("@org", org));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld DeptTree(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? "";
            var list = Q(@"select top 100 Id,ParentId,Code,Name,py,mzzybz,px from " + BaseT("Sys_Department") + @" with(nolock)
where OrganizeId=@org and zt='1' and (@kw='' or Name like @like or Code=@kw) order by px,Code",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld WardList(string org, ParaData para)
        {
            var list = Q(@"select bqId,bqCode,bqmc,py,hsz_gh,kzr_gh from " + BaseT("xt_bq") + @" with(nolock)
where OrganizeId=@org and zt='1' order by px,bqCode", SettDb.P("@org", org));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld StaffList158(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "ks") ?? "";
            var list = Q(@"select top 100 Id,gh,Name,py,DepartmentCode,zc,Gender,MobilePhone,px from " + BaseT("Sys_Staff") + @" with(nolock)
where OrganizeId=@org and zt='1' and (@kw='' or Name like @like or gh=@kw or DepartmentCode=@kw) order by px,gh",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld OrganizeList(string org, ParaData para)
        {
            var list = Q(@"select Id,ParentId,TopOrganizeId,Name,Code,ShortName,CategoryCode,px from " + BaseT("Sys_Organize") + @" with(nolock)
where zt='1' and (Id=@org or TopOrganizeId=@org or ParentId=@org) order by px,Code", SettDb.P("@org", org));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld ModuleOrganizes(string org, ParaData para)
        {
            var moduleId = S(para, "moduleId") ?? S(para, "keyValue") ?? "";
            var list = Q(@"select top 100 Id,Name,Code,OrganizeId,AppId,px from Sys_Module with(nolock)
where zt='1' and (@id='' or Id=@id) and (OrganizeId=@org or OrganizeId is null) order by px,Name",
                SettDb.P("@org", org), SettDb.P("@id", moduleId));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld ItemsDetailByCode(string org, ParaData para)
        {
            var code = S(para, "itemCode") ?? S(para, "code") ?? S(para, "enCode") ?? "";
            var list = Q(@"select top 100 d.Id,d.ItemId,d.Name,d.Code,d.Description,d.px from " + BaseT("Sys_ItemsDetail") + @" d with(nolock)
left join " + BaseT("Sys_Items") + @" i with(nolock) on i.Id=d.ItemId and i.zt='1'
where d.zt='1' and (d.OrganizeId=@org or d.OrganizeId is null)
and (@code='' or i.Code=@code or d.ItemId=@code) order by d.px,d.Code",
                SettDb.P("@org", org), SettDb.P("@code", code));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld UsagesList(string org, ParaData para)
        {
            // GetYF gốc: cách dùng thuốc — Sys_ItemsDetail nhóm YF/usage nếu có,
            // không thì trả distinct yfCode từ xt_yp thật.
            var list = Q(@"select distinct yfCode code from " + BaseT("xt_yp") + @" with(nolock)
where OrganizeId=@org and zt='1' and yfCode is not null and yfCode<>'' order by yfCode", SettDb.P("@org", org));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld SysNowDate()
        {
            var list = Q("select getdate() nowDate, convert(varchar(10),getdate(),120) today");
            return ResponseBaseOld.Ok(list[0]);
        }
        private ResponseBaseOld BarCode158(string org, ParaData para)
        {
            var code = S(para, "mzh") ?? S(para, "zyh") ?? S(para, "blh") ?? S(para, "keyword");
            if (code == null) return ResponseBaseOld.Fail("Thiếu mzh/zyh/blh để tạo mã vạch");
            var found = Q(@"select
(select count(*) from mz_gh with(nolock) where OrganizeId=@org and zt='1' and (mzh=@code or blh=@code)) mzCount,
(select count(*) from zy_brjbxx with(nolock) where OrganizeId=@org and zt='1' and (zyh=@code or blh=@code)) zyCount",
                SettDb.P("@org", org), SettDb.P("@code", code));
            return ResponseBaseOld.Ok(new { code = code, format = "CODE128", mzCount = found[0]["mzCount"], zyCount = found[0]["zyCount"] },
                "Payload mã vạch CODE128 (render phía client, gốc chỉ có View ví dụ)");
        }
        private ResponseBaseOld PrintData158(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? S(para, "fph") ?? "";
            var list = Q(@"select top 50 dybh,jsnm,fph,xfph,zje,jsrq,dyfs,CreatorCode,CreateTime
from mz_fpdy with(nolock) where OrganizeId=@org and zt='1' and (@kw='' or fph=@kw or xfph=@kw)
order by CreateTime desc", SettDb.P("@org", org), SettDb.P("@kw", kw));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld ReportList158(ParaData para)
        {
            var kw = S(para, "keyword") ?? "";
            var list = Q(@"select top 100 ReportID,SystemCode,SystemName,ReportCode,ReportName,ReportType,DirectoryFlag
from " + BaseT("Sys_Report") + @" with(nolock) where zt='1'
and (@kw='' or ReportName like @like or ReportCode=@kw) order by SystemCode,ReportCode",
                SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld SignetList(string org, ParaData para)
        {
            var list = Q(@"select top 50 Id,StaffId,ImageName,ImageTpye,ImageUrl,CreatorCode,CreateTime
from " + BaseT("Sys_StaffSignature") + @" with(nolock) where OrganizeId=@org and zt='1' order by CreateTime desc",
                SettDb.P("@org", org));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld ServerStatus158(string org)
        {
            // Chỉ đọc trạng thái DB Sett của chính API này; không chạm prod/cổng khác.
            var list = Q(@"select @@SERVERNAME serverName, db_name() databaseName, getdate() serverTime,
(select count(*) from mz_gh with(nolock) where OrganizeId=@org and zt='1') mzGh,
(select count(*) from zy_brjbxx with(nolock) where OrganizeId=@org and zt='1') zyBr,
(select count(*) from Sys_Log with(nolock)) sysLog", SettDb.P("@org", org));
            return ResponseBaseOld.Ok(list[0]);
        }
        private ResponseBaseOld TherapistAdviceSave(string org, string user, ParaData para)
        {
            // Gốc SaveData(mxList, delRowIds,...): delRowIds xóa mềm, còn lại upsert zls_zljy.
            var del = S(para, "delRowIds") ?? S(para, "delIds");
            if (del != null)
            {
                var ids = del.Trim('[', ']', '"').Split(new[] { ',', '"' }, StringSplitOptions.RemoveEmptyEntries);
                var n = 0;
                foreach (var id in ids)
                    n += Exec("update zls_zljy set zt='0',LastModifierCode=@user,LastModifyTime=getdate() where OrganizeId=@org and zt='1' and jyId=@id",
                        SettDb.P("@user", user), SettDb.P("@org", org), SettDb.P("@id", id.Trim()));
                // dot-477: có id gửi lên mà không xóa được dòng nào -> Fail; xóa một phần vẫn Ok kèm deleted=n.
                return n > 0 || ids.Length == 0 ? ResponseBaseOld.Ok(new { deleted = n }, "Đã xóa gợi ý điều trị (mềm)")
                                                : ResponseBaseOld.Fail("Không có gợi ý điều trị hiệu lực để xóa");
            }
            return Generic158(org, user, para, "zljy", "submit");
        }
        private ResponseBaseOld TherapistAdviceInfo(string org, ParaData para)
        {
            var mzzyh = S(para, "mzzyh") ?? S(para, "keyword") ?? "";
            var brlx = S(para, "brlx") ?? "";
            var list = Q(@"select top 100 jyId,blh,brlx,mzzyh,itemCode,mczll,sl,pc,zxksdm,bz,zhbz,bw,ts,kflb,CreatorCode,CreateTime
from zls_zljy with(nolock) where OrganizeId=@org and zt='1'
and (@mzzyh='' or mzzyh=@mzzyh or blh=@mzzyh) and (@brlx='' or brlx=@brlx) order by CreateTime desc",
                SettDb.P("@org", org), SettDb.P("@mzzyh", mzzyh), SettDb.P("@brlx", brlx));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld UserTree158(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? "";
            var list = Q(@"select top 100 u.Id,u.Account,u.LanguageType,u.px,u.CreateTime,
s.gh,s.Name staffName,s.DepartmentCode from " + BaseT("Sys_User") + @" u with(nolock)
left join " + BaseT("Sys_Staff") + @" s with(nolock) on s.gh=u.Account and s.OrganizeId=@org and s.zt='1'
where u.zt='1' and (@kw='' or u.Account like @like or s.Name like @like) order by u.px,u.Account",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld UserDetail158(string org, ParaData para, string user)
        {
            var account = S(para, "account") ?? S(para, "Account") ?? user;
            var list = Q(@"select u.Id,u.Account,u.LanguageType,u.CreateTime,s.gh,s.Name staffName,s.DepartmentCode,s.zc,s.MobilePhone,s.Email
from " + BaseT("Sys_User") + @" u with(nolock)
left join " + BaseT("Sys_Staff") + @" s with(nolock) on s.gh=u.Account and s.OrganizeId=@org and s.zt='1'
where u.zt='1' and u.Account=@account", SettDb.P("@org", org), SettDb.P("@account", account));
            return list.Count > 0 ? ResponseBaseOld.Ok(list[0]) : ResponseBaseOld.Fail("Không tìm thấy người dùng Account=" + account);
        }
        private ResponseBaseOld UserRoles158(string org, ParaData para, string user)
        {
            var account = S(para, "account") ?? S(para, "Account") ?? user;
            var list = Q(@"select ur.Id,ur.UserId,ur.RoleId,r.Name roleName,r.Code roleCode
from " + BaseT("Sys_UserRole") + @" ur with(nolock)
inner join " + BaseT("Sys_User") + @" u with(nolock) on u.Id=ur.UserId and u.zt='1'
left join " + BaseT("Sys_Role") + @" r with(nolock) on r.Id=ur.RoleId and r.zt='1'
where ur.zt='1' and u.Account=@account order by r.Name", SettDb.P("@account", account));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld PermissionTree158(string org, ParaData para)
        {
            var roleId = S(para, "roleId") ?? S(para, "RoleId") ?? "";
            var modules = Q(@"select top 200 m.Id,m.ParentId,m.Name,m.Code,m.UrlAddress,m.px,
case when ra.Id is null then 0 else 1 end authorized
from Sys_Module m with(nolock)
left join " + BaseT("Sys_RoleAuthorize") + @" ra with(nolock) on ra.ItemId=m.Id and ra.RoleId=@roleId and ra.zt='1'
where m.zt='1' and (m.OrganizeId=@org or m.OrganizeId is null) order by m.px,m.Name",
                SettDb.P("@org", org), SettDb.P("@roleId", roleId));
            var buttons = Q(@"select top 200 b.Id,b.ModuleId,b.Name,b.Code,b.UrlAddress,b.px,
case when ra.Id is null then 0 else 1 end authorized
from Sys_ModuleButton b with(nolock)
left join " + BaseT("Sys_RoleAuthorize") + @" ra with(nolock) on ra.ItemId=b.Id and ra.RoleId=@roleId and ra.zt='1'
where b.zt='1' order by b.ModuleId,b.px", SettDb.P("@roleId", roleId));
            return ResponseBaseOld.Ok(new { modules = modules, buttons = buttons });
        }
        private ResponseBaseOld RoleForm158(string org, ParaData para)
        {
            var id = S(para, "Id") ?? S(para, "id") ?? S(para, "keyValue") ?? "";
            var list = Q(@"select top 1 Id,Name,Code,Description,px,CreatorCode,CreateTime from " + BaseT("Sys_Role") + @" with(nolock)
where OrganizeId=@org and zt='1' and (@id='' or Id=@id or Code=@id) order by px,Name",
                SettDb.P("@org", org), SettDb.P("@id", id));
            return ResponseBaseOld.Ok(list);
        }
        private ResponseBaseOld SubmitRoleUser(string org, string user, ParaData para)
        {
            // Gán/gỡ vai trò: mode=remove xóa mềm, mặc định thêm nếu chưa có.
            // Guard: không gỡ vai trò Administrator của chính operator.
            var account = S(para, "account") ?? S(para, "Account") ?? S(para, "userId") ?? S(para, "UserId");
            var roleId = S(para, "roleId") ?? S(para, "RoleId") ?? S(para, "roleCode");
            if (account == null || roleId == null) return ResponseBaseOld.Fail("Thiếu account/roleId");
            var mode = S(para, "mode") ?? "";
            if (mode != "" && mode != "remove") return ResponseBaseOld.Fail("Chế độ không hợp lệ: để trống để gán, remove để gỡ");
            var u = Q("select top 1 Id,Account from " + BaseT("Sys_User") + " with(nolock) where zt='1' and (Account=@a or Id=@a)",
                SettDb.P("@a", account));
            if (u.Count == 0) return ResponseBaseOld.Fail("Không tìm thấy người dùng " + account);
            var r = Q("select top 1 Id,Name,Code from " + BaseT("Sys_Role") + " with(nolock) where zt='1' and (Id=@r or Code=@r) and (OrganizeId=@org or OrganizeId is null)",
                SettDb.P("@r", roleId), SettDb.P("@org", org));
            if (r.Count == 0) return ResponseBaseOld.Fail("Không tìm thấy vai trò " + roleId);
            var userId = Convert.ToString(u[0]["Id"]); var rid = Convert.ToString(r[0]["Id"]);
            if (mode == "remove")
            {
                if (Convert.ToString(u[0]["Account"]) == user && Convert.ToString(r[0]["Code"]) == "Administrator")
                    return ResponseBaseOld.Fail("Không gỡ vai trò Administrator của chính mình");
                var n = Exec("update " + BaseT("Sys_UserRole") + " set zt='0',LastModifierCode=@user,LastModifyTime=getdate() where zt='1' and UserId=@uid and RoleId=@rid",
                    SettDb.P("@user", user), SettDb.P("@uid", userId), SettDb.P("@rid", rid));
                return n > 0 ? ResponseBaseOld.Ok(new { account = account, roleId = rid, removed = n }, "Đã gỡ vai trò")
                             : ResponseBaseOld.Fail("Người dùng chưa có vai trò này");
            }
            var exist = Q("select count(*) c from " + BaseT("Sys_UserRole") + " with(nolock) where zt='1' and UserId=@uid and RoleId=@rid",
                SettDb.P("@uid", userId), SettDb.P("@rid", rid));
            if (Convert.ToInt32(exist[0]["c"]) > 0) return ResponseBaseOld.Ok(new { account = account, roleId = rid, existed = 1 }, "Vai trò đã được gán");
            var newId = Guid.NewGuid().ToString();
            Exec("insert into " + BaseT("Sys_UserRole") + " (Id,UserId,RoleId,px,CreateTime,CreatorCode,zt) values (@id,@uid,@rid,0,getdate(),@user,'1')",
                SettDb.P("@id", newId), SettDb.P("@uid", userId), SettDb.P("@rid", rid), SettDb.P("@user", user));
            return ResponseBaseOld.Ok(new { id = newId, account = account, roleId = rid }, "Đã gán vai trò");
        }

    }
}
