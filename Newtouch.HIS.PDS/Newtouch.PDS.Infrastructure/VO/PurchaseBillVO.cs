using System;

namespace Newtouch.HIS.Domain.VO
{
    /// <summary>
    /// dot-1379: dòng grid hóa đơn mua (GetBillStoreGridJson) — mọi field của
    /// PurchaseBillEntity (xt_yp_fp) giữ nguyên tên/kiểu để payload không đổi,
    /// cộng yqmc = tên công ty dược join từ xt_ypgys.gysmc theo
    /// yqbm = gysCode (cùng khóa join PurchaseDmnService dùng cho
    /// cgmx/fpmx: yqbm=gys.gysCode, OrganizeId, zt; alias yqmc như
    /// BillStoreDTO/PurchaseDetailVO). VO chỉ đọc, không ghi DB.
    /// </summary>
    public class PurchaseBillVO
    {
        public string Id { get; set; }
        public string OrganizeId { get; set; }
        /// <summary>Số hóa đơn</summary>
        public string fph { get; set; }
        /// <summary>Mã công ty dược</summary>
        public string yqbm { get; set; }
        /// <summary>Tên công ty dược (xt_ypgys.gysmc, null khi không khớp NCC)</summary>
        public string yqmc { get; set; }
        /// <summary>Tổng số tiền hóa đơn bao gồm thuế</summary>
        public decimal fphszje { get; set; }
        public string fpzt { get; set; } //0.Chưa nhập kho 1.Đã nhập kho
        public string CreatorCode { get; set; }
        public DateTime CreateTime { get; set; }
        public DateTime? LastModifyTime { get; set; }
        public string LastModifierCode { get; set; }
        public string zt { get; set; }
    }
}
