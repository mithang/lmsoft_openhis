using Newtouch.EMR.Domain.Entity;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Newtouch.EMR.Domain.ValueObjects
{
    [NotMapped]
    public class PatListVO: ZybrjbxxEntity
    {
        /// <summary>
        /// Có được chọn mặc định hay không
        /// </summary>
        public int isCheck { get; set; }
        public int? cyts { get; set; }
        public string cwmc { get; set; }
        // dot-1439: SQL GetPatList đã select d.bqmc (join V_S_xt_bq theo
        // WardCode=bqcode) nhưng VO thiếu property nên SqlSugar bỏ cột,
        // serializer không trả bqmc cho web-emr home. age cùng công thức
        // Patientzbq/ycq/my DTO (từ birth) — int? như cyts để scope
        // GetMyPatList (không select age/bqmc) trả null thay vì 0 giả.
        public string bqmc { get; set; }
        public int? age { get; set; }
        public string RecordStusm { get; set; }

		public string zybzmc { get; set; }
	}
}
