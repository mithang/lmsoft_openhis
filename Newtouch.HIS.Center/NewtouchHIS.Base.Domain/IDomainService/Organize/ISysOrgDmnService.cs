using NewtouchHIS.Base.Domain.ValueObjects;
using NewtouchHIS.Lib.Base;

namespace NewtouchHIS.Base.Domain.Organize
{
    public interface ISysOrgDmnService : IScopedDependency
    {
        /// <summary>
        /// Lấy hiện tại Tổ chức Danh sách 
        /// </summary>
        /// <param name="topOrgId"></param>
        /// <returns></returns>
        Task<List<SysOrgVo>> GetOrganizeList(string? topOrgId, bool showTopOrg = false);
        /// <summary>
        /// Tổ chức Truy vấn đệ quy
        /// </summary>
        /// <param name="parentOrgId"></param>
        /// <returns></returns>
        Task<List<SysOrgVo>> GetOrganizeTree(string parentOrgId);
        /// <summary>
        /// Danh sách cơ sở y tế người dùng được chọn/chuyển tới —
        /// theo liên kết nhân viên của chính tài khoản
        /// (Sys_UserStaff -> Sys_Staff -> Sys_Organize, zt='1'),
        /// mẫu GetMedicalOrganizeListByUserId của gốc
        /// (Home/UserOrgChoose). Không phải toàn bộ cơ sở dưới
        /// cơ sở gốc như GetOrganizeList.
        /// </summary>
        Task<List<SysOrgVo>> GetMedicalOrganizeListByUserId(string userId);
    }
}
