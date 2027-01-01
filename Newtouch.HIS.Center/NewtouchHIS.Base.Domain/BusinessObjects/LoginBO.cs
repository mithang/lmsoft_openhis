using System.ComponentModel.DataAnnotations;

namespace NewtouchHIS.Base.Domain
{
    public class LoginBO
    {
        /// <summary>
        /// Tên người dùng
        /// </summary>
        [Required(ErrorMessage ="Tên người dùng không được để trống")]
        public string Username { get; set; }
        /// <summary>
        /// Mật khẩu
        /// </summary>
        [Required(ErrorMessage = "Mật khẩu không được để trống")]
        public string Password { get; set; }

    }
    /// <summary>
    /// 
    /// </summary>
    /// <summary>
    /// Chuyển cơ sở y tế (Home/SwithOrg gốc, giữ nguyên văn tên
    /// SwithOrg): UserId lấy từ phiên đã xác thực phía BFF,
    /// DstnOrgId là cơ sở đích người dùng chọn.
    /// </summary>
    public class SwithOrgBO
    {
        [Required(ErrorMessage = "Mã người dùng không được để trống")]
        public string UserId { get; set; }
        [Required(ErrorMessage = "Cơ sở y tế đích không được để trống")]
        public string DstnOrgId { get; set; }
    }
    public class UALoginBO
    {
        public string? access_token { get; set; }
    }
}
