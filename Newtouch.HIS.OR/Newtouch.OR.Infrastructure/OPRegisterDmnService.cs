using NewtouchHIS.Lib.Base.Model;
using NewtouchHIS.Lib.Base.Exceptions;
using Newtouch.OR.ManageSystem.Domain.IDomainServices;
using Newtouch.OR.ManageSystem.Domain.ValueObjects;
using System;
using System.Collections.Generic;
using SqlSugar;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Newtouch.OR.ManageSystem.DomainServices
{
    public class OPRegisterDmnService : DmnServiceBase, IOPRegisterDmnService
    {
        public OPRegisterDmnService()
        {

        }
        public RegistrationListVO getRegistrationInfo(string OrganizeId,string ArrangeId, string sqzt)
        {
            // dot-1698: OrganizeId rong truoc day vua bo loc co so o b
            // (doc xuyen co so neu biet ArrangeId) vua thieu tham so
            // @OrganizeId ma join OR_Operation tham chieu vo dieu kien
            // (loi SQL); ArrangeId rong tuong tu voi @arrangeId o nhanh
            // chua dang ky. Fail-closed nhu controller guard ArrangeId
            // (result null -> VO rong). Chi doc.
            if (string.IsNullOrWhiteSpace(OrganizeId) || string.IsNullOrWhiteSpace(ArrangeId))
                return null;
            string sql = "select b.OrganizeId,a.id,b.id as arrangeId,b.applyId,b.applyno,b.xm,c.xb,b.zyh,b.bq,b.ch,b.zd,a.sszd,a.sszdmc,a.shbq,a.memo,a.ssxh,";
            sql += "(case when datediff(yy,csrq,getdate())>=1 then convert(varchar(3),datediff(yy,csrq,getdate()))+' tuổi' else convert(varchar(2),datediff(mm,csrq,getdate()))+' tháng' end  )nl,";
            var para = new List<SugarParameter>();
            if (sqzt == "4" || sqzt=="Đã đăng ký")
            { //Đã đăng ký
                sql += "d.ssjb,a.ssmc as ssmc,d.ssdm,c.sssj as sssqsj,b.sssj as ssapsj,a.sskssj,a.ssjssj,a.oproom,a.oporder,a.AnesCode,a.ssbw,a.qkdj,a.isgl,a.isjun,a.shuxl,a.shixl,a.zrxl,a.zcxl,a.ryzd,a.ryzdmc,";
                sql += "ysgh=(select top 1 rygh from [dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and ssxh=a.ssxh and rylb='1' and px='1' and zt='1' order by CreateTime desc, Id desc),zlys1 = (select top 1 rygh from[dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and ssxh = a.ssxh and rylb = '2' and px = '1' and zt='1' order by CreateTime desc, Id desc),zlys2=(select top 1 rygh from[dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and ssxh = a.ssxh and rylb = '2' and px = '2' and zt='1' order by CreateTime desc, Id desc),xhhs=(select top 1 rygh from[dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and ssxh = a.ssxh and rylb = '3' and px = '1' and zt='1' order by CreateTime desc, Id desc),xshs=(select top 1 rygh from[dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and ssxh = a.ssxh and rylb = '4' and px = '1' and zt='1' order by CreateTime desc, Id desc),mzys=(select top 1 rygh from[dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and ssxh = a.ssxh and rylb = '5' and px = '1' and zt='1' order by CreateTime desc, Id desc)";
				sql += ",ysxm=(select top 1 ryxm from [dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and ssxh=a.ssxh and rylb='1' and px='1' and zt='1' order by CreateTime desc, Id desc), zlys1name = (select top 1 ryxm from[dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and ssxh = a.ssxh and rylb = '2' and px = '1' and zt='1' order by CreateTime desc, Id desc), zlys2name = (select top 1 ryxm from[dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and ssxh = a.ssxh and rylb = '2' and px = '2' and zt='1' order by CreateTime desc, Id desc), xhhsname = (select top 1 ryxm from[dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and ssxh = a.ssxh and rylb = '3' and px = '1' and zt='1' order by CreateTime desc, Id desc), xshsname = (select top 1 ryxm from[dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and ssxh = a.ssxh and rylb = '4' and px = '1' and zt='1' order by CreateTime desc, Id desc), mzysname = (select top 1 ryxm from[dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and ssxh = a.ssxh and rylb = '5' and px = '1' and zt='1' order by CreateTime desc, Id desc)";
			}
            else
            {//Đã xếp lịch
                sql += "d.ssjb,b.ssmc,d.ssdm,c.sssj as sssqsj,b.sssj as ssapsj,a.sskssj,a.ssjssj,b.oproom,b.oporder,b.AnesCode,b.ssbw,a.qkdj,c.isgl,a.isjun,a.shuxl,a.shixl,a.zrxl,a.zcxl,b.zd as ryzd,b.zd as ryzdmc,";
                sql += "b.ysgh,b.zlys1,b.zlys2,b.xhhs,b.xshs,";
                sql += "c.mzys";
				sql += ",b.ysxm,zlys1name = (select top 1 StaffName from NewtouchHIS_Base..V_C_Sys_StaffWard  where StaffGh = (select top 1 zlys1 from[dbo].OR_Arrangement where id = @arrangeId and OrganizeId=@OrganizeId and zt='1') and OrganizeId=@OrganizeId and zt='1'),zlys2name = (select top 1 StaffName from NewtouchHIS_Base..V_C_Sys_StaffWard  where StaffGh = (select top 1 zlys2 from[dbo].OR_Arrangement where id = @arrangeId and OrganizeId=@OrganizeId and zt='1') and OrganizeId=@OrganizeId and zt='1'),xhhsname = (select top 1 StaffName from NewtouchHIS_Base..V_C_Sys_StaffWard  where StaffGh = (select top 1 xhhs from[dbo].OR_Arrangement where id = @arrangeId and OrganizeId=@OrganizeId and zt='1') and OrganizeId=@OrganizeId and zt='1'),xshsname = (select top 1 StaffName from NewtouchHIS_Base..V_C_Sys_StaffWard  where StaffGh = (select top 1 xshs from[dbo].OR_Arrangement where id = @arrangeId and OrganizeId=@OrganizeId and zt='1') and OrganizeId=@OrganizeId and zt='1')";

			}
            // dot-1718 + fix-forward dot-1725 (verify dot-1718 CHUA
            // PASS): join dang ky a truoc day chi theo ArrangeId nen
            // nhan doi dong khi dang ky lai (FirstOrDefault tuy y);
            // nhung loc thang zt='1' lam mat dang ky da huy
            // (zt='0', sqzt='3' la trang thai hien thi/loc co chu
            // dich). Giu co so + uu tien ban hieu luc, chi lo ban
            // huy khi khong co ban hieu luc. dot-1735: nhieu ban huy
            // lien tiep (hoac nhieu ban hieu luc) van nhan doi/FirstOrDefault
            // tuy y -> chi giu 1 ban: uu tien hieu luc, trong cung hang
            // lay CreateTime/Id moi nhat (huy-only van djzt='3' ban huy
            // moi nhat). Scalar subquery nhan vien mo (rylb/px) khong
            // top 1 nen trung dong hieu luc (race/du lieu cu) lam loi
            // SQL "subquery returned more than 1" -> top 1 moi nhat nhu
            // nhanh else da top 1. Join don c khong co so, join
            // danh muc phau thuat d khong zt (DeleteForm zt='0',
            // GetOperations loc zt='1') nen phau thuat da xoa van cap
            // ssjb/ssdm. Them co so/hieu luc nhu join expand e
            // dot-1698. Chi doc.
            // dot-1742: fix-forward caveat verify dot-1735 (PASS, khong
            // bat buoc): predicate ban thang dang ky so CreateTime tran
            // khong null-safe nen ban CreateTime IS NULL (du lieu cu)
            // song sot canh ban thang nhan doi dong -> coalesce
            // isnull(...,'1900-01-01') ca 2 join, huy-only van djzt='3'.
            // Expand px=1 trung hieu luc (writer luon Insert khong
            // dup-check, xoa+chen khong khoa) nhan doi chi tiet/grid
            // -> ban thang moi nhat (CreateTime nullable san). Join
            // operation d theo ssmc: dup-check writer chi ssdm nen
            // trung ten khac ma la that -> 1 ban moi nhat. Chi doc.
            sql += "from [OR_Arrangement] b left join [OR_Registration] a on a.ArrangeId = b.Id and a.OrganizeId=b.OrganizeId and not exists (select 1 from [OR_Registration] a2 where a2.ArrangeId=b.Id and a2.OrganizeId=b.OrganizeId and ((case when a2.zt='1' then 1 else 0 end)>(case when a.zt='1' then 1 else 0 end) or ((case when a2.zt='1' then 1 else 0 end)=(case when a.zt='1' then 1 else 0 end) and (isnull(a2.CreateTime,'1900-01-01')>isnull(a.CreateTime,'1900-01-01') or (isnull(a2.CreateTime,'1900-01-01')=isnull(a.CreateTime,'1900-01-01') and a2.Id>a.Id))))) left join[OR_ApplyInfo] c on b.ApplyId = c.Id and c.OrganizeId=b.OrganizeId left join [dbo].[OR_ApplyInfo_Expand] e on e.Applyno=c.Applyno and e.OrganizeId=@OrganizeId and e.zt=1 and e.px=1 and not exists (select 1 from [dbo].[OR_ApplyInfo_Expand] e2 where e2.Applyno=e.Applyno and e2.OrganizeId=e.OrganizeId and e2.px=1 and e2.zt=1 and (isnull(e2.CreateTime,'1900-01-01')>isnull(e.CreateTime,'1900-01-01') or (isnull(e2.CreateTime,'1900-01-01')=isnull(e.CreateTime,'1900-01-01') and e2.Id>e.Id))) left join[OR_Operation] d on e.ssmc = d.ssmc and d.organizeId=@OrganizeId and d.zt='1' and not exists (select 1 from [OR_Operation] d2 where d2.ssmc=d.ssmc and d2.organizeId=d.organizeId and d2.zt='1' and (isnull(d2.CreateTime,'1900-01-01')>isnull(d.CreateTime,'1900-01-01') or (isnull(d2.CreateTime,'1900-01-01')=isnull(d.CreateTime,'1900-01-01') and d2.Id>d.Id))) where b.zt=1 ";
            if (!string.IsNullOrWhiteSpace(OrganizeId))
            {
	            sql += " and b.OrganizeId=@OrganizeId ";
				para.Add(new SugarParameter("@OrganizeId",OrganizeId));
            }
            if (!string.IsNullOrWhiteSpace(ArrangeId))
            {
	            sql += " and b.id=@arrangeId";
	            para.Add(new SugarParameter("@arrangeId", ArrangeId));
            }

            return this.FindList<RegistrationListVO>(sql, para.ToArray()).FirstOrDefault();
        }


        /// <summary>
        /// Trang đăng ký phẫu thuật, Lấy danh sách xếp lịch phẫu thuật ở trạng thái đã xếp lịch, đã đăng ký
        /// </summary>
        /// <param name="pagination"></param>
        /// <param name="keyword"></param>
        /// <returns></returns>
        public IList<ArrangeRegVO> GetPagintionList(Pagination pagination, string OrganizeId,string keyword, string bq,string djzt)
        {
            // dot-1718: OrganizeId rong truoc day bo loc co so nen doc
            // lich/dang ky benh nhan moi co so (caller API truyen
            // r.OrganizeId session co the rong); fail-closed nhu
            // getRegistrationInfo dot-1698. Join dang ky b chi theo
            // ArrangeId nen nhan doi dong khi dang ky lai; fix-forward
            // dot-1725 (verify dot-1718): khong loc thang zt='1' vi
            // dang ky da huy zt='0'/sqzt='3' la bucket djzt='3' Huy
            // dang ky co chu dich — giu co so + uu tien ban hieu luc,
            // chi lo ban huy khi khong co ban hieu luc. dot-1735: nhieu
            // ban huy lien tiep van nhan doi dong grid -> chi giu 1 ban
            // (uu tien hieu luc, cung hang CreateTime/Id moi nhat);
            // huy-only van djzt='3'. Join expand c thieu
            // zt nhu getApplyExtendByApplyno. Chi doc.
            if (string.IsNullOrWhiteSpace(OrganizeId))
            {
                if (pagination != null) pagination.records = 0;
                return new List<ArrangeRegVO>();
            }
            var sql = new StringBuilder();
            sql.Append("select a.[OrganizeId],a.[Id],a.[Id] as arrangeId,b.[Id] as registrationId ,[ApplyId],a.[Applyno],a.[zyh] ,[xm],[ks],[bq],[ch],[zd],a.[sqzt],c.[ssmc],c.[ssdm],[sssj],[ysgh],[ysxm] ,a.[AnesCode],a.[oproom] ,a.[oporder] ,[zlys1],[zlys2],[zlys3],[zlys4],[xhhs] ,[xshs] ,a.[ssbw],a.[zt],a.[CreateTime],a.[CreatorCode],a.[LastModifyTime],a.[LastModifierCode],b.ssxh,b.sqzt as djzt from [OR_Arrangement] a left join [OR_Registration] b on a.id = b.ArrangeId and a.OrganizeId=b.OrganizeId and not exists (select 1 from [OR_Registration] b2 where b2.ArrangeId=a.Id and b2.OrganizeId=a.OrganizeId and ((case when b2.zt='1' then 1 else 0 end)>(case when b.zt='1' then 1 else 0 end) or ((case when b2.zt='1' then 1 else 0 end)=(case when b.zt='1' then 1 else 0 end) and (isnull(b2.CreateTime,'1900-01-01')>isnull(b.CreateTime,'1900-01-01') or (isnull(b2.CreateTime,'1900-01-01')=isnull(b.CreateTime,'1900-01-01') and b2.Id>b.Id))))) left join [OR_ApplyInfo_Expand] c on a.organizeId=c.organizeId and a.applyno=c.applyno and c.px=1 and c.zt=1 and not exists (select 1 from [OR_ApplyInfo_Expand] c2 where c2.Applyno=c.applyno and c2.OrganizeId=c.organizeId and c2.px=1 and c2.zt=1 and (isnull(c2.CreateTime,'1900-01-01')>isnull(c.CreateTime,'1900-01-01') or (isnull(c2.CreateTime,'1900-01-01')=isnull(c.CreateTime,'1900-01-01') and c2.Id>c.Id)))  where a.zt != 0");
            sql.Append(" and a.sqzt in(2,4)");
            List<SugarParameter> pars = null;
            if (!string.IsNullOrWhiteSpace(keyword))
            {
                pars = pars ?? new List<SugarParameter>();
                sql.Append(" and(1 = 2");
                sql.Append(" or a.xm like @keyword");
                sql.Append(" or a.zyh like @keyword");
                sql.Append(" or b.ssxh like @keyword");
                sql.Append(")");
                pars.Add(new SugarParameter("@keyword", "%" + keyword.Trim() + "%"));
			}
			if (!string.IsNullOrWhiteSpace(OrganizeId))
			{
				pars = pars ?? new List<SugarParameter>();
				sql.Append(" and a.OrganizeId=@OrganizeId");
				pars.Add(new SugarParameter("@OrganizeId", OrganizeId.Trim()));
			}
			if (!string.IsNullOrWhiteSpace(bq))
            {
                pars = pars ?? new List<SugarParameter>();
                sql.Append(" and a.bq=@bq");
                pars.Add(new SugarParameter("@bq", bq.Trim()));
			}
			if (!string.IsNullOrWhiteSpace(djzt))
			{
				pars = pars ?? new List<SugarParameter>();
				if (djzt == "1")
				{
					sql.Append(" and (b.sqzt=@djzt or b.sqzt is null)");
				}
				else
				{
					sql.Append(" and b.sqzt=@djzt");
				}	

				pars.Add(new SugarParameter("@djzt", djzt.Trim()));
			}
			return this.QueryWithPage<ArrangeRegVO>(sql.ToString(), pagination, pars == null ? null : pars.ToArray());
        }

        public IList<RegistrationListVO> GetPatOpRegistList(string ksrq,string jsrq,string zyh, string djzt,string orgId)
        {
            var sql = new StringBuilder();
            sql.Append(@"select [OrganizeId],[Id],[ArrangeId],[Applyno],[ssxh],[zyh],[sqzt],[ryzd]
,[ryzdmc],[sszd],[sszdmc],[shbq],[ssmc],[ssdm],[ssapsj],[sssqsj],[sskssj]
,[ssjssj],[AnesCode],[oproom],[oporder],[qkdj],[isgl],[isjun],[shuxl],[shixl]
,[zrxl],[zcxl],[ssbw]
FROM [Newtouch_OR].[dbo].[OR_Registration] with(nolock)
where zt='1' and OrganizeId=@orgId ");

            List<SugarParameter> pars = new List<SugarParameter>(); ;
            pars.Add(new SugarParameter("@orgId", orgId));

            if (!string.IsNullOrWhiteSpace(zyh))
            {
                sql.Append(" and zyh=@zyh ");
                pars.Add(new SugarParameter("@zyh", zyh));
            }

            if (!string.IsNullOrWhiteSpace(djzt))
            {
                sql.Append(" and sqzt=@sqzt ");
                pars.Add(new SugarParameter("@sqzt", djzt));
            }

            if (!string.IsNullOrWhiteSpace(ksrq) && !string.IsNullOrWhiteSpace(jsrq))
            {
                sql.Append(" and sskssj>=@ksrq  and ssjssj<@jsrq");
                if (!DateTime.TryParse(ksrq, out var ksrqValue)) throw new FailedException("Ngày bắt đầu không đúng định dạng ngày giờ: " + ksrq);
                if (!DateTime.TryParse(jsrq, out var jsrqValue)) throw new FailedException("Ngày kết thúc không đúng định dạng ngày giờ: " + jsrq);
                pars.Add(new SugarParameter("@ksrq", ksrqValue.ToString("yyyy-MM-dd")));
                pars.Add(new SugarParameter("@jsrq", jsrqValue.AddDays(1).ToString("yyyy-MM-dd")));
            }

            return this.FindList<RegistrationListVO>(sql.ToString(), pars.ToArray());
        }
    }
}
