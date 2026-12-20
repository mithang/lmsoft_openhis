using System;

namespace Newtouch.Herp.Domain.Entity.VEntity
{
    /// <summary>
    /// Loại chứng chỉ
    /// </summary>
    public class VLicLicenceTypeEntity
    {
        /// <summary>
        /// Loại ID
        /// </summary>
        public string Id { get; set; }

        /// <summary>
        /// Tên loại
        /// </summary>
        public string typeName { get; set; }

        /// <summary>
        /// Tên đơn vị trực thuộc
        /// </summary>
        public string belonged { get; set; }

        /// <summary>
        /// Chủ thể ID (cột hidden belongedId ở colModel LicenceType
        /// gốc; dot-1636 bổ sung vào SQL để form Sửa prefill đúng
        /// chủ thể thay vì trống).
        /// </summary>
        public string belongedId { get; set; }

        /// <summary>
        /// Trạng thái
        /// </summary>
        public string zt { get; set; }

        /// <summary>
        /// Thời gian tạo
        /// </summary>
        public DateTime CreateTime { get; set; }

        /// <summary>
        /// Người tạo
        /// </summary>
        public string CreatorCode { get; set; }

        /// <summary>
        /// Thời gian sửa đổi cuối
        /// </summary>
        public DateTime? LastModifyTime { get; set; }

        /// <summary>
        /// Người sửa đổi cuối	
        /// </summary>
        public string LastModifierCode { get; set; }
    }
}
