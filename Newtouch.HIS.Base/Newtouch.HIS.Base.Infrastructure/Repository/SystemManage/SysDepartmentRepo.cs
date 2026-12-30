using NewtouchHIS.Lib.Base.Exceptions;
using Newtouch.Tools;
using Newtouch.HIS.Repository;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.Infrastructure;
using System.Collections.Generic;
using System.Data.SqlClient;
using System.Linq;

namespace Newtouch.HIS.Repository
{
    /// <summary>
    /// 
    /// </summary>
    public class SysDepartmentRepo : RepositoryBase<SysDepartmentEntity>, ISysDepartmentRepository
    {
        public SysDepartmentRepo()
            
        {

        }

        /// <summary>
        /// Lấy danh sách khoa
        /// </summary>
        /// <returns></returns>
        public List<SysDepartmentEntity> GetListByTopOrg(string topOrganizeId)
        {
            return this.IQueryable().Where(p => p.TopOrganizeId == topOrganizeId).ToList();
        }

        /// <summary>
        /// Lấy danh sách khoa
        /// </summary>
        /// <returns></returns>
        public List<SysDepartmentEntity> GetListByOrg(string organizeId)
        {
            return this.IQueryable().Where(p => p.OrganizeId == organizeId).OrderByDescending(p => p.CreateTime).ToList();
        }

        /// <summary>
        /// Lấy tất cả khoa hiệu lực thuộc tổ chức hiện tại
        /// </summary>
        /// <returns></returns>
        public IList<SysDepartmentEntity> GetValidListByOrg(string organizeId)
        {
            return this.IQueryable().Where(p => p.OrganizeId == organizeId && p.zt == "1").ToList();
        }

        /// <summary>
        /// Lấy tổ chức của Khoa hiệu lực
        /// </summary>
        /// <returns></returns>
        public IList<SysDepartmentEntity> GetValidListByTopOrg(string topOrganizeId)
        {
            return this.IQueryable().Where(p => p.TopOrganizeId == topOrganizeId && p.zt == "1").ToList();
        }

        /// <summary>
        /// Theo Code Lấy tên
        /// </summary>
        /// <param name="code"></param>
        /// <param name="orgId"></param>
        /// <returns></returns>
        public string GetNameByCode(string code, string orgId)
        {
            if (string.IsNullOrWhiteSpace(code) || string.IsNullOrWhiteSpace(orgId))
            {
                return null;
            }
            var sql = "select Name from Sys_Department with(nolock) where Code = @code and OrganizeId = @orgId";
            return this.FirstOrDefault<string>(sql, new[] { new SqlParameter("@orgId", orgId)
                ,new SqlParameter("@code", code)});
        }

        /// <summary>
        /// 
        /// </summary>
        /// <param name="SysDepartmentEntity"></param>
        /// <param name="keyValue"></param>
        public void SubmitForm(SysDepartmentEntity SysDepartmentEntity, string keyValue)
        {
            // Vòng 27 S1: chốt tự-cha (kể cả khác hoa-thường/khoảng
            // trắng), chu trình gián tiếp, cha không tồn tại hoặc
            // khác tổ chức ở tầng repository; controller trước đây
            // chỉ chặn tự-cha trực tiếp đúng chuỗi.
            SysDepartmentEntity.ParentId = TreeParentGuard.ValidateAndNormalize(
                keyValue, SysDepartmentEntity.ParentId,
                id =>
                {
                    var node = this.IQueryable()
                        .Where(p => p.Id == id).FirstOrDefault();
                    return node == null
                        ? null
                        : new TreeParentNode(node.ParentId,
                            string.Equals(node.OrganizeId,
                                SysDepartmentEntity.OrganizeId,
                                System.StringComparison.OrdinalIgnoreCase));
                },
                "khoa/phòng");
            if (!string.IsNullOrEmpty(keyValue))
            {
                if (this.IQueryable().Any(p => p.OrganizeId == SysDepartmentEntity.OrganizeId && p.Code == SysDepartmentEntity.Code && p.Id != keyValue))
                {
                    throw new FailedException("Số hiệu không được trùng lặp");
                }

                /*Xét ngừng khoa*/
                var zt = SysDepartmentEntity.zt;
                if (zt == "0")
                {
                    var orgId = SysDepartmentEntity.OrganizeId;
                    var sql = "select count(1) from Sys_DepartmentWardRelation(nolock)ksbqxxb where DepartmentId = @DepartmentId and OrganizeId = @orgId and zt = '1'";
                    var kssyqk = this.FirstOrDefault<int>(sql, new[] { new SqlParameter("@orgId", orgId)
                    ,new SqlParameter("@DepartmentId", keyValue)});

                    if (kssyqk != 0)
                    {
                        throw new FailedException("Khoa này có khu bệnh đang sử dụng, không thể dừng!");
                    }
                }

                SysDepartmentEntity oldEntity = null;   //Trước khi thay đổi Entity
                oldEntity = this.FindEntity(keyValue);
                this.DetacheEntity(oldEntity);

                SysDepartmentEntity.Modify(keyValue);
                // F19-FIX D1: form khong post CreatorCode/CreateTime nen entity mang
                // null/default; this.Update(entity) 1 tham so bind vao overload generic
                // RepositoryBase.Update<T> (khong ignore) thay vi overload virtual co
                // ignore CreatorCode/CreateTime (RepositoryBase.cs:123 vs :331) -> UPDATE
                // gan NULL vao cot CreatorCode NOT NULL. Khoi phuc 2 cot tu dong dang
                // luu (oldEntity da nap san cho log thay doi) truoc khi update.
                if (oldEntity != null)
                {
                    SysDepartmentEntity.CreatorCode = oldEntity.CreatorCode;
                    SysDepartmentEntity.CreateTime = oldEntity.CreateTime;
                }
                // dot-553: nhanh update chi dinh ban ghi can sua; Update 0 row
                // (keyValue khong ton tai) -> fail ro thay vi success gia.
                if (this.Update(SysDepartmentEntity) == 0)
                {
                    throw new FailedException("Không tìm thấy khoa cần sửa.");
                }

                if (oldEntity != null)
                {
                    AppLogger.WriteEntityChangeRecordLog(oldEntity, SysDepartmentEntity, "Sys_Department", oldEntity.Id);
                }
            }
            else
            {
                if (this.IQueryable().Any(p => p.OrganizeId == SysDepartmentEntity.OrganizeId && p.Code == SysDepartmentEntity.Code))
                {
                    throw new FailedException("Số hiệu không được trùng lặp");
                }
                SysDepartmentEntity.Create(true);
                this.Insert(SysDepartmentEntity);
            }
        }
        /// <summary>
        /// Bỏ đi,Sửa trạng thái đã chuyển sang chương trình BHYT
        /// </summary>
        /// <param name="uploadYB"></param>
        /// <param name="id"></param>
        public void UpdateYbUpload(int uploadYB, string id)
        {
            var sql = "select Code from Sys_Department with(nolock) where Id = @Id";
            string code = this.FirstOrDefault<string>(sql, new[] { new SqlParameter("@Id", id) });
            if (string.IsNullOrEmpty(code))
            {
                throw new FailedException("Khoa không tồn tại");
            }
            var updateSql = "update Sys_Department set UploadYB = @uploadYB where Id = @Id";
            this.ExecuteSqlCommand(updateSql, new[] { new SqlParameter("@Id", id), new SqlParameter("@uploadYB", uploadYB) });
        }


        /// <summary>
        /// Lấy danh sách khoa hiệu lực theo điều kiện tra cứu
        /// </summary>
        /// <param name="code"></param>
        /// <param name="orgId"></param>
        /// <returns></returns>
        public IList<SysDepartmentEntity> GetDeptListByKeyValue(string orgId, string keyValue)
        {
            var sql = "select * from Sys_Department with(nolock) where zt=1 and OrganizeId = @orgId";
            if (!string.IsNullOrWhiteSpace(keyValue))
            {
                sql += " and (@keyValue='%%' or Name like @keyValue or Code like @keyValue)";
            }
            // FA-018: keyValue.Trim() runs even when the SQL condition is skipped; null must not NRE.
            return this.FindList<SysDepartmentEntity>(sql, new[] { new SqlParameter("@orgId", orgId)
                ,new SqlParameter("@keyValue", "%"+(keyValue ?? string.Empty).Trim()+"%")});
        }

    }
}


