using NewtouchHIS.Lib.Base.Exceptions;
using Newtouch.HIS.Repository;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.HIS.Domain.ValueObjects;
using Newtouch.Infrastructure;
using NewtouchHIS.Lib.Base.Model;
using NewtouchHIS.Lib.Base.Extension;
using Newtouch.Tools;
using System.Collections.Generic;
using System.Data.SqlClient;
using System.Linq;

namespace Newtouch.HIS.Repository
{
    /// <summary>
    /// 
    /// </summary>
    public class SysItemsDetailRepo : RepositoryBase<SysItemsDetailEntity>, ISysItemsDetailRepository
    {
        public SysItemsDetailRepo()
            
        {

        }

        /// <summary>
        /// Lấy mục từ điển chungList dùng chung cho tất cả tổ chức
        /// </summary>
        /// <param name="itemId"></param>
        /// <param name="keyword"></param>
        /// <returns></returns>
        public IList<SysItemsDetailEntity> GetCommonList(string itemId = null, string keyword = null)
        {
            var expression = ExtLinq.True<SysItemsDetailEntity>();
            if (!string.IsNullOrEmpty(itemId))
            {
                expression = expression.And(t => t.ItemId == itemId);
            }
            if (!string.IsNullOrEmpty(keyword))
            {
                // Vòng 16 S3 (live L3 LC-014): nhóm (tên HOẶC mã) trong
                // một And — ghép And(tên).Or(mã) thành (loại VÀ tên)
                // HOẶC mã nên tìm theo mã lọt mục của loại khác.
                expression = expression.And(t => t.Name.Contains(keyword) || t.Code.Contains(keyword));
            }
            expression = expression.And(t => t.OrganizeId == "*");
            return this.IQueryable(expression).OrderBy(t => t.px).ToList();
        }

        /// <summary>
        /// Lấy Tổ chức đơn nhất Mục từ điển List
        /// </summary>
        /// <param name="orgId">Cơ sở y tế Id,không truyền thì dùng chung theo chênh lệch</param>
        /// <param name="itemId"></param>
        /// <param name="keyword"></param>
        /// <returns></returns>
        public IList<SysItemsDetailVO> GetListByOrgId(string orgId = null, string itemId = null, string keyword = null)
        {
            var sql = @"select * from Sys_ItemsDetail(nolock) 
where 1 = 1
and(OrganizeId = @orgId or OrganizeId = '*')
and zt = '1'
and (isnull(@itemId,'') = '' or ItemId = @itemId)
and (Code like @searchKeyword or Name like @searchKeyword) 
order by CreateTime desc";
            return this.FindList<SysItemsDetailVO>(sql, new SqlParameter[] {
                    new SqlParameter("@searchKeyword", "%" + (keyword ?? "") + "%")
                    ,new SqlParameter("@orgId", orgId ??"")
                    ,new SqlParameter("@itemId", itemId ??"")
            });
        }

        /// <summary>
        /// Cập nhật,Lưu mục từ điển
        /// </summary>
        /// <param name="itemsDetailEntity"></param>
        /// <param name="keyValue"></param>
        public void SubmitForm(SysItemsDetailEntity entity, string keyValue)
        {
            if (!string.IsNullOrEmpty(keyValue))
            {
                var isRepeated = entity.OrganizeId == "*"
                    ? this.IQueryable().Any(p => 
                        p.ItemId == entity.ItemId && 
                        p.Code == entity.Code && p.Id != keyValue)
                    : this.IQueryable().Any(p => (p.OrganizeId == entity.OrganizeId || p.OrganizeId == "*")
                         && p.ItemId == entity.ItemId 
                         && p.Code == entity.Code && p.Id != keyValue)
                         ;
                if (isRepeated)
                {
                    throw new FailedException("Mã không được trùng lặp");
                }

                SysItemsDetailEntity oldEntity = null;   //Trước khi thay đổi Entity
                oldEntity = this.FindEntity(keyValue);
                this.DetacheEntity(oldEntity);

                entity.Modify(keyValue);
                // F19-FIX D1: form khong post CreatorCode/CreateTime nen entity mang
                // null/default; this.Update(entity) 1 tham so bind vao overload generic
                // RepositoryBase.Update<T> (khong ignore) thay vi overload virtual co
                // ignore CreatorCode/CreateTime (RepositoryBase.cs:123 vs :331) -> UPDATE
                // gan NULL vao cot CreatorCode NOT NULL. Khoi phuc 2 cot tu dong dang
                // luu (oldEntity da nap san cho log thay doi) truoc khi update.
                if (oldEntity != null)
                {
                    entity.CreatorCode = oldEntity.CreatorCode;
                    entity.CreateTime = oldEntity.CreateTime;
                }
                if (this.Update(entity) == 0) throw new FailedException("Không tìm thấy chi tiết mục từ điển cần sửa.");
                // Vòng 20 S2: ghi lại Name/Description bằng NVarChar tường
                // minh (DisableNvarchar chung làm mất dấu tiếng Việt).
                this.RewriteUnicodeColumns("Sys_ItemsDetail", entity.Id,
                    ("Name", entity.Name), ("Description", entity.Description));

                if (oldEntity != null)
                {
                    AppLogger.WriteEntityChangeRecordLog(oldEntity, entity, "Sys_ItemsDetail", oldEntity.Id);
                }
            }
            else
            {
                var isRepeated = entity.OrganizeId == "*"
                    ? this.IQueryable().Any(p => 
                        p.ItemId == entity.ItemId && 
                        p.Code == entity.Code)
                    : this.IQueryable().Any(p => (p.OrganizeId == entity.OrganizeId || p.OrganizeId == "*")
                         && p.ItemId == entity.ItemId 
                         && p.Code == entity.Code)
                         ;
                if (isRepeated)
                {
                    throw new FailedException("Mã không được trùng lặp");
                }
                entity.Create(true);
                this.Insert(entity);
                this.RewriteUnicodeColumns("Sys_ItemsDetail", entity.Id,
                    ("Name", entity.Name), ("Description", entity.Description));
            }
        }

        /// <summary>
        /// Lấy Sơ đồ cây phân loại môn học
        /// </summary>
        /// <param name="orgId">Cơ sở y tế Id,không truyền thì dùng chung theo chênh lệch</param>
        /// <returns></returns>
        public List<ProjectZbVO> GetTreeViewdata(string orgId)
        {
            var sql = @"select * from sys_kmglzb
where OrganizeId = @orgId";
            return this.FindList<ProjectZbVO>(sql, new SqlParameter[] {
                    new SqlParameter("@orgId", orgId)
            });
        }
        public IList<ProjectMxVO> GetProjectMxVO(string orgId, string kmdm)
        {
            var sql = @"select * from sys_kmglmx
where OrganizeId = @orgId and zt=1";
            var pars = new List<SqlParameter>();
            pars.Add(new SqlParameter("@orgId", orgId));
                sql += " and kmdm=@kmdm";
                pars.Add(new SqlParameter("@kmdm", kmdm));
            return this.FindList<ProjectMxVO>(sql, pars.ToArray());
        }

        public IList<XmandYp> GetXmandYp(string orgId, string kmdm, int? xmlx)
        {
            if (xmlx == null) {
                var sqlstr = @"select * from sys_kmglzb where kmdm=@kmdm";
                var pars = new List<SqlParameter>();
                pars.Add(new SqlParameter("@kmdm", kmdm));
                var xm = this.FirstOrDefault<ProjectZbVO>(sqlstr.ToString(), pars.ToArray());
                xmlx = xm.xmlx;
            }

            var sql = "";
            switch (xmlx)
            {
                case 1: sql = @"select sfxmId,sfxmCode,sfxmmc from xt_sfxm where sfxmId not in 
(select xmdm from sys_kmglmx where zt=1)";
                    break;
                case 2: sql = @"select ypId sfxmId,ypCode sfxmCode,ypmc sfxmmc from xt_yp where ypId not in 
(select xmdm from sys_kmglmx where zt=1)";
                    break;
                default: sql = @"select * from( select sfxmId,sfxmCode,sfxmmc from xt_sfxm
union
select ypId,ypCode,ypmc from xt_yp) a
where sfxmId not in 
(select xmdm from sys_kmglmx where zt=1)";
                    break;
            }
            return this.FindList<XmandYp>(sql);
        }

        public int UpdateMx(string orgid, string kmdm, string xmdm, string czydm) {
            // A157 (dot-2406): predicate đầu từng là xmdm=@xmdm lặp lại,
            // @kmdm truyền vào nhưng không dùng -> xóa chi tiết Mx tắt
            // xmdm trên mọi kmdm của tổ chức. Khóa đúng (kmdm,xmdm,org)
            // như InsertMx/GetProjectMxVO và action UpdateProjectMx gốc.
            var sql = @"update  sys_kmglmx set zt=0,LastModifierCode=@czydm,LastModifyTime=GETDATE() where kmdm=@kmdm and xmdm=@xmdm and OrganizeId=@orgid";

            var pars = new List<SqlParameter>();
            pars.Add(new SqlParameter("@xmdm", xmdm));
            pars.Add(new SqlParameter("@kmdm", kmdm));
            pars.Add(new SqlParameter("@orgid", orgid));
            pars.Add(new SqlParameter("@czydm", czydm));
            return this.ExecuteSqlCommand(sql, pars.ToArray());
        }
        public int InsertMx(string orgid, string kmdm, string xmdm, string czydm) {
            var sql = @"insert into sys_kmglmx values(@kmdm,@xmdm,GETDATE(),@czydm,null,null,@orgid,1)";

            var pars = new List<SqlParameter>();
            pars.Add(new SqlParameter("@xmdm", xmdm));
            pars.Add(new SqlParameter("@kmdm", kmdm));
            pars.Add(new SqlParameter("@orgid", orgid));
            pars.Add(new SqlParameter("@czydm", czydm));
            return this.ExecuteSqlCommand(sql, pars.ToArray());
        }
        public int DeleteMl(string orgid, string kmdm) {
            var sql = @"select * from sys_kmglzb where sjkmdm=@kmdm";
            var pars = new List<SqlParameter>();
            pars.Add(new SqlParameter("@kmdm", kmdm));

            List<ProjectZbVO> zb = this.FindList<ProjectZbVO>(sql, pars.ToArray());
            if (zb.Count > 0)
            {
                return 0;
            }
            else
            {
                sql = @"delete sys_kmglzb where OrganizeId=@orgid and kmdm=@kmdm";

                var ps = new List<SqlParameter>();
                ps.Add(new SqlParameter("@kmdm", kmdm));
                ps.Add(new SqlParameter("@orgid", orgid));
                return this.ExecuteSqlCommand(sql, ps.ToArray());
            }
        }
        public List<ProjectZbVO> GetMlbyKmdm(string kmdm, string orgid)
        {
            var sql = @"select * from sys_kmglzb
where OrganizeId = @orgId and kmdm=@kmdm";
            return this.FindList<ProjectZbVO>(sql, new SqlParameter[] {
                    new SqlParameter("@orgId", orgid),
                    new SqlParameter("@kmdm", kmdm)
            });
        }
        public int InsertMl(string kmmc, string kmdm, string sjkmdm, int xmlx, int gmlbz, decimal sl, string orgid, string czydm,int zt)
        {
            var sql = @"insert into sys_kmglzb values(@kmmc,@kmdm,@sjkmdm,@xmlx,@gmlbz,@sl,GETDATE(),@czydm,null,null,@orgid,@zt)";

            var pars = new List<SqlParameter>();
            pars.Add(new SqlParameter("@kmmc", kmmc));
            pars.Add(new SqlParameter("@kmdm", kmdm));
            pars.Add(new SqlParameter("@sjkmdm", sjkmdm));
            pars.Add(new SqlParameter("@xmlx", xmlx));
            pars.Add(new SqlParameter("@gmlbz", gmlbz));
            pars.Add(new SqlParameter("@sl", sl));
            pars.Add(new SqlParameter("@orgid", orgid));
            pars.Add(new SqlParameter("@czydm", czydm));
            pars.Add(new SqlParameter("@zt", zt));
            return this.ExecuteSqlCommand(sql, pars.ToArray());
        }
        public int UpdateMl(string kmmc, string kmdm, string sjkmdm, int xmlx, int gmlbz, decimal sl, string orgid, string czydm, int zt)
        {
            var sql = @"update sys_kmglzb set kmmc=@kmmc,sjkmdm=@sjkmdm,xmlx=@xmlx,gmlbz=@gmlbz,sl=@sl,LastModifyTime=GETDATE(),LastModifierCode=@czydm,zt=@zt where kmdm=@kmdm and OrganizeId=@orgid";

            var pars = new List<SqlParameter>();
            pars.Add(new SqlParameter("@kmmc", kmmc));
            pars.Add(new SqlParameter("@kmdm", kmdm));
            pars.Add(new SqlParameter("@sjkmdm", sjkmdm));
            pars.Add(new SqlParameter("@xmlx", xmlx));
            pars.Add(new SqlParameter("@gmlbz", gmlbz));
            pars.Add(new SqlParameter("@sl", sl));
            pars.Add(new SqlParameter("@orgid", orgid));
            pars.Add(new SqlParameter("@czydm", czydm));
            pars.Add(new SqlParameter("@zt", zt));
            return this.ExecuteSqlCommand(sql, pars.ToArray());
        }
        public List<ProjectZbVO> Getsjdm(string orgid)
        {
            var sql = @"select * from sys_kmglzb
where OrganizeId = @orgid and (sjkmdm is null or sjkmdm='')";
            return this.FindList<ProjectZbVO>(sql, new SqlParameter[] {
                    new SqlParameter("@orgid", orgid)
            });
        }
    }
}


