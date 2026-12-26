using Microsoft.Data.SqlClient;
using NewtouchHIS.Base.Domain.Entity;
using NewtouchHIS.Base.Domain.Organize;
using NewtouchHIS.Lib.Base.EnumExtend;
using SqlSugar;
using System.Data.Common;
using System.Text;

namespace NewtouchHIS.Base.DomainService
{
    public class SysDepartmentDmnService : BaseDmnService<SysDepartmentEntity>, ISysDepartmentDmnService
    {
        public async Task<string> GetNameByCode(string code, string orgId)
        {
            // dot-2802 (review145 A346/IsRoot): nhân viên chưa gán khoa
            // (DepartmentCode NULL, vd seed ZZFAKE_ROOT khóa/không role)
            // hoặc mã khoa không có trong cơ sở phải trả null, không NRE
            // result.Name làm sập BuildLoginStatusOpr -> BFF enrich quyền
            // fail-closed 502 AUTHORITY_UNAVAILABLE. Khớp twin
            // Infrastructure SysDepartmentRepo.GetNameByCode: null-guard
            // + scope đúng OrganizeId.
            if (string.IsNullOrWhiteSpace(code) || string.IsNullOrWhiteSpace(orgId))
            {
                return null;
            }
            var result = await GetFirstOrDefaultWithAttr<SysDepartmentEntity>(p => p.Code == code && p.OrganizeId == orgId);
            return result?.Name;
        }
        /// <summary>
        /// Lấy danh sách thực thể
        /// </summary>
        /// <param name="keyword">Từ khóa lọc</param>
        public async Task<List<SysDepartmentEntity>> GetList(string keyword = null)
        {
            return await FindAllWithAttr<SysDepartmentEntity>();
        }
        /// <summary>
        /// Lấy danh sách thực thể
        /// </summary>
        /// <param name="keyword">Từ khóa lọc</param>
        public async Task<List<SysDepartmentEntity>> GetListByOrg(string organizeId)
        {
            return await GetByWhere<SysDepartmentEntity>(p=>p.OrganizeId== organizeId,true,p=>p.CreateTime,OrderByType.Desc);
        }
    }
}
