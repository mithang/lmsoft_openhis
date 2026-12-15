using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Application.Interface;
using Newtouch.HIS.Base.HOSP.Request;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.IDomainServices.Rehabilitation;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.HIS.Domain.ValueObjects;

namespace Newtouch.HIS.Base.HOSP.API.Controllers
{
    /// <summary>dot-147: phục hồi chức năng (RehabChargeClassification/
    /// RehabChargeItem/RehabChargeItemComparison) + sản phẩm/vật tư
    /// (ProductType/ProductUnit/ProductCrkfs). Rehab ép OrganizeId của
    /// session (gốc nhận OrganizeId từ form); Product là danh mục dùng
    /// chung không có OrganizeId như gốc.</summary>
    public partial class BaseController
    {
        #region RehabChargeClassification (Phân loại phí phục hồi)

        [HttpPost("RehabChargeClassification_GetRehabChargeClassificationList")]
        public ContentResult RehabChargeClassification_GetRehabChargeClassificationList([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<IRehabChargeClassificationRepo>()
                .GetRehabChargeClassificationList(Org(r), Keyword(r)));
        }

        [HttpPost("RehabChargeClassification_GetFormJson")]
        public ContentResult RehabChargeClassification_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<IRehabChargeClassificationRepo>()
                .GetRehabChargeClassificationEntity(Key(r, "sfflId", "keyValue"), Org(r)));
        }

        [HttpPost("RehabChargeClassification_SubmitForm")]
        public ContentResult RehabChargeClassification_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<IRehabChargeClassificationRepo>();
                var sfflId = Key(r, "sfflId", "keyValue");
                var old = !string.IsNullOrWhiteSpace(sfflId)
                    ? repo.GetRehabChargeClassificationEntity(sfflId, Org(r)) : null;
                var entity = Ent<RehabChargeClassificationEntity>(r, old);
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(sfflId));
                ForceIdentity(entity, r, Org(r), !string.IsNullOrWhiteSpace(sfflId));
                repo.SubmitForm(entity, sfflId);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("RehabChargeClassification_DeleteForm")]
        public ContentResult RehabChargeClassification_DeleteForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var sfflId = Key(r, "sfflId", "keyValue");
                Require(sfflId, "Vui lòng chọn phân loại phí cần xóa");
                Svc<IRehabChargeClassificationRepo>().DeleteForm(sfflId, Org(r));
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region RehabChargeItem (Hạng mục phí phục hồi)

        [HttpPost("RehabChargeItem_GetsfflBindSelect")]
        public ContentResult RehabChargeItem_GetsfflBindSelect([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var data = Svc<IRehabChargeClassificationRepo>()
                    .GetRehabChargeClassificationList(Org(r), null);
                return data.Select(item => Node(item.Code, item.Name, item.Code, "0")).ToList();
            });
        }

        [HttpPost("RehabChargeItem_GetRehabChargeItemList")]
        public ContentResult RehabChargeItem_GetRehabChargeItemList([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<IRehabilitationDmnService>()
                .GetRehabChargeItemList(Keyword(r), Org(r)));
        }

        [HttpPost("RehabChargeItem_GetFormJson")]
        public ContentResult RehabChargeItem_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<IRehabilitationDmnService>()
                .GetRehabChargeItemEntity(Key(r, "sfxmId", "keyValue"), Org(r)));
        }

        [HttpPost("RehabChargeItem_SubmitForm")]
        public ContentResult RehabChargeItem_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var sfxmId = Key(r, "sfxmId", "keyValue");
                var old = !string.IsNullOrWhiteSpace(sfxmId)
                    ? Svc<IRehabilitationDmnService>().GetRehabChargeItemEntity(sfxmId, Org(r)) : null;
                var entity = Ent<RehabChargeItemEntity>(r, old);
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(sfxmId));
                ForceIdentity(entity, r, Org(r), !string.IsNullOrWhiteSpace(sfxmId));
                Svc<IRehabChargeItemRepo>().SubmitForm(entity, sfxmId);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("RehabChargeItem_DeleteForm")]
        public ContentResult RehabChargeItem_DeleteForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var sfxmId = Key(r, "sfxmId", "keyValue");
                Require(sfxmId, "Vui lòng chọn hạng mục phí cần xóa");
                Svc<IRehabChargeItemRepo>().DeleteForm(sfxmId, Org(r));
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region RehabChargeItemComparison (Đối chiếu hạng mục phục hồi)

        [HttpPost("RehabChargeItemComparison_GetRehabChargeItemComparisonList")]
        public ContentResult RehabChargeItemComparison_GetRehabChargeItemComparisonList([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<IRehabilitationDmnService>()
                .GetRehabChargeItemComparisonList(Keyword(r), Org(r)));
        }

        [HttpPost("RehabChargeItemComparison_GetFormJson")]
        public ContentResult RehabChargeItemComparison_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<IRehabilitationDmnService>()
                .GetRehabChargeItemComparisonEntity(Key(r, "sfxmdzId", "keyValue"), Org(r)));
        }

        [HttpPost("RehabChargeItemComparison_SubmitForm")]
        public ContentResult RehabChargeItemComparison_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var sfxmdzId = Key(r, "sfxmdzId", "keyValue");
                var old = !string.IsNullOrWhiteSpace(sfxmdzId)
                    ? Svc<IRehabilitationDmnService>().GetRehabChargeItemComparisonEntity(sfxmdzId, Org(r)) : null;
                var entity = Ent<RehabChargeItemComparisonEntity>(r, old);
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(sfxmdzId));
                ForceIdentity(entity, r, Org(r), !string.IsNullOrWhiteSpace(sfxmdzId));
                Svc<IRehabChargeItemComparisonRepo>().SubmitForm(entity, sfxmdzId);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("RehabChargeItemComparison_DeleteForm")]
        public ContentResult RehabChargeItemComparison_DeleteForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var sfxmdzId = Key(r, "sfxmdzId", "keyValue");
                Require(sfxmdzId, "Vui lòng chọn đối chiếu cần xóa");
                Svc<IRehabChargeItemComparisonRepo>().DeleteForm(sfxmdzId, Org(r));
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("RehabChargeItemComparison_GetRehabBindSelect")]
        public ContentResult RehabChargeItemComparison_GetRehabBindSelect([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<IRehabilitationDmnService>()
                .GetRehabChargeItemList(Keyword(r), Org(r)));
        }

        [HttpPost("RehabChargeItemComparison_GetHisBindSelect")]
        public ContentResult RehabChargeItemComparison_GetHisBindSelect([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<IRehabilitationDmnService>()
                .GetHisBindSelect(Keyword(r), Org(r)));
        }

        #endregion

        #region ProductType (Loại sản phẩm/vật tư)

        [HttpPost("ProductType_GetTypeGridJson")]
        public ContentResult ProductType_GetTypeGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var data = Svc<IWzTypeRepo>().IQueryable().ToList();
                var keyWord = Keyword(r);
                if (!string.IsNullOrWhiteSpace(keyWord))
                    data = TreeFilter(data, t => t.name != null && t.name.Contains(keyWord),
                        t => t.Id, t => t.parentId);
                return data.Select(item => TreeRow(item, item.Id, item.parentId,
                    data.Count(t => t.parentId == item.Id) != 0)).ToList();
            });
        }

        [HttpPost("ProductType_GetFormJson")]
        public ContentResult ProductType_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyWord = Key(r, "keyWord", "keyValue", "id");
                return Svc<IWzTypeRepo>().FindEntity(p => p.Id == keyWord);
            });
        }

        [HttpPost("ProductType_SubmitForm")]
        public ContentResult ProductType_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyWord = Key(r, "keyWord", "keyValue", "id");
                var old = !string.IsNullOrWhiteSpace(keyWord)
                    ? Svc<IWzTypeRepo>().FindEntity(p => p.Id == keyWord) : null;
                var entity = Ent<WzTypeEntity>(r, old);
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(keyWord));
                ForceIdentity(entity, r, null, !string.IsNullOrWhiteSpace(keyWord));
                if (Svc<IProductTypeApp>().SubmitForm(entity, keyWord) <= 0)
                    throw Fail("Thao tác thất bại");
                return Ok("Thao tác thành công");
            });
        }

        [HttpPost("ProductType_DeleteForm")]
        public ContentResult ProductType_DeleteForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r, "keyValue", "keyWord", "id");
                Require(keyValue, "Vui lòng chọn loại sản phẩm cần xóa");
                if (Svc<IWzTypeRepo>().DeleteUnitById(keyValue) <= 0)
                    throw Fail("Xóa thất bại");
                return Ok("Xóa thành công");
            });
        }

        [HttpPost("ProductType_GetPatientTreeSelectJson")]
        public ContentResult ProductType_GetPatientTreeSelectJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var warehouse = Svc<IWzTypeRepo>().IQueryable(p => p.zt == "1").ToList();
                return warehouse.Select(item => Node(item.Id, item.name, item.Id, item.parentId)).ToList();
            });
        }

        #endregion

        #region ProductUnit (Đơn vị sản phẩm)

        [HttpPost("ProductUnit_GetUnitGridJson")]
        public ContentResult ProductUnit_GetUnitGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "name");
                var keyWord = Keyword(r) ?? "";
                var rows = Svc<IWzUnitRepo>().FindList(
                    p => "" == keyWord || p.name.Contains(keyWord.Trim()), pagination);
                return Paged(rows, pagination);
            });
        }

        [HttpPost("ProductUnit_GetProductUnitSelectJson")]
        public ContentResult ProductUnit_GetProductUnitSelectJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<IWzUnitRepo>().IQueryable(p => p.zt == "1").ToList());
        }

        [HttpPost("ProductUnit_GetFormJson")]
        public ContentResult ProductUnit_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyWord = Key(r, "keyWord", "keyValue", "id");
                return Svc<IWzUnitRepo>().FindEntity(p => p.Id == keyWord);
            });
        }

        [HttpPost("ProductUnit_SubmitForm")]
        public ContentResult ProductUnit_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyWord = Key(r, "keyWord", "keyValue", "id");
                var old = !string.IsNullOrWhiteSpace(keyWord)
                    ? Svc<IWzUnitRepo>().FindEntity(p => p.Id == keyWord) : null;
                var entity = Ent<WzUnitEntity>(r, old);
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(keyWord));
                ForceIdentity(entity, r, null, !string.IsNullOrWhiteSpace(keyWord));
                if (Svc<IWzUnitApp>().SubmitForm(entity, keyWord) <= 0)
                    throw Fail("Thao tác thất bại");
                return Ok("Thao tác thành công");
            });
        }

        [HttpPost("ProductUnit_DeleteForm")]
        public ContentResult ProductUnit_DeleteForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r, "keyValue", "keyWord", "id");
                Require(keyValue, "Vui lòng chọn đơn vị sản phẩm cần xóa");
                if (Svc<IWzUnitRepo>().DeleteUnitById(keyValue) <= 0)
                    throw Fail("Xóa thất bại");
                return Ok("Xóa thành công");
            });
        }

        #endregion

        #region ProductCrkfs (Phương thức nhập/xuất sản phẩm)

        [HttpPost("ProductCrkfs_GetCrkfsGridJson")]
        public ContentResult ProductCrkfs_GetCrkfsGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "crkfsmc");
                var keyWord = Keyword(r) ?? "";
                var rows = Svc<IWzCrkfsRepo>().FindList(
                    p => "" == keyWord || p.crkfsmc.Contains(keyWord.Trim()), pagination);
                return Paged(rows, pagination);
            });
        }

        [HttpPost("ProductCrkfs_GetFormJson")]
        public ContentResult ProductCrkfs_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyWord = Key(r, "keyWord", "keyValue", "id");
                return Svc<IWzCrkfsRepo>().FindEntity(p => p.Id == keyWord);
            });
        }

        [HttpPost("ProductCrkfs_SubmitForm")]
        public ContentResult ProductCrkfs_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyWord = Key(r, "keyWord", "keyValue", "id");
                var old = !string.IsNullOrWhiteSpace(keyWord)
                    ? Svc<IWzCrkfsRepo>().FindEntity(p => p.Id == keyWord) : null;
                var entity = Ent<WzCrkfsEntity>(r, old);
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(keyWord));
                ForceIdentity(entity, r, null, !string.IsNullOrWhiteSpace(keyWord));
                if (Svc<IWzCrkfsApp>().SubmitForm(entity, keyWord) <= 0)
                    throw Fail("Thao tác thất bại");
                return Ok("Thao tác thành công");
            });
        }

        [HttpPost("ProductCrkfs_DeleteForm")]
        public ContentResult ProductCrkfs_DeleteForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r, "keyValue", "keyWord", "id");
                Require(keyValue, "Vui lòng chọn phương thức nhập/xuất cần xóa");
                if (Svc<IWzCrkfsRepo>().DeleteCrkfsById(keyValue) <= 0)
                    throw Fail("Xóa thất bại");
                return Ok("Xóa thành công");
            });
        }

        #endregion
    }
}
