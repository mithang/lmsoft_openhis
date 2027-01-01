using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NewtouchHIS.Base.Domain;
using NewtouchHIS.Base.Domain.IDomainService;
using NewtouchHIS.Base.Domain.Organize;
using NewtouchHIS.Lib.Base.Model;

namespace HIS.BaseAPI.Controllers
{
    /// <summary>
    /// xác minh đăng nhập người dùng
    /// </summary>
    [Route("api/login")]
    [ApiController]
    public class LoginController : ControllerBase
    {
        private readonly ISysUserVDmnService _userVDmnService;
        private readonly ISysCacheDmnService _sysCacheDmn;
        public LoginController(ISysUserVDmnService userVDmnService,ISysCacheDmnService sysCacheDmn)
        {
            _userVDmnService = userVDmnService;
            _sysCacheDmn = sysCacheDmn;
        }
        /// <summary>
        /// xác minh mật khẩu đăng nhập người dùng
        /// </summary>
        /// <param name="request"></param>
        /// <returns></returns>
        [AllowAnonymous,HttpPost]
        [Route("CheckPwd")]
        public async Task<BusResult<SysUserVEntity>> CheckPwdAsync(Request<LoginBO> request)
        {
            if (request == null || request.Data == null || (string.IsNullOrWhiteSpace(request.Data!.Username) && (string.IsNullOrWhiteSpace(request.Data!.Password))))
            {
                return new BusResult<SysUserVEntity> { code = ResponseResultCode.FAIL, msg = "Đăng nhập thất bại, vui lòng nhập tên đăng nhập và mật khẩu" };
            }
            var logResult = await _userVDmnService.UserLogin(request.Data);
            if (logResult == null || logResult.Data == null)
            {
                return new BusResult<SysUserVEntity> { code = ResponseResultCode.FAIL, msg = logResult!.msg ?? "Đăng nhập thất bại, không tìm thấy thông tin người dùng" };
            }
            if (logResult.code != ResponseResultCode.SUCCESS)
            {
                return new BusResult<SysUserVEntity> { code = logResult.code, msg = logResult.msg };
            }
            return new BusResult<SysUserVEntity> { code = ResponseResultCode.SUCCESS, msg = logResult.msg, Data = new SysUserVEntity
            {
                Account=logResult.Data.Account,
                Id=logResult.Data.Id,
                TopOrganizeId=logResult.Data.TopOrganizeId,
                Locked=logResult.Data.Locked,
                // dot-2865 (X-26): BFF login trực tiếp mint phiên
                // hạn chế buộc đổi mật khẩu khi cờ bật.
                MustChangePassword=logResult.Data.MustChangePassword,
            }};
        }

        /// <summary>
        /// khởi tạo dữ liệu người dùng
        /// </summary>
        /// <param name="request"></param>
        /// <returns></returns>
        [Route("BuildLoginStatusOpr")]
        [HttpPost]
        public async Task<BusResult<OperatorModel>> BuildLoginStatusOprAsync(Request<string> request)
        {
            if (request.Data == null)
            {
                return new BusResult<OperatorModel> { code = ResponseResultCode.FAIL, msg = "Id cơ sở và thông tin người dùng không được để trống" };
            }
            var userOpr = await _userVDmnService.BuildLoginStatusOpr(request.Data);
            return new BusResult<OperatorModel> { code = ResponseResultCode.SUCCESS, Data = userOpr };
        }
        /// <summary>
        /// Chuyển cơ sở y tế (Home/SwithOrg gốc, giữ nguyên văn
        /// tên): dựng lại OperatorModel theo cơ sở đích —
        /// BuildLoginStatusOpr(userId, dstnOrgId) lọc staff đúng
        /// cơ sở đích (không có staff thì ném FailedException
        /// "chưa liên kết nhân viên hệ thống") và nạp vai trò/
        /// khoa theo cơ sở đích, đúng các trường gốc SwithOrg
        /// ghi lại vào phiên. Cần JWT như BuildLoginStatusOpr;
        /// UserId do BFF lấy từ phiên đã xác thực, trình duyệt
        /// chỉ chọn DstnOrgId. Admin không liên kết nhân viên:
        /// operator trả về OrganizeId null nên bị từ chối như
        /// gốc (orgStaff null -> "Chuyển đổi thất bại").
        /// </summary>
        [Route("SwithOrg")]
        [HttpPost]
        public async Task<BusResult<OperatorModel>> SwithOrgAsync(Request<SwithOrgBO> request)
        {
            if (request == null || request.Data == null
                || string.IsNullOrWhiteSpace(request.Data.UserId)
                || string.IsNullOrWhiteSpace(request.Data.DstnOrgId))
            {
                return new BusResult<OperatorModel> { code = ResponseResultCode.FAIL, msg = "Chuyển đổi cơ sở y tế thất bại: thiếu mã người dùng hoặc cơ sở y tế đích" };
            }
            var dstnOrgId = request.Data.DstnOrgId.Trim();
            OperatorModel userOpr;
            try
            {
                userOpr = await _userVDmnService.BuildLoginStatusOpr(request.Data.UserId.Trim(), dstnOrgId);
            }
            catch (Exception ex) when (ex is NewtouchHIS.Lib.Base.Exceptions.FailedException)
            {
                return new BusResult<OperatorModel> { code = ResponseResultCode.FAIL, msg = "Chuyển đổi cơ sở y tế thất bại: tài khoản chưa liên kết nhân viên tại cơ sở đích" };
            }
            if (userOpr == null || !string.Equals(userOpr.OrganizeId, dstnOrgId, StringComparison.OrdinalIgnoreCase))
            {
                return new BusResult<OperatorModel> { code = ResponseResultCode.FAIL, msg = "Chuyển đổi cơ sở y tế thất bại: tài khoản chưa liên kết nhân viên tại cơ sở đích" };
            }
            userOpr.NeedChooseOrgFlag = false;
            return new BusResult<OperatorModel> { code = ResponseResultCode.SUCCESS, msg = "Chuyển đổi cơ sở y tế thành công", Data = userOpr };
        }
        /// <summary>
        /// token đổi lấy thông tin danh tính người dùng
        /// </summary>
        /// <param name="request"></param>
        /// <returns></returns>
        [Route("GetUserInfo")]
        [HttpPost]
        public async Task<BusResult<UserIdentity>> GetUserInfoAsync(Request<UALoginBO> request)
        {
            if(request.Data==null||string.IsNullOrWhiteSpace(request.Data.access_token))
            {
                return new BusResult<UserIdentity> { code = ResponseResultCode.INVALIDTOKEN, msg = "access_token không được để trống" };
            }
            return await _sysCacheDmn.GetUserDataCache(request.Data.access_token);
        }
    }
}
