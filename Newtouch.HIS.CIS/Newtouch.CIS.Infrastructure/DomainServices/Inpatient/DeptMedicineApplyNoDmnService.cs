

using Newtouch.Domain.Api;
using DbConfigHelper;
using Newtouch.Domain.IDomainServices.Inpatient;
using Newtouch.Domain.ViewModels;
using System;
using Newtouch.CIS.Compat;
using System.Collections.Generic;
using System.Data.Common;
using System.Data.SqlClient;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Newtouch.DomainServices.Inpatient
{
    public class DeptMedicineApplyNoDmnService : DmnServiceBase, IDeptMedicineApplyNoDmnService
    {
        public DeptMedicineApplyNoDmnService() : base()
        {
        }
        #region Khoa chuẩn bị thuốc
        /// <summary>
        /// Tra cứu chuẩn bị thuốc Phiếu Trạng thái
        /// </summary>
        /// <param name="orgId"></param>
        /// <param name="sqdArr"></param>
        /// <param name="UserCode"></param>
        /// <returns></returns>
        public List<DeptApplyNoResp> SelectApplyNoStatus(string orgId, string sqdArr, string UserCode)
        {

            string sql = @"
select sqzt,djh sqd from " + DbNames.Name("CisDb", "Newtouch_CIS") + @".[dbo].zy_bqksby
where  organizeid=@orgId and zt=1 and djh in ( select col from f_split(@sqdArr,',') )
";
            var param = new DbParameter[]
            {
                new SqlParameter("@sqdArr", sqdArr),
                new SqlParameter("@orgId", orgId),
                new SqlParameter("@UserCode",UserCode)
            };
            var sqdh = this.FindList<DeptApplyNoResp>(sql, param.ToArray());
            return sqdh;
        }

        /// <summary>
        /// Cập nhật Phiếu Trạng thái
        /// </summary>
        /// <param name="orgId"></param>
        /// <param name="sqdArr"></param>
        /// <returns></returns>
        public int UpdateApplyNoStatus(string orgId, string sqdArr,string UserCode)
        {
            // dot-487: list một phần số phiếu không tồn tại/khác tổ chức/zt<>1
            // trước đây bị nuốt — phần còn lại vẫn update và caller báo SUCCESS
            // (partial). Kiểm tra đủ mọi số phiếu TRƯỚC khi ghi; thiếu là fail
            // rõ, không ghi một phần. Số phiếu hợp lệ (sqzt=1 như contract ở
            // HospitalizedBusinessController) giữ nguyên hành vi cũ.
            var sqds = (sqdArr ?? "")
                .Split(new[] { ',' }, StringSplitOptions.RemoveEmptyEntries)
                .Select(p => p.Trim())
                .Where(p => p.Length > 0)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();
            if (sqds.Count == 0)
            {
                throw new FailedException("Vui lòng truyền số phiếu đề nghị cần trả lại");
            }
            var normalized = string.Join(",", sqds);
            var found = SelectApplyNoStatus(orgId, normalized, UserCode)
                ?? new List<DeptApplyNoResp>();
            var foundNos = new HashSet<string>(
                found.Select(p => (p.sqd ?? "").Trim()),
                StringComparer.OrdinalIgnoreCase);
            var missing = sqds.Where(p => !foundNos.Contains(p)).ToList();
            if (missing.Count > 0)
            {
                throw new FailedException(string.Format(
                    "Không tìm thấy số phiếu đề nghị hợp lệ: {0}, chưa cập nhật phiếu nào, vui lòng tải lại dữ liệu và thử lại",
                    string.Join(",", missing)));
            }
            if (found.Any(p => p.sqzt != "1"))
            {
                throw new FailedException("Cập nhật trạng thái phiếu đề nghị thất bại, chỉ được trả lại phiếu đang ở trạng thái 'Đã đề nghị'!");
            }

            string sql = @"
update " + DbNames.Name("CisDb", "Newtouch_CIS") + @".[dbo].zy_bqksby set shzt=5 ,lastmodifiercode=@UserCode,lastmodifytime=GETDATE()
where  organizeid=@orgId and zt=1 and djh in ( select col from f_split(@sqdArr,',') )
";
            var param = new DbParameter[]
            {
                new SqlParameter("@sqdArr", normalized),
                new SqlParameter("@orgId", orgId),
                new SqlParameter("@UserCode",UserCode)
            };
            var i= this.ExecuteSqlCommand(sql, param.ToArray());
            if (i < sqds.Count)
            {
                // Race: phiếu bị đổi trạng thái/xóa giữa kiểm tra và ghi.
                throw new FailedException(string.Format(
                    "Chỉ cập nhật được {0}/{1} phiếu đề nghị, vui lòng tải lại dữ liệu và kiểm tra lại trạng thái các phiếu",
                    i, sqds.Count));
            }
            return i;
        }
        public string SelectKcthApplyNoStatus(string orgId, string sqdArr, string UserCode)
        {

            string sql = @"
select thzt sqd from " + DbNames.Name("CisDb", "Newtouch_CIS") + @".[dbo].[zy_ksbyth]
where  organizeid=@orgId and zt=1 and djh =@djh
";
            var param = new DbParameter[]
            {
                new SqlParameter("@djh", sqdArr),
                new SqlParameter("@orgId", orgId),
                new SqlParameter("@UserCode",UserCode)
            };
            var sqdh = this.FindList<string>(sql, param.ToArray()).FirstOrDefault();
            return sqdh;
        }

        /// <summary>
        /// Cập nhật trả Khoa Tồn kho Phiếu Trạng thái
        /// </summary>
        /// <param name="orgId"></param>
        /// <param name="sqdArr"></param>
        /// <returns></returns>
        public int UpdateReturnApplyNoStatus(string orgId, string sqdArr, string UserCode)
        {
            // dot-487: đường này là MỘT số phiếu (djh=@sqdArr). Rỗng hoặc gửi
            // cả list "a,b" trước đây chỉ fail vòng qua cnt=0 ở caller; fail
            // rõ ngay tại domain, đồng thời kiểm tra tồn tại + thzt=1 (contract
            // ở HospitalizedBusinessController) TRƯỚC khi ghi để caller trực
            // tiếp không bypass được. Phiếu hợp lệ giữ nguyên hành vi cũ.
            var sqds = (sqdArr ?? "")
                .Split(new[] { ',' }, StringSplitOptions.RemoveEmptyEntries)
                .Select(p => p.Trim())
                .Where(p => p.Length > 0)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();
            if (sqds.Count == 0)
            {
                throw new FailedException("Vui lòng truyền số phiếu đề nghị trả thuốc tồn kho khoa cần trả lại");
            }
            if (sqds.Count > 1)
            {
                throw new FailedException("Chỉ trả lại một phiếu đề nghị trả thuốc tồn kho khoa mỗi lần, vui lòng gửi từng số phiếu");
            }
            var sqd = sqds[0];
            var thzt = SelectKcthApplyNoStatus(orgId, sqd, UserCode);
            if (thzt == null)
            {
                throw new FailedException(string.Format(
                    "Không tìm thấy số phiếu đề nghị trả thuốc tồn kho khoa: {0}, phiếu đề nghị không hợp lệ", sqd));
            }
            if (thzt != "1")
            {
                throw new FailedException("Cập nhật trạng thái phiếu đề nghị thất bại, chỉ được trả lại phiếu đang ở trạng thái 'Đã đề nghị'!");
            }

            string sql = @"
update " + DbNames.Name("CisDb", "Newtouch_CIS") + @".[dbo].[zy_ksbyth] set shzt=5 ,lastmodifiercode=@UserCode,lastmodifytime=GETDATE()
where  organizeid=@orgId and zt=1 and djh=@sqdArr
";
            var param = new DbParameter[]
            {
                new SqlParameter("@sqdArr", sqd),
                new SqlParameter("@orgId", orgId),
                new SqlParameter("@UserCode",UserCode)
            };
            var i = this.ExecuteSqlCommand(sql, param.ToArray());
            if (i <= 0)
            {
                throw new FailedException("Cập nhật trạng thái phiếu đề nghị thất bại, phiếu đề nghị không hợp lệ");
            }
            return i;
        }

        #endregion
    }
}
