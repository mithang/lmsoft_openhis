using Newtouch.EMR.Domain.Entity;
using Newtouch.EMR.Domain.IRepository;
using Newtouch.Infrastructure;
using System.Collections.Generic;
using NewtouchHIS.Lib.Base.Model;
using System.Text;
using NewtouchHIS.Lib.Base.Exceptions;
using System;
using System.Linq;
using SqlSugar;

namespace Newtouch.EMR.Repository
{
    /// <summary>
    /// Người tạo:chl
    /// Ngày:2018-09-11 10:46
    /// Mô tả:Bảng quan hệ văn bản bệnh án của bệnh nhân
    /// </summary>
    public class ZymeddocsrelationRepo : RepositoryBase<ZymeddocsrelationEntity>, IZymeddocsrelationRepo
    {
        /// <summary>
        /// Hàm khởi tạo mặc định
        /// </summary>
        /// <param name="databaseFactory">EFFactory ngữ cảnh EF</param>


        public List<ZymeddocsrelationEntity> GetTreeList(string orgId, string zyh)
        {
            return this.IQueryable().Where(p => p.OrganizeId == orgId && p.zt == "1"&&p.zyh==zyh).OrderBy(p => p.CreateTime).ToList();
        }
        /// <summary>
        /// Lưu biểu mẫu(Thêm mới,Sửa)
        /// </summary>
        /// <param name="entity">Đối tượng thực thể</param>
        /// <param name="keyValue">Giá trị khóa chính</param>
        public void SubmitForm(ZymeddocsrelationEntity entity, string keyValue)
        {
            if (!string.IsNullOrEmpty(keyValue))
            {
                var dbEntity = this.FindEntity(keyValue);
                // dot-488: keyValue khong ton tai truoc day NRE o dong duoi
                // (mau G17 cac repo benh an bl_rybl/bl_patrecords/...).
                if (dbEntity == null) throw new FailedException("Không tìm thấy bệnh án.");
                //properties
                dbEntity.LastModifierCode = entity.LastModifierCode;
                dbEntity.LastModifyTime = DateTime.Now;
                // dot-515: race row bien mat giua Find va Update (rows=0)
                // truoc day van Success im lang ma khong ghi gi.
                if (this.Update(dbEntity) <= 0) throw new FailedException("Không tìm thấy bệnh án.");
            }
            else
            {
                entity.Id = Guid.NewGuid().ToString();
                entity.CreateTime = DateTime.Now;
                entity.zt = "1";
                this.Insert(entity);
            }
        }

        /// <summary>
        /// Xóa dữ liệu
        /// </summary>
        /// <param name="keyValue">Giá trị khóa chính</param>
        public void DeleteForm(string keyValue)
        {
            // dot-488: xoa 0 dong (khoa ao/rong) truoc day van Success im
            // lang; mau DeleteForm Blys/Blctgl/bl_bllx throw ro rang.
            if (this.Delete(p => p.Id == keyValue) == 0)
            {
                throw new FailedException("Không tìm thấy bệnh án.");
            }
        }

        /// <summary>
        /// Cập nhật quan hệ bệnh án của bệnh nhân
        /// </summary>
        /// <param name="entity"></param>
        /// <param name="zyh"></param>
        /// <param name="BlId"></param>
        /// <param name="BllxId"></param>
        /// <param name="OrgId"></param>
        public void SubmitEntity(ZymeddocsrelationEntity entity)
        {
            if (entity == null)
            {
                throw new FailedException("Thông tin bệnh án bất thường");
            }
            //Tìm bệnh án duy nhất
            var ety = FindEntity(p => p.blId == entity.blId && p.OrganizeId == entity.OrganizeId);

            if (ety != null)
            {
                //Kiểm tra thông tin bệnh án
                if (ety.zyh == entity.zyh && ety.mbId == entity.mbId)
                {
                    ety.blzt = entity.blzt;
                    ety.blrq = entity.blrq;
                    ety.blmc = entity.blmc;
                    ety.blbt = entity.blbt;
                    ety.Memo = entity.Memo;
                    ety.ysgh = entity.ysgh;
                    ety.ysxm = entity.ysxm;
                    ety.zt = entity.zt;

                    // G18: trước đây lấy lại một bản SAO MỚI (FindEntity)
                    // rồi Update bản sao đó — mọi thay đổi trên ety (kể cả
                    // zt="0" từ UpdtPatMedRecord) đều bị mất, xóa bệnh án
                    // chỉ flip được bảng bệnh án gốc mà relation vẫn zt=1
                    // (đã chứng minh live ở base). Update chính ety đã sửa.
                    // dot-515: kiem rows — race row bien mat (rows=0)
                    // truoc day van Success im lang ma khong ghi gi.
                    if (this.Update(ety) <= 0) throw new FailedException("Không tìm thấy bệnh án.");
                }
                else
                {
                    throw new FailedException("Thông tin bệnh án bất thường");
                }
            }
            else
            {
                entity.Id = Guid.NewGuid().ToString();
                entity.CreateTime = DateTime.Now;
                entity.zt = "1";
                this.Insert(entity);
            }
        }

    }
}
