using NewtouchHIS.Lib.Base.Model;
using Newtouch.OR.ManageSystem.Domain.DTO;
using Newtouch.OR.ManageSystem.Domain.Entity;
using Newtouch.OR.ManageSystem.Domain.IDomainServices;
using Newtouch.OR.ManageSystem.Domain.ValueObjects;
using Newtouch.OR.ManageSystem.Infrastructure;
using System;
using System.Collections.Generic;
using SqlSugar;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Newtouch.OR.ManageSystem.DomainServices
{
    public class OpArrangementDmnService : DmnServiceBase, IOpArrangementDmnService
    {
        public OpArrangementDmnService()
        {

        }

        //public IList<ArrangeListVO> GetArrangeList(Pagination pagination, QueryArrangeDto dto) 
        public IList<ArrangeListVO> GetArrangeList(QueryArrangeDto dto)
        {
            // dot-1718: dto/orgId null truoc day bo loc co so (chi loc
            // khi dto.orgId != null) nen thieu co so van doc don benh
            // nhan moi co so; caller API/Web deu dien orgId tu session
            // (r.OrganizeId/OrganizeId) co the null. Fail-closed nhu
            // guard khoa/co so dot-1698. Chi doc.
            if (dto == null || string.IsNullOrWhiteSpace(dto.orgId))
                return new List<ArrangeListVO>();
            #region Chú thíchSQL
            //            string sql = @"SELECT [OrganizeId]
            //      ,[Id]
            //      ,[ApplyId]
            //      ,[Applyno]
            //      ,[ssxh]
            //      ,[zyh]
            //      ,[xm]
            //      ,[ks]
            //      ,[bq]
            //      ,[ch]
            //      ,[zd]
            //      ,[sqzt]
            //      ,[ssmc]
            //      ,[ssdm]
            //      ,[sssj]
            //      ,[ysgh]
            //      ,[ysxm]
            //      ,[AnesCode]
            //      ,[oproom]
            //      ,[oporder]
            //      ,[zlys1]
            //      ,[zlys2]
            //      ,[zlys3]
            //      ,[zlys4]
            //      ,[xhhs]
            //      ,[xshs]
            //      ,[ssbw]
            //      ,[zt]
            //      ,[CreateTime]
            //      ,[CreatorCode]
            //      ,[LastModifyTime]
            //      ,[LastModifierCode]
            //  FROM[dbo].[OR_Arrangement] a with(nolock)
            //  where OrganizeId=@orgId and zt='1'
            //  and exists (select 1 from [OR_ApplyInfo] b with(nolock)
            //		where a.organizeid=b.organizeid and a.zyh=b.zyh and a.[Applyno]=b.[Applyno] and b.zt='1')
            //";
            #endregion
            // dot-1718: join lich b truoc day chi theo ApplyId (khong
            // co so/hieu luc nhu getArrangeIdByApplyId b.zt='1' +
            // OrganizeId, GetArrangeObjByApplyId a.OrganizeId=b.
            // OrganizeId and a.zt=b.zt), join expand c chi px=1 khong
            // zt nhu getApplyExtendByApplyno/dot-1698 (zt=1). Chi doc.
            // dot-1742: lich hieu luc trung ApplyId (Any-check writer
            // khong khoa) va expand px=1 trung (luon Insert khong
            // dup-check) nhan doi dong grid -> ban thang moi nhat
            // (coalesce CreateTime null-safe). Chi doc.
            string sql = @"select a.OrganizeId,a.Id,b.Id as arrangeId,ApplyId,a.Applyno,ssxh,a.zyh,a.xm,a.xb,a.ks,d.bqmc bq,
e.cwmc ch,a.zd,b.sqzt,c.ssmc,c.ssdm,a.sssj,isnull(b.ysgh,a.ysgh) ysgh,isnull(b.ysxm,a.ysxm) ysxm,a.AnesCode,oproom,oporder,
zlys1,zlys2,zlys3,zlys4,xhhs,xshs,a.ssbw,a.zt,a.CreateTime,a.CreatorCode,a.LastModifyTime,a.LastModifierCode,
(case when datediff(yy,a.csrq,getdate())>=1 then convert(varchar(3),datediff(yy,a.csrq,getdate()))+' tuổi' 
else convert(varchar(2),datediff(mm,a.csrq,getdate()))+' tháng' end  )nl 
from [dbo].OR_ApplyInfo a left join [dbo].OR_Arrangement b on a.Id=b.ApplyId and a.OrganizeId=b.OrganizeId and b.zt='1' and not exists (select 1 from [dbo].OR_Arrangement b2 where b2.ApplyId=a.Id and b2.OrganizeId=a.OrganizeId and b2.zt='1' and (isnull(b2.CreateTime,'1900-01-01')>isnull(b.CreateTime,'1900-01-01') or (isnull(b2.CreateTime,'1900-01-01')=isnull(b.CreateTime,'1900-01-01') and b2.Id>b.Id)))
left join [OR_ApplyInfo_Expand] c on a.organizeId=c.organizeId and a.applyno=c.applyno and c.px=1 and c.zt=1 and not exists (select 1 from [OR_ApplyInfo_Expand] c2 where c2.Applyno=c.applyno and c2.OrganizeId=c.organizeId and c2.px=1 and c2.zt=1 and (isnull(c2.CreateTime,'1900-01-01')>isnull(c.CreateTime,'1900-01-01') or (isnull(c2.CreateTime,'1900-01-01')=isnull(c.CreateTime,'1900-01-01') and c2.Id>c.Id)))
left join NewtouchHIS_Base.dbo.V_S_xt_cw e with(nolock) on a.organizeid=e.organizeid and a.ch=e.cwcode and e.zt=1 
left join NewtouchHIS_Base..V_S_xt_bq  d with(nolock) on a.organizeid=d.organizeid and a.bq=d.bqcode and d.zt=1
where a.zt='1' and a.sqzt<> " + (int)EnumSqzt.yqx;
            var para = new List<SugarParameter>();

            if (dto != null)
            {
                if (dto.orgId != null)
                {
                    sql += " and a.OrganizeId=@orgId";
                    para.Add(new SugarParameter("@orgId", dto.orgId));
                }
                if (dto.ksrq != null && dto.jsrq != null)
                {
                    sql += " and a.sssj between @ksrq and @jsrq ";
                    para.Add(new SugarParameter("@ksrq", Convert.ToDateTime(dto.ksrq).ToString("yyyy-MM-dd HH:mm:ss")));
                    para.Add(new SugarParameter("@jsrq", Convert.ToDateTime(dto.jsrq).AddDays(1).ToString("yyyy-MM-dd HH:mm:ss")));
                }
                if (!string.IsNullOrWhiteSpace(dto.keyword))
                {
                    sql += " and (a.zyh=@keyword or a.xm like @keywordLike)";
                    para.Add(new SugarParameter("@keyword", dto.keyword));
                    para.Add(new SugarParameter("@keywordLike", "%" + dto.keyword + "%"));
                }
                if (!string.IsNullOrWhiteSpace(dto.sszt))
                {
                    sql += " and isnull(b.sqzt," + (int)EnumSqzt.dsh + ") = @sszt";
                    para.Add(new SugarParameter("@sszt", dto.sszt));
                }
                if (!string.IsNullOrWhiteSpace(dto.bq))
                {
                    sql += " and a.bq=@bq";
                    para.Add(new SugarParameter("@bq", dto.bq));
                }
                if (!(string.IsNullOrWhiteSpace(dto.ysgh) || dto.ysgh == "undefined"))
                {
                    sql += " and b.ysgh=@ysgh";
                    para.Add(new SugarParameter("@ysgh", dto.ysgh));
                }
                if (!string.IsNullOrWhiteSpace(dto.room))
                {
                    sql += " and oproom=@room";
                    para.Add(new SugarParameter("@room", dto.room));
                }
            }
            return this.FindList<ArrangeListVO>(sql.ToString(), para == null ? null : para.ToArray());
            //return this.FindList<ORArrangementEntity>(sql, para.ToArray());
        }

        public string getArrangeIdByApplyId(string ApplyId, string OrganizeId)
        {
            // dot-1698: ApplyId/OrganizeId rong truoc day bo loc tuong ung
            // nen tra ma lich DAU TIEN cua co so (hoac xuyen co so) thay vi
            // rong; caller ghi (submit/DeleteForm) da guard khoa truoc,
            // endpoint doc truc tiep thi khong. Fail-closed nhu
            // GetArrangeObjByApplyId/getRegistrationInfo. Chi doc.
            if (string.IsNullOrWhiteSpace(ApplyId) || string.IsNullOrWhiteSpace(OrganizeId))
                return null;
            string sql = "select b.Id from [dbo].[OR_ApplyInfo] a left join [dbo].[OR_Arrangement] b on a.Id=b.ApplyId where 1=1 and a.zt='1' and b.zt='1'";
            var para = new List<SugarParameter>();
            if (!string.IsNullOrWhiteSpace(OrganizeId))
            {
                sql += " and a.OrganizeId=@OrganizeId and b.OrganizeId=@OrganizeId ";
                para.Add(new SugarParameter("@OrganizeId", OrganizeId));
            }
            if (!string.IsNullOrWhiteSpace(ApplyId))
            {
                sql += " and a.Id=@ApplyId";
                para.Add(new SugarParameter("@ApplyId", ApplyId));
            }
            // dot-1742: lich hieu luc trung ApplyId (Any-check writer
            // khong khoa, du lieu cu) truoc day FirstOrDefault tuy y ->
            // ban moi nhat xac dinh nhu ban thang GetArrangeList.
            sql += " order by b.CreateTime desc, b.Id desc";
            return Db.Ado.SqlQuery<string>(sql, para.ToArray()).FirstOrDefault();
        }

        public ArrangeListVO GetArrangeObjByApplyId(string ApplyId, string OrganizeId)
        {
            // dot-1698: OrganizeId rong truoc day bo loc co so (doc chi
            // tiet don co so khac neu biet ApplyId) va subquery ten nhan
            // vien o duoi tham chieu @ApplyId vo dieu kien. Fail-closed;
            // controller da tra VO rong khi result null. Chi doc.
            if (string.IsNullOrWhiteSpace(ApplyId) || string.IsNullOrWhiteSpace(OrganizeId))
                return null;
            // dot-1674: AnesCode truoc day chi b.AnesCode (OR_Arrangement)
            // nen chua xep lich (left join b null/sqzt='1') cot Phuong
            // phap gay me trong du don a.AnesCode co gia tri, lech ysgh/
            // ysxm/ssbw cung SQL da fallback ve don khi chua xep. Nay
            // cung case do; da xep thi giu b.AnesCode cua lich. Chi doc.
            // dot-1742: lich trung hieu luc lam Top 1/FirstOrDefault
            // tuy y va 4 scalar ten nhan vien top 1 khong order co the
            // lay lich khac dong b -> ban thang moi nhat + order ca
            // scalar trong/ngoai dong bo. Chi doc.
            string sql = @"select Top 1 a.OrganizeId,b.Id,b.Id as arrangeId,a.id ApplyId,a.Applyno,ssxh,a.zyh,a.xm,a.xb,a.ks,a.bq,a.ch,a.zd,b.sqzt,ssmcn as ssmc,a.ssdm,a.sssj,
case when b.sqzt='1' or b.sqzt is null then a.ysgh else b.ysgh end ysgh,
case when b.sqzt='1' or b.sqzt is null then a.ysxm else b.ysxm end ysxm,
case when b.sqzt='1' or b.sqzt is null then a.AnesCode else b.AnesCode end AnesCode,oproom,oporder,zlys1,zlys2,zlys3,zlys4,zlys1name=(select top 1 ryxm from [dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and zt='1' and rygh=(select top 1 zlys1 from [dbo].OR_Arrangement where applyId=@ApplyId and OrganizeId=@OrganizeId and zt='1' order by CreateTime desc, Id desc) order by CreateTime desc, Id desc),
zlys2name=(select top 1 ryxm from [dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and zt='1' and rygh=(select top 1 zlys2 from [dbo].OR_Arrangement where applyId=@ApplyId and OrganizeId=@OrganizeId and zt='1' order by CreateTime desc, Id desc) order by CreateTime desc, Id desc),
xhhsname=(select top 1 ryxm from [dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and zt='1' and rygh=(select top 1 xhhs from [dbo].OR_Arrangement where applyId=@ApplyId and OrganizeId=@OrganizeId and zt='1' order by CreateTime desc, Id desc) order by CreateTime desc, Id desc),
xshsname=(select top 1 ryxm from [dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and zt='1' and rygh=(select top 1 xshs from [dbo].OR_Arrangement where applyId=@ApplyId and OrganizeId=@OrganizeId and zt='1' order by CreateTime desc, Id desc) order by CreateTime desc, Id desc),
xhhs,xshs,case when b.sqzt='1' or b.sqzt is null then a.ssbw else b.ssbw end ssbw,a.zt,a.CreateTime,a.CreatorCode,a.LastModifyTime,a.LastModifierCode,(case when datediff(yy,csrq,getdate())>=1 then convert(varchar(3),datediff(yy,csrq,getdate()))+' tuổi' else convert(varchar(2),datediff(mm,csrq,getdate()))+' tháng' end  )nl  
from [dbo].OR_ApplyInfo a 
left join [dbo].OR_Arrangement b on a.Id=b.ApplyId and a.OrganizeId=b.OrganizeId  and a.zt=b.zt and not exists (select 1 from [dbo].OR_Arrangement b2 where b2.ApplyId=a.Id and b2.OrganizeId=a.OrganizeId and b2.zt='1' and (isnull(b2.CreateTime,'1900-01-01')>isnull(b.CreateTime,'1900-01-01') or (isnull(b2.CreateTime,'1900-01-01')=isnull(b.CreateTime,'1900-01-01') and b2.Id>b.Id)))
where a.zt='1'";

            var para = new List<SugarParameter>();
            if (!string.IsNullOrWhiteSpace(OrganizeId))
            {
                sql += " and a.OrganizeId=@OrganizeId";
                para.Add(new SugarParameter("@OrganizeId", OrganizeId));
            }
            if (!string.IsNullOrWhiteSpace(ApplyId))
            {
                sql += " and a.Id=@ApplyId";
                para.Add(new SugarParameter("@ApplyId", ApplyId));
            }
            return this.FindList<ArrangeListVO>(sql, para.ToArray()).FirstOrDefault();

        }

        public ORApplyInfoEntity GetApplyInfoByKey(string keyValue, string OrganizeId)
        {
            // dot-1698: keyValue rong truoc day bo loc Id nen
            // FirstOrDefault tra don DAU TIEN cua co so (sai benh nhan),
            // OrganizeId rong thi doc xuyen co so neu biet Id; controller
            // khong guard nhu GetFormJson/GetGridListOP ke ben. Fail-
            // closed, controller tra VO rong khi entity null. Chi doc.
            if (string.IsNullOrWhiteSpace(keyValue) || string.IsNullOrWhiteSpace(OrganizeId))
                return null;
            string sql = "";
            var para = new List<SugarParameter>();
            sql = @"SELECT a.[OrganizeId],[Id] ,[Applyno],[zyh],[xm] ,[xb] ,[csrq] ,[sfz] ,[ks],bqmc bq,[ch],[ryrq],[zd] ,[sqzt] ,[ssmcn],[ssdm],[sssj],[ysgh] ,[ysxm] ,mzys,[AnesCode] ,[ssbw] ,[isgl] ,a.[zt],a.[CreateTime] ,a.[CreatorCode],a.[LastModifyTime],a.[LastModifierCode],(case when datediff(yy,csrq,getdate())>=1 then convert(varchar(3),datediff(yy,csrq,getdate()))+' tuổi' else convert(varchar(2),datediff(mm,csrq,getdate()))+' tháng' end  )nl FROM [dbo].[OR_ApplyInfo] a left join [NewtouchHIS_Base].dbo.xt_bq b on a.bq=b.bqCode  and a.OrganizeId=b.OrganizeId  and a.zt=b.zt  where a.zt!=0 ";
            if (!string.IsNullOrWhiteSpace(OrganizeId))
            {
                sql += " and a.OrganizeId=@OrganizeId ";
                para.Add(new SugarParameter("@OrganizeId", OrganizeId));
            }
            if (!string.IsNullOrWhiteSpace(keyValue))
            {
                sql += " and Id=@keyValue ";
                para.Add(new SugarParameter("@keyValue", keyValue));
            }
            return this.FindList<ORApplyInfoEntity>(sql, para.ToArray()).FirstOrDefault();
        }
    }
}
