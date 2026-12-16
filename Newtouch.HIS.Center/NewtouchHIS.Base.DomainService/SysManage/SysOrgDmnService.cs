using Mapster;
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
