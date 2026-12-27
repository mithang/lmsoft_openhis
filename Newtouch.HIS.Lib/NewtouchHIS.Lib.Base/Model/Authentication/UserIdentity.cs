namespace NewtouchHIS.Lib.Base.Model
{
    /// <summary>
    /// Danh tính người dùng (mở rộng trường danh tính người dùng theo nhu cầu dự án)
    /// </summary>
    public class UserIdentity : Identity
    {
        /// <summary>
        /// Id tổ chức (bệnh viện)
        /// </summary>
        public string? OrganizeId { get; set; }

        /// <summary>
        /// Tổ chức cấp cao nhất
        /// </summary>
        public string? TopOrganizeId { get; set; }

        /// <summary>
        /// dot-2894 (review159 X-26): cờ buộc đổi mật khẩu của
        /// operator trong Redis, trả qua GetUserInfo để client
        /// không mất cờ khi đổi token lấy danh tính.
        /// </summary>
        public bool MustChangePassword { get; set; } = false;

    }

}
