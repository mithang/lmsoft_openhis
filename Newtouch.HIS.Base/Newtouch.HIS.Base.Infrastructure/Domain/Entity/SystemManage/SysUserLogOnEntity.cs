using System;
using SqlSugar;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Newtouch.HIS.Domain.Entity
{
    /// <summary>
    /// 
    /// </summary>
    [SugarTable("Sys_UserLogOn")]
    public class SysUserLogOnEntity : EntityBase
    {
        /// <summary>
        /// Khóa chính đăng nhập người dùng
        /// </summary>
        [SugarColumn(IsPrimaryKey = true)]
        public string Id { get; set; }

        /// <summary>
        /// Khóa chính người dùng
        /// </summary>
        public string UserId { get; set; }

        /// <summary>
        /// Mật khẩu người dùng
        /// </summary>
        public string UserPassword { get; set; }

        /// <summary>
        /// Khóa bí mật người dùng
        /// </summary>
        public string UserSecretkey { get; set; }

        /// <summary>
        /// Thời gian truy cập lần trước
        /// </summary>
        public DateTime? PreviousVisitTime { get; set; }

        /// <summary>
        /// Thời gian truy cập cuối cùng
        /// </summary>
        public DateTime? LastVisitTime { get; set; }

        /// <summary>
        /// Số lần đăng nhập
        /// </summary>
        public int? LogOnCount { get; set; }

        /// <summary>
        /// 
        /// </summary>
        public DateTime CreateTime { get; set; }

        /// <summary>
        /// 
        /// </summary>
        public string CreatorCode { get; set; }

        /// <summary>
        /// 
        /// </summary>
        public DateTime? LastModifyTime { get; set; }

        /// <summary>
        /// 
        /// </summary>
        public string LastModifierCode { get; set; }

        /// <summary>
        /// 
        /// </summary>
        public string zt { get; set; }

        /// <summary>
        /// Có bị khóa không.true Khóa,Ngược lại chưa khóa
        /// </summary>
        public bool? Locked { get; set; }

		/// <summary>
		/// Mật khẩu đăng nhập dạng rõ
		/// </summary>
		public string UserPwdPlaintext { get; set; }

        /// <summary>
        /// dot-2865 (X-26, decisions-vn-group34 mục 2): buộc đổi mật
        /// khẩu lần đăng nhập kế sau khi quản trị đặt lại mật khẩu
        /// tạm. Cột DB Sys_UserLogOn.MustChangePassword bit NOT NULL
        /// DEFAULT 0 (script DDL idempotent
        /// nextjs/apps/web-base-hosp/scripts/db/must-change-password-ddl.sql,
        /// parent chạy trước deploy). IsIgnore: ORM không tự
        /// insert/update/select cột này — domain ghi/đọc bằng SQL
        /// tường minh có guard COL_LENGTH, nên deploy code trước
        /// DDL không vỡ login/tạo người dùng (cờ chỉ chưa ép được,
        /// ack mustChangeEnforced=false trung thực).
        /// </summary>
        [SugarColumn(IsIgnore = true)]
        public bool? MustChangePassword { get; set; }

	}
}
