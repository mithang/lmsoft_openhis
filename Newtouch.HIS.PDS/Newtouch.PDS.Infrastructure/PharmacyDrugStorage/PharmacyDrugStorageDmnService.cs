using NewtouchHIS.Lib.Base.Extension;
using System;
using NewtouchHIS.Lib.Base.Model;
using System.Collections.Generic;
using System.Data;
using System.Data.Common;
using SqlSugar;
using System.Linq;
using System.Text;
using FrameworkBase.MultiOrg.Infrastructure;
using NewtouchHIS.Lib.Framework.Operator;
using Newtouch.Core.Common;
using Newtouch.HIS.Domain.DO;
using Newtouch.HIS.Domain.DTO;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.HIS.Domain.ValueObjects;
using Newtouch.HIS.Domain.VO;
using Newtouch.Infrastructure;
using Newtouch.Infrastructure.Common;
using Newtouch.Infrastructure.TSQL;
using Newtouch.Tools;

namespace Newtouch.HIS.DomainServices
{
    /// <summary>
    /// Tồn kho nhà thuốc
    /// </summary>
    public class PharmacyDrugStorageDmnService : DmnServiceBase, IPharmacyDrugStorageDmnService
    {
        /// <summary>
        /// Khởi tạo
        /// </summary>
        /// <param name="databaseFactory"></param>
        
        /// <summary>
        /// Truy vấn lượng tồn kho
        /// </summary>
        /// <param name="pagination"></param>
        /// <param name="inputCode"></param>
        /// <param name="tybz">Cờ ngừng dùng</param>
        /// <param name="zt"></param>
        /// <param name="noShow0Kc"></param>
        /// <returns></returns>
        public IList<MedicineStockQueryVO> SelectStockTotal(Pagination pagination, string inputCode, string tybz, string zt, bool noShow0Kc)
        {
            if (string.IsNullOrWhiteSpace(pagination.sidx))
            {
                throw new Exception("pagination.sidx is required");
            }
            var sql = new StringBuilder(@"
SELECT  yp.ypmc ,yp.ypCode,
	ypsx.ypgg Gg ,yfbm.yfbmmc deptName,kcxx.yfbmCode,bmypxx.Zcxh,yp.ycmc ,
	ISNULL(CONVERT(DECIMAL(12,4),yp.pfj),0) Ykpfj ,
	ISNULL(CONVERT(DECIMAL(12,4),yp.lsj),0) Yklsj ,
	CONVERT(DECIMAL(12,4),(yp.pfj/yp.bzs) * ISNULL(kcxx.zhyz,0)) pfj ,
	CONVERT(DECIMAL(12,4),(yp.lsj/yp.bzs) * ISNULL(kcxx.zhyz,0)) lsj ,
	dbo.[f_getYfbmYpComplexYpSlandDw](SUM(isnull(kcxx.Kcsl, 0)),@yfbmCode,yp.ypcode,@OrganizeId) Kcslstr ,
	CONVERT(DECIMAL(12,2),SUM(ISNULL(kcxx.Kcsl, 0) * (yp.pfj/yp.bzs))) Pjze,
	CONVERT(DECIMAL(12,2),SUM(ISNULL(kcxx.Kcsl, 0) * (yp.lsj/yp.bzs))) Ljze ,
	yp.py py       
FROM NewtouchHIS_Base.dbo.V_S_xt_yp yp 
	INNER JOIN NewtouchHIS_Base.dbo.V_S_xt_ypsx ypsx ON yp.ypId = ypsx.ypId and ypsx.OrganizeId = yp.OrganizeId
	INNER JOIN xt_yp_bmypxx(NOLOCK) bmypxx ON bmypxx.Ypdm = yp.ypCode AND bmypxx.OrganizeId = yp.OrganizeId
	INNER JOIN NewtouchHIS_Base.dbo.V_S_xt_yfbm yfbm ON  yfbm.yfbmCode= bmypxx.yfbmCode and yfbm.OrganizeId = yp.OrganizeId AND yfbm.zt='1'
	LEFT JOIN xt_yp_kcxx (NOLOCK) kcxx ON kcxx.Ypdm = yp.ypCode and kcxx.OrganizeId = yp.OrganizeId AND kcxx.yfbmCode= bmypxx.yfbmCode AND ( kcxx.zt = @kczt OR @kczt = '')
	LEFT JOIN NewtouchHIS_Base.dbo.V_S_xt_sfdl sfdl ON sfdl.dlCode = yp.dlCode AND sfdl.OrganizeId=kcxx.OrganizeId AND sfdl.zt='1'
WHERE yp.OrganizeId =@OrganizeId
	AND bmypxx.yfbmCode=@yfbmCode
	AND ( bmypxx.zt = @bmypxxzt OR @bmypxxzt = '' )
");
            var paraList = new List<SugarParameter>
            {
                new SugarParameter("@yfbmCode", Constants.CurrentYfbm.yfbmCode),
                new SugarParameter("@OrganizeId", OperatorProvider.GetCurrent().OrganizeId),
                new SugarParameter("@kczt", (tybz ?? "").Trim()),
                new SugarParameter("@bmypxxzt", (zt ?? "").Trim())
            };
            if (!string.IsNullOrWhiteSpace(inputCode))
            {
                sql.AppendLine("	AND ( yp.py LIKE '%'+@inputCode+'%' or yp.ypmc LIKE '%'+@inputCode+'%' or yp.ypCode LIKE '%'+@inputCode+'%')");
                paraList.Add(new SugarParameter("@inputCode", inputCode.Trim()));
            }
            if (noShow0Kc)
            {
                sql.AppendLine("	AND ( kcxx.Kcsl >0)  --1:Không hiển thị tồn kho bằng 0 0:Hiển thị tồn kho bằng 0");
            }
            sql.AppendLine("	GROUP BY yp.ypmc, yp.ypCode, ypsx.ypgg ,yfbm.yfbmmc,kcxx.yfbmCode,bmypxx.Zcxh,yp.ycmc,yp.pfj,yp.lsj,yp.bzs,yp.py, kcxx.zhyz ");
            var list = QueryWithPage<MedicineStockQueryVO>(sql.ToString(), pagination, paraList.ToArray());
            return list;
        }

        /// <summary>
        /// Chi tiết truy vấn lượng tồn kho
        /// </summary>
        /// <param name="ypCode"></param>
        /// <param name="yfbmCode"></param>
        /// <returns></returns>
        public IList<MedicineStockQueryDetailVO> SelectStockDetail(string ypCode, string yfbmCode)
        {
            var strSql = new StringBuilder();
            strSql.Append(@"
SELECT yfbm.yfbmmc deptname, kcxx.pc, kcxx.ph, convert(varchar(100),kcxx.yxq, 111) as yxq, ISNULL(kcxx.ypkw, '') ypkw, kcxx.djsl,kcxx.zhyz,
case when kcxx.zt = 1 then 'Không kiểm soát' else 'Kiểm soát' end kzbz,
(select dbo.[f_getYfbmYpComplexYpSlandDw](kcxx.djsl,@YfbmCode,yp.ypcode,@OrganizeId)) djslstr, 
(select dbo.[f_getYfbmYpComplexYpSlandDw](kcxx.kcsl,@YfbmCode,yp.ypcode,@OrganizeId)) kcslstr,
convert(decimal(12,4),yp.pfj) ykpfj,
convert(decimal(12,4),yp.lsj) yklsj,
convert(decimal(12,2),(kcxx.kcsl * (yp.pfj / yp.bzs))) pjze,
convert(decimal(12,2),(kcxx.kcsl * (yp.lsj / yp.bzs))) ljze,
convert(decimal(12,4),kcxx.jj/yp.bzs*kcxx.zhyz) jj,
convert(decimal(12,4),kcxx.jj) ykjj,
convert(decimal(12,4),yp.pfj/yp.bzs*kcxx.zhyz) pfj,
convert(decimal(12,4),yp.lsj/yp.bzs*kcxx.zhyz) lsj
from xt_yp_kcxx(NOLOCK) kcxx
INNER JOIN newtouchhis_base.dbo.V_S_xt_yp(NOLOCK) yp on kcxx.ypdm = yp.ypcode AND yp.OrganizeId=kcxx.OrganizeId 
INNER JOIN NewtouchHIS_Base.dbo.V_S_xt_ypsx(NOLOCK) ypsx ON yp.ypId = ypsx.ypId and ypsx.OrganizeId = kcxx.OrganizeId 
INNER JOIN dbo.xt_yp_bmypxx(NOLOCK) bmypxx ON bmypxx.yfbmCode = kcxx.yfbmCode AND bmypxx.Ypdm=yp.ypCode AND bmypxx.OrganizeId=kcxx.OrganizeId
INNER JOIN newtouchhis_base.dbo.V_S_xt_yfbm yfbm on yfbm.yfbmcode= bmypxx.yfbmcode AND yfbm.OrganizeId=kcxx.OrganizeId AND yfbm.zt='1'
LEFT JOIN NewtouchHIS_Base.dbo.V_S_xt_sfdl sfdl ON sfdl.dlCode = yp.dlCode AND sfdl.OrganizeId=kcxx.OrganizeId AND sfdl.zt='1'
where kcxx.yfbmcode=@yfbmCode 
AND yp.ypcode = @ypCode 
AND kcxx.OrganizeId=@OrganizeId
group by  kcxx.yxq,kcxx.ph, kcxx.pc, kcxx.ypkw, kcxx.zt, yfbm.yfbmmc, kcxx.djsl,kcxx.jj,yp.ypCode,yp.pfj,yp.bzs,yp.lsj,kcxx.kcsl, kcxx.zhyz
");
            var parms = new SugarParameter[]
            {
                new SugarParameter("@ypCode", (ypCode??"").Trim()),
                new SugarParameter("@yfbmCode", (yfbmCode??"").Trim()),
                new SugarParameter("@OrganizeId", OperatorProvider.GetCurrent().OrganizeId)
            };
            return FindList<MedicineStockQueryDetailVO>(strSql.ToString(), parms).ToList();

        }

        /// <summary>
        /// Truy vấn chứng từ Thông tin chính
        /// </summary>
        /// <param name="pagination"></param>
        /// <param name="qsrj"></param>
        /// <param name="jsrj"></param>
        /// <param name="pdh"></param>
        /// <param name="fph"></param>
        /// <param name="djlx"></param>
        /// <param name="shzt"></param>
        /// <param name="allUseableDjlx"></param>
        /// <param name="orgId"></param>
        /// <param name="curYfbmCode"></param>
        /// <returns></returns>
        public IList<ReceiptQueryVO> SelectReceiptMainInfo(Pagination pagination, DateTime? qsrj, DateTime? jsrj, string pdh, string fph, int? djlx, string shzt, string allUseableDjlx, string orgId, string curYfbmCode)
        {
            var sb = new StringBuilder(@"
select crkdj.djlx, crkdj.shzt
,case crkdj.djlx when 1 then 'Nhập thuốc' when 2 then 'Xuất kho ngoài' when 3 then 'Xuất kho trực tiếp' when 4 then 'Xuất kho theo lĩnh' when 5 then 'Trả lại phát thuốc nội bộ' when 6 then 'Phát thuốc khoa' else '' end djlxmc
,crkdj.crkId crkId, crkdj.Pdh pdh
,(case crkdj.djlx when 1 then '' else ckyfbm.yfbmmc end) ckbmmc
,(case crkdj.djlx when 1 then ckypgys.gysmc when 2 then rkypgys.gysmc else '' end) gysmc
,(case crkdj.djlx when 2 then '' else rkyfbm.yfbmmc end) rkbmmc
,crkdj.Czsj czsj, ypcrkfs.crkfsmc crkfsmc 
,convert(decimal(12,2),ISNULL(sum(crkmx.Pfj * crkmx.sl), 0)) pjze
,convert(decimal(12,2),ISNULL(sum(crkmx.Lsj * crkmx.sl), 0)) ljze
,convert(decimal(12,2),ISNULL(sum(crkmx.jj * crkmx.sl), 0)) zje
,convert(decimal(12,2),ISNULL(sum(crkmx.Lsj * crkmx.sl) - convert(decimal(12,2),sum(crkmx.jj * crkmx.sl)), 0)) jxcj
,crkdj.CreateTime,crkdj.Rksj,crkdj.Cksj
from xt_yp_crkdj(nolock) crkdj
INNER JOIN xt_yp_crkmx(NOLOCK) crkmx on crkmx.crkId = crkdj.crkId
INNER JOIN NewtouchHIS_Base.dbo.V_S_xt_yp yp ON yp.ypCode=crkmx.Ypdm AND yp.OrganizeId=@Organizeid
INNER JOIN NewtouchHIS_Base.dbo.V_S_xt_ypsx ypsx ON ypsx.ypId=yp.ypId AND ypsx.OrganizeId=yp.OrganizeId
left join NewtouchHIS_Base.dbo.V_S_xt_ypgys(nolock) ckypgys on ckypgys.gysCode = crkdj.Ckbm and ckypgys.OrganizeId = crkdj.OrganizeId
left join NewtouchHIS_Base.dbo.V_S_xt_ypgys(nolock) rkypgys on rkypgys.gysCode = crkdj.Rkbm and rkypgys.OrganizeId = crkdj.OrganizeId
left join NewtouchHIS_Base.dbo.V_S_xt_yfbm(nolock) ckyfbm on ckyfbm.yfbmCode = crkdj.Ckbm and ckyfbm.OrganizeId = crkdj.OrganizeId
left join NewtouchHIS_Base.dbo.V_S_xt_yfbm(nolock) rkyfbm on rkyfbm.yfbmCode = crkdj.Rkbm and rkyfbm.OrganizeId = crkdj.OrganizeId
left join NewtouchHIS_Base..sys_department(nolock) depart on crkdj.Rkbm = depart.Code and depart.OrganizeId = crkdj.OrganizeId
left join NewtouchHIS_Base.dbo.V_S_xt_ypcrkfs(nolock) ypcrkfs on ypcrkfs.crkfsCode = crkdj.Crkfsdm
where crkdj.OrganizeId =@Organizeid ");
            sb.AppendLine("and ( ");
            sb.AppendLine(" (crkdj.djlx = " + (int)EnumDanJuLX.yaopinruku + " and ckypgys.gysCode is not null and rkyfbm.yfbmCode is not null) --Nhập kho thuốc ");
            sb.AppendLine(" or(crkdj.djlx = " + (int)EnumDanJuLX.waibucuku + " and ckyfbm.yfbmCode=@YfbmCode)--Xuất kho ra ngoài ");
            sb.AppendLine(" or(rkyfbm.yfbmCode is not null or ckyfbm.yfbmCode is not null)--Nhà thuốc <->Kho thuốc ");
            sb.AppendLine(") ");
            sb.AppendLine(" and(crkdj.Rkbm = @YfbmCode or crkdj.Ckbm = @YfbmCode) ");
            var par = new List<SugarParameter>();
            if (qsrj.HasValue)
            {
                sb.Append(" and crkdj.Czsj >= @startTime");
                par.Add(new SugarParameter("@startTime", qsrj.Value));
            }
            if (jsrj.HasValue)
            {
                sb.Append(" and crkdj.Czsj < @endTime");
                par.Add(new SugarParameter("@endTime", jsrj.Value));
            }
            if (!string.IsNullOrWhiteSpace(pdh))
            {
                sb.Append(" and crkdj.Pdh = @pdh");
                par.Add(new SugarParameter("@pdh", pdh));
            }
            if (!string.IsNullOrWhiteSpace(fph))
            {
                sb.Append(" and crkmx.fph = @fph");
                par.Add(new SugarParameter("@fph", fph));
            }
            if (djlx.HasValue)
            {
                sb.Append(" and crkdj.djlx = @djlx");
                par.Add(new SugarParameter("@djlx", djlx));
            }
            if (!string.IsNullOrWhiteSpace(shzt))
            {
                //Trạng thái duyệt chứng từ 0:Chưa duyệt 1:Đã đạt 2:Không đạt
                sb.Append(" and crkdj.shzt = @shzt");
                par.Add(new SugarParameter("@shzt", shzt));
            }
            if (!string.IsNullOrWhiteSpace(allUseableDjlx))
            {
                sb.AppendFormat(" and crkdj.djlx in ({0})", allUseableDjlx);
            }
            sb.Append(@"
group by crkdj.djlx, crkdj.shzt, crkdj.crkId , crkdj.Pdh ,crkdj.Czsj, ypcrkfs.crkfsmc, crkdj.CreateTime,crkdj.Rksj,crkdj.Cksj
,ckypgys.gysmc
,rkypgys.gysmc
,ckyfbm.yfbmmc
,rkyfbm.yfbmmc
,depart.Name");
            par.Add(new SugarParameter("@Organizeid", orgId));
            par.Add(new SugarParameter("@YfbmCode", curYfbmCode));
            return QueryWithPage<ReceiptQueryVO>(sb.ToString(), pagination, par.ToArray());
        }

        /// <summary>
        /// Truy vấn chứng từ Thông tin chính
        /// </summary>
        /// <param name="param"></param>
        /// <returns></returns>
        public IList<ReceiptQueryVO> SelectReceiptMainInfo(ReceiptQueryParam param)
        {
            var sb = new StringBuilder(@"
select crkdj.djlx, crkdj.shzt
,case crkdj.djlx when 1 then  'Nhập thuốc' 
when 2 then (case crkdj.Crkfsdm when '13' then 'Xuất thuốc thiết yếu' when '14' then 'Xuất báo hỏng' else 'Xuất kho ngoài' end)
when 3 then (case crkdj.Crkfsdm when '13' then 'Xuất thuốc thiết yếu' when '14' then 'Xuất báo hỏng' else 'Xuất kho trực tiếp' end) 
when 4 then (case crkdj.Crkfsdm when '13' then 'Xuất thuốc thiết yếu' when '14' then 'Xuất báo hỏng' else 'Xuất kho theo lĩnh' end)
when 5 then (case crkdj.Crkfsdm when '13' then 'Xuất thuốc thiết yếu' when '14' then 'Xuất báo hỏng' else 'Trả lại phát thuốc nội bộ' end)
when 6 then (case crkdj.Crkfsdm when '13' then 'Xuất thuốc thiết yếu' when '14' then 'Xuất báo hỏng' else 'Phát thuốc khoa' end) 
when 14 then 'Xuất kho hàng loạt' 
else '' end djlxmc,crkdj.crkId crkId, crkdj.Pdh pdh
,(case crkdj.djlx when 1 then '' else ckyfbm.yfbmmc end) ckbmmc
,(case crkdj.djlx when 1 then ckypgys.gysmc when 2 then rkypgys.gysmc else '' end) gysmc
,(case crkdj.djlx when 2 then '' else rkyfbm.yfbmmc end) rkbmmc
,crkdj.Czsj czsj, ypcrkfs.crkfsmc crkfsmc,ypcrkfs.crkfsCode crkfscode
,convert(decimal(12,2),ISNULL(sum(crkmx.Pfj * crkmx.sl), 0)) pjze
,convert(decimal(12,2),ISNULL(sum(crkmx.Lsj * crkmx.sl), 0)) ljze
,convert(decimal(12,2),ISNULL(sum(crkmx.Zje), 0)) zje
,convert(decimal(12,2),ISNULL(sum(crkmx.Lsj * crkmx.sl) - convert(decimal(12,2),sum(crkmx.jj * crkmx.sl)), 0)) jxcj
,crkdj.CreateTime,crkdj.Rksj,crkdj.Cksj
from xt_yp_crkdj(nolock) crkdj
INNER JOIN xt_yp_crkmx(NOLOCK) crkmx on crkmx.crkId = crkdj.crkId
INNER JOIN NewtouchHIS_Base.dbo.V_S_xt_yp yp ON yp.ypCode=crkmx.Ypdm AND yp.OrganizeId=@Organizeid
INNER JOIN NewtouchHIS_Base.dbo.V_S_xt_ypsx ypsx ON ypsx.ypId=yp.ypId AND ypsx.OrganizeId=yp.OrganizeId
left join NewtouchHIS_Base.dbo.V_S_xt_ypgys(nolock) ckypgys on ckypgys.gysCode = crkdj.Ckbm and ckypgys.OrganizeId = crkdj.OrganizeId
left join NewtouchHIS_Base.dbo.V_S_xt_ypgys(nolock) rkypgys on rkypgys.gysCode = crkdj.Rkbm and rkypgys.OrganizeId = crkdj.OrganizeId
left join NewtouchHIS_Base.dbo.V_S_xt_yfbm(nolock) ckyfbm on ckyfbm.yfbmCode = crkdj.Ckbm and ckyfbm.OrganizeId = crkdj.OrganizeId
left join NewtouchHIS_Base.dbo.V_S_xt_yfbm(nolock) rkyfbm on rkyfbm.yfbmCode = crkdj.Rkbm and rkyfbm.OrganizeId = crkdj.OrganizeId
left join NewtouchHIS_Base..sys_department(nolock) depart on crkdj.Rkbm = depart.Code and depart.OrganizeId = crkdj.OrganizeId
left join NewtouchHIS_Base.dbo.V_S_xt_ypcrkfs(nolock) ypcrkfs on ypcrkfs.crkfsCode = crkdj.Crkfsdm
where crkdj.OrganizeId =@Organizeid  and crkdj.zt='1'
");
            sb.AppendLine("and ( ");
            sb.AppendLine(" (crkdj.djlx = " + (int)EnumDanJuLX.yaopinruku + " and ckypgys.gysCode is not null and rkyfbm.yfbmCode is not null) --Nhập kho thuốc ");
            sb.AppendLine(" or(crkdj.djlx = " + (int)EnumDanJuLX.waibucuku + " and ckyfbm.yfbmCode=@YfbmCode)--Xuất kho ra ngoài ");
            sb.AppendLine(" or(rkyfbm.yfbmCode is not null or ckyfbm.yfbmCode is not null)--Nhà thuốc <->Kho thuốc ");
            sb.AppendLine(") ");
            sb.AppendLine(" and(crkdj.Rkbm = @YfbmCode or crkdj.Ckbm = @YfbmCode) ");
            var par = new List<SugarParameter>();
            if (param.qsrj.HasValue)
            {
                sb.AppendLine(" and crkdj.Czsj BETWEEN @startTime and @endTime");
                par.Add(new SugarParameter("@startTime", param.qsrj == null ? DateTime.Now.AddDays(-1) : param.qsrj));
                par.Add(new SugarParameter("@endTime", param.jsrj == null ? DateTime.Now : param.jsrj));
            }
            if (!string.IsNullOrWhiteSpace(param.pdh))
            {
                sb.AppendLine(" and crkdj.Pdh like '%'+@pdh+'%' ");
                par.Add(new SugarParameter("@pdh", param.pdh));
            }
            if (!string.IsNullOrWhiteSpace(param.fph))
            {
                sb.AppendLine(" and crkmx.fph like '%'+@fph+'%' ");
                par.Add(new SugarParameter("@fph", param.fph));
            }
            if (param.djlx.HasValue)
            {
                if (param.djlx==13)
                {
                    sb.AppendLine(" and ypcrkfs.crkfsCode=@djlx");
                }else
                {
                    sb.AppendLine(" and crkdj.djlx = @djlx ");
                }
                
                par.Add(new SugarParameter("@djlx", param.djlx));
            }
            if (!string.IsNullOrWhiteSpace(param.shzt))
            {
                //Trạng thái duyệt chứng từ 0:Chưa duyệt 1:Đã đạt 2:Không đạt
                sb.AppendLine(" and crkdj.shzt = @shzt ");
                par.Add(new SugarParameter("@shzt", param.shzt));
            }
            if (param.alldjlx != null && param.alldjlx.Length > 0)
            {
                sb.AppendLine(string.Format(" AND crkdj.djlx IN ({0}) ", string.Join(",", param.alldjlx)));
            }
            sb.AppendLine(FilterGys(param.gys, param.djlx));
            sb.AppendLine(@"group by crkdj.djlx, crkdj.shzt, crkdj.crkId , crkdj.Pdh ,crkdj.Czsj, ypcrkfs.crkfsmc,ypcrkfs.crkfsCode,crkdj.Crkfsdm, crkdj.CreateTime,ckypgys.gysmc,rkypgys.gysmc,ckyfbm.yfbmmc,rkyfbm.yfbmmc,depart.Name,crkdj.Rksj,crkdj.Cksj");
            par.Add(new SugarParameter("@Organizeid", param.orgId));
            par.Add(new SugarParameter("@YfbmCode", param.curYfbmCode));
            var cc = new StringBuilder(@"");
            cc.AppendLine("select aa.*,sum(b.zje) jjzje from ("+sb.ToString()+") aa,("+ sb.ToString()+ ") b  group by aa.jxcj,aa.zje,aa.ljze,aa.pjze,aa.djlxmc,aa.djlx, aa.shzt, aa.crkId , aa.Pdh ,aa.Czsj, aa.crkfsmc,aa.crkfscode, aa.CreateTime,aa.gysmc,aa.ckbmmc,aa.rkbmmc,aa.Rksj,aa.Cksj");
            return QueryWithPage<ReceiptQueryVO>(cc.ToString(), param.pagination, par.ToArray());
        }
        /// <summary>
        /// Truy vấn chuẩn bị thuốc cho khoa Thông tin chính
        /// </summary>
        /// <param name="param"></param>
        /// <returns></returns>
        public IList<DrupreparationVO> SelectDrupreparationInfo(SelectDrupreParam param)
        {
            var sb = new StringBuilder(@"
select ksby.Id,ksby.shzt,bq.bqmc,yfbm.yfbmmc,ksby.CreatorCode,
(select sum(convert(decimal(16,4),pfj)) from [dbo].[xt_bqksbymx] mx where mx.byId=ksby.Id) pfj,
(select sum(convert(decimal(16,4),lsj)) from [dbo].[xt_bqksbymx] mx where mx.byId=ksby.Id) lsj,
ksby.CreateTime
 from 
[dbo].[xt_bqksby] ksby
left join [NewtouchHIS_Base].[dbo].[V_S_xt_bq] bq
on ksby.bqbm=bq.bqCode and bq.OrganizeId=ksby.OrganizeId
left join [NewtouchHIS_Base].[dbo].[xt_yfbm] yfbm
on yfbm.yfbmCode=ksby.yfbm and yfbm.OrganizeId=ksby.OrganizeId
where ksby.OrganizeId=@Organizeid
");
            var par = new List<SugarParameter>();
            if (param.qsrj.HasValue)
            {
                sb.AppendLine(" and CONVERT(datetime,convert(varchar,convert(datetime2,convert(varchar,ksby.CreateTime,120)),120)) BETWEEN @startTime and @endTime");
                par.Add(new SugarParameter("@startTime", param.qsrj == null ? DateTime.Now.AddDays(-1) : param.qsrj));
                par.Add(new SugarParameter("@endTime", param.jsrj == null ? DateTime.Now : param.jsrj));
            }
            if (param.shzt!=null&& param.shzt != "")
            {
                sb.AppendLine(" and ksby.shzt=@shzt ");
                par.Add(new SugarParameter("@shzt", param.shzt));
            }
            par.Add(new SugarParameter("@Organizeid", param.orgId));
            return QueryWithPage<DrupreparationVO>(sb.ToString(), param.pagination, par.ToArray());
        }
        /// <summary>
        /// Nhà cung cấp trước
        /// </summary>
        /// <param name="gys"></param>
        /// <param name="djlx"></param>
        /// <returns></returns>
        private string FilterGys(string gys, int? djlx)
        {
            if (!string.IsNullOrWhiteSpace(gys))
            {
                var tmp = new List<string>();
                var gysArr = gys.Split(',');
                foreach (var p in gysArr)
                {
                    var t = p.FilterSql();
                    if (!string.IsNullOrWhiteSpace(p))
                    {
                        tmp.Add('\'' + t + '\'');
                    }
                }
                if (tmp.Count > 0)
                {
                    switch (djlx)
                    {
                        case (int)EnumDanJuLX.waibucuku:
                            return string.Format(" AND rkypgys.gysCode IN ({0})", string.Join(",", tmp));
                        case (int)EnumDanJuLX.yaopinruku:
                            return string.Format(" AND ckypgys.gysCode IN ({0})", string.Join(",", tmp));
                        case null:
                        case 0:
                            return string.Format(" AND (rkypgys.gysCode IN ({0}) OR ckypgys.gysCode IN ({0}))", string.Join(",", tmp));
                    }
                }
            }
            return "";
        }

        /// <summary>
        /// Chi tiết truy vấn chứng từ
        /// </summary>
        /// <param name="crkId"></param>
        /// <param name="djlx"></param>
        /// <param name="orgId"></param>
        /// <returns></returns>
        public IList<ReceiptQueryDetailVO> SelectReceipDetailInfo(string crkId, int djlx, string orgId)
        {
            var sb = new StringBuilder(@"
select crkmxId,ISNULL(RTRIM(LTRIM(Fph)),'') Fph,yp.ypmc,ypsfdl.dlmc yplbmc,ph, pc,ypsx.ypgg gg,yp.bzdw dw --Nhà thuốc、Giữa các kho thuốc nhập xuất tồn đều dùng đơn vị đóng gói
,yp.ycmc sccj,yp.py,crkmx.kl,crkmx.Thyy thyy
,crkmx.sl --Nhà thuốc、Giữa các kho thuốc nhập xuất tồn đều dùng Số lượng đơn vị đóng gói ");
            if (new[] { (int)EnumDanJuLX.yaopinruku }.Contains(djlx))
            {
                sb.AppendLine(@"
,dbo.f_getComplexYpSlandDw(crkmx.sl*crkmx.Rkzhyz, yp.bzs, yp.bzdw, yp.zxdw) slanddw 
,(CASE WHEN crkmx.Rkzhyz<=0 THEN '' ELSE (CONVERT(VARCHAR(15),CONVERT(NUMERIC(11,2),crkmx.jj/crkmx.Rkzhyz*yp.bzs))+'đ/'+yp.bzdw) END) jjdwdj ");
            }
            else
            {
                sb.AppendLine(@"
,dbo.f_getComplexYpSlandDw(crkmx.sl*crkmx.Ckzhyz, yp.bzs, yp.bzdw, yp.zxdw) slanddw 
,(CASE WHEN crkmx.Ckzhyz<=0 THEN '' ELSE (CONVERT(VARCHAR(15),CONVERT(NUMERIC(11,2),crkmx.jj/crkmx.Ckzhyz*yp.bzs))+'đ/'+yp.bzdw) END) jjdwdj ");
            }
            sb.AppendLine(@"
,CONVERT(DECIMAL(12, 2), crkmx.pfj * crkmx.sl ) pjze
,CONVERT(DECIMAL(12, 2), crkmx.lsj * crkmx.sl ) ljze
,ISNULL(crkmx.jj, 0) jj
,CONVERT(DECIMAL(12, 2),ISNULL(crkmx.jj * crkmx.sl, 0))  zje
,CONVERT(DECIMAL(12, 2),(crkmx.lsj * crkmx.sl - ISNULL(crkmx.jj * crkmx.sl, 0))) jxcj
from xt_yp_crkmx(nolock) crkmx
INNER JOIN xt_yp_crkdj(nolock) crkdj on crkmx.crkId = crkdj.crkId AND crkdj.zt='1'
INNER JOIN NewtouchHIS_Base.dbo.V_S_xt_yp(nolock) yp on yp.ypCode = crkmx.Ypdm and yp.OrganizeId = crkdj.OrganizeId
INNER JOIN NewtouchHIS_Base.dbo.V_S_xt_ypsx(nolock) ypsx on ypsx.ypId = yp.ypId and ypsx.OrganizeId = crkdj.OrganizeId
INNER JOIN NewtouchHIS_Base.dbo.V_S_xt_sfdl(nolock) ypsfdl on ypsfdl.dlCode = yp.dlCode and ypsfdl.OrganizeId = crkdj.OrganizeId ");
            if (new[] { (int)EnumDanJuLX.yaopinruku, (int)EnumDanJuLX.neibufayaotuihui }.Contains(djlx))
            {
                ////Dùng bộ phận nhập kho Lấy số sổ sách
                //sb.Append(@" left join xt_yp_bmypxx(nolock) bmypxx on bmypxx.Ypdm = crkmx.Ypdm and bmypxx.yfbmCode = crkdj.rkbm and bmypxx.OrganizeId = crkdj.OrganizeId ");

                //Dùng bộ phận nhập kho Lấy hệ số chuyển đổi tính toán
                sb.Append(@"
left join NewtouchHIS_Base.dbo.V_S_xt_yfbm(nolock) zhyzYfbm on zhyzYfbm.yfbmCode = crkdj.rkbm and zhyzYfbm.OrganizeId = crkdj.OrganizeId");
            }
            else
            {
                ////Dùng bộ phận xuất kho Lấy số sổ sách
                //sb.Append(@" left join xt_yp_bmypxx(nolock) bmypxx on bmypxx.Ypdm = crkmx.Ypdm and bmypxx.yfbmCode = crkdj.ckbm and bmypxx.OrganizeId = crkdj.OrganizeId");

                //Dùng bộ phận xuất kho Lấy hệ số chuyển đổi tính toán
                sb.Append(@"
left join NewtouchHIS_Base.dbo.V_S_xt_yfbm(nolock) zhyzYfbm on zhyzYfbm.yfbmCode = crkdj.ckbm and zhyzYfbm.OrganizeId = crkdj.OrganizeId");
            }

            // dot-1518: @Organizeid đã được truyền vào từ trước nhưng SQL
            // chưa lọc — chi tiết phải thuộc tổ chức hiện tại như danh
            // sách chính (SelectReceiptMainInfo lọc crkdj.OrganizeId),
            // không đọc chi tiết chứng từ tổ chức khác qua crkId đoán được.
            sb.Append(@"
where crkmx.crkId = @crkId and crkdj.OrganizeId = @Organizeid
");
            return FindList<ReceiptQueryDetailVO>(sb.ToString(), new SugarParameter[] {
                new SugarParameter("@crkId",crkId),
                new SugarParameter("@djlx",djlx),
                new SugarParameter("@Organizeid",orgId)
            });
        }

        #region Kiểm kê tồn kho

        /// <summary>
        /// Lấy ngày kiểm kê top 500
        /// </summary>
        /// <returns></returns>
        public List<InventoryDateDropDownVO> GetPdDateDropdownList()
        {
            const string strSql = @"
    SELECT TOP 500 pdxx.pdId,Convert(Varchar(20),pdxx.kssj,120) + '=>' + Isnull(Convert(Varchar(20),pdxx.jssj,120),' ') pdsj
    FROM xt_yp_pdxx(NOLOCK) pdxx
    WHERE pdxx.yfbmCode=@yfbmCode 
    AND pdxx.OrganizeId=@OrganizeId
    AND EXISTS (SELECT 1 FROM dbo.xt_yp_pdxxmx(NOLOCK) pdmx WHERE pdmx.pdId=pdxx.pdId)
	ORDER BY pdxx.CreateTime DESC";

            var param = new SugarParameter[]
            {
                new SugarParameter("@yfbmCode",Constants.CurrentYfbm.yfbmCode),
                new SugarParameter("@OrganizeId",OperatorProvider.GetCurrent().OrganizeId)
            };
            return FindList<InventoryDateDropDownVO>(strSql, param).ToList();
        }

        /// <summary>
        /// Lấy thời gian kiểm kê chưa hoàn thành
        /// </summary>
        /// <returns></returns>
        public List<InventoryDateDropDownVO> GetHangUpPdDates()
        {
            var strSql = new StringBuilder(@"
    SELECT pdxx.pdId,Convert(Varchar(20),pdxx.kssj,120) + '=>' + Isnull(Convert(Varchar(20),pdxx.jssj,120),' ') pdsj
    FROM xt_yp_pdxx(NOLOCK) pdxx
    WHERE pdxx.yfbmCode=@yfbmCode 
    AND pdxx.OrganizeId=@OrganizeId
    AND pdxx.Jssj IS NULL
    AND EXISTS (SELECT 1 FROM dbo.xt_yp_pdxxmx(NOLOCK) pdmx WHERE pdmx.pdId=pdxx.pdId)
");
            var param = new SugarParameter[]
            {
                new SugarParameter("@yfbmCode",Constants.CurrentYfbm.yfbmCode),
                new SugarParameter("@OrganizeId",OperatorProvider.GetCurrent().OrganizeId)
            };
            return FindList<InventoryDateDropDownVO>(strSql.ToString(), param).ToList();
        }

        /// <summary>
        /// Lấy loại thuốc(Kiểm kê)
        /// </summary>
        /// <returns></returns>
        public List<MedicineCategoryVO> GetMedicineCategoryList()
        {
            var strSql = new StringBuilder(@"
SELECT sfdl.dlCode, sfdl.dlmc
FROM NewtouchHIS_Base.dbo.xt_yfbm_yp(NOLOCK) yfyp
INNER JOIN NewtouchHIS_Base.dbo.xt_sfdl(NOLOCK) sfdl ON yfyp.dlCode=sfdl.dlCode AND yfyp.OrganizeId=sfdl.OrganizeId
WHERE yfyp.OrganizeId=@Organizeid AND yfyp.yfbmCode=@YfbmCode
AND yfyp.zt='1' AND sfdl.zt='1'
ORDER BY sfdl.px,sfdl.dlCode
");
            SugarParameter[] param = {
                new SugarParameter("@OrganizeId",OperatorProvider.GetCurrent().OrganizeId),
                new SugarParameter("@YfbmCode",Constants.CurrentYfbm.yfbmCode)
            };

            return FindList<MedicineCategoryVO>(strSql.ToString(), param).ToList();
        }

        /// <summary>
        /// Tạo thông tin kiểm kê
        /// </summary>
        /// <param name="yfbmCode"></param>
        /// <param name="organizeId"></param>
        /// <param name="userCode"></param>
        /// <returns></returns>
        public string GenerateInventoryInfo(string yfbmCode, string organizeId, string userCode)
        {
            var paraList = new List<SugarParameter>
            {
                new SugarParameter("@yfbmCode", yfbmCode),
                new SugarParameter("@OrganizeId",organizeId ),
                new SugarParameter("@CreatorCode", userCode)
            };
            return FindList<string>(TSqlStock.generate_inventoryInfo, paraList.ToArray()).FirstOrDefault();
        }

        /// <summary>
        /// Chuyển đổi số lượng hiển thị trên trang  XX hộp XX viên
        /// </summary>
        /// <returns></returns>
        public string GetYfbmYpComplexYpSlandDw(int sl, string ypCode)
        {
            var strSql = new StringBuilder(@"
                select dbo.[f_getYfbmYpComplexYpSlandDw](@sl,@yfbmCode,@ypCode,@OrganizeId) as slstr
            ");
            SugarParameter[] param =
                {
                   new SugarParameter("@sl",sl),
                   new SugarParameter("@yfbmCode",Constants.CurrentYfbm.yfbmCode),
                   new SugarParameter("@ypCode",ypCode),
                   new SugarParameter("@OrganizeId",OperatorProvider.GetCurrent().OrganizeId)
                };
            return FirstOrDefault<string>(strSql.ToString(), param);
        }

        /// <summary>
        /// Truy vấn thông tin thuốc kiểm kê
        /// </summary>
        /// <param name="pagination"></param>
        /// <param name="pdId"></param>
        /// <param name="pdsj"></param>
        /// <param name="srm"></param>
        /// <param name="ypzt"></param>
        /// <param name="yplb"></param>
        /// <param name="kcxs"></param>
        /// <returns></returns>
        public IList<InventoryInfoVO> SelectInventoryInfoList(Pagination pagination, string pdId, string pdsj, string srm, string ypzt, string yplb, int kcxs)
        {
            var strSql = new StringBuilder(@"
select  pdmxId,CreateTime,ypCode , ypmc , py ,a.ph ,a.pc ,yxq,bzdw,zxdw,llsl_zxbz ,llsl ,sjslstr ,pdscy,
 sjsl,deptSjsl,deptdw ,minSjsl,yksl ,pfj ,lsj ,ykpfj ,yklsj ,zhyz,CONVERT(NUMERIC(11,2),a.lsl*jj)llpfje,CONVERT(NUMERIC(11,2),a.lsl*Lsj)lllsje,CONVERT(NUMERIC(11,2),a.sjs*jj)sjpfje,CONVERT(NUMERIC(11,2),a.sjs*Lsj)sjlsje,pdlsjcy,pdpfjcy,pdsj,jj,ycmc,ypgg
,CONVERT(NUMERIC(11,2),sjs * lsj) spje,CONVERT(NUMERIC(11,2),lsl * lsj) pqje,CONVERT(NUMERIC(11,2),sjs * lsj-lsl * lsj) ykje,a.zsm, a.sfcl
from  (
SELECT  pdxxmx.pdmxId ,
		pdxxmx.CreateTime,
		yp.ypCode ,
		yp.ypmc ,
		ypsx.ypgg ,
		yp.ycmc ,
		yp.py ,
		pdxxmx.ph ,
		pdxxmx.pc ,
		CONVERT(VARCHAR(10),pdxxmx.Yxq,120) yxq,
		yp.bzdw, 
		yp.zxdw,
		CONVERT(VARCHAR(10),pdxxmx.Llsl,50)+yp.zxdw llsl_zxbz ,--Số lượng đóng gói tối thiểu lý thuyết
		(select dbo.[f_getYfbmYpComplexYpSlandDw](pdxxmx.Llsl,@yfbmCode,yp.ypcode,@OrganizeId)) llsl ,--Số lượng đơn vị nhà thuốc lý thuyết 
		(select dbo.[f_getYfbmYpComplexYpSlandDw](pdxxmx.Sjsl,@yfbmCode,yp.ypcode,@OrganizeId)) sjslstr ,--Số lượng đơn vị nhà thuốc thực tế 
		(select dbo.[f_getYfbmYpComplexYpSlandDw]((pdxxmx.Sjsl-pdxxmx.Llsl),@yfbmCode,yp.ypcode,@OrganizeId)) pdscy,--Chênh lệch số kiểm kê
		pdxxmx.sjsl sjsl, --Số lượng đóng gói tối thiểu thực tế
		Floor(pdxxmx.sjsl / pdxxmx.zhyz) deptSjsl,
		dbo.f_getyfbmDw(@yfbmCode,yp.ypCode,@OrganizeId) deptdw ,
		(pdxxmx.sjsl % pdxxmx.zhyz) minSjsl,
		(pdxxmx.Sjsl - pdxxmx.Llsl) yksl ,
		pdxxmx.pfj ,
		pdxxmx.lsj ,
		pdxxmx.ykpfj ,
		pdxxmx.yklsj ,
		pdxxmx.zhyz 
        , CONVERT(NUMERIC(12,2),pdxxmx.Pfj*pdxxmx.Llsl/pdxxmx.Zhyz) llpfje
        , CONVERT(NUMERIC(12,2),pdxxmx.Lsj*pdxxmx.Llsl/pdxxmx.Zhyz) lllsje
        , CONVERT(NUMERIC(12,2),pdxxmx.Pfj*pdxxmx.Sjsl/pdxxmx.Zhyz) sjpfje
        , CONVERT(NUMERIC(12,2),pdxxmx.Lsj*pdxxmx.Sjsl/pdxxmx.Zhyz) sjlsje
		, CONVERT(NUMERIC(12,2),pdxxmx.Lsj*(pdxxmx.Sjsl-pdxxmx.Llsl)/pdxxmx.Zhyz) pdlsjcy --Chênh lệch giá bán lẻ kiểm kê
		, CONVERT(NUMERIC(12,2),pdxxmx.Pfj*(pdxxmx.Sjsl-pdxxmx.Llsl)/pdxxmx.Zhyz) pdpfjcy --Chênh lệch giá nhập kiểm kê
		,@pdsj pdsj,pdxxmx.Llsl lsl,pdxxmx.Sjsl sjs,pdxxmx.zsm, pdxxmx.sfcl
FROM xt_yp_pdxxmx(NOLOCK) pdxxmx
INNER JOIN xt_yp_pdxx(NOLOCK) pdxx ON pdxx.pdId=pdxxmx.pdId
INNER JOIN NewtouchHIS_Base.dbo.xt_yp(NOLOCK) yp ON yp.ypCode=pdxxmx.Ypdm AND yp.OrganizeId=pdxx.OrganizeId
INNER JOIN NewtouchHIS_Base.dbo.xt_ypsx(NOLOCK) ypsx ON ypsx.ypId=yp.ypId
WHERE pdxx.pdId=@pdId AND pdxx.OrganizeId=@OrganizeId AND pdxx.yfbmCode=@yfbmCode
AND (pdxxmx.Sjsl>0 OR pdxxmx.Llsl>0)
");
            if (!string.IsNullOrEmpty(srm))
            {
                strSql.AppendLine("AND (yp.py LIKE @srm OR yp.Ypmc LIKE @srm) ");
            }
            if (!string.IsNullOrEmpty(ypzt))
            {
                strSql.AppendLine("AND (yp.zt = @ypzt OR @ypzt = '-1') ");
            }
            if (!string.IsNullOrEmpty(yplb))
            {
                strSql.AppendLine("AND (yp.dlCode = @yplb OR @yplb = '-1') ");
            }
            switch (kcxs)
            {
                case (int)EnumKCXS.Xslkc://Hiển thị tồn kho bằng 0
                    strSql.AppendLine("AND (Llsl = 0 OR Sjsl = 0) ");
                    break;
                case (int)EnumKCXS.Bxsllslwl: //Không hiển thị số lượng lý thuyết là0
                    strSql.AppendLine("AND Llsl <> 0 ");
                    break;
                case (int)EnumKCXS.Bxssjslwl:  //Không hiển thị số lượng thực tế là0
                    strSql.AppendLine("AND Sjsl <> 0 ");
                    break;
                case (int)EnumKCXS.Bxslzdwl:  //Không hiển thị cả hai đều là0
                    strSql.AppendLine("AND (Llsl <> 0 AND Sjsl<>0) ");
                    break;
            }
            strSql.AppendLine(@" ) a 
    left join (
   select kcxx.OrganizeId,kcxx.yfbmCode,kcxx.ypdm,max(kcxx.jj) jj 
			  from NewtouchHIS_PDS.dbo.xt_yp_kcxx(NOLOCK)  as kcxx 
			  group by kcxx.OrganizeId,kcxx.yfbmCode,kcxx.ypdm
) b on b.yfbmCode=@yfbmCode and a.ypCode=b.ypdm and b.OrganizeId=@OrganizeId
");
            var inSugarParameterList = new List<SugarParameter>
            {
                new SugarParameter("@pdId", pdId),
                new SugarParameter("@pdsj", pdsj),
                new SugarParameter("@srm", "%" + (srm ?? "") + "%"),
                new SugarParameter("@ypzt", (ypzt??"").Trim()),
                new SugarParameter("@yplb", (yplb??"").Trim()),
                new SugarParameter("@yfbmCode", Constants.CurrentYfbm.yfbmCode),
                new SugarParameter("@OrganizeId", OperatorProvider.GetCurrent().OrganizeId)
            };
            return QueryWithPage<InventoryInfoVO>(strSql.ToString(), pagination, inSugarParameterList.ToArray());
        }

        /// <summary>
        /// Truy vấn thông tin thuốc kiểm kê Đơn vị độc lập
        /// </summary>
        /// <param name="pagination"></param>
        /// <param name="pdId"></param>
        /// <param name="pdsj"></param>
        /// <param name="srm"></param>
        /// <param name="ypzt"></param>
        /// <param name="yplb"></param>
        /// <param name="kcxs"></param>
        /// <returns></returns>
        public IList<InventoryInfoVO> SelectInventoryDetailIndependentUnit(Pagination pagination, string pdId, string pdsj, string srm, string ypzt, string yplb, int kcxs)
        {
            var strSql = new StringBuilder(@"
SELECT  pdxxmx.pdmxId ,
		pdxxmx.CreateTime,
		yp.ypCode ,
		yp.ypmc ,
		ypsx.ypgg ,
		yp.ycmc ,
		yp.py ,
		pdxxmx.ph ,
		pdxxmx.pc ,
		CONVERT(VARCHAR(10),pdxxmx.Yxq,120) yxq,
		yp.bzdw, 
		yp.zxdw,
		CONVERT(VARCHAR(10),pdxxmx.Llsl,50)+yp.zxdw llsl_zxbz ,--Số lượng đóng gói tối thiểu lý thuyết
		(select dbo.[f_getYfbmYpComplexYpSlandDw](pdxxmx.Llsl,@yfbmCode,yp.ypcode,@OrganizeId)) llsl ,--Số lượng đơn vị nhà thuốc lý thuyết 
		(select dbo.[f_getYfbmYpComplexYpSlandDw](pdxxmx.Sjsl,@yfbmCode,yp.ypcode,@OrganizeId)) sjslstr ,--Số lượng đơn vị nhà thuốc thực tế 
		pdxxmx.sjsl sjsl, --Số lượng đóng gói tối thiểu thực tế
		Floor(pdxxmx.sjsl / pdxxmx.zhyz) deptSjsl,
		dbo.f_getyfbmDw(@yfbmCode, yp.ypCode, @OrganizeId) deptdw ,
		pdxxmx.sjsl minSjsl,
		(pdxxmx.Sjsl - pdxxmx.Llsl) yksl ,
		pdxxmx.pfj ,
		pdxxmx.lsj ,
		pdxxmx.ykpfj ,
		pdxxmx.yklsj ,
		pdxxmx.zhyz 
        , CONVERT(NUMERIC(12,2),pdxxmx.Pfj*pdxxmx.Llsl/pdxxmx.Zhyz) llpfje
        , CONVERT(NUMERIC(12,2),pdxxmx.Lsj*pdxxmx.Llsl/pdxxmx.Zhyz) lllsje
        , CONVERT(NUMERIC(12,2),pdxxmx.Pfj*pdxxmx.Sjsl/pdxxmx.Zhyz) sjpfje
        , CONVERT(NUMERIC(12,2),pdxxmx.Lsj*pdxxmx.Sjsl/pdxxmx.Zhyz) sjlsje
		,@pdsj pdsj,
        pdxxmx.zsm,
        pdxxmx.sfcl
FROM xt_yp_pdxxmx(NOLOCK) pdxxmx 
INNER JOIN dbo.xt_yp_pdxx(NOLOCK) pdxx ON pdxx.pdId=pdxxmx.pdId
INNER JOIN NewtouchHIS_Base.dbo.xt_yp(NOLOCK) yp ON pdxxmx.Ypdm=yp.ypCode AND yp.OrganizeId=pdxx.OrganizeId
INNER JOIN NewtouchHIS_Base.dbo.xt_ypsx(NOLOCK) ypsx ON ypsx.ypId=yp.ypId
WHERE pdxx.OrganizeId=@OrganizeId
AND pdxx.pdId = @pdId
AND pdxx.yfbmCode = @yfbmCode
");
            if (!string.IsNullOrEmpty(srm))
            {
                strSql.AppendLine("AND (yp.Ypmc LIKE @srm OR pdxxmx.Ypdm LIKE @srm ) ");
            }
            if (!string.IsNullOrEmpty(ypzt))
            {
                strSql.AppendLine("AND (yp.zt = @ypzt OR @ypzt = '-1') ");
            }
            if (!string.IsNullOrEmpty(yplb))
            {
                strSql.AppendLine("AND (yp.dlCode = @yplb OR @yplb = '-1') ");
            }
            switch (kcxs)
            {
                case (int)EnumKCXS.Xslkc://Hiển thị tồn kho bằng 0
                    strSql.AppendLine("AND (Llsl = 0 OR Sjsl = 0) ");
                    break;
                case (int)EnumKCXS.Bxsllslwl: //Không hiển thị số lượng lý thuyết là0
                    strSql.AppendLine("AND Llsl <> 0 ");
                    break;
                case (int)EnumKCXS.Bxssjslwl:  //Không hiển thị số lượng thực tế là0
                    strSql.AppendLine("AND Sjsl <> 0 ");
                    break;
                case (int)EnumKCXS.Bxslzdwl:  //Không hiển thị cả hai đều là0
                    strSql.AppendLine("AND (Llsl <> 0 AND Sjsl<>0) ");
                    break;
            }

            var inSugarParameterList = new List<SugarParameter>
            {
                new SugarParameter("@pdId", pdId),
                new SugarParameter("@pdsj", pdsj),
                new SugarParameter("@srm", "%" + (srm ?? "") + "%"),
                new SugarParameter("@ypzt", (ypzt??"").Trim()),
                new SugarParameter("@yplb", (yplb??"").Trim()),
                new SugarParameter("@yfbmCode", Constants.CurrentYfbm.yfbmCode),
                new SugarParameter("@OrganizeId", OperatorProvider.GetCurrent().OrganizeId)
            };
            return QueryWithPage<InventoryInfoVO>(strSql.ToString(), pagination, inSugarParameterList.ToArray());
        }

        /// <summary>
        /// Kết thúc kiểm kê
        /// </summary>
        /// <returns></returns>
        public string EndInventoryInfo(string pdId)
        {
            var paraList = new List<SugarParameter>
            {
                new SugarParameter("@pdId", pdId),
                new SugarParameter("@OrganizeId", OperatorProvider.GetCurrent().OrganizeId),
                new SugarParameter("@CreatorCode", OperatorProvider.GetCurrent().UserCode)
            };
            return FindList<string>(TSqlStock.end_inventoryInfo, paraList.ToArray()).FirstOrDefault();
        }

        /// <summary>
        /// Hủy kiểm kê 
        /// Xóa Thông tin kiểm kê(xt_yp_pdxx),Chi tiết thông tin kiểm kê(xt_yp_pdxxmx)
        /// </summary>
        public void CancelInventory_old(string pdId)
        {
            using (var db = new EFDbTransaction().BeginTrans())
            {
                //Xóa bảng kiểm kê
                var inventoryEntity = db.FindEntity<SysMedicineInventoryEntity>(p => p.pdId == pdId);
                // dot-584B lop E: thao tac nguoi dung huy kiem ke — strict, header khong ton tai/0-row la loi ro. Cho parent chot 8.1 (brief dot-597).
                if (inventoryEntity == null)
                    throw new Exception("Không tìm thấy phiếu kiểm kê [" + pdId + "]");
                if (db.Delete(inventoryEntity) <= 0)
                    throw new Exception("Không xóa được phiếu kiểm kê [" + pdId + "]");
                //Xóa bảng chi tiết kiểm kê
                var inventoryDetailEntityList = db.IQueryable<SysMedicineInventoryDetailEntity>().Where(a => a.pdId == pdId).ToList();
                foreach (var item in inventoryDetailEntityList)
                {
                    if (db.Delete(item) <= 0)
                        throw new Exception("Không xóa được chi tiết kiểm kê [" + item.pdmxId + "]");
                }
                db.Commit();
            }
        }

        /// <summary>
        /// Hủy kiểm kê 
        /// Xóa Thông tin kiểm kê(xt_yp_pdxx),Chi tiết thông tin kiểm kê(xt_yp_pdxxmx)
        /// </summary>
        public void CancelInventory(string pdId)
        {
            var sql = new StringBuilder(@"
DELETE FROM dbo.xt_yp_pdxx WHERE pdId=@pdId_param;
IF @@ERROR <>0
BEGIN
	SELECT 0 AS Jgxx
END
ELSE
BEGIN
	DECLARE @tmpTab TABLE(pdmxId VARCHAR(50));
	INSERT INTO @tmpTab SELECT TOP 500 pdmxId FROM dbo.xt_yp_pdxxmx(NOLOCK) WHERE pdId=@pdId_param;

	WHILE EXISTS(SELECT 1 FROM @tmpTab)
	BEGIN
		DELETE FROM dbo.xt_yp_pdxxmx WHERE pdmxId IN (SELECT pdmxId FROM @tmpTab);
		DELETE FROM @tmpTab;
		INSERT INTO @tmpTab SELECT TOP 500 pdmxId FROM dbo.xt_yp_pdxxmx(NOLOCK) WHERE pdId=@pdId_param;
	END
	SELECT 1 AS Jgxx
END
");
            var result = FindList<int>(sql.ToString(), new SugarParameter[]
            {
                new SugarParameter("@pdId_param", pdId)
            }).FirstOrDefault();
            if (result == 0)
            {
                throw new Exception("Hủy thất bại!");
            }
        }
        #endregion

        #region Kết chuyển tồn kho
        /// <summary>
        /// Lấy thuộc tính đặc biệt của thuốc
        /// </summary>
        /// <returns></returns>
        public List<DrugSpecialPropertiesVO> GetDrugSpecialPropertiesList()
        {
            StringBuilder strSql = new StringBuilder();
            strSql.Append(@"
                            select itemDetail.Code,itemDetail.Name 
                            from NewtouchHIS_Base.dbo.V_S_Sys_Items items
                            inner join NewtouchHIS_Base.dbo.V_S_Sys_ItemsDetail itemDetail on itemDetail.ItemId=items.Id
                            where items.Code='XT_YP_TSSX' 
                                  and (itemDetail.TopOrganizeId=@TopOrganizeId or itemDetail.TopOrganizeId='*')
                         ");
            SugarParameter[] param =
                {
                    new SugarParameter("@TopOrganizeId",Constants.TopOrganizeId)
                };
            List<DrugSpecialPropertiesVO> list = this.FindList<DrugSpecialPropertiesVO>(strSql.ToString(), param).ToList();
            return list;
        }

        /// <summary>
        /// Truy vấn thông tin thuốc cần kết chuyển (Bảng chính là tồn kho và chi tiết)
        /// </summary>
        /// <returns></returns>
        public List<NeedCarryOverMedicineVO> SelectNeedCarryOverMedicineList()
        {
            var strSql = new StringBuilder(@"
SELECT kcxx.ypdm ,
	 kcxx.ph ,
	kcxx.pc ,
	kcxx.yxq ,
	kcxx.kcsl ,
	yp.pfj ykpfj ,
	yp.lsj yklsj , 
	kcxx.jj ,
	kcxx.zhyz 
FROM dbo.xt_yp_kcxx(NOLOCK) kcxx 
INNER JOIN newtouchhis_base.dbo.V_S_xt_yp yp on kcxx.ypdm = yp.ypCode AND yp.OrganizeId=kcxx.OrganizeId
INNER JOIN newtouchhis_base.dbo.V_S_xt_ypsx ypsx on yp.ypId = ypsx.ypId AND ypsx.OrganizeId=kcxx.OrganizeId
INNER JOIN xt_yp_bmypxx(NOLOCK) bmyp on bmyp.ypdm = kcxx.ypdm and bmyp.yfbmCode = kcxx.yfbmCode and bmyp.OrganizeId=kcxx.OrganizeId
where kcxx.yfbmCode=@YfbmCode ");
            SugarParameter[] param =
            {
                new SugarParameter("@yfbmCode", Constants.CurrentYfbm.yfbmCode),
                new SugarParameter("@OrganizeId", OperatorProvider.GetCurrent().OrganizeId)
            };
            return FindList<NeedCarryOverMedicineVO>(strSql.ToString(), param).ToList();
        }

        /// <summary>
        /// Kết chuyển 
        /// </summary>
        /// <param name="list"></param>
        /// <param name="zq"></param>
        /// <param name="kssj"></param>
        /// <param name="jssj"></param>
        /// <summary>
        /// G39-F3: kỳ kết chuyển đã tồn tại chưa (cùng nhà thuốc + tổ chức) — chặn kết chuyển trùng kỳ.
        /// Raw SQL COUNT (không dùng IQueryable shim — họ G28/G30: char(n) padding làm sai so sánh chuỗi).
        /// </summary>
        /// <param name="zq">Kỳ kết chuyển (vd 202611)</param>
        /// <returns></returns>
        public bool ExistsCarryOverPeriod(string zq)
        {
            const string sql = @"SELECT COUNT(1) FROM dbo.xt_yp_kcjz(NOLOCK) WHERE zq=@zq AND yfbmCode=@yfbmCode AND OrganizeId=@OrganizeId";
            var par = new SugarParameter[]
            {
                new SugarParameter("@zq", zq ?? ""),
                new SugarParameter("@yfbmCode", Constants.CurrentYfbm.yfbmCode),
                new SugarParameter("@OrganizeId", OperatorProvider.GetCurrent().OrganizeId),
            };
            return FirstOrDefault<int>(sql, par) > 0;
        }

        public void CarryOverMedicine(List<NeedCarryOverMedicineVO> list, string zq, DateTime kssj, DateTime jssj)
        {
            //Chèn tất cả thuốc cần kết chuyển vào bảng kết chuyển
            using (var db = new EFDbTransaction().BeginTrans())
            {
                foreach (var item in list)
                {
                    var entity = new SysMedicineStockCarryOverEntity
                    {
                        kcId = Guid.NewGuid().ToString(),
                        OrganizeId = OperatorProvider.GetCurrent().OrganizeId,
                        yfbmCode = Constants.CurrentYfbm.yfbmCode,
                        Ypdm = item.ypdm,
                        Ph = item.ph,
                        pc = item.pc,
                        Yxq = item.yxq,
                        Kcsl = item.kcsl,
                        Ykpfj = item.ykpfj ?? 0,
                        Yklsj = item.yklsj,
                        Jj = item.jj ?? 0,
                        Zhyz = item.zhyz,
                        kssj = kssj,
                        jssj = jssj,
                        zq = zq
                    };
                    entity.Create();
                    if (db.Insert(entity) <= 0)
                        throw new Exception("Không ghi được kết chuyển tồn kho [" + item.ypdm + "/" + item.ph + "]");
                }
                db.Commit();
            }
        }

        /// <summary>
        /// Truy vấn thuốc đã kết chuyển (Bảng chính là bảng kết chuyển)
        /// </summary>
        /// <param name="pagination"></param>
        /// <param name="zq"></param>
        /// <param name="inputCode"></param>
        /// <returns></returns>
        public IList<CarryOverMedicineVO> SelectCarryOverMedicineList(Pagination pagination, string zq, string inputCode)
        {
            var strSql = new StringBuilder(@"
SELECT jz.zq,
	yp.ypmc ,
	jz.ypdm,
	ypsx.ypgg gg ,
	isnull(jz.kcsl, 0)/jz.Zhyz jzsl ,
	dbo.f_getyfbmDw(jz.yfbmCode, jz.Ypdm, jz.OrganizeId) dw ,
	jz.pc,
	yp.ycmc sccj ,
	CONVERT(NUMERIC(12,4),ISNULL(jz.ykpfj/yp.bzs*jz.Zhyz, 0)) pfj ,
	CONVERT(NUMERIC(12,4),isnull(jz.yklsj/yp.bzs*jz.Zhyz, 0)) lsj ,
	CONVERT(NUMERIC(12,2),isnull(jz.ykpfj/yp.bzs*jz.kcsl, 0)) pfze,
	CONVERT(NUMERIC(12,2),isnull(jz.Yklsj/yp.bzs*jz.kcsl, 0)) lsze,
	jz.CreateTime
from xt_yp_kcjz(NOLOCK) jz
INNER JOIN xt_yp_bmypxx(NOLOCK) bmyp on bmyp.ypdm = jz.ypdm and bmyp.yfbmCode = @yfbmCode AND bmyp.OrganizeId = @OrganizeId
INNER JOIN NewtouchHIS_Base.dbo.V_S_xt_yfbm yfbm ON  yfbm.yfbmCode= jz.yfbmCode AND yfbm.OrganizeId=@OrganizeId
INNER JOIN NewtouchHIS_Base.dbo.V_S_xt_yp yp on bmyp.ypdm = yp.ypCode AND yp.OrganizeId=@OrganizeId 
INNER JOIN NewtouchHIS_Base.dbo.V_S_xt_ypsx ypsx on yp.ypId = ypsx.ypId AND ypsx.OrganizeId=@OrganizeId
where jz.yfbmCode = @yfbmCode
and jz.OrganizeId=@OrganizeId
");

            var inSugarParameterList = new List<SugarParameter>
            {
                new SugarParameter("@OrganizeId", OperatorProvider.GetCurrent().OrganizeId),
                new SugarParameter("@yfbmCode", Constants.CurrentYfbm.yfbmCode)
            };
            if (!string.IsNullOrEmpty(zq))
            {
                strSql.Append(" and jz.zq = @zq");
                inSugarParameterList.Add(new SugarParameter("@zq", zq));
            }
            if (!string.IsNullOrEmpty(inputCode))
            {
                strSql.Append(" and ( yp.ypCode like @inputCode or yp.ypmc like @inputCode or yp.py like lower(@inputCode) )");
                inSugarParameterList.Add(new SugarParameter("@inputCode", "%" + inputCode.Trim() + "%"));
            }
            var list = QueryWithPage<CarryOverMedicineVO>(strSql.ToString(), pagination, inSugarParameterList.ToArray());
            return list;
        }

        #endregion

        #region Thống kê nhập xuất tồn

        /// <summary>
        /// Lấy kỳ kết chuyển và thời gian bắt đầu/kết thúc tương ứng của kỳ
        /// </summary>
        /// <returns></returns>
        public List<AccountPeriodDropDownVO> GetAccountPeriodDropDownList()
        {
            var strSql = new StringBuilder();
            strSql.Append(" select distinct zq,jssj from [dbo].[xt_yp_kcjz] where yfbmCode=@yfbmCode and OrganizeId=@OrganizeId");
            SugarParameter[] param =
                {
                    new SugarParameter("@yfbmCode",Constants.CurrentYfbm.yfbmCode),
                    new SugarParameter("@OrganizeId", OperatorProvider.GetCurrent().OrganizeId)
                };
            return FindList<AccountPeriodDropDownVO>(strSql.ToString(), param).ToList();
        }

        /// <summary>
        /// Loại thuốc (Nhập xuất tồn)
        /// </summary>
        /// <returns></returns>
        public List<MedicineCategoryVO> GetMedicineCategoryList2()
        {
            var strSql = new StringBuilder(@"
SELECT sfdl.dlCode,sfdl.dlmc 
FROM NewtouchHIS_Base.dbo.xt_sfdl(NOLOCK) sfdl 
INNER JOIN NewtouchHIS_Base.dbo.xt_yfbm_yp(NOLOCK) yfbmyp ON yfbmyp.dlCode=sfdl.dlCode AND yfbmyp.OrganizeId=sfdl.OrganizeId
WHERE yfbmyp.OrganizeId=@OrganizeId AND yfbmyp.yfbmCode=@yfbmCode AND sfdl.zt='1' AND yfbmyp.zt='1'
ORDER BY sfdl.px,sfdl.dlCode
            ");
            SugarParameter[] param =
            {
                new SugarParameter("@yfbmCode",Constants.CurrentYfbm.yfbmCode),
                new SugarParameter("@OrganizeId",OperatorProvider.GetCurrent().OrganizeId)
            };
            return FindList<MedicineCategoryVO>(strSql.ToString(), param).ToList();
        }

        /// <summary>
        /// Thống kê nhập xuất tồn
        /// </summary>
        /// <param name="pagination"></param>
        /// <param name="kszq">Tên kỳ bắt đầu (chỉ để hiển thị, proc không có tham số này).</param>
        /// <param name="jszq">Tên kỳ kết thúc (chỉ để hiển thị, proc không có tham số này).</param>
        /// <param name="jsjzsj"></param>
        /// <param name="inputCode">Mã nhập/mã/tên thuốc → @srm của proc.</param>
        /// <param name="deptCode">Không dùng (lấy kho hiện tại Constants.CurrentYfbm.yfbmCode như cũ) — giữ tham số để khỏi đổi controller.</param>
        /// <param name="drugType">Loại thuốc → @dl của proc.</param>
        /// <param name="dosage">Dạng bào chế → @jx của proc.</param>
        /// <param name="drugState">Trạng thái thuốc → @ypzt của proc ("" = tất cả).</param>
        /// <param name="rate"></param>
        /// <param name="ksjzsj"></param>
        /// <returns></returns>
        public IList<PSIStatisticsVO> PsiStatisticsInfoList(Pagination pagination, string kszq, string jszq, DateTime ksjzsj, DateTime jsjzsj, string inputCode, string deptCode, string drugType, string dosage, string drugState, string rate)
        {
            // A6-NX31-003 (D-NX30-CARRY-005): lệnh exec cũ truyền 16 tham số cho proc
            // vendor sp_yp_jxctj nhưng proc CHỈ CÓ 10 tham số ở cả 2 DB
            // (NewtouchHIS_PDS và NewtouchHIS_PDS_STG, sys.parameters đã kiểm chứng):
            // ksjzsj, jsjzsj, Organizeid, YfbmCode, ypzt, srm, dl, jx, rate, shzt
            // → SQL Server báo "too many arguments specified", trang PSIStatistics
            // của PharmacyDrugStorage chết hẳn. Proc là vendor nên KHÔNG ALTER —
            // sửa call site cho khớp chữ ký thật (mẫu call site anh em đã chạy đúng:
            // DrugStorageDmnService.GetPsiStatisticsVo → sp_yp_jxctj_01, cũng 10 tham số).
            // Ánh xạ (theo WHERE trong thân proc): inputCode→@srm (LIKE ypCode/ypmc/py),
            // drugType→@dl (yp.dlCode), dosage→@jx (yp.jx), drugState→@ypzt (yp.zt,
            // "" = tất cả — code cũ đổi trống thành "-1" thì yp.zt='-1' → 0 dòng nên
            // phải giữ ""), @deptCode (giá trị = yfbm hiện tại) → @YfbmCode,
            // @shzt = Approved cố định như call site anh em (view không có ô nhập này).
            // Bỏ: kszq/jszq (tên kỳ, proc không nhận), @sub, phân trang @currPageIndex/
            // @perRows/@orderByParam/@records output (proc không phân trang — phân trang
            // trong bộ nhớ như call site anh em). Vẫn gọi sp_yp_jxctj (không đổi sang
            // _01): 2 proc cùng 10 tên tham số nhưng khác thân — _01 là biến thể cũ
            // (varchar hẹp, INNER JOIN, tính cả mz_cfypczjl/zy_ypyzczjl), sp_yp_jxctj
            // là biến thể mới/rộng hơn (nvarchar(4000), V_S views, LEFT JOIN).
            var paraList = new List<SugarParameter>
            {
                new SugarParameter("@ksjzsj", ksjzsj.ToString(Constants.DateTimeFormat)),
                new SugarParameter("@jsjzsj", jsjzsj.ToString(Constants.DateTimeFormat)),
                new SugarParameter("@Organizeid", OperatorProvider.GetCurrent().OrganizeId),
                new SugarParameter("@YfbmCode", Constants.CurrentYfbm.yfbmCode),
                new SugarParameter("@ypzt", string.IsNullOrWhiteSpace(drugState) ? "" : drugState.Trim()),
                new SugarParameter("@srm", string.IsNullOrWhiteSpace(inputCode) ? "" : inputCode.Trim()),
                new SugarParameter("@dl", string.IsNullOrWhiteSpace(drugType) ? "" : drugType.Trim()),
                new SugarParameter("@jx", string.IsNullOrWhiteSpace(dosage) ? "" : dosage.Trim()),
                new SugarParameter("@rate", string.IsNullOrWhiteSpace(rate) ? -1 : Convert.ToDecimal(rate.Trim())),
                new SugarParameter("@shzt", (int)EnumDjShzt.Approved)
            };
            // Proc trả các cột Ypdm/ypmc/ypgg/dw/jj/lsj/qcsl/rksl/cksl/sysl/qmsl/qcpfze/
            // rkpfze/ckpfze/sypfze/tjsyze/pysl/pksl/pyze/pkze/qmpfze (khớp VO anh em
            // PsiStatisticsVo) — KHÔNG khớp thẳng PSIStatisticsVO của trang này
            // (grid cần gg + các cột tiền *lsze/*jjze + tjze mà proc không trả).
            // Nên đọc qua PsiStatisticsVo rồi chiếu sang PSIStatisticsVO; các cột tiền
            // tính trong C#: *lsze = số lượng × lsj (giá bán lẻ), *jjze = số lượng × jj
            // (giá nhập), tjze = tjsyze — cùng phép tính proc gốc 16 tham số (đã mất)
            // từng làm trong SQL. CẦN VERIFY LIVE: đối chiếu 1-2 thuốc với số liệu
            // tay trước khi coi các cột tiền là chuẩn (cơ số đơn vị của jj/lsj so với
            // số lượng đã quy đổi theo đơn vị nhà thuốc).
            var procRows = FindList<Newtouch.HIS.Domain.Entity.V.PsiStatisticsVo>(
                "exec sp_yp_jxctj @ksjzsj=@ksjzsj,@jsjzsj=@jsjzsj,@Organizeid=@Organizeid,@YfbmCode=@YfbmCode,@ypzt=@ypzt,@srm=@srm,@dl=@dl,@jx=@jx,@rate=@rate,@shzt=@shzt",
                paraList.ToArray());
            var all = procRows.Select(r => new PSIStatisticsVO
            {
                ypdm = r.Ypdm,
                ypmc = r.ypmc,
                gg = r.ypgg,
                dw = r.dw,
                lsj = r.lsj,
                qcsl = r.qcsl,
                rksl = r.rksl,
                cksl = r.cksl,
                sysl = r.sysl,
                qmsl = r.qmsl,
                qclsze = r.qcsl * r.lsj,
                rklsze = r.rksl * r.lsj,
                cklsze = r.cksl * r.lsj,
                sylsze = r.sysl * r.lsj,
                qmlsze = r.qmsl * r.lsj,
                qcjjze = r.qcsl * r.jj,
                rkjjze = r.rksl * r.jj,
                ckjjze = r.cksl * r.jj,
                qmjjze = r.qmsl * r.jj,
                syjjze = r.sysl * r.jj,
                tjze = r.tjsyze
            }).ToList();
            // Sắp xếp trong bộ nhớ theo sidx/sord grid gửi (mặc định 'ypdm desc').
            // sidx có thể đã kèm hướng ("ypdm desc", xem DbShims.PagedQuery) nên tách
            // hướng ra trước; sidx lạ → mặc định ypdm. Không throw khi sidx trống nữa.
            var sidxRaw = (pagination.sidx ?? "").Trim();
            var desc = false;
            var sidx = sidxRaw;
            if (sidxRaw.EndsWith(" desc", StringComparison.OrdinalIgnoreCase))
            {
                desc = true;
                sidx = sidxRaw.Substring(0, sidxRaw.Length - 5).Trim();
            }
            else if (sidxRaw.EndsWith(" asc", StringComparison.OrdinalIgnoreCase))
            {
                sidx = sidxRaw.Substring(0, sidxRaw.Length - 4).Trim();
            }
            else if (!string.IsNullOrWhiteSpace(pagination.sord))
            {
                desc = pagination.sord.Trim().Equals("desc", StringComparison.OrdinalIgnoreCase);
            }
            Func<PSIStatisticsVO, IComparable> sortKey;
            switch ((sidx ?? "").Trim().ToLower())
            {
                case "ypmc": sortKey = v => v.ypmc; break;
                case "gg": sortKey = v => v.gg; break;
                case "dw": sortKey = v => v.dw; break;
                case "lsj": sortKey = v => v.lsj; break;
                case "qcsl": sortKey = v => v.qcsl; break;
                case "rksl": sortKey = v => v.rksl; break;
                case "cksl": sortKey = v => v.cksl; break;
                case "sysl": sortKey = v => v.sysl; break;
                case "qmsl": sortKey = v => v.qmsl; break;
                case "qclsze": sortKey = v => v.qclsze; break;
                case "rklsze": sortKey = v => v.rklsze; break;
                case "cklsze": sortKey = v => v.cklsze; break;
                case "sylsze": sortKey = v => v.sylsze; break;
                case "qmlsze": sortKey = v => v.qmlsze; break;
                case "qcjjze": sortKey = v => v.qcjjze; break;
                case "rkjjze": sortKey = v => v.rkjjze; break;
                case "ckjjze": sortKey = v => v.ckjjze; break;
                case "qmjjze": sortKey = v => v.qmjjze; break;
                case "syjjze": sortKey = v => v.syjjze; break;
                case "tjze": sortKey = v => v.tjze; break;
                default: sortKey = v => v.ypdm; break;
            }
            var sorted = desc ? all.OrderByDescending(sortKey).ToList() : all.OrderBy(sortKey).ToList();
            // Phân trang trong bộ nhớ như call site anh em (proc không phân trang).
            var page = pagination.page ?? 1;
            if (page < 1) page = 1;
            var rows = pagination.rows ?? 15;
            if (rows < 1) rows = 15;
            pagination.records = sorted.Count;
            return sorted.Skip((page - 1) * rows).Take(rows).ToList();
        }


        #endregion

        #region Lấy kho thuốc theo mã nhà thuốc

        /// <summary>
        /// Lấy kho thuốc theo mã nhà thuốc
        /// </summary>
        /// <param name="keyword"></param>
        /// <param name="yfbmCode"></param>
        /// <param name="orgId"></param>
        /// <returns></returns>
        public IList<SysPharmacyDepartmentVEntity> GetTheUpperYkbmCodeList(string keyword, string yfbmCode, string orgId)
        {
            const string strSql = @"
SELECT B.yfbmId,B.yfbmmc,B.yfbmCode,A.OrganizeId,B.mzzybz,B.yjbmjb,B.ksCode,A.zt 
FROM xt_yp_fypz(nolock) A 
INNER JOIN NewtouchHIS_Base.dbo.V_S_xt_yfbm(nolock) B on B.yfbmCode=A.ykCode AND b.OrganizeId=a.OrganizeId AND b.zt='1'
WHERE A.yfCode=@yfbmCode 
AND (b.yfbmmc LIKE '%'+@keyword+'%' OR b.yfbmCode LIKE '%'+@keyword+'%' OR b.yfbmId LIKE '%'+@keyword+'%')
AND A.OrganizeId=@Organizeid 
AND a.zt='1' 
";
            SugarParameter[] param = {
                new SugarParameter("@keyword",keyword==null?"":keyword.Trim()),
                new SugarParameter("@yfbmCode",yfbmCode),
                new SugarParameter("@Organizeid",orgId)
            };
            return FindList<SysPharmacyDepartmentVEntity>(strSql, param).ToList();
        }

        // NX2-001: uy thac cho GetTheUpperYkbmCodeList da co (xem interface).
        public IList<SysPharmacyDepartmentVEntity> GetYfbmList(string keyword, string orgId)
        {
            return GetTheUpperYkbmCodeList(keyword, Constants.CurrentYfbm.yfbmCode, orgId);
        }
        #endregion

        #region  Lấy nhà thuốc theo mã kho thuốc

        /// <summary>
        /// Lấy nhà thuốc phát thuốc theo mã kho thuốc
        /// </summary>
        /// <param name="ykbmCode"></param>
        /// <param name="organizeId"></param>
        /// <returns></returns>
        public IList<SysPharmacyDepartmentVEntity> GetTheLowerYfbmCodeList(string keyword, string ykbmCode, string organizeId)
        {
            var strSql = new StringBuilder(@"
SELECT b.yfbmId, b.yfbmmc, b.yfbmCode, a.OrganizeId, mzzybz, yjbmjb, ksCode, a.zt 
FROM xt_yp_fypz(nolock) A 
INNER JOIN NewtouchHIS_Base.dbo.V_S_xt_yfbm(nolock) B on B.yfbmCode=A.yfCode AND b.OrganizeId=a.OrganizeId AND b.zt='1'
where A.OrganizeId=@OrganizeId
AND a.zt='1'
AND A.ykCode=@yfbmCode
AND (B.yfbmCode LIKE '%'+@keyword+'%' OR B.yfbmmc LIKE '%'+@keyword+'%' OR B.yfbmId LIKE '%'+@keyword+'%') ");
            var param = new List<SugarParameter>
            {
                new SugarParameter("@OrganizeId", organizeId),
                new SugarParameter("@yfbmCode", ykbmCode),
                new SugarParameter("@keyword", keyword)
            };
            return FindList<SysPharmacyDepartmentVEntity>(strSql.ToString(), param.ToArray());

        }
        #endregion

        #region  Lấy khoa theo mã nhà thuốc

        /// <summary>
        /// Lấy khoa theo mã nhà thuốc
        /// </summary>
        /// <param name="ykbmCode"></param>
        /// <param name="orgId"></param>
        /// <returns></returns>
        public IList<SysDepartmentVEntity> GetTheLowerKsCodeList(string ykbmCode, string orgId, string keyword = "")
        {
            var strSql = new StringBuilder(@"
SELECT * 
FROM xt_yp_ksfypz(nolock) A 
LEFT JOIN NewtouchHIS_Base.dbo.sys_department(nolock) B on B.Code=A.ksCode
where A.zt = '1' 
AND B.OrganizeId=@OrganizeId 
AND A.OrganizeId=@OrganizeId
AND A.yfCode = @yfbmCodes
AND (b.Name LIKE '%'+@keyword+'%' OR b.py LIKE '%'+@keyword+'%' OR b.Code LIKE '%'+@keyword+'%')
");
            var param = new List<SugarParameter>
            {
                new SugarParameter("@OrganizeId", orgId),
                new SugarParameter("@yfbmCodes", ykbmCode),
                new SugarParameter("@keyword", (keyword??"").Trim())
            };
            return FindList<SysDepartmentVEntity>(strSql.ToString(), param.ToArray());
        }
        #endregion

        #region Đặt trước tài nguyên

        /// <summary>
        /// Đặt trước tài nguyên (Đóng băng tồn kho,ghimz_cfmxph bảng)
        /// </summary>
        /// <param name="bookItemDo"></param>
        /// <returns></returns>
        public void BookItem(BookItemDo bookItemDo)
        {
            var param = new List<SugarParameter>
            {
                new SugarParameter("@YpCode", bookItemDo.YpCode),
                new SugarParameter("@Sl", bookItemDo.Sl),
                new SugarParameter("@Yfbm", bookItemDo.Yfbm),
                new SugarParameter("@Cfh", bookItemDo.Cfh),
                new SugarParameter("@Yzzxid", bookItemDo.Yzzxid),
                new SugarParameter("@zxId", bookItemDo.zxId),
                new SugarParameter("@OrganizeId", bookItemDo.OrganizeId),
                new SugarParameter("@CreatorCode", bookItemDo.CreatorCode),
                new SugarParameter("@AdtTdrq", bookItemDo.AdtTdrq)
            };
            var outpar = new SugarParameter("@Res", "") { DbType = System.Data.DbType.AnsiString, Size = 100, Direction = ParameterDirection.Output };
            param.Add(outpar);
            FindList<object>(@" EXEC [dbo].[sp_yp_book] @YpCode, @Sl, @Yfbm, @Cfh, @Yzzxid, @zxId, @OrganizeId, @CreatorCode, @AdtTdrq, @Res out", param.ToArray());
            bookItemDo.Res = outpar.Value.ToString();
        }

        /// <summary>
        /// Đặt trước đơn ngoại trú(Đóng băng tồn kho)
        /// </summary>
        /// <param name="apiResp"></param>
        /// <param name="cfnm"></param>
        /// <param name="vo"></param>
        /// <returns></returns>
        public string OutPatientBookItem(object apiResp, string cfnm, cdInfoVO vo)
        {
            if (vo.zje <= 0)
            {
                return "Tổng Số tiền không thể bằng 0";
            }
            using (var db = new EFDbTransaction().BeginTrans())
            {
                var pyparlist = apiResp.ToJson().ToList<PyparListVo>();
                foreach (var bookItemDo in pyparlist.Select(t => new BookItemDo
                {
                    YpCode = t.yp,
                    Sl = (int)t.sl,
                    Yfbm = vo.lyyf,
                    Cfh = t.cfh,
                    OrganizeId = OperatorProvider.GetCurrent().OrganizeId,
                    CreatorCode = OperatorProvider.GetCurrent().UserCode
                }))
                {
                    OutPatientBookItem(bookItemDo);
                    if (!string.IsNullOrWhiteSpace(bookItemDo.Res))
                    {
                        return bookItemDo.Res;
                    }
                }
                db.Commit();
            }
            return "";
        }

        /// <summary>
        /// Đặt trước đơn ngoại trú(Đóng băng tồn kho)
        /// </summary>
        /// <param name="bookItemDo"></param>
        /// <returns></returns>
        public void OutPatientBookItem(BookItemDo bookItemDo)
        {
            var param = new List<SugarParameter>
            {
                new SugarParameter("@YpCode", bookItemDo.YpCode),
                new SugarParameter("@Sl", bookItemDo.Sl),
                new SugarParameter("@Yfbm", bookItemDo.Yfbm),
                new SugarParameter("@Cfh", bookItemDo.Cfh),
                new SugarParameter("@OrganizeId", bookItemDo.OrganizeId),
                new SugarParameter("@CreatorCode", bookItemDo.CreatorCode)
            };
            var outpar = new SugarParameter("@Res", "") { DbType = System.Data.DbType.AnsiString, Size = 100, Direction = ParameterDirection.Output };
            param.Add(outpar);
            FindList<object>(@" EXEC [dbo].[sp_yp_book_mz] @YpCode, @Sl, @Yfbm, @Cfh, @OrganizeId, @CreatorCode, @Res out", param.ToArray());
            bookItemDo.Res = outpar.Value.ToString();
        }

        /// <summary>
        /// Thực hiện y lệnh nội trú(Đóng băng tồn kho)
        /// </summary>
        /// <param name="bookItemDo"></param>
        /// <returns></returns>
        public void HospitalizationBookItem(BookItemDo bookItemDo)
        {
            var param = new List<SugarParameter>
            {
                new SugarParameter("@YpCode", bookItemDo.YpCode),
                new SugarParameter("@Sl", bookItemDo.Sl),
                new SugarParameter("@Yfbm", bookItemDo.Yfbm),
                new SugarParameter("@zxId", bookItemDo.zxId),
                new SugarParameter("@Yzxxid", bookItemDo.Yzzxid),
                new SugarParameter("@OrganizeId", bookItemDo.OrganizeId),
                new SugarParameter("@CreatorCode", bookItemDo.CreatorCode)
            };
            var outpar = new SugarParameter("@Res", "") { DbType = System.Data.DbType.AnsiString, Size = 100, Direction = ParameterDirection.Output };
            param.Add(outpar);
            FindList<object>(@" EXEC [dbo].[sp_yp_book_zy] @YpCode, @Sl, @Yfbm, @zxId, @Yzxxid, @OrganizeId, @CreatorCode, @Res out", param.ToArray());
            bookItemDo.Res = outpar.Value.ToString();
        }

        /// <summary>
        /// Thực hiện y lệnh Lấy đơn giá thuốc
        /// </summary>
        /// <param name="organizeId">Tổ chức ID</param>
        /// <param name="yfbmCode">Nhà thuốc phát thuốc</param>
        /// <param name="ypCode">Mã thuốc</param>
        /// <returns></returns>
        public MedicineDjandZhyzVO GetZYYPdj(string organizeId, string yfbmCode, string ypCode)
        {
            const string sql = @"
select case b.mzzybz when '2' then a.lsj/a.bzs*a.zycls else a.lsj/a.bzs*a.mzcls end dj,
case b.mzzybz when '2' then a.zycls else a.mzcls end zhyz 
from NewtouchHIS_Base..V_C_xt_yp a
inner join NewtouchHIS_Base..V_S_xt_yfbm b on a.organizeId = b.organizeId and b.yfbmCode = @yfbmCode
where a.ypCode = @ypCode and a.organizeId = @organizeId
";
            var param = new List<SugarParameter>
            {
                new SugarParameter("@organizeId", organizeId),
                new SugarParameter("@yfbmCode", yfbmCode),
                new SugarParameter("@ypCode", ypCode)
            };
            var list = FindList<MedicineDjandZhyzVO>(sql, param.ToArray());
            if (list == null || list.Count <= 0)
            {
                return new MedicineDjandZhyzVO { Dj = 0, Zhyz = 0 };
            }

            return list[0];
        }
        #endregion
    }
}
