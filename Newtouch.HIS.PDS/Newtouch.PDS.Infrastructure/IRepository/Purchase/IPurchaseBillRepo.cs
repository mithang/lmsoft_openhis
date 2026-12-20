using Newtouch.Core.Common;
using NewtouchHIS.Lib.Base.Model;
using Newtouch.HIS.Domain.DTO.PharmacyDrugStorage;
using Newtouch.HIS.Domain.VO;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Newtouch.HIS.Domain.IRepository.Purchase
{
    public interface IPurchaseBillRepo
    {
        int InsertItem(PurchaseMainYY019 entity, string orgId);
        // dot-1379: trả VO (entity fields + yqmc tên công ty dược join xt_ypgys)
        IList<PurchaseBillVO> GetBillStoreGridJson(Pagination pagination, DateTime kssj, DateTime jssj, string fph, string OrganizeId, string fpzt);
       
    }
}
