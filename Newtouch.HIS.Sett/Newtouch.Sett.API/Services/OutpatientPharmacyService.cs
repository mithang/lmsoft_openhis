using Microsoft.Data.SqlClient;
using Newtouch.Sett.API.Models;

namespace Newtouch.Sett.API.Services
{
    /// <summary>
    /// dot-163: api/OutpatientPharmacy/* — endpoint Sett.API gốc mà PDS Web
    /// gọi qua SiteSettAPIHelper (OutPatientPharmacyController.SetPyInfo/
    /// PyInfoSearch/SearchFyInfo/SearchFyDetail, OutPatientDispensingApp,
    /// DeliveryDrugApp) nhưng logic gốc KHÔNG còn trong repo (chỉ còn phía
    /// gọi + DTO: OutPatientpyCfListDTO, cdInfoVO, fyMainInfo,
    /// fyDetailListRequest; fyCfYpInfo là shim rỗng). Vì vậy đọc thật bằng
    /// ADO parameterized trên bảng Sett gốc đã verify schema live
    /// (NewtouchHIS_Sett): mz_cf (cfnm,cfh,ghnm,jsnm,zje,cfzt,fybz,lyyf,lyck,
    /// pyry,pyrq,fyry,fyrq,ks,ksmc,ys,ysmc,cflx,sfrq,jsrq,OrganizeId,zt),
    /// mz_cfmx (cfmxId,cfnm,yp,dl,dj,sl,je,dw,jl,jldw,yl,yldw,yfCode),
    /// mz_gh (xm,kh,mzh,xb,blh), mz_js (fph,xm,blh); tên thuốc join
    /// [Base].xt_yp (ypCode,ypmc,gg) như ParityService.
    /// fybz (EnumFybz gốc): 0=chưa xếp,1=đã xếp,2=đã phát,3=đã trả;
    /// cfzt='1'=đã quyết toán (ParityService dot-154/155).
    ///
    /// GHI (Updatefyzt/UpdatefyztByFY): cố tình KHÔNG ghi. Cập nhật fybz tự
    /// nó đảo ngược được, nhưng quyết token/F-API-01 (localhost-trust) cho
    /// đường ghi này đang chờ user (dot-162 report) — worker không tự quyết.
    /// Endpoint ghi trả FAIL rõ sub_code=OUTPATIENT_PHARMACY_WRITE_NOT_APPROVED,
    /// không chạm DB, để caller gốc/BFF hiện lỗi trung thực thay vì 404/NRE.
    /// </summary>
    public class OutpatientPharmacyService
    {
        private readonly SettDb _db;
        public OutpatientPharmacyService(SettDb db) { _db = db; }

        public ResponseBaseOld Dispatch(string action, string org, ParaData para)
        {
            if (string.IsNullOrWhiteSpace(org)) return ResponseBaseOld.Fail("Thiếu OrganizeId");
            switch (action)
            {
                case "WaitingDispenseMedicineQuery": return Waiting(org, para);
                case "GetpyParListBycfnm": return PyParList(org, para);
                case "GetcfInfoBycfnm": return CfInfo(org, para);
                case "GetfyMainInfoList": return FyMain(org, para);
                case "GetfyDetailInfoList": return FyDetail(org, para);
                case "DeliveryRpDetailQuery": return DeliveryDetail(org, para);
                case "Updatefyzt":
                case "UpdatefyztByFY":
                    return ResponseBaseOld.Fail(
                        "Ghi trạng thái phát thuốc ngoại trú (Updatefyzt) chưa được phê duyệt: chờ quyết token/F-API-01, vòng này chỉ đọc thật, không ghi fybz.",
                        "OUTPATIENT_PHARMACY_WRITE_NOT_APPROVED");
                default: return ResponseBaseOld.Fail("Action không hỗ trợ: " + action);
            }
        }

        private List<Dictionary<string, object>> Q(string sql, params SqlParameter[] ps)
        {
            using (var conn = _db.OpenSett())
            using (var cmd = new SqlCommand(_db.Q(sql), conn))
            {
                cmd.Parameters.AddRange(ps);
                return SettDb.Read(cmd);
            }
        }

        private static string S(ParaData p, string k)
        {
            var v = p.Get(k);
            return string.IsNullOrWhiteSpace(v) ? null : v.Trim();
        }

        // Hàng chờ xếp/phát: đơn đã quyết toán (cfzt='1'), chưa phát
        // (fybz 0/1), đúng nhà thuốc nhận (lyyf=yfbmCode nếu gửi), còn hạn
        // phát yxq ngày tính từ sfrq/jsrq (config fyyxq phía PDS gửi lên).
        // Shape OutPatientpyCfListDTO gốc.
        private ResponseBaseOld Waiting(string org, ParaData para)
        {
            var yfbm = S(para, "yfbmCode") ?? S(para, "lyyf") ?? "";
            int yxq;
            if (!int.TryParse(S(para, "yxq"), out yxq) || yxq < 0) yxq = 0;
            var list = Q(@"
select top 200 cf.jsnm sfxh, cast(cf.jsnm as varchar(20)) sffyxh, cf.cfh,
  gh.xm, gh.kh, cf.brxz brlxmc, coalesce(cf.sfrq, cf.jsrq, cf.CreateTime) sfsj,
  null sfck, cf.ysmc ys, cf.ys Ysdm, cf.ks ksdm, cf.ksmc, null nl,
  gh.mzh, cf.cflxmc lb, cf.zje Zje, cf.fyry Fyczy, cf.pyry Pyczy,
  cf.lyck Fyck, cf.fyry Fyczygh, cf.pyry Pyczygh, js.fph Fph,
  cf.cfnm pcfnm, cf.OrganizeId, cf.lyyf, cf.zje je, cf.fybz, cf.cfzt
from mz_cf cf with(nolock)
left join mz_gh gh with(nolock) on gh.ghnm = cf.ghnm and gh.OrganizeId = cf.OrganizeId and gh.zt = '1'
left join mz_js js with(nolock) on js.jsnm = cf.jsnm and js.OrganizeId = cf.OrganizeId and js.zt = '1'
where cf.OrganizeId = @org and cf.zt = '1' and cf.cfzt = '1'
  and isnull(cf.fybz, '0') in ('0', '1')
  and (@yfbm = '' or cf.lyyf = @yfbm)
  and (@yxq = 0 or coalesce(cf.sfrq, cf.jsrq, cf.CreateTime) >= dateadd(day, -@yxq, getdate()))
order by coalesce(cf.sfrq, cf.jsrq, cf.CreateTime), cf.cfnm",
                SettDb.P("@org", org), SettDb.P("@yfbm", yfbm), SettDb.P("@yxq", yxq));
            return ResponseBaseOld.Ok(list);
        }

        // Chi tiết thuốc của đơn theo cfnm (bước 1 SetPyInfo gốc).
        private ResponseBaseOld PyParList(string org, ParaData para)
        {
            long cfnm;
            if (!long.TryParse(S(para, "cfnm"), out cfnm)) return ResponseBaseOld.Fail("Thiếu cfnm");
            var list = Q(@"
select mx.cfmxId, mx.cfnm, cf.cfh, mx.yp ypCode, yp.ypmc, null gg, mx.dw,
  mx.dj, mx.sl, mx.je, mx.dl, mx.jl, mx.jldw, mx.yl, mx.yldw, mx.yfCode,
  cf.lyyf, cf.fybz
from mz_cfmx mx with(nolock)
inner join mz_cf cf with(nolock) on cf.cfnm = mx.cfnm and cf.OrganizeId = mx.OrganizeId and cf.zt = '1'
left join [NewtouchHIS_Base].dbo.xt_yp yp with(nolock)
  on yp.ypCode = mx.yp and yp.OrganizeId = mx.OrganizeId and yp.zt = '1'
where mx.OrganizeId = @org and mx.zt = '1' and mx.cfnm = @cfnm
order by mx.cfmxId",
                SettDb.P("@org", org), SettDb.P("@cfnm", cfnm));
            return ResponseBaseOld.Ok(list);
        }

        // Tổng tiền + nhà thuốc nhận theo cfnm (bước 2 SetPyInfo, cdInfoVO[]).
        private ResponseBaseOld CfInfo(string org, ParaData para)
        {
            long cfnm;
            if (!long.TryParse(S(para, "cfnm"), out cfnm)) return ResponseBaseOld.Fail("Thiếu cfnm");
            var list = Q(@"
select cf.zje, cf.lyyf, cf.cfh, cf.cfnm, cf.fybz, cf.cfzt, cf.lyck
from mz_cf cf with(nolock)
where cf.OrganizeId = @org and cf.zt = '1' and cf.cfnm = @cfnm",
                SettDb.P("@org", org), SettDb.P("@cfnm", cfnm));
            if (list.Count == 0) return ResponseBaseOld.Fail("Không tìm thấy đơn thuốc cfnm=" + cfnm);
            return ResponseBaseOld.Ok(list);
        }

        // Bảng chính phát thuốc (SearchFyInfo gốc, fyMainInfo + fybz):
        // keyword lọc xm/kh/cfh/fph, đơn đã quyết toán, mới nhất trước.
        private ResponseBaseOld FyMain(string org, ParaData para)
        {
            var kw = S(para, "keyword") ?? "";
            var list = Q(@"
select top 100 js.fph, coalesce(gh.xm, js.xm) xm, null nl, gh.kh, cf.cfh,
  cf.brxz brlx, convert(varchar(19), coalesce(cf.sfrq, cf.jsrq, cf.CreateTime), 120) sfsj,
  cf.zje je, cf.cflx, gh.kh CardNo, gh.xb, cf.ksmc ks, cf.ysmc ys,
  cf.pyry pyy, cf.cfnm, cf.fybz, cf.lyyf, gh.mzh
from mz_cf cf with(nolock)
left join mz_gh gh with(nolock) on gh.ghnm = cf.ghnm and gh.OrganizeId = cf.OrganizeId and gh.zt = '1'
left join mz_js js with(nolock) on js.jsnm = cf.jsnm and js.OrganizeId = cf.OrganizeId and js.zt = '1'
where cf.OrganizeId = @org and cf.zt = '1' and cf.cfzt = '1'
  and (@kw = '' or gh.xm like @like or gh.kh = @kw or cf.cfh = @kw or js.fph = @kw)
order by coalesce(cf.sfrq, cf.jsrq, cf.CreateTime) desc, cf.cfnm desc",
                SettDb.P("@org", org), SettDb.P("@kw", kw), SettDb.P("@like", "%" + kw + "%"));
            return ResponseBaseOld.Ok(list);
        }

        // Bảng con phát thuốc theo cfh (SearchFyDetail gốc,
        // fyDetailListRequest; gg/yfmc/sjap/plh không có cột gốc ở Sett/xt_yp (ycmc lấy thật từ xt_yp);
        // Sett mz_cfmx nên trả null/rỗng trung thực, không bịa).
        private ResponseBaseOld FyDetail(string org, ParaData para)
        {
            var cfh = S(para, "keyword") ?? S(para, "cfh");
            if (cfh == null) return ResponseBaseOld.Fail("Thiếu cfh (keyword)");
            var list = Q(@"
select cf.cfh, mx.cfmxId, yp.ypmc, mx.yp ypCode, null gg, mx.dw, mx.dj,
  mx.je, mx.cfnm, yp.ycmc, mx.jl, mx.jldw, null yfmc, null sjap,
  mx.yl, mx.yldw, cf.fybz yszt, null plh, mx.sl
from mz_cfmx mx with(nolock)
inner join mz_cf cf with(nolock) on cf.cfnm = mx.cfnm and cf.OrganizeId = mx.OrganizeId and cf.zt = '1'
left join [NewtouchHIS_Base].dbo.xt_yp yp with(nolock)
  on yp.ypCode = mx.yp and yp.OrganizeId = mx.OrganizeId and yp.zt = '1'
where mx.OrganizeId = @org and mx.zt = '1' and cf.cfh = @cfh
order by mx.cfmxId",
                SettDb.P("@org", org), SettDb.P("@cfh", cfh));
            return ResponseBaseOld.Ok(list);
        }

        // OutPatientDispensingApp gốc: chi tiết đơn đã thanh toán theo
        // cfh+lyyf để phát; fyCfYpInfo gốc là shim rỗng nên trả cùng shape
        // chi tiết thật như FyDetail + fybz/cfzt để caller kiểm trạng thái.
        private ResponseBaseOld DeliveryDetail(string org, ParaData para)
        {
            var cfh = S(para, "cfh");
            if (cfh == null) return ResponseBaseOld.Fail("Thiếu cfh");
            var lyyf = S(para, "lyyf") ?? "";
            var list = Q(@"
select cf.cfh, cf.cfnm, cf.fybz, cf.cfzt, cf.lyyf, mx.cfmxId,
  mx.yp ypCode, yp.ypmc, null gg, mx.dw, mx.dj, mx.sl, mx.je,
  mx.jl, mx.jldw, mx.yl, mx.yldw, mx.yfCode
from mz_cfmx mx with(nolock)
inner join mz_cf cf with(nolock) on cf.cfnm = mx.cfnm and cf.OrganizeId = mx.OrganizeId and cf.zt = '1'
left join [NewtouchHIS_Base].dbo.xt_yp yp with(nolock)
  on yp.ypCode = mx.yp and yp.OrganizeId = mx.OrganizeId and yp.zt = '1'
where mx.OrganizeId = @org and mx.zt = '1' and cf.cfh = @cfh
  and cf.cfzt = '1' and (@lyyf = '' or cf.lyyf = @lyyf)
order by mx.cfmxId",
                SettDb.P("@org", org), SettDb.P("@cfh", cfh), SettDb.P("@lyyf", lyyf));
            return ResponseBaseOld.Ok(list);
        }
    }
}
