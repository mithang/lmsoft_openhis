using Newtouch.HIS.Domain.Entity;
using System.Collections.Generic;

namespace Newtouch.HIS.Application.Interface
{
    /// <summary>
    /// Khoa dược hệ thống
    /// </summary>
    public interface ISysPharmacyDepartmentApp
    {
        /// <summary>
        /// Lấy tổ chức được ủy quyền cho thuốc đó
        /// </summary>
        /// <param name="ypId"></param>
        /// <param name="organizeId"></param>
        /// <returns></returns>
        // dot-247: forwardToken/forwardTokenType = token dịch vụ caller
        // (HOSP.API) đã xác thực, chuyển tiếp sang PDS.API (xem
        // SitePdsApiHelper.Request); null = đường mint proxy gốc (web .NET).
        List<SysPharmacyDepartmentVEntity> EmpowermentPharmacyDepartmentQuery(string ypId, string organizeId,
            string forwardToken = null, string forwardTokenType = null);

        /// <summary>
        /// Ủy quyền khoa dược
        /// </summary>
        /// <param name="ypId"></param>
        /// <param name="ypCode"></param>
        /// <param name="organizeId"></param>
        /// <param name="userCode"></param>
        /// <param name="epds"></param>
        /// <returns></returns>
        string SubmitEmpowermentPharmacyDepartment(int? ypId, string ypCode, string organizeId, string userCode,List<string> epds,
            string forwardToken = null, string forwardTokenType = null);
    }
}