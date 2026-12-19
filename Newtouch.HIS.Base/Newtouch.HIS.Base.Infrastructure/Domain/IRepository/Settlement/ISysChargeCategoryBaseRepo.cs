using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Repository;
using System.Collections.Generic;

namespace Newtouch.HIS.Domain.IRepository
{
    /// <summary>
    /// 
    /// </summary>
    public interface ISysChargeCategoryBaseRepo : IRepositoryBase<SysChargeCategoryBaseEntity>
    {
        /// <summary>
        /// Lấy hiệu lực
        /// </summary>
        /// <param name="keyValue"></param>
        /// <returns></returns>
        IList<SysChargeCategoryBaseEntity> GetValidList(string orgId);

        /// <summary>
        /// Lấy tất cả
        /// </summary>
        /// <param name="keyValue"></param>
        /// <returns></returns>
        IList<SysChargeCategoryBaseEntity> GetList(string orgId);

        /// <summary>
        /// Lấy tất cả theo trạng thái hiệu lực (zt rỗng = tất cả, như
        /// ISysChargeCategoryRepo.GetList phía tổ chức)
        /// </summary>
        IList<SysChargeCategoryBaseEntity> GetList(string orgId, string zt);

        /// <summary>
        /// Lấy dữ liệu thực thể
        /// </summary>
        /// <param name="keyValue"></param>
        /// <returns></returns>
        SysChargeCategoryBaseEntity GetForm(int keyValue);

        /// <summary>
        /// Gửi lưu
        /// </summary>
        /// <param name="entity"></param>
        /// <param name="keyValue"></param>
        void SubmitForm(SysChargeCategoryBaseEntity entity, int? keyValue);
    }
}
