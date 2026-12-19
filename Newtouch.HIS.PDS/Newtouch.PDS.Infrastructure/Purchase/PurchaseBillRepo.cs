using Newtouch.Infrastructure;
using FrameworkBase.MultiOrg.Infrastructure;
using NewtouchHIS.Lib.Base.Model;
using FrameworkBase.MultiOrg.Repository;
using Newtouch.Core.Common;
using Newtouch.HIS.Domain.DTO.PharmacyDrugStorage;
using Newtouch.HIS.Domain.Entity.Purchase;
using Newtouch.HIS.Domain.IRepository.Purchase;
using Newtouch.HIS.Domain.VO;
using System;
using System.Collections.Generic;
using SqlSugar;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Newtouch.HIS.Repository.Purchase
{
    public class PurchaseBillRepo : RepositoryBase<PurchaseBillEntity>, IPurchaseBillRepo
    {
        public PurchaseBillRepo(IDefaultDatabaseFactory databaseFactory)
            : base(databaseFactory)
        {
        }

        public int InsertItem(PurchaseMainYY019 entity, string orgId)
        {
            PurchaseBillEntity dbEntity = new PurchaseBillEntity();
            dbEntity.Id = Guid.NewGuid().ToString();
            dbEntity.OrganizeId = orgId;
            dbEntity.fph = entity.FPH;
            dbEntity.yqbm = entity.YQBM;
            dbEntity.fphszje = entity.FPHSZJE;
            dbEntity.fpzt = "0"; //0.Chưa nhập kho 1.Đã nhập kho
            dbEntity.Create(true);
            return this.Insert(dbEntity);
        }

        //Lấy danh sách nhập kho hóa đơn phân trang
        //dot-1379: left join xt_ypgys lấy tên công ty dược (gysmc as yqmc)
        //theo cùng khóa PurchaseDmnService dùng cho cgmx/fpmx
        //(yqbm=gys.gysCode and OrganizeId and zt). Left join: hóa đơn không
        //khớp NCC vẫn hiện, yqmc null. Filter/param giữ nguyên.
        public IList<PurchaseBillVO> GetBillStoreGridJson(Pagination pagination, DateTime kssj, DateTime jssj, string fph, string OrganizeId, string fpzt)
        {
            var sql = @"select fp.*, gys.gysmc yqmc from xt_yp_fp fp
left join [NewtouchHIS_Base].[dbo].[xt_ypgys] gys on fp.yqbm=gys.gysCode and fp.OrganizeId=gys.OrganizeId and fp.zt=gys.zt
where fp.zt=1 and fp.organizeId=@OrganizeId 
and fp.createtime BETWEEN @kssj  AND  @jssj+' 23:59:59' ";

            if (fpzt != "9") //0 Chưa nhập kho 1Đã nhập kho 9Tất cả
            {
                sql += " and fp.fpzt=@fpzt";
            }
            if (!string.IsNullOrEmpty(fph)) //0 Chưa nhập kho 1Đã nhập kho 9Tất cả
            {
                sql += " and fp.fph like @fph";
            }
            var parms = new List<SugarParameter>
            {
                new SugarParameter("@OrganizeId", OrganizeId),
                new SugarParameter("@kssj", kssj),
                new SugarParameter("@jssj", jssj),
                new SugarParameter("@fpzt", fpzt),
                // dot-1580: bỏ dấu nháy literal trong giá trị param — cũ "'%"+fph+"%'" khiến LIKE @fph đòi fph bắt đầu/kết thúc bằng ' nên tìm số hóa đơn không bao giờ khớp; các LIKE param khác trong PDS đều "%"+x+"%".
                new SugarParameter("@fph", "%"+fph+"%"),
            };

            return QueryWithPage<PurchaseBillVO>(sql, pagination, parms.ToArray());
        }

    }
}
