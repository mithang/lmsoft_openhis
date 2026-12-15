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
                default:
                    sql = "select top 100 Code code,Name name,py from [" + _db.BaseDbName + "].dbo.Sys_Department with(nolock) where OrganizeId=@org and zt='1' and (@kw='' or Name like @like or Code=@kw) order by Code"; break;
            }
            var list = Q(sql, SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }

    }
}