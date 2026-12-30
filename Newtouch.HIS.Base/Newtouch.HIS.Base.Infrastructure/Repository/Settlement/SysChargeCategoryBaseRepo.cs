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
    public class SysChargeCategoryBaseRepo : RepositoryBase<SysChargeCategoryBaseEntity>, ISysChargeCategoryBaseRepo
    {
        public SysChargeCategoryBaseRepo()
            
        {
        }

        /// <summary>
        /// 
        /// </summary>
        /// <param name="keyValue"></param>
        /// <returns></returns>
        public SysChargeCategoryBaseEntity GetForm(int keyValue)
        {
            return this.FindEntity(keyValue);
        }

        /// <summary>
        /// 
        /// </summary>
        /// <param name="keyValue"></param>
        /// <returns></returns>
        public IList<SysChargeCategoryBaseEntity> GetValidList(string orgId)
        {
            return this.IQueryable().Where(a => a.OrganizeId == orgId && a.zt == "1").OrderBy(a => a.px).ToList();
        }

        /// <summary>
        /// 
        /// </summary>
        /// <param name="keyValue"></param>
        /// <returns></returns>
        public IList<SysChargeCategoryBaseEntity> GetList(string orgId)
        {
            return this.IQueryable().Where(a => a.OrganizeId == orgId).OrderByDescending(a => a.CreateTime).ToList();
        }

        /// <summary>
        /// dot-1685: scope "*" cũng lọc zt như nhánh tổ chức
        /// (SysChargeCategoryRepo.GetList) — Index gốc luôn post zt
        /// (mặc định "1" Hiệu lực) bất kể organizeId, trước đây nhánh
        /// "*" bỏ qua nên hiện cả bản ghi vô hiệu. zt rỗng = tất cả.
        /// </summary>
        public IList<SysChargeCategoryBaseEntity> GetList(string orgId, string zt)
        {
            var query = this.IQueryable().Where(a => a.OrganizeId == orgId);

            if (!string.IsNullOrEmpty(zt))
            {
                query = query.Where(a => a.zt == zt);
            }

            return query.OrderByDescending(a => a.CreateTime).ToList();
        }

        /// <summary>
        /// 
        /// </summary>
        /// <param name="entity"></param>
        /// <param name="keyValue"></param>
        public void SubmitForm(SysChargeCategoryBaseEntity entity, int? keyValue)
        {
            // Vòng 27 S1: như SysChargeCategoryRepo, phạm vi là
            // OrganizeId của bản ghi (bảng dùng chung thường "*").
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

                SysChargeCategoryBaseEntity oldEntity = null;   //Trước khi thay đổi Entity
                oldEntity = this.FindEntity(keyValue.Value);
                this.DetacheEntity(oldEntity);

                entity.Modify();
                entity.dlId = keyValue.Value;
                // F2-FIX D1: nhu SysChargeCategoryRepo — form khong post
                // CreatorCode/CreateTime; this.Update(entity) 1 tham so bind vao overload
                // generic RepositoryBase.Update<T> (khong ignore) thay vi overload virtual
                // co ignore (RepositoryBase.cs:123 vs :331) -> UPDATE gan NULL vao cot
                // CreatorCode NOT NULL. Khoi phuc 2 cot tu dong dang luu truoc khi update.
                if (oldEntity != null)
                {
                    entity.CreatorCode = oldEntity.CreatorCode;
                    entity.CreateTime = oldEntity.CreateTime;
                }
                this.Update(entity);

                if (oldEntity != null)
                {
                    AppLogger.WriteEntityChangeRecordLog(oldEntity, entity, "xt_sfdl_base", oldEntity.dlId.ToString());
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
