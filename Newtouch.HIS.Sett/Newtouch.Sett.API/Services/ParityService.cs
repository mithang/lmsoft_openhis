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
            var sql = medical
                ? @"select top 100 f.ybbabId id,f.patId,br.xm,br.blh,f.ksrq,f.jsrq,f.zcs,f.sycs,f.CreatorCode,f.CreateTime
from xt_ybbab f with(nolock) left join xt_brjbxx br with(nolock) on br.patid=f.patId and br.OrganizeId=f.OrganizeId
where f.OrganizeId=@org and f.zt='1' and (@kw='' or br.xm like @like or cast(f.patId as varchar)=@kw)
order by f.CreateTime desc"
                : @"select top 100 f.sbbabId id,f.patId,br.xm,br.blh,f.bxCode,sb.Name bxName,f.ksrq,f.jsrq,f.zcs,f.sycs,f.CreatorCode,f.CreateTime
from xt_sbbab f with(nolock) left join xt_brjbxx br with(nolock) on br.patid=f.patId and br.OrganizeId=f.OrganizeId
left join xt_sybx sb with(nolock) on sb.bxCode=f.bxCode and sb.OrganizeId=f.OrganizeId and sb.zt='1'
where f.OrganizeId=@org and f.zt='1' and (@kw='' or br.xm like @like or cast(f.patId as varchar)=@kw or f.bxCode=@kw)
order by f.CreateTime desc";
            return ResponseBaseOld.Ok(Q(sql, SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%")));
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
                return ResponseBaseOld.Ok(new { catalog = catalog, code = code, updated = n }, "Đã cập nhật danh mục");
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
                return n > 0 ? ResponseBaseOld.Ok(new { Id = id, updated = n }, "Đã cập nhật dải IP lọc (chỉ CRUD danh mục, chưa có middleware đọc)")
                             : ResponseBaseOld.Fail("Không có bản ghi FilterIP Id=" + id);
            }
            var newId = Guid.NewGuid().ToString();
            Exec(@"insert into Sys_FilterIP (Id,F_Type,F_StartIP,F_EndIP,px,F_Description,CreateTime,CreatorCode,zt)
values (@id,@type,@start,@end,0,@desc,getdate(),@user,'1')",
                SettDb.P("@id", newId), SettDb.P("@type", S(para, "F_Type") ?? "0"), SettDb.P("@start", start),
                SettDb.P("@end", end), SettDb.P("@desc", S(para, "F_Description") ?? ""), SettDb.P("@user", user));
            return ResponseBaseOld.Ok(new { Id = newId }, "Đã thêm dải IP lọc (chỉ CRUD danh mục, chưa có middleware đọc)");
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
            return ResponseBaseOld.Ok(new { Id = id, deleted = n }, "Đã xóa vai trò (mềm)");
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

    }
}
