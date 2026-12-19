using System.Collections.Generic;
using SqlSugar;
using NewtouchHIS.Lib.Base.Model;
using Newtouch.Herp.Domain.Entity.VEntity;
using Newtouch.Herp.Domain.IDomainServices;

namespace Newtouch.Herp.DomainServices.Licence
{
    /// <summary>
    /// Bảo trì chứng chỉ (ported from Framework EF6 raw SQL to SqlSugar; SQL unchanged)
    /// </summary>
    public class LicLicenceDmnService : DmnServiceBase, ILicLicenceDmnService
    {
        public LicLicenceDmnService()
        {
        }

        /// <summary>
        /// Lấy loại chứng chỉ
        /// </summary>
        /// <param name="pagination"></param>
        /// <param name="keyWord"></param>
        /// <returns></returns>
        public IList<VLicLicenceTypeEntity> GetLicenceTypeList(Pagination pagination, string keyWord = "")
        {
            // dot-1636: bổ sung lit.belongedId (colModel LicenceType
            // gốc khai hidden belongedId nhưng SQL cũ không select,
            // form Sửa Next prefill trống chủ thể) và tìm theo
            // typeName (ô tìm gốc placeholder 'Tên' nhưng WHERE cũ
            // chỉ khớp Id nên gõ tên không bao giờ ra dòng; giữ
            // khớp Id nguyên văn).
            const string sql = @"
SELECT lit.Id, lit.typeName, lib.belonged, lit.belongedId, lit.zt, lit.CreateTime, lit.CreatorCode, lit.LastModifierCode, lit.LastModifyTime
FROM dbo.lic_licenceType(NOLOCK) lit
INNER JOIN dbo.lic_licenceBelonged(NOLOCK) lib ON lib.Id=lit.belongedId AND lib.zt='1'
WHERE ''=@keyWord OR lit.Id=@keyWord OR lit.typeName LIKE '%'+@keyWord+'%'
";
            var param = new SugarParameter[]
            {
                new SugarParameter("@keyWord", keyWord ?? "")
            };
            return QueryWithPage<VLicLicenceTypeEntity>(sql, pagination, param);
        }

        /// <summary>
        /// Lấy danh sách chứng chỉ
        /// </summary>
        /// <param name="pagination"></param>
        /// <param name="keyWord"></param>
        /// <param name="belongedId"></param>
        /// <param name="licenceTypeId"></param>
        /// <param name="organizeId"></param>
        /// <returns></returns>
        public IList<VLicLicencesEntity> GetLicenceList(Pagination pagination, string keyWord, string belongedId, string licenceTypeId, string organizeId)
        {
            const string sql = @"
SELECT lic.Id, lit.typeName, lic.objectName, lic.licenceNo, lib.belonged, lic.qxrq, lic.sxrq, lic.fileUrl, lic.zt, lic.CreateTime, lic.CreatorCode, lic.LastModifierCode, lic.LastModifyTime
FROM dbo.lic_licence(NOLOCK) lic
LEFT JOIN dbo.lic_licenceType(NOLOCK) lit ON lit.Id=lic.licenceTypeId AND lit.zt='1'
LEFT JOIN dbo.lic_licenceBelonged(NOLOCK) lib ON lib.Id=lic.belongedId AND lib.zt='1'
WHERE (lic.licenceNo LIKE '%'+@keyWord+'%' ESCAPE '\' OR lic.objectName LIKE '%'+@keyWord+'%' ESCAPE '\')
AND (lic.belongedId =@belongedId or ''=@belongedId)
AND (lic.licenceTypeId =@licenceTypeId or ''=@licenceTypeId)
AND lic.OrganizeId=@OrganizeId
";
            // Escape LIKE pattern metacharacters so the keyword is matched
            // literally: without this, '%' matched every row and '_' matched
            // any single character. Normal keywords (no '\', '%', '_') produce
            // the identical pattern as before.
            var safeKeyWord = (keyWord ?? "").Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
            var param = new SugarParameter[]
            {
                new SugarParameter("@keyWord", safeKeyWord),
                new SugarParameter("@belongedId", belongedId ?? ""),
                new SugarParameter("@licenceTypeId", licenceTypeId ?? ""),
                new SugarParameter("@OrganizeId", organizeId ?? "")
            };
            return QueryWithPage<VLicLicencesEntity>(sql, pagination, param);
        }
    }
}
