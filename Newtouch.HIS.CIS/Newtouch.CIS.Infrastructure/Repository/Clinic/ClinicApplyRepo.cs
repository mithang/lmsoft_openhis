
using Newtouch.CIS.Repository;
using Newtouch.Domain.Entity;
using Newtouch.Domain.Entity.Clinic;
using Newtouch.Domain.IRepository;
using Newtouch.Domain.IRepository.Clinic;
using System;
using Newtouch.CIS.Compat;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Newtouch.Repository.Clinic
{
    public class ClinicApplyRepo : RepositoryBase<ClinicApplyInfoEntity>, IClinicApplyRepo
    {
        /// <summary>
        /// Mặc định Hàm khởi tạo số
        /// </summary>
        /// <param name="databaseFactory">EF trên dưới văn Nhà máy</param>
        public ClinicApplyRepo()
            : base()
        {

        }

        /// <summary>
        /// Cập nhật Trạng thái đăng ký
        /// </summary>
        /// <param name="Id"></param>
        /// <param name="sqzt"></param>
        public void Updatesqzt(string Id, int sqzt,string orgId)
        {
            // dot-487: trước đây không thấy entity (Id sai/khác tổ chức/zt<>1)
            // thì im lặng không làm gì và mọi caller vẫn báo thành công
            // (web-cis dot-463 phải đọc lại ở BFF để phát hiện). Fail rõ ngay
            // tại repo; entity hợp lệ giữ nguyên hành vi cũ. sqzt hợp lệ theo
            // Emunzlzt (1-6).
            if (string.IsNullOrWhiteSpace(Id))
            {
                throw new FailedException("Vui lòng truyền mã phiếu hội chẩn cần cập nhật trạng thái");
            }
            if (sqzt < 1 || sqzt > 6)
            {
                throw new FailedException("Trạng thái phiếu hội chẩn không hợp lệ");
            }
            var dbEntity = this.IQueryable().Where(p => p.Id == Id && p.zt == "1" && p.OrganizeId== orgId).FirstOrDefault();
            if (dbEntity == null)
            {
                throw new FailedException("Không tìm thấy phiếu hội chẩn hợp lệ, chưa cập nhật trạng thái nào, vui lòng tải lại dữ liệu và thử lại");
            }
            //properties
            dbEntity.sqzt = sqzt;
            dbEntity.Modify(Id);
            if (this.Update(dbEntity) <= 0)
            {
                throw new FailedException("Cập nhật trạng thái phiếu hội chẩn thất bại, vui lòng tải lại dữ liệu và thử lại");
            }
        }

        public ClinicApplyInfoEntity GetYczl(string Id, string orgId)
        {
            var result = this.IQueryable().Where(p => p.Id == Id && p.OrganizeId == orgId && p.zt == "1").FirstOrDefault();
            return result;
        }

    }
}
