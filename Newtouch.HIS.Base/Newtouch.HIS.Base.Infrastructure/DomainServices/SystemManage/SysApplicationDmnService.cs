using NewtouchHIS.Lib.Base.Exceptions;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.Infrastructure;
using System.Collections.Generic;
using System.Data;
using System.Data.SqlClient;
using System.Linq;
using SqlSugar;

namespace Newtouch.HIS.DomainServices
{
    /// <summary>
    /// 
    /// </summary>
    public class SysApplicationDmnService : DmnServiceBase, ISysApplicationDmnService
    {
        public SysApplicationDmnService()
            
        {
        }

        /// <summary>
        /// Lấy danh sách tổ chức đã được ủy quyền cho ứng dụng
        /// </summary>
        /// <param name="appId"></param>
        /// <returns></returns>
        public IList<SysOrganizeEntity> GetAuthedOrgListByAppId(string appId)
        {
            var sql = @"if exists (select 1 from Sys_OrganizeApplication where ApplicationId = @appId and OrganizeId = '*' and zt = '1')
begin
    --Tất cả tổ chức cấp cao nhất
	select * from Sys_Organize where zt = '1'
end
else
	select distinct b.* from Sys_OrganizeApplication a
	left join Sys_Organize b
	on a.OrganizeId = b.Id
	where (a.ApplicationId = @appId or a.ApplicationId = '*') and a.zt = '1' and b.zt = '1'";

            return this.FindList<SysOrganizeEntity>(sql, new SqlParameter[] {
                new SqlParameter("@appId", appId),
            });
        }

        /// <summary>
        /// Ủy quyền ứng dụng cho tổ chức được chỉ định
        /// </summary>
        /// <param name="appId"></param>
        public void UpdateAuthOrganizeList(string appId, string orgList, string curUserCode)
        {
            var orgIdArr = (orgList ?? "").Trim(',');
            if (string.IsNullOrWhiteSpace(orgIdArr))
            {
                throw new FailedException("Tham số không hợp lệ.orgList");
            }
            // dot-491: ung dung/to chuc khong ton tai truoc day van
            // delete+insert-select (insert 0/partial) roi success gia o
            // caller (dot-478 chi chan key/orgList rong). Kiem tra ton tai
            // + du so to chuc khop TRUOC delete; partial -> fail ro,
            // khong thu hoi sach uy quyen cu. Insert-select goc khong loc
            // zt nen count khop cung khong loc zt (giu success hop le).
            var exists = this.FindList<int>(
                "select count(1) from Sys_Application where Id = @appId",
                new SqlParameter[] { new SqlParameter("@appId", appId) }).FirstOrDefault();
            if (exists == 0)
            {
                throw new FailedException("Không tìm thấy ứng dụng cần ủy quyền.");
            }
            var requested = orgIdArr.Split(',')
                .Select(o => o.Trim())
                .Where(o => o.Length > 0)
                .Distinct(System.StringComparer.OrdinalIgnoreCase)
                .Count();
            var matched = this.FindList<int>(@"
select count(distinct Id) from Sys_Organize
where Id in (select value from dbo.SplitToTable(@orgIdArr, ','))",
                new SqlParameter[] {
                    new SqlParameter("@orgIdArr", SqlDbType.VarChar, -1) { Value = orgIdArr }
                }).FirstOrDefault();
            if (matched < requested)
            {
                throw new FailedException("Chỉ tìm thấy " + matched + "/" + requested + " tổ chức được ủy quyền, chưa thay đổi ủy quyền. Vui lòng kiểm tra lại danh sách đã chọn.");
            }
            // dot-491: delete+insert boc DbTrans tren cung 1 connection:
            // insert loi -> rollback ca delete, khong mat uy quyen cu.
            using (var db = new DbTrans())
            {
                db.ExecuteSqlCommand(
                    "delete from Sys_OrganizeApplication where ApplicationId = @appId",
                    new SugarParameter("@appId", appId));
                db.ExecuteSqlCommand(@"
insert into Sys_OrganizeApplication(Id, OrganizeId, ApplicationId, CreateTime, CreatorCode,zt)
select newid(), Id, @appId, GETDATE(), @creatorCode, '1'
from Sys_Organize where Id in (
    select value from dbo.SplitToTable(@orgIdArr, ',')
)",
                    new SugarParameter("@appId", appId),
                    new SugarParameter("@creatorCode", curUserCode),
                    new SugarParameter("@orgIdArr", orgIdArr));
                db.Commit();
            }
        }

        /// <summary>
        /// Ủy quyền ứng dụng cho tất cả tổ chức
        /// </summary>
        /// <param name="appId"></param>
        public void AuthAllOrganize(string appId, string curUserCode)
        {
            // dot-491: bo "if exists" no-op im lang — ung dung khong ton
            // tai -> fail ro; delete+insert boc DbTrans cung 1 connection.
            var exists = this.FindList<int>(
                "select count(1) from Sys_Application where Id = @appId",
                new SqlParameter[] { new SqlParameter("@appId", appId) }).FirstOrDefault();
            if (exists == 0)
            {
                throw new FailedException("Không tìm thấy ứng dụng cần ủy quyền.");
            }
            using (var db = new DbTrans())
            {
                db.ExecuteSqlCommand(
                    "delete from Sys_OrganizeApplication where ApplicationId = @appId",
                    new SugarParameter("@appId", appId));
                db.ExecuteSqlCommand(@"
insert into Sys_OrganizeApplication(Id, OrganizeId, ApplicationId, CreateTime, CreatorCode,zt)
values(newid(), '*', @appId, GETDATE(), @creatorCode, '1')",
                    new SugarParameter("@appId", appId),
                    new SugarParameter("@creatorCode", curUserCode));
                db.Commit();
            }
        }

        /// <summary>
        /// Hủy tất cả ủy quyền(Tổ chức)
        /// </summary>
        /// <param name="appId"></param>
        public void AuthCancelAllOrganize(string appId)
        {
            // dot-3069 (pilot 91): ung dung khong ton tai phai fail ro
            // nhu AuthAllOrganize (dot-491), khong Success gia 200.
            var exists = this.FindList<int>(
                "select count(1) from Sys_Application where Id = @appId",
                new SqlParameter[] { new SqlParameter("@appId", appId) }).FirstOrDefault();
            if (exists == 0)
            {
                throw new FailedException("Không tìm thấy ứng dụng cần ủy quyền.");
            }
            var sql = @"delete from Sys_OrganizeApplication where ApplicationId = @appId";
            Sql.ExecuteCommand(sql, new SqlParameter[] {
                new SqlParameter("@appId", appId)
            });
        }

    }
}
