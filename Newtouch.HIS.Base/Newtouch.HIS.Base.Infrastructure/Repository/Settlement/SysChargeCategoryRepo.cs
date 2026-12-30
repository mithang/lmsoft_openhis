using NewtouchHIS.Lib.Base.Exceptions;
using Newtouch.Tools;
using Newtouch.HIS.Repository;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.Infrastructure;
using System;
using System.Collections.Generic;
using System.Data.SqlClient;
using System.Linq;

namespace Newtouch.HIS.Repository
{
    /// <summary>
    /// 
    /// </summary>
    public class SysChargeCategoryRepo : RepositoryBase<SysChargeCategoryEntity>, ISysChargeCategoryRepo
    {
        public SysChargeCategoryRepo()
            
        {
        }

        /// <summary>
        /// 
        /// </summary>
        /// <param name="keyValue"></param>
        /// <returns></returns>
        public SysChargeCategoryEntity GetForm(int keyValue,string orgId = null)
        {
            return this.FindEntity(keyValue);
        }

        /// <summary>
        /// 
        /// </summary>
        /// <param name="keyValue"></param>
        /// <returns></returns>
        public IList<SysChargeCategoryEntity> GetValidList(string orgId)
        {
            return this.IQueryable().Where(a => a.OrganizeId == orgId && a.zt == "1").OrderBy(a => a.px).ToList();
        }

        /// <summary>
        /// 
        /// </summary>
        /// <param name="keyValue"></param>
        /// <returns></returns>
        public IList<SysChargeCategoryEntity> GetList(string orgId,string zt)
        {    
            var query = this.IQueryable().Where(a => a.OrganizeId == orgId);

            if (!string.IsNullOrEmpty(zt)) // 
            {
                query = query.Where(a => a.zt == zt); // Thêm zt điều kiện của
            }

            return query.OrderByDescending(a => a.CreateTime).ToList();

        }

        /// <summary>
        /// 
        /// </summary>
        /// <param name="entity"></param>
        /// <param name="keyValue"></param>
        public void SubmitForm(SysChargeCategoryEntity entity, int? keyValue)
        {
            // Vòng 27 S1: chốt tự-cha, chu trình gián tiếp, cha
            // không tồn tại hoặc khác tổ chức ở tầng repository;
            // controller trước đây chỉ chặn tự-cha trực tiếp.
            // ParentId 0/null là gốc, giữ nguyên giá trị gốc khi qua.
            TreeParentGuard.ValidateAndNormalize(
                keyValue.HasValue && keyValue.Value > 0
                    ? keyValue.Value.ToString() : null,
                entity.ParentId.HasValue
                    ? entity.ParentId.Value.ToString() : null,
                id =>
                {
                    if (!int.TryParse(id, out var dlId)) return null;
                    var node = this.IQueryable()
                        .Where(p => p.dlId == dlId).FirstOrDefault();
                    return node == null
                        ? null
                        : new TreeParentNode(
                            node.ParentId.HasValue
                                ? node.ParentId.Value.ToString() : null,
                            string.Equals(node.OrganizeId, entity.OrganizeId,
                                StringComparison.OrdinalIgnoreCase));
                },
                "nhóm thu phí");
            if (keyValue.HasValue && keyValue.Value > 0)
            {
                //Code Kiểm tra trùng lặp
                if (this.IQueryable().Any(p => p.dlCode == entity.dlCode && p.dlId != keyValue.Value && p.OrganizeId == entity.OrganizeId))
                {
                    throw new FailedException("Mã không được trùng lặp");
                }

                SysChargeCategoryEntity oldEntity = null;   //Trước khi thay đổi Entity
                oldEntity = this.FindEntity(keyValue.Value);
                this.DetacheEntity(oldEntity);

                entity.Modify();
                entity.dlId = keyValue.Value;
                // F2-FIX D1: form khong post CreatorCode/CreateTime nen entity mang
                // null/default; this.Update(entity) 1 tham so bind vao overload generic
                // RepositoryBase.Update<T> (khong ignore) thay vi overload virtual co
                // ignore CreatorCode/CreateTime (RepositoryBase.cs:123 vs :331) -> UPDATE
                // gan NULL vao cot CreatorCode NOT NULL. Khoi phuc 2 cot tu dong dang
                // luu (oldEntity da nap san cho log thay doi) truoc khi update.
                if (oldEntity != null)
                {
                    entity.CreatorCode = oldEntity.CreatorCode;
                    entity.CreateTime = oldEntity.CreateTime;
                }
                this.Update(entity);

                if (oldEntity != null)
                {
                    AppLogger.WriteEntityChangeRecordLog(oldEntity, entity, "xt_sfdl", oldEntity.dlId.ToString());
                }
            }
            else
            {
                //Code Kiểm tra trùng lặp
                if (this.IQueryable().Any(p => p.dlCode == entity.dlCode && p.OrganizeId == entity.OrganizeId))
                {
                    throw new FailedException("Mã không được trùng lặp");
                }
                entity.Create();
                this.Insert(entity);
            }
        }

    }
}
