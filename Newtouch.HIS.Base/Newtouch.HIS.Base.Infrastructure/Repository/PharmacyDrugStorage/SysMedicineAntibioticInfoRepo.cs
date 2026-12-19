using NewtouchHIS.Lib.Base.Exceptions;
using Newtouch.HIS.Domain.Entity;
using Newtouch.Tools;
using Newtouch.HIS.Repository;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.Infrastructure;

namespace Newtouch.HIS.Repository
{
    /// <summary>
    /// 
    /// </summary>
    public class SysMedicineAntibioticInfoRepo : RepositoryBase<SysMedicineAntibioticInfoEntity>, ISysMedicineAntibioticInfoRepo
    {
        public SysMedicineAntibioticInfoRepo()
            
        {
        }

        /// <summary>
        /// Gửi thông tin loại kháng sinh
        /// </summary>
        /// <param name="entity"></param>
        /// <returns>Id</returns>
        public string SubmitForm(SysMedicineAntibioticInfoEntity entity)
        {
            if (!string.IsNullOrEmpty(entity.Id))
            {
                var dbEntity = this.FindEntity(p => p.Id == entity.Id && p.OrganizeId == entity.OrganizeId);
                if (dbEntity == null) throw new FailedException("Không tìm thấy thông tin kháng sinh của thuốc cần sửa.");
                //AppLogger.WriteEntityChangeRecordLog(dbEntity, entity, "xt_ypKss", entity.Id.ToString());
                dbEntity.kssLevel1TypeId = entity.kssLevel1TypeId;
                dbEntity.kssLevel2TypeId = entity.kssLevel2TypeId;
                dbEntity.qxjb = entity.qxjb ?? "";
                dbEntity.jlfwBegin = entity.jlfwBegin;
                dbEntity.jlfwEnd = entity.jlfwEnd;
                dbEntity.pcfwBegin = entity.pcfwBegin;
                dbEntity.pcfwEnd = entity.pcfwEnd;
                dbEntity.DDDnum = entity.DDDnum;
                dbEntity.DDDdw = entity.DDDdw;
                dbEntity.xj = entity.xj;
                dbEntity.zt = entity.zt;
                dbEntity.kssjldw = entity.kssjldw;
                dbEntity.kp = entity.kp ?? "";
                dbEntity.LastModifierCode = entity.LastModifierCode;
                dbEntity.LastModifyTime = entity.LastModifyTime;
                if (this.Update(dbEntity) == 0) throw new FailedException("Không tìm thấy thông tin kháng sinh của thuốc cần sửa.");
            }
            else
            {
                entity.qxjb = entity.qxjb ?? "";
                entity.kp = entity.kp ?? "";
                entity.Create(true);
                this.Insert(entity);
            }
            return entity.Id;
        }

        /// <summary>
        /// Thông qua Id Lấy thông tin kháng sinh của thuốc
        /// </summary>
        /// <param name="Id"></param>
        /// <param name="OrganizeId"></param>
        /// <returns></returns>
        public SysMedicineAntibioticInfoEntity GetKssInfo(string Id, string OrganizeId)
        {
            return this.FindEntity(p => p.Id == Id && p.OrganizeId == OrganizeId);
        }
    }
}
