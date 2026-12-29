using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Base.HOSP.Request;
using Newtouch.HIS.Domain.IRepository;

namespace Newtouch.HIS.Base.HOSP.API.Controllers
{
    /// <summary>dot-3355 (vòng 3 web-base-web, mục 13 ma trận review100):
    /// bọc ClientsDataController.GetClientsDataJson gốc Base Web
    /// (Newtouch.HIS.Base.Web/Controllers/ClientsDataController.cs) —
    /// trước đây BLOCKED-NO-API, caller UI Next.js = 0. Gốc trả
    /// { dataItems, topOrganize }: dataItems là từ điển dùng chung
    /// (SysItems.GetList gồm cả vô hiệu -> SysItemsDetail.GetCommonList
    /// OrganizeId="*" gồm cả vô hiệu, khóa Code -> {Code: Name}),
    /// topOrganize là tổ chức cấp cao nhất gồm cả vô hiệu
    /// (SysOrganize.GetTopOrgList, ParentId is null).
    ///
    /// Quyết định an toàn dữ liệu: gốc trả nguyên SysOrganizeEntity
    /// (kèm TelePhone/WeChat/Fax/Email/Address/ManagerCode/CreatorCode)
    /// cho bootstrap phía máy khách, nhưng caller Next.js chỉ cần nhận
    /// diện cơ sở cấp cao nhất nên API này chiếu tối thiểu
    /// Id/Code/Name/ShortName/zt — không lộ thông tin liên hệ/người
    /// phụ trách qua endpoint bootstrap. Chi tiết cơ sở vẫn đọc qua
    /// Organize_GetFormJson như cũ. dataItems giữ nguyên shape gốc.
    /// Trùng Code loại/mục từ điển vẫn ném lỗi tường minh như gốc
    /// (Dictionary.Add), không ghi đè lặng.</summary>
    public partial class BaseController
    {
        #region ClientsData (Dữ liệu khởi tạo phía máy khách)

        [HttpPost("ClientsData_GetClientsDataJson")]
        public ContentResult ClientsData_GetClientsDataJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var itemdata = Svc<ISysItemsDetailRepository>().GetCommonList();
                var dataItems = new Dictionary<string, object>();
                foreach (var item in Svc<ISysItemsRepository>().GetList())
                {
                    var dictionaryItemList = new Dictionary<string, string>();
                    foreach (var itemList in itemdata.Where(t => t.ItemId == item.Id))
                    {
                        dictionaryItemList.Add(itemList.Code, itemList.Name);
                    }
                    dataItems.Add(item.Code, dictionaryItemList);
                }
                var topOrganize = Svc<ISysOrganizeRepository>().GetTopOrgList()
                    .Select(org => new
                    {
                        org.Id,
                        org.Code,
                        org.Name,
                        org.ShortName,
                        org.zt,
                    })
                    .ToList();
                return new { dataItems, topOrganize };
            });
        }

        #endregion
    }
}
