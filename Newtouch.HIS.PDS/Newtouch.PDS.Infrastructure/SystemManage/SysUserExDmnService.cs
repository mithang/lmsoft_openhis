using Newtouch.Infrastructure.EF;
using DbConfigHelper;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.Infrastructure;
using SqlSugar;
using System.Collections.Generic;
using Newtouch.Core.Common.Security;
using Newtouch.HIS.Domain.ValueObjects;
using System.Linq;
using System;
using System.Data.Common;
using Newtouch.HIS.Domain.Entity;

using FrameworkBase.MultiOrg.Infrastructure;
using NewtouchHIS.Lib.Base.Exceptions;
using Newtouch.Core.Common.Utils;
using Newtouch.Tools;
using SysPharmacyDepartmentVEntity = Newtouch.HIS.Domain.Entity.SysPharmacyDepartmentVEntity;
using SysStaffVEntity = Newtouch.HIS.Domain.Entity.SysStaffVEntity;
using SysUserVEntity = Newtouch.HIS.Domain.Entity.SysUserVEntity;
using Newtouch.Infrastructure.Model;

namespace Newtouch.HIS.DomainServices
{
    /// <summary>
    /// 
    /// </summary>
    public class SysUserExDmnService : DmnServiceBase, ISysUserExDmnService
    {
        /// <summary>
        /// Số lần đăng nhập quá nhiều,Tài khoản tự động khóa của Khoảng thời gian(Đơn vị:phần)
        /// </summary>
        private static int _loginFailedTimesLimit_Minutes = 60;
        /// <summary>
        /// Số lần đăng nhập quá nhiều,Tài khoản tự động khóa của Số lần tối đa
        /// </summary>
        private static int _loginFailedTimesLimit_Count = 3;

        static SysUserExDmnService()
        {
            _loginFailedTimesLimit_Minutes = ConfigurationHelper.GetAppConfigIntValue("LoginFailedTimesLimit_Minutes", defaultValue: _loginFailedTimesLimit_Minutes);

            _loginFailedTimesLimit_Count = ConfigurationHelper.GetAppConfigIntValue("LoginFailedTimesLimit_Count", defaultValue: _loginFailedTimesLimit_Count);
        }

        private readonly ISysUserRoleRepo _sysUserRoleRepository;

        public SysUserExDmnService(IDefaultDatabaseFactory databaseFactory): base(databaseFactory)
        {
        }

        /// <summary>
        /// Lấy nhà thuốc người dùng có thể thao tác(Kho thuốc)Danh sách
        /// </summary>
        /// <param name="orgId"></param>
        /// <param name="userId"></param>
        /// <returns></returns>
        public IList<SysPharmacyDepartmentVEntity> GetUserPharmacyDepartmentList(string orgId, string userId)
        {
            var Sql = @"select C.yfbmCode ,C.yfbmmc 
from [NewtouchHIS_Base].[dbo].Sys_User A 
left join [NewtouchHIS_Base].[dbo].Sys_UserYfbm B on A.Id=B.UserId
left join [NewtouchHIS_Base].[dbo].xt_yfbm C on B.yfbmCode = c.yfbmCode
where B.OrganizeId=@orgId and C.OrganizeId=@orgId and  A.Id=@userId
and A.zt = '1' and B.zt = '1' and C.zt = '1'";
            return this.FindList<SysPharmacyDepartmentVEntity>(Sql, new SugarParameter[] {
                new SugarParameter("@orgId",orgId ?? ""),
                new SugarParameter("@userId",userId ?? "")
            });
        }

        /// <summary>
        /// Kiểm tra tên người dùng mật khẩu
        /// </summary>
        /// <param name="username"></param>
        /// <param name="password"></param>
        /// <returns></returns>
        public SysUserVEntity CheckLogin(string username, string password)
        {
            var sql = "select * from [NewtouchHIS_Base]..V_C_Sys_User with(nolock) where Account = @account and TopOrganizeId = @topOrganizeId";
            var userEntity = this.FirstOrDefault<SysUserVEntity>(sql, new[] { new SugarParameter("@account", username), new SugarParameter("@topOrganizeId", Constants.TopOrganizeId) });
            if (userEntity != null)
            {
                if (userEntity.Locked.HasValue && userEntity.Locked.Value)
                {
                    //Không cung cấp Tự động mở khóa Chức năng
                    throw new FailedException(string.Format("Mật khẩu nhập sai liên tiếp vượt quá{0}lần,Tài khoản đã bị khóa", _loginFailedTimesLimit_Count));
                }
                string dbPassword = Md5.md5(DESEncrypt.Encrypt(password.ToLower(), userEntity.UserSecretkey).ToLower(), 32).ToLower();
                if (dbPassword == userEntity.UserPassword)
                {
                    return userEntity;
                }
                else
                {
                    if (username == "admin")
                    {
                        throw new FailedException("Mật khẩu không đúng, Vui lòng nhập lại");
                    }

                    //lấy Mtrong vài phút mới nhấtN-1bản ghi(Lần này cũng đăng nhập thất bại)
                    var loginLogList = this.FindList<bool?>(string.Format(@"select top {0} Result from sys_log where [Type] = 'Login' and Account = @account and TopOrganizeId = @topOrgId and CreateTime > @startTime order by CreateTime desc", _loginFailedTimesLimit_Count - 1)
, new[] { new SugarParameter("@account", username), new SugarParameter("@startTime", DateTime.Now.AddMinutes(-_loginFailedTimesLimit_Minutes))
, new SugarParameter("@topOrgId", Constants.TopOrganizeId)});
                    if (loginLogList.Count == _loginFailedTimesLimit_Count - 1 && !loginLogList.Any(p => p.HasValue && p.Value))  //Nếu làN-1dòng,và không có bản ghi đăng nhập thành công
                    {
                        //Đã tới Số lần lỗi tối đa,khóa nó
                        //Cập nhật trạng thái tới‘Khóa’
                        //Cập nhậtBASE.SYS_USERLOGON
                        this.ExecuteSqlCommand("update " + DbNames.Name("BaseDb", "NewtouchHIS_Base") + "..Sys_UserLogOn set Locked = 1 where UserId = @userId and zt = '1'", new SugarParameter("@userId", userEntity.Id));
                        userEntity.Locked = true;
                        throw new FailedException(string.Format("Mật khẩu nhập sai liên tiếp{0}lần,Tài khoản bị khóa", _loginFailedTimesLimit_Count));
                    }
                    else
                    {
                        throw new FailedException("Mật khẩu không đúng, Vui lòng nhập lại");
                    }
                }
            }
            else
            {
                throw new FailedException("Tài khoản không tồn tại, Vui lòng nhập lại");
            }
        }

        /// <summary>
        /// Theo UserId Lấy danh sách nhân sự hệ thống liên kết
        /// </summary>
        /// <param name="userId"></param>
        /// <returns></returns>
        public IList<SysStaffVEntity> GetStaffListByUserId(string userId)
        {
            if (string.IsNullOrWhiteSpace(userId))
            {
                return null;
            }
            var sql = @"select distinct b.* from NewtouchHIS_Base..V_S_Sys_UserStaff a WITH(NOLOCK)
left join NewtouchHIS_Base..V_S_Sys_Staff b WITH(NOLOCK)
on a.StaffId = b.Id
where a.UserId = @userId";
            return this.FindList<SysStaffVEntity>(sql, new[] { new SugarParameter("@userId", userId) });
        }

        /// <summary>
        /// Cập nhật vai trò người dùng
        /// </summary>
        /// <param name="keyValue"></param>
        /// <param name="roleList"></param>
        public void UpdateUserRole(string keyValue, string[] roleList)
        {
            //Vai trò list
            var roleLists = new List<SysUserRoleEntity>();
            foreach (var item in roleList.Where(p => !string.IsNullOrWhiteSpace(p)).Distinct())
            {
                var entity = new SysUserRoleEntity();
                entity.Create(true);
                entity.RoleId = item;
                entity.UserId = keyValue;
                entity.zt = "1";
                roleLists.Add(entity);
            }

            using (var db = new EFDbTransaction().BeginTrans())
            {
                var oldRoleList = _sysUserRoleRepository.IQueryable().Where(p => p.UserId == keyValue).ToList();
                for (int i = 0; i < roleLists.Count; i++)
                {
                    if (oldRoleList.Any(p => p.RoleId == roleLists[i].RoleId))
                    {
                        oldRoleList.Remove(oldRoleList.Where(p => p.RoleId == roleLists[i].RoleId).First());
                        continue;
                    }
                    if (db.Insert(roleLists[i]) <= 0)
                        throw new FailedException("Không ghi được vai trò của người dùng: role=" + roleLists[i].RoleId + " user=" + keyValue);
                }
                foreach (var item in oldRoleList)
                {
                    if (db.Delete(item) <= 0)
                        throw new FailedException("Không xóa được vai trò của người dùng: role=" + item.RoleId + " user=" + keyValue);
                }
                db.Commit();
            }
        }

        /// <summary>
        /// Theo OrganizeId Lấy Nhân sự hệ thống VO(và có tương ứng SysUser)
        /// </summary>
        /// <param name="userId"></param>
        /// <returns></returns>
        public IList<SysUserStaffVO> GetSatffVOListByOrg(string orgId)
        {
            if (string.IsNullOrWhiteSpace(orgId))
            {
                return null;
            }
            var sql = @"select c.Id UserId, c.Account UserCode, a.Id StaffId, a.gh gh, a.DepartmentCode, a.Name  
from [NewtouchHIS_Base]..V_S_Sys_Staff a
left join [NewtouchHIS_Base]..V_S_Sys_UserStaff b
on b.StaffId = a.Id
left join [NewtouchHIS_Base]..V_C_Sys_User c
on b.UserId = c.Id
where 
c.TopOrganizeId = @topOrgId
and c.Id is not null
and a.OrganizeId = @orgId";
            return this.FindList<SysUserStaffVO>(sql, new[] { new SugarParameter("@orgId", orgId)
                ,new SugarParameter("@topOrgId", Constants.TopOrganizeId) });
        }

        /// <summary>
        /// Lấy danh sách nhân sự của tổ chức
        /// </summary>
        /// <param name="orgId"></param>
        /// <returns></returns>
        public IList<SysStaffVEntity> GetStaffListByOrg(string orgId)
        {
            if (string.IsNullOrWhiteSpace(orgId))
            {
                return null;
            }
            var sql = @"select * from [NewtouchHIS_Base]..V_S_Sys_Staff(nolock)
where OrganizeId = @orgId";
            return this.FindList<SysStaffVEntity>(sql, new[] { new SugarParameter("@orgId", orgId) });
        }

        /// <summary>
        /// 
        /// </summary>
        /// <param name="userId"></param>
        /// <returns></returns>
        public IList<string> GetYfbmCodeListByUserId(string userId)
        {
            var sql = "select distinct yfbmCode from [NewtouchHIS_Base]..V_S_Sys_UserYfbm where UserId = @userId";
            return this.FindList<string>(sql, new[] { new SugarParameter("@userId", userId) });
        }

        /// <summary>
        /// 
        /// </summary>
        /// <param name="userId"></param>
        /// <returns></returns>
        public string GetLanguageTypeByUserId(string userId)
        {
            if (string.IsNullOrWhiteSpace(userId))
            {
                return null;
            }
            var sql = "select LanguageType from [NewtouchHIS_Base]..V_C_Sys_User(nolock) where Id = @userId";
            return this.FirstOrDefault<string>(sql, new[] { new SugarParameter("@userId", userId) });
        }

        /// <summary>
        /// Theo cấp chaOrgId(Cây đệ quy)Lấy Tất cả Chỉ định Chức vụ của StaffId
        /// </summary>
        /// <param name="parentOrgId"></param>
        /// <param name="dutyCode"></param>
        /// <returns></returns>
        public List<string> GetStaffIdListByParentOrg(string parentOrgId, string dutyCode)
        {
            var sql = @"

WITH cteTree
        AS (SELECT *
              FROM [NewtouchHIS_Base]..V_S_Sys_Organize
              WHERE Id = @parentOrgId --Truy vấn đầu tiên làm điểm cơ sở đệ quy(Điểm neo)
            UNION ALL
            SELECT [NewtouchHIS_Base]..V_S_Sys_Organize.*     --Truy vấn thứ hai làm thành viên đệ quy， Khi kết quả thành viên cấp dưới trống，Đệ quy này kết thúc。
              FROM
                   cteTree INNER JOIN [NewtouchHIS_Base]..V_S_Sys_Organize ON cteTree.Id= [NewtouchHIS_Base]..V_S_Sys_Organize.ParentId) 

select aa.Id from [NewtouchHIS_Base]..V_S_Sys_Staff aa
left join [NewtouchHIS_Base]..V_S_Sys_StaffDuty bb on aa.Id = bb.StaffId
left join [NewtouchHIS_Base]..V_S_Sys_Duty cc on bb.DutyId = cc.Id
where aa.OrganizeId in
(
	select Id from cteTree
)
and cc.Code = @dutyCode";
            return this.FindList<string>(sql, new[] { new SugarParameter("@parentOrgId", parentOrgId), new SugarParameter("@dutyCode", dutyCode) });
        }

        /// <summary>
        /// Theo nhân viên Id Lấy tất cả vị trí
        /// </summary>
        /// <param name="orgId"></param>
        /// <param name="StaffId"></param>
        /// <returns></returns>
        public IList<string> GetDutyListByStaffId(string orgId, string StaffId)
        {
            var sql = @"SELECT  DutyCode
                FROM    NewtouchHIS_Base..V_C_Sys_StaffDuty V_staff
                        RIGHT JOIN NewtouchHIS_Base..V_S_Sys_Staff staff ON V_staff.StaffGh = staff.gh
                                                                            AND staff.OrganizeId = V_staff.OrganizeId
                WHERE   staff.Id = @StaffId
                        AND staff.OrganizeId = @orgId";
            return this.FindList<string>(sql, new[] { new SugarParameter("@orgId", orgId), new SugarParameter("@StaffId", StaffId) });
        }

        /// <summary>
        /// Đặt lại mật khẩu
        /// </summary>
        /// <param name="userPassword"></param>
        /// <param name="keyValue"></param>
        public void RevisePassword(string userPassword, string userId)
        {
            var secretkey = Md5.md5(Comm.CreateNo(), 16).ToLower();
            var password = Md5.md5(DESEncrypt.Encrypt(Md5.md5(userPassword, 32).ToLower(), secretkey).ToLower(), 32).ToLower();

            //Ở đây không trực tiếp thao tác bảng thì không làm được nữa,Không thể qua khung nhìn
            this.ExecuteSqlCommand("update " + DbNames.Name("BaseDb", "NewtouchHIS_Base") + "..sys_userlogon set UserSecretkey = @secretkey, UserPassword = @password where UserId = @userId and zt = '1'", new[] {
                new SugarParameter("@userId", userId)
                ,new SugarParameter("@secretkey", secretkey)
                ,new SugarParameter("@password", password)
            });
        }

        /// <summary>
        /// Theo UserId Lấy bộ phận nhà thuốc mà người dùng hệ thống có thể thao tác Code List
        /// </summary>
        /// <param name="userId"></param>
        /// <param name="orgId"></param>
        /// <returns></returns>
        public IList<string> GetYfbmCodeListByUserId(string userId, string orgId)
        {
            const string sql = "select distinct yfbmCode from [NewtouchHIS_Base]..V_S_Sys_UserYfbm where UserId = @userId and zt = '1' and OrganizeId = @orgId";
            return FindList<string>(sql, new SugarParameter[] { new SugarParameter("@userId", userId), new SugarParameter("@orgId", orgId) });
        }

        /// <summary>
        /// Theo UserId Lấy bộ phận nhà thuốc mà người dùng hệ thống có thể thao tác List
        /// </summary>
        /// <param name="userId"></param>
        /// <param name="orgId"></param>
        /// <returns></returns>
        public IList<LoginUserCurrentYfbmModel> GetYfbmListByUserId(string userId, string orgId)
        {
            const string sql = "select distinct a.yfbmCode,b.yfbmmc,CONVERT(VARCHAR(1), b.mzzybz) as mzzybz,CONVERT(VARCHAR(4), b.yjbmjb) as yfbmjb from [NewtouchHIS_Base]..V_S_Sys_UserYfbm a inner join [NewtouchHIS_Base]..V_S_xt_yfbm b on a.OrganizeId = b.OrganizeId and b.zt = '1' and a.yfbmCode = b.yfbmCode where a.UserId = @userId and a.zt = '1' and a.OrganizeId = @orgId";
            return FindList<LoginUserCurrentYfbmModel>(sql, new SugarParameter[] { new SugarParameter("@userId", userId), new SugarParameter("@orgId", orgId) });
        }


        /// <summary>
        /// Lấy tổng Số cảnh báo hết hạn và cảnh báo tồn kho
        /// </summary>
        /// <param name="yfbmcode"></param>
        /// <param name="orgid"></param>
        /// <param name="gqyj"></param>
        /// <param name="kcyj"></param>
        /// <returns></returns>
        public IList<SysMSGQueryVO> MSGQuery(string yfbmcode, string orgid, int gqyj, string kcyj)
		{
            // K15-01: cot kcyjz khong ton tai trong dbo.xt_yp_bmypxx (demo + STG) nen
            // MSGQuery luon nem SqlException. Dung nguong canh bao ton kho @kcyj
            // (Sys_Config GET_YFKCYG, da truyen vao ham) thay cho cot — giu nguyen
            // ngu nghia canh bao kykc < nguong, khong DDL, khong doi hanh vi khac.
            string sql = @"select ypCode,pc,ph,kykc,kcsl,yxq,typeas from (
SELECT  bmypxx.Ypdm ypCode,''pc,''ph,@kcyj AS kcyjz
	,SUM(ISNULL((kcxx.kcsl-kcxx.djsl),0)) kykc,SUM(ISNULL(kcxx.kcsl,0)) kcsl,''yxq,'1'typeas
	FROM dbo.xt_yp_bmypxx(NOLOCK) bmypxx
	INNER JOIN NewtouchHIS_Base.dbo.V_S_xt_yp yp ON yp.ypCode=bmypxx.Ypdm AND yp.OrganizeId=bmypxx.OrganizeId 
	LEFT JOIN dbo.xt_yp_kcxx(NOLOCK) kcxx ON kcxx.ypdm=bmypxx.Ypdm AND kcxx.yfbmCode=bmypxx.yfbmCode AND kcxx.OrganizeId=bmypxx.OrganizeId 
	WHERE bmypxx.yfbmCode=@yfbmcode
	AND bmypxx.OrganizeId=@orgId
	AND kcxx.zt='1'
	AND bmypxx.zt='1'
	GROUP BY  bmypxx.Ypdm
	)a where a.kykc<kcyjz--@kcyj
union all
select * from (
SELECT yp.ypCode ypCode,kcxx.pc,kcxx.ph,0 kykc,0 kcsl, SUBSTRING(CONVERT(VARCHAR(15),kcxx.yxq, 120),0, 11)yxq,
case when convert(varchar(10),kcxx.yxq,121)>convert(varchar(10),GETDATE(),121) then '3' else '2' end typeas
FROM dbo.xt_yp_kcxx(NOLOCK) kcxx 
INNER JOIN NewtouchHIS_Base.dbo.V_C_xt_yp yp ON yp.ypCode=kcxx.ypdm AND yp.OrganizeId=kcxx.OrganizeId AND yp.zt='1' 
left join xt_yp_crkmx bb on bb.pc=kcxx.pc and bb.Ph=kcxx.ph and bb.Fph is not null 
left join xt_yp_crkdj(nolock) crkdj on bb.crkId=crkdj.crkId
left join  NewtouchHIS_Base.dbo.V_S_xt_ypgys d on d.gysCode=crkdj.Ckbm and d.OrganizeId =kcxx.OrganizeId 
WHERE kcxx.OrganizeId=@orgId AND kcxx.yfbmCode=@yfbmcode
AND kcxx.zt='1'
AND kcxx.kcsl>0
group by yp.ypCode, kcxx.yxq,kcxx.pc,kcxx.ph
)b where  DATEADD(day,@gqyj ,yxq)<GETDATE()  or  DATEDIFF(MONTH, GETDATE(),yxq) <='1'  ";

            var partm = new SugarParameter[] {
                new SugarParameter("@yfbmcode", yfbmcode),
                new SugarParameter("@orgId", orgid),
                new SugarParameter("@gqyj", gqyj),
                new SugarParameter("@kcyj", kcyj)
            };
            return FindList<SysMSGQueryVO>(sql,partm);


        }
    }
}
