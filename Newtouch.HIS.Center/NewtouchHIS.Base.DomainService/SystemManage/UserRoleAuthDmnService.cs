using NewtouchHIS.Base.Domain;
using NewtouchHIS.Base.Domain.Entity;
using NewtouchHIS.Base.Domain.Entity.SysManage;
using NewtouchHIS.Base.Domain.IDomainService;
using NewtouchHIS.Lib.Base;
using NewtouchHIS.Lib.Base.Exceptions;
using NewtouchHIS.Lib.Base.Model;
using NewtouchHIS.Lib.DataBaseSvr;
using SqlSugar;

namespace NewtouchHIS.Base.DomainService
{
    public class UserRoleAuthDmnService : BaseDmnService<SysRoleAuthorizeEntity>, IUserRoleAuthDmnService
    {
        /// <summary>
        /// Ứng dụng cần cấu hình cơ sở dữ liệu chính
        /// Thêm/xóa/sửa khuyên tham chiếu
        /// </summary>
        private string _mainDB = ConfigInitHelper.DbConfig.MainDB ?? throw new FailedException(ResponseResultCode.FAILOfConfigInit, "DbConfig.MainDB");
        public UserRoleAuthDmnService()
        {
            base.Context = SqlSugarDbContext.Db.GetConnection(_mainDB);
        }

        /// <summary>dot-142: ép DB đích cho host khác MainDB cấu hình (SSO admin qua BaseAPI phải đọc/ghi UnionDb như SSO web).</summary>
        public void UseDb(string db)
        {
            _mainDB = db;
            base.Context = SqlSugarDbContext.Db.GetConnection(db);
        }
        /// <summary>
        /// Lấy danh sách ủy quyền vai trò
        /// </summary>
        /// <param name="roleId"></param>
        /// <returns></returns>
        public async Task<List<SysRoleAuthorizeEntity>> GetValidList(string roleId)
        {
            var data = await GetByWhere<SysRoleAuthorizeEntity>(p => p.zt == "1" && p.RoleId == roleId);
            return data;
        }
        /// <summary>
        /// Lấy vai trò Liên kết Người dùng(org)
        /// </summary>
        /// <param name="UserId"></param>
        /// <returns></returns>
        public async Task<List<FirstSecond>> GetCurUserIdListByRoleId(string roleId)
        {
            var data = await GetJoinList<SysUserRoleEntity, SysRoleEntity, FirstSecond>(
                (a, b) => new JoinQueryInfos(JoinType.Inner, a.RoleId == b.Id), (a, b) => new FirstSecond { First = a.UserId, Second = b.OrganizeId },
                true, (a, b) => b.Id == roleId && a.zt == "1");
            return data;
        }
        /// <summary>
        /// Lưu Vai trò Danh sách người dùng
        /// </summary>
        /// <param name="roleId"></param>
        /// <param name="userIds"></param>
        public async Task submitRoleUser(string roleId, List<FirstSecond> userList, string usercode)
        {
            var roleEntity = await GetByWhere<SysRoleEntity>(p => p.Id == roleId);
            // dot-482: GetByWhere tra [] chu khong tra null khi khong co row
            // (tien le NX8-003 o SysRoleDmnService) — guard cu chet nen role
            // ma + userList rong bao success 0 dong, role ma + userList co
            // phan tu nem IndexOutOfRange o roleEntity[0] duoi. Role that +
            // userList rong (go het user) van hop le, giu nguyen.
            if (roleEntity == null || roleEntity.Count == 0)
            {
                throw new FailedException("Gửi sai,Truy vấn vai trò bị lỗi");
            }
            if (userList != null)
            {
                foreach (var user in userList)
                {
                    if (user.Second != roleEntity[0].OrganizeId)
                    {
                        throw new FailedException("Gửi sai,Người dùng và vai trò không tương ứng với tổ chức");
                    }
                }
            }
            var SysUserRole = await GetByWhere<SysUserRoleEntity>(p => p.RoleId == roleId);
            if (SysUserRole != null && SysUserRole.Count > 0)
            {
                foreach (var item in SysUserRole)
                {
                    //Trước tiên del
                    // dot-482: Delete tra rows (long) truoc day bi discard;
                    // dong vua truy van ma xoa 0 dong = lien ket cu con do,
                    // them lai se trung — fail ro thay vi success gia.
                    if (await Delete<SysUserRoleEntity>(item) <= 0)
                    {
                        throw new FailedException("Hủy liên kết vai trò gốc thất bại");
                    }
                }
            }
            //rồi thêm
            if (userList != null)
            {
                foreach (var user in userList)
                {
                    var userRoleEntity = new SysUserRoleEntity();
                    userRoleEntity.Id = Guid.NewGuid().ToString();
                    userRoleEntity.RoleId = roleId;
                    userRoleEntity.UserId = user.First;
                    userRoleEntity.NewEntity(usercode);
                    // dot-482: insert single tra rows (long); 0 = lien ket
                    // chua duoc luu, khong bao success gia.
                    if (await Add(userRoleEntity) <= 0)
                    {
                        throw new FailedException("Liên kết quan hệ vai trò thất bại");
                    }
                }
            }
        }

        public async Task<bool> UpdateUserRole(string userId, string orgId, List<string> roleIdList, string usercode)
        {
            var orgRoleIdList = (await GetByWhere<SysRoleEntity>(p => p.OrganizeId == orgId && p.zt == "1")).Select(p => p.Id);
            var userRoleEntities = roleIdList.Select(a => new SysUserRoleEntity
            {
                Id = Guid.NewGuid().ToString(),
                UserId = userId,
                RoleId = a,
                CreateTime = DateTime.Now,
                CreatorCode = usercode,
                zt = "1"
            }).Where(p => orgRoleIdList.Contains(p.RoleId)).ToList();
            try
            {
                var oldRoleList = await GetByWhere<SysUserRoleEntity>(p => p.UserId == userId && orgRoleIdList.Contains(p.RoleId));

                await dbTran.BeginTranAsync();
                oldRoleList.ForEach(old =>
                {
                    old.ModifiedEntity(usercode, true);
                });
                // dot-142: user chưa có dòng Sys_UserRole nào (vd quản trị viên
                // bệnh viện, vai trò suy ra) thì oldRoleList rỗng và
                // ExecuteCommand trả 0 — bản gốc ném lỗi nên không bao giờ gán
                // được vai trò lần đầu. Chỉ coi là lỗi khi có dòng cũ mà cập
                // nhật không ăn; danh sách vai trò mới rỗng = gỡ hết vai trò.
                var oldDelete = oldRoleList.Count == 0
                    ? 0
                    : dbTran.GetConnectionScope(_mainDB).Updateable(oldRoleList).ExecuteCommand();
                if (oldRoleList.Count > 0 && oldDelete <= 0)
                {
                    throw new FailedException("Hủy liên kết vai trò gốc thất bại");
                }
                //Thêm quan hệ vai trò mới
                var newRoles = userRoleEntities.Count == 0
                    ? 0
                    : dbTran.GetConnectionScope(_mainDB).Insertable<SysUserRoleEntity>(userRoleEntities).ExecuteCommand();
                if (userRoleEntities.Count > 0 && newRoles <= 0)
                {
                    throw new FailedException("Liên kết quan hệ vai trò thất bại");
                }
                await dbTran.CommitTranAsync();
                return true;
            }
            catch (Exception ex)
            {
                await dbTran.RollbackTranAsync();
                throw new FailedException($"Liên kết quan hệ vai trò thất bại:{ex.Message}");

            }

        }
    }
}
