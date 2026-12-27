using NewtouchHIS.Lib.Base.Exceptions;
using DbConfigHelper;
using NewtouchHIS.Lib.Base.Security;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.HIS.Domain.ValueObjects;
using Newtouch.Infrastructure;
using NewtouchHIS.Lib.Base.Model;
using NewtouchHIS.Lib.Base.Extension;
using Newtouch.Tools;
using System.Collections.Generic;
using System.Data.SqlClient;
using System.Linq;
using System.Text;

namespace Newtouch.HIS.DomainServices
{
    /// <summary>
    /// Liên quan người dùng DmnService
    /// </summary>
    public class SysUserDmnService : DmnServiceBase, ISysUserDmnService
    {
        private readonly ISysUserRepo _sysUserRepo;
        private readonly ISysUserLogOnRepository _sysUserLogOnRepository;
        private readonly ISysRoleRepo _sysRoleRepository;
        private readonly ISysUserRoleRepo _sysUserRoleRepository;

        public SysUserDmnService( ISysUserRepo sysUserRepo, ISysUserLogOnRepository sysUserLogOnRepository
            , ISysRoleRepo sysRoleRepository, ISysUserRoleRepo sysUserRoleRepository)
            
        {
            this._sysUserRepo = sysUserRepo;
            this._sysUserLogOnRepository = sysUserLogOnRepository;
            this._sysRoleRepository = sysRoleRepository;
            this._sysUserRoleRepository = sysUserRoleRepository;
        }

        /// <summary>
        /// Gửi tạo mới,Cập nhật Người dùng hệ thống
        /// </summary>
        /// <param name="userEntity"></param>
        /// <param name="userLogOnEntity"></param>
        /// <param name="roleList"></param>
        /// <param name="keyValue"></param>
        public void SubmitForm(SysUserEntity userEntity, SysUserLogOnEntity userLogOnEntity, string keyValue)
        {
            using (var db = new DbTrans())
            {
                SysUserEntity oldEntity = null;   //Trước khi thay đổi Entity

                if (!string.IsNullOrEmpty(keyValue))
                {
                    if (_sysUserRepo.IQueryable().Any(p => p.TopOrganizeId == userEntity.TopOrganizeId && p.Id != keyValue
                        && p.Account == userEntity.Account))
                    {
                        throw new FailedException("Tài khoản đăng nhập không được trùng lặp");
                    }

                    oldEntity = _sysUserRepo.FindEntity(t => t.Id == keyValue);
                    _sysUserRepo.DetacheEntity(oldEntity);

                    userEntity.Modify(keyValue);

                    db.Update(userEntity);
                }
                else
                {
                    if (_sysUserRepo.IQueryable().Any(p => p.TopOrganizeId == userEntity.TopOrganizeId
       && p.Account == userEntity.Account))
                    {
                        throw new FailedException("Tài khoản đăng nhập không được trùng lặp");
                    }

                    userEntity.Create(true);

                    userLogOnEntity.UserId = userEntity.Id;
                    userLogOnEntity.UserSecretkey = Md5.md5(Comm.CreateNo(), 16).ToLower();
                    userLogOnEntity.UserPassword = Md5.md5(DESEncrypt.Encrypt(Md5.md5(userLogOnEntity.UserPassword, 32).ToLower(), userLogOnEntity.UserSecretkey).ToLower(), 32).ToLower();
                    userLogOnEntity.Create(true);
                    db.Insert(userEntity);
                    db.Insert(userLogOnEntity);
                }

                db.Commit();

                if (oldEntity != null)
                {
                    AppLogger.WriteEntityChangeRecordLog(oldEntity, userEntity, "Sys_User", oldEntity.Id);
                }
            }
        }

        /// <summary>
        /// Lấy hệ thống(Đăng nhập)Người dùng
        /// </summary>
        /// <param name="pagination"></param>
        /// <param name="keyword"></param>
        /// <param name="OrganizeId"></param>
        /// <returns></returns>
        public IList<SysUserVO> GetPagintionList(Pagination pagination, string OrganizeId, string keyword = null)
        {
            var sb = new StringBuilder();
            var pars = new List<SqlParameter>();
            sb.Append(@"select a.Id,a.Account,c.gh,c.Name,a.CreateTime,a.zt,c.[Description]
,org.Id OrganizeId,org.Name OrganizeName, dept.Name DepartmentName
,logon.Locked
,a.CreatorCode
,a.LastModifyTime
,a.LastModifierCode
,a.px
from Sys_User a
left join Sys_UserStaff b
on a.Id = b.UserId
left join Sys_Staff c
on b.StaffId = c.Id
left join Sys_Organize org
on c.OrganizeId = org.Id
left join Sys_Department dept
on c.DepartmentCode = dept.Code and c.OrganizeId = dept.OrganizeId
left join Sys_UserLogOn logon
on a.Id = logon.UserId
where 1 = 1
 ");
            if (OrganizeId == Constants.TopOrganizeId)  //Nếu là tổ chức cấp cao nhất
            {
                //Hiển thị tất cả người dùng
                sb.Append(" and a.TopOrganizeId = @topOrganizeId and a.Account != 'admin' ");
                pars.Add(new SqlParameter("@topOrganizeId", OrganizeId));
            }
            else
            {
                //Chỉ hiển thị người dùng của tổ chức đó
                sb.Append(" and c.OrganizeId = @OrganizeId and c.Id is not null ");
                pars.Add(new SqlParameter("@OrganizeId", OrganizeId));
            }
            if (!string.IsNullOrWhiteSpace(keyword))
            {
                pars.Add(new SqlParameter("@searchkeyword", "%" + (keyword ?? "") + "%"));
                sb.Append(" and (a.Account like @searchkeyword or c.Name like @searchkeyword or c.gh like @searchkeyword or c.MobilePhone like @searchkeyword)");
            }

            return this.QueryWithPage<SysUserVO>(sb.ToString(), pagination, pars.ToArray());
        }

        /// <summary>
        /// Theo hệ thống(Đăng nhập)Người dùng Id Lấy Nhân viên hệ thống
        /// </summary>
        /// <param name="userId"></param>
        /// <returns></returns>
        public SysStaffEntity GetStaffByUserId(string userId)
        {
            var sql = @"select * from Sys_Staff a
left join Sys_User b
on a.Id = b.StaffId
where b.Id = @userId";

            return this.FirstOrDefault<SysStaffEntity>(sql, new SqlParameter[] {
                new SqlParameter("@userId", userId ?? "")
            });
        }

        /// <summary>
        /// Lấy thông tin nhân viên hệ thống
        /// </summary>
        /// <param name="userId"></param>
        /// <returns></returns>
        public SysUserVO GetSysUserByUserId(string userId)
        {
            //            var sql = @"select a.*, b.Name, b.gh, b.DepartmentCode from Sys_User a
            //left join Sys_Staff b
            //on a.StaffId = b.Id
            //where a.Id = @userId";
            var sql = @"select a.* from Sys_User a
where a.Id = @userId";

            SqlParameter[] par = new SqlParameter[] {
                new SqlParameter("@userId", userId)
            };

            return this.FirstOrDefault<SysUserVO>(sql, par);
        }

        /// <summary>
        /// Lấy thuộc về vai trò của Danh sách người dùng
        /// </summary>
        /// <param name="roleId"></param>
        public IList<RoleUserVO> GetPagintionUserListByRoleId(Pagination pagination, string gh, string name, string roleId, string topOrganizeId)
        {
            var sql = @"select distinct c.Id UserId, d.gh, d.Name UserName,d.Gender, d.DepartmentCode, d.OrganizeId
from Sys_UserRole a
left join Sys_Role b
on a.RoleId = b.Id
left join Sys_User c
on a.UserId = c.Id
left join Sys_Staff d
on c.StaffId = d.Id
where b.Id is not null and c.Id is not null and d.Id is not null
and a.RoleId = @roleId
and (isnull(@gh,'') = '' or d.gh like @searchgh)
and (isnull(@name,'') = '' or d.Name like @searchname)
and c.TopOrganizeId = @topOrganizeId and d.TopOrganizeId = @topOrganizeId";

            SqlParameter[] par = new SqlParameter[] {
                new SqlParameter("@roleId", roleId ?? "")
                ,new SqlParameter("@topOrganizeId", topOrganizeId)
                ,new SqlParameter("@gh", gh ?? "")
                ,new SqlParameter("@searchgh", "%"+(gh??"")+"%")
                ,new SqlParameter("@name", name ?? "")
                ,new SqlParameter("@searchname", "%"+(name??"")+"%")
            };

            return this.QueryWithPage<RoleUserVO>(sql, pagination, par);
        }

        /// <summary>
        /// Tạo người dùng mới
        /// </summary>
        /// <param name="userEntity"></param>
        /// <param name="userLogOnEntity"></param>
        public void CreateUser(SysUserEntity userEntity, SysUserLogOnEntity userLogOnEntity)
        {
            using (var db = new DbTrans())
            {
                db.Insert(userEntity);
                db.Insert(userLogOnEntity);
                db.Commit();
            }
        }

        /// <summary>
        /// Theo UserId Lấy danh sách nhân viên hệ thống liên kết
        /// </summary>
        /// <param name="userId"></param>
        /// <returns></returns>
        public IList<SysStaffEntity> GetStaffListByUserId(string userId)
        {
            if (string.IsNullOrWhiteSpace(userId))
            {
                return null;
            }
            var sql = @"select distinct b.* from Sys_UserStaff a WITH(NOLOCK)
left join Sys_Staff b WITH(NOLOCK)
on a.StaffId = b.Id
where a.UserId = @userId";
            return this.FindList<SysStaffEntity>(sql, new[] { new SqlParameter("@userId", userId) });
        }

        /// <summary>
        /// Theo OrganizeId Lấy Nhân viên hệ thống VO(và có tương ứng SysUser)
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
from Sys_Staff a
left join Sys_UserStaff b
on b.StaffId = a.Id
left join Sys_User c
on b.UserId = c.Id
where 
a.zt = '1' and b.zt = '1' and c.zt = '1'
and c.TopOrganizeId = @topOrgId
and c.Id is not null
and a.OrganizeId = @orgId";
            return this.FindList<SysUserStaffVO>(sql, new[] { new SqlParameter("@orgId", orgId)
                ,new SqlParameter("@topOrgId", Constants.TopOrganizeId) });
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
            var sql = "select LanguageType from Sys_User(nolock) where Id = @userId";
            return this.FirstOrDefault<string>(sql, new[] { new SqlParameter("@userId", userId) });
        }

        /// <summary>
        /// Theo nhân viên Id Lấy tất cả vị trí
        /// </summary>
        /// <param name="orgId"></param>
        /// <param name="StaffId"></param>
        /// <returns></returns>
        public IList<string> GetDutyListByStaffId(string orgId, string StaffId)
        {
            var sql = @"select c.Code from Sys_StaffDuty a
left join Sys_Staff b
on a.StaffId = b.Id
left join Sys_Duty c
on a.DutyId = c.Id
where b.Id = @StaffId and b.OrganizeId = @orgId
and a.zt = '1' and b.zt = '1' and c.zt = '1'";
            return this.FindList<string>(sql, new[] { new SqlParameter("@orgId", orgId), new SqlParameter("@StaffId", StaffId) });
        }

        /// <summary>
        /// dot-2865 (X-26): quản trị đặt lại mật khẩu người khác —
        /// đặt cờ MustChangePassword=1 buộc đổi lần đăng nhập kế
        /// (decisions-vn-group34 mục 2). Trả cờ đã ép thật hay chưa.
        /// </summary>
        public bool RevisePassword(string userPassword, string userId)
        {
            return UpdatePassword(userPassword, userId, mustChange: true);
        }

        /// <summary>
        /// dot-2865 (X-26): tự đổi mật khẩu cá nhân — xóa cờ
        /// MustChangePassword=0, phiên hết hạn chế.
        /// </summary>
        public bool ChangePersonalPassword(string userPassword, string userId)
        {
            return UpdatePassword(userPassword, userId, mustChange: false);
        }

        private bool UpdatePassword(string userPassword, string userId, bool mustChange)
        {
            var secretkey = Md5.md5(Comm.CreateNo(), 16).ToLower();
            var password = Md5.md5(DESEncrypt.Encrypt(Md5.md5(userPassword, 32).ToLower(), secretkey).ToLower(), 32).ToLower();

            // dot-2865: kiểm cột tồn tại TRƯỚC bằng truy vấn riêng
            // (không tham chiếu cột) — SQL Server bind cột lúc biên
            // dịch nên IF/CASE guard trong cùng batch vẫn lỗi
            // "Invalid column name" khi chưa chạy DDL. Chưa có cột:
            // đổi mật khẩu như cũ + trả false (chưa ép được, ack
            // mustChangeEnforced=false), không vỡ reset/đổi cá nhân
            // khi deploy code trước DDL. Có cột: ghi mật khẩu + cờ
            // trong MỘT UPDATE (không có trạng thái mật khẩu tạm mà
            // thiếu cờ).
            var columnExists = this.FirstOrDefault<int>(
                "select case when COL_LENGTH('dbo.Sys_UserLogOn', 'MustChangePassword') is null then 0 else 1 end") == 1;
            if (columnExists)
            {
                this.ExecuteSqlCommand("update sys_userlogon set UserSecretkey = @secretkey, UserPassword = @password, MustChangePassword = @mustChange where UserId = @userId and zt = '1'", new[] {
                    new SqlParameter("@userId", userId)
                    ,new SqlParameter("@secretkey", secretkey)
                    ,new SqlParameter("@password", password)
                    ,new SqlParameter("@mustChange", mustChange)
                });
            }
            else
            {
                //Ở đây không thao tác trực tiếp với bảng thì không làm được nữa,Không thể qua khung nhìn
                this.ExecuteSqlCommand("update sys_userlogon set UserSecretkey = @secretkey, UserPassword = @password where UserId = @userId and zt = '1'", new[] {
                    new SqlParameter("@userId", userId)
                    ,new SqlParameter("@secretkey", secretkey)
                    ,new SqlParameter("@password", password)
                });
            }
            return columnExists;
        }

        public string GetYbdmByGh(string rygh)
        {
            string sql = @"  select gjybdm from " + DbNames.Name("BaseDb", "NewtouchHIS_Base") + @"..Sys_Staff where gh=@rygh";

            return FirstOrDefault<string>(sql, new[] { new SqlParameter("@rygh", rygh) });
        }
    }
}
