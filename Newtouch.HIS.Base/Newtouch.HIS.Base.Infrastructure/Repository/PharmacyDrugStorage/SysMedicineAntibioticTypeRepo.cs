using NewtouchHIS.Lib.Base.Exceptions;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Repository;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.Infrastructure;
using System;
using System.Collections.Generic;
using System.Data.SqlClient;

namespace Newtouch.HIS.Repository
{
    /// <summary>
    /// 
    /// </summary>
    public class SysMedicineAntibioticTypeRepo : RepositoryBase<SysMedicineAntibioticTypeEntity>, ISysMedicineAntibioticTypeRepo
    {
        public SysMedicineAntibioticTypeRepo()
            
        {
        }

        /// <summary>
        /// Theo tổ chức,Cấp,Lấy danh sách thông tin kháng sinh
        /// </summary>
        /// <param name="OrganizeId"></param>
        /// <returns></returns>
        public IList<SysMedicineAntibioticTypeEntity> GetValidListByOrg(string OrganizeId, string Level, string parentId)
        {
            if (string.IsNullOrWhiteSpace(OrganizeId))
            {
                return null;
            }
            var sql = @"select Id ,OrganizeId ,typeName ,typelevel ,qxjb ,qxjbmc ,
                            parentId ,CreateTime ,CreatorCode ,LastModifyTime ,LastModifierCode ,zt 
                        from xt_kssType where zt='1' and OrganizeId=@OrganizeId
                        and typelevel=@Level ";
            if (string.IsNullOrWhiteSpace(parentId))
            {
                sql += " and parentId IS NULL ";
            }
            else
            {
                sql += " and parentId = @parentId ";
            }
            sql += " order by typeName asc";
            return this.FindList<SysMedicineAntibioticTypeEntity>(sql, new SqlParameter[] {
                    new SqlParameter("@OrganizeId", OrganizeId),
                new SqlParameter("@Level", Level),
                new SqlParameter("@parentId", string.IsNullOrWhiteSpace(parentId) ? string.Empty : parentId) });
        }


        public IList<SysMedicineAntibioticTypeEntity> GetListByParentId(string OrganizeId, string parentId)
        {
            if (string.IsNullOrWhiteSpace(OrganizeId))
            {
                return null;
            }
            var sql = @"select Id ,OrganizeId ,typeName ,typelevel ,qxjb ,qxjbmc ,
                            parentId ,CreateTime ,CreatorCode ,LastModifyTime ,LastModifierCode ,zt 
                        from xt_kssType where zt='1' and OrganizeId=@OrganizeId ";
            if (string.IsNullOrWhiteSpace(parentId))
            {
                sql += " and parentId IS NULL ";
            }
            else
            {
                sql += " and parentId = @parentId ";
            }
            sql += " order by typeName asc";
            return this.FindList<SysMedicineAntibioticTypeEntity>(sql, new SqlParameter[] {
                    new SqlParameter("@OrganizeId", OrganizeId),
                new SqlParameter("@parentId", string.IsNullOrWhiteSpace(parentId) ? string.Empty : parentId) });
        }

        /// <summary>
        /// Gửi thông tin loại kháng sinh
        /// </summary>
        /// <param name="entity"></param>
        public void SubmitForm(SysMedicineAntibioticTypeEntity entity)
        {

            if (!string.IsNullOrEmpty(entity.Id))
            {
                var dbEntity = this.FindEntity(p => p.Id == entity.Id && p.OrganizeId == entity.OrganizeId);
                if (dbEntity == null) throw new FailedException("Không tìm thấy loại kháng sinh cần sửa.");
                dbEntity.typeName = entity.typeName;
                dbEntity.typelevel = entity.typelevel;
                dbEntity.qxjb = entity.qxjb;
                dbEntity.qxjbmc = entity.qxjbmc;
                dbEntity.zt = entity.zt;
                dbEntity.Modify(entity.Id);
                if (this.Update(dbEntity) == 0) throw new FailedException("Không tìm thấy loại kháng sinh cần sửa.");
            }
            else
            {
                entity.Create(true);
                this.Insert(entity);
            }
        }

    }
}
