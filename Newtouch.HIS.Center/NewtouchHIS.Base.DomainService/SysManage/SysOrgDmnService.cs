using Mapster;
using Microsoft.Data.SqlClient;
using NewtouchHIS.Lib.Base.EnumExtend;
using System.Data.Common;
using NewtouchHIS.Base.Domain.Entity;
using NewtouchHIS.Base.Domain.Organize;
using NewtouchHIS.Base.Domain.ValueObjects;
using SqlSugar;

namespace NewtouchHIS.Base.DomainService.SysManage
{
    public class SysOrgDmnService : BaseDmnService<SysOrganizeEntity>, ISysOrgDmnService
    {
        public async Task<List<SysOrgVo>> GetOrganizeList(string? topOrgId = null, bool showTopOrg = false)
        {
            string where = string.Empty;
            if (string.IsNullOrWhiteSpace(topOrgId))
            {
                topOrgId = sysConfig.Top_OrganizeId;
            }
            // dot-166: semantics cây tổ chức (như GetValidListByParentOrg của HOSP):
            // gốc là Id == topOrgId, con qua ParentId; cột TopOrganizeId của bệnh
            // viện demo trỏ lên nhóm cấp trên nên lọc chỉ theo TopOrganizeId sẽ
            // rỗng khi session TopOrganizeId là Id bệnh viện. Giữ cả nhánh
            // TopOrganizeId == topOrgId cho cấu hình gốc (topOrgId = nhóm).
            var entities = !showTopOrg
                ? await GetByWhereWithAttr<SysOrganizeEntity>(p => p.zt == "1" && p.Id != topOrgId && (p.TopOrganizeId == topOrgId || p.ParentId == topOrgId))
                : await GetByWhereWithAttr<SysOrganizeEntity>(p => p.zt == "1" && (p.Id == topOrgId || p.TopOrganizeId == topOrgId || p.ParentId == topOrgId));
            var result = entities.Adapt<List<SysOrgVo>>();
            // dot-166: Adapt không map Id -> OrganizeId (khác tên), gán tay như GetOrganizeTree.
            for (int i = 0; i < result.Count && i < entities.Count; i++)
            {
                result[i].OrganizeId = entities[i].Id;
            }
            return result;
        }
        /// <summary>
        /// Tổ chức(Dạng cây)
        /// </summary>
        /// <param name="parentOrgId"></param>
        /// <returns></returns>
        public async Task<List<SysOrgVo>?> GetOrganizeTree(string parentOrgId)
        {
            var orgAll = await GetByWhere(p => p.zt == "1");
            List<SysOrgVo> orgList = new List<SysOrgVo>();
            var orgThis = orgAll.FirstOrDefault(p => !string.IsNullOrWhiteSpace(parentOrgId) && p.Id == parentOrgId);
            if (orgThis == null)
            {
                return default;
            }
            SysOrgVo parent = orgThis.Adapt<SysOrgVo>();
            parent.OrganizeId = orgThis.Id;
            orgList.Add(parent);
            List<SysOrgVo>  orgChild = OrganizeTreeItem(parentOrgId, orgAll.Select(p => new SysOrgVo
            {
                OrganizeId = p.Id,
                TopOrganizeId = p.TopOrganizeId,
                ParentId = p.ParentId,
                Code = p.Code,
                Name = p.Name,
                gjjgdm = p.gjjgdm
            }).ToList());
            if(orgChild.Count > 0)
            {
                orgList.AddRange(orgChild);
            }
            return orgList;
        }

        /// <summary>
        /// Cơ sở y tế người dùng được chọn/chuyển tới (mục 44/45
        /// web-mrqc): distinct cơ sở của các nhân viên liên kết
        /// với tài khoản, zt='1' ở cả ba bảng — đúng SQL gốc
        /// GetMedicalOrganizeListByUserId (Home/UserOrgChoose),
        /// chỉ đổi view V_S_Sys_UserStaff/V_S_Sys_Staff như
        /// GetStaffListByUserId hiện hành và chiếu SysOrgVo.
        /// Tài khoản admin không liên kết nhân viên trả rỗng
        /// (gốc SwithOrg của admin cũng thất bại vì không có
        /// staff ở cơ sở đích).
        /// </summary>
        public async Task<List<SysOrgVo>> GetMedicalOrganizeListByUserId(string userId)
        {
            string sql = @"select distinct c.Id as OrganizeId, c.TopOrganizeId, c.Code, c.Name, c.ParentId, c.gjjgdm, c.zt
from V_S_Sys_UserStaff(nolock) a
left join V_S_Sys_Staff(nolock) b on a.StaffId = b.Id
left join Sys_Organize(nolock) c on b.OrganizeId = c.Id
where a.zt = '1' and b.zt = '1' and c.zt = '1' and c.Id is not null and a.UserId = @userId
order by c.Name";
            return await GetListBySqlQuery<SysOrgVo>(DBEnum.BaseDb.ToString(), sql, new List<DbParameter>()
            {
                new SqlParameter("@userId", userId ?? "")
            });
        }

        private List<SysOrgVo> OrganizeTreeItem(string parentOrgId, List<SysOrgVo> orgList)
        {
            List<SysOrgVo> result = new List<SysOrgVo>();
            var childs = orgList.Where(p => p.ParentId == parentOrgId).ToList();
            result.AddRange(childs);
            childs.ForEach(a =>
            {
                var thisChilds = orgList.Where(p => p.ParentId == a.OrganizeId).ToList();
                if (thisChilds.Any())
                {
                    var childnodes = OrganizeTreeItem(a.OrganizeId, orgList);
                    if (childnodes != null && childnodes.Count > 0)
                    {
                        result.AddRange(childnodes);
                    }
                }
            });
            return result;
        }
    }
}
