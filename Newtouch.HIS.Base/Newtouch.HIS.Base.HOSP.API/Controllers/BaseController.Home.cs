using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Base.HOSP.Request;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.Infrastructure;

namespace Newtouch.HIS.Base.HOSP.API.Controllers
{
    /// <summary>dot-161: Home_GetVisitNum — bọc đúng HomeController.GetVisitNum
    /// của web .NET Base HOSP (và Base Web, logic giống hệt): số lượng người
    /// khám ngoại trú/nội trú 12 tháng của năm hiện tại cho biểu đồ trang chủ.
    /// Identity lấy từ envelope do BFF truyền từ session đã kiểm chứng
    /// (userCode + OrganizeId, contract dot-147) — KHÔNG nhận orgId/topOrgId
    /// từ client: root -> data null, admin -> toàn bộ tổ chức dưới
    /// Constants.TopOrganizeId (cấu hình máy chủ), còn lại -> OrganizeId của
    /// operator. ICommonDmnService được Program.cs đăng ký tự động theo
    /// vòng quét interface Newtouch.HIS.* của Infrastructure
    /// (CommonDmnService: ctor không tham số, kế thừa DmnServiceBase).</summary>
    public partial class BaseController
    {
        [HttpPost("Home_GetVisitNum")]
        public ContentResult Home_GetVisitNum([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var userCode = UserCode(r);
                if (userCode == "root")
                {
                    // Gốc: root không thống kê, trả data null (success).
                    return null;
                }
                if (userCode == "admin")
                {
                    string topOrgId;
                    try
                    {
                        topOrgId = Constants.TopOrganizeId;
                    }
                    catch
                    {
                        // Getter ném Exception khi chưa cấu hình Top_OrganizeId;
                        // gốc kiểm rỗng rồi ném FailedCodeException mã này.
                        throw new NewtouchHIS.Lib.Base.Exceptions.FailedCodeException(
                            "SYS_GET_TOPORGANIZATIONAL_FAILURE");
                    }
                    if (string.IsNullOrEmpty(topOrgId))
                        throw new NewtouchHIS.Lib.Base.Exceptions.FailedCodeException(
                            "SYS_GET_TOPORGANIZATIONAL_FAILURE");
                    return Svc<ICommonDmnService>().GetVisitNum(true, null, topOrgId);
                }
                var orgId = Org(r);
                return Svc<ICommonDmnService>().GetVisitNum(false, orgId);
            });
        }
    }
}
