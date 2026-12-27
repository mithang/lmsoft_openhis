using NewtouchHIS.Lib.Base.EnumExtend;
using SqlSugar;
using System.ComponentModel;
using System.ComponentModel.DataAnnotations;

namespace NewtouchHIS.Base.Domain
{
    /// <summary>
    /// Người dùng hệ thống
    /// </summary>
    [Tenant(DBEnum.BaseDb)]
    [SugarTable("V_C_Sys_User")]
    [Description("View người dùng hệ thống")]
    public class SysUserVEntity
    {
        /// <summary>
        /// Id
        /// </summary>
        [Required, MaxLength(50)]
        public string Id { get; set; }

        /// <summary>
        /// Cấp cao nhất Tổ chức
        /// </summary>
        [Required, MaxLength(50)]
        public string TopOrganizeId { get; set; }

        /// <summary>
        /// Tài khoản
        /// </summary>
        [Required, MaxLength(20)]
        public string Account { get; set; }

        /// <summary>
        /// Loại ngôn ngữ
        /// </summary>
        [Required, MaxLength(50)]
        public string? LanguageType { get; set; }

        /// <summary>
        /// Mật khẩu
        /// </summary>
        [Required, MaxLength(50)]
        public string UserPassword { get; set; }

        /// <summary>
        /// Mật khẩu Key
        /// </summary>
        [Required, MaxLength(50)]
        public string UserSecretkey { get; set; }

        /// <summary>
        /// Có bị khóa hay không.true Khóa,nếu không là chưa khóa
        /// </summary>
        [MaxLength(1)]
        public bool? Locked { get; set; }

        /// <summary>
        /// Cờ hiệu lực
        /// </summary>
        [Required, MaxLength(1)]
        public string zt { get; set; }

        /// <summary>
        /// dot-2865 (X-26): buộc đổi mật khẩu lần đăng nhập kế.
        /// View V_C_Sys_User không có cột này nên IsIgnore — login
        /// đọc cờ từ Sys_UserLogOn bằng SQL guard COL_LENGTH rồi
        /// gán vào đây để CheckPwd/operator mang theo.
        /// </summary>
        [SugarColumn(IsIgnore = true)]
        public bool? MustChangePassword { get; set; }

    }
}
