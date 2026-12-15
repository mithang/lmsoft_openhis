using System;
using System.Collections.Generic;

namespace Newtouch.EMR.Domain.DTO.OutputDto.MRHomePage
{
    /// <summary>
    /// Phí BHYT/quyết toán của bệnh nhân nội trú (dot-160): đối tượng
    /// (zy_brjbxx.brxz + xt_brxz.brxzmc ở Sett) và các lần quyết toán
    /// zy_js — cùng cột Sett.API ZySettleList đọc (zje tổng, zlfy phí
    /// điều trị, zffy tự trả, flzffy phân loại tự trả, jzfy BHYT trả,
    /// xjzf tiền mặt tự trả). Chỉ đọc, không suy diễn số liệu.
    /// </summary>
    public class PatInsuranceFeeDto
    {
        public string zyh { get; set; }
        public string xm { get; set; }
        public string kh { get; set; }
        public string blh { get; set; }
        public string brxz { get; set; }
        public string brxzmc { get; set; }
        public List<PatSettlementDto> settlements { get; set; } = new List<PatSettlementDto>();
    }

    public class PatSettlementDto
    {
        public long jsnm { get; set; }
        public string zyh { get; set; }
        public string brxz { get; set; }
        public int? zyts { get; set; }
        public decimal? zje { get; set; }
        public decimal? zlfy { get; set; }
        public decimal? zffy { get; set; }
        public decimal? flzffy { get; set; }
        public decimal? jzfy { get; set; }
        public decimal? xjzf { get; set; }
        public string xjzffs { get; set; }
        public string fph { get; set; }
        public string jszt { get; set; }
        public string jsxz { get; set; }
        public DateTime? jsksrq { get; set; }
        public DateTime? jsjsrq { get; set; }
        public DateTime? sfrq { get; set; }
        public string CreatorCode { get; set; }
        public DateTime? CreateTime { get; set; }
    }
}
