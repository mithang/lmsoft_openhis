using System;
using System.Collections.Generic;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Domain.Entity.PharmacyDrugStorage;
using Newtouch.HIS.Domain.IDomainServices.PharmacyDrugStorage;
using Newtouch.HIS.Domain.IRepository.PharmacyDrugStorage;
using Newtouch.HIS.Domain.IRepository.Purchase;
using Newtouch.PDS.API.Envelope;
using Newtouch.PDS.API.Services;

namespace Newtouch.PDS.API.Controllers
{
    /// <summary>
    /// dot-150: bọc PurchaseController (OutOrInStoredManage) của PDS Web —
    /// kế hoạch/đơn mua, hóa đơn, giao hàng. Cùng repo/domain service gốc.
    /// Upload lên sàn (PurchaseUpload*Test) và BillAccept/DeliveryAccept
    /// (nhận dữ liệu sàn ngoài) không bọc vòng này.
    /// </summary>
    [ApiController]
    [Route("api/Purchase")]
    public class PurchaseController : ApiControllerBase
    {
        private readonly IPurchaseRepo _purchaseRepo;
        private readonly IPurchaseDetailRepo _purchaseDetailRepo;
        private readonly IPurchaseDmnService _purchaseDmnService;
        private readonly IPurchaseBillRepo _purchaseBillRepo;

        public PurchaseController(TokenStore tokenStore,
            IPurchaseRepo purchaseRepo,
            IPurchaseDetailRepo purchaseDetailRepo,
            IPurchaseDmnService purchaseDmnService,
            IPurchaseBillRepo purchaseBillRepo)
            : base(tokenStore)
        {
            _purchaseRepo = purchaseRepo;
            _purchaseDetailRepo = purchaseDetailRepo;
            _purchaseDmnService = purchaseDmnService;
            _purchaseBillRepo = purchaseBillRepo;
        }

        public class GridRequest : ParityRequest
        {
            public DateTime kssj { get; set; }
            public DateTime jssj { get; set; }
            public int ddzt { get; set; }
            public string yyjhdh { get; set; }
            public string gysCode { get; set; }
            public string ddbh { get; set; }
            public string ddyy { get; set; }
            public string fph { get; set; }
            public string fpzt { get; set; }
        }

        public class IdRequest : ParityRequest
        {
            public string cgId { get; set; }
            public string fph { get; set; }
            public string yfbmCode { get; set; }
            public int ddzt { get; set; }
            public string ddbh { get; set; }
        }

        public class SubmitRequest : ParityRequest
        {
            public PurchaseEntity entity { get; set; }
            public List<PurchaseDetailEntity> detailList { get; set; }
            public string keyValue { get; set; }
        }

        [HttpPost("GetPurchaseGridJson")]
        [DefaultAuthorize]
        public IActionResult GetPurchaseGridJson([FromBody] GridRequest par)
        {
            var response = CommonExecute<GridRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _purchaseRepo.GetPurchaseGridJson(p, req.kssj, req.jssj, req.OrganizeId,
                    req.ddzt, req.yyjhdh, req.gysCode, req.ddbh, req.ddyy);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("QueryPurchasebyId")]
        [DefaultAuthorize]
        public IActionResult QueryPurchasebyId([FromBody] IdRequest par)
        {
            var response = CommonExecute<IdRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _purchaseDmnService.QueryPurchasebyId(req.cgId, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("QueryPurchaseDetailbyId")]
        [DefaultAuthorize]
        public IActionResult QueryPurchaseDetailbyId([FromBody] IdRequest par)
        {
            var response = CommonExecute<IdRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _purchaseDmnService.QueryPurchaseDetailbyId(req.cgId, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("QueryPurchaseStorebyId")]
        [DefaultAuthorize]
        public IActionResult QueryPurchaseStorebyId([FromBody] IdRequest par)
        {
            var response = CommonExecute<IdRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _purchaseDmnService.QueryPurchaseStorebyId(req.cgId, req.OrganizeId, req.yfbmCode);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SubmitPurchase")]
        [DefaultAuthorize]
        public IActionResult SubmitPurchase([FromBody] SubmitRequest par)
        {
            var response = CommonExecute<SubmitRequest, DefaultResponse>((req, resp) =>
            {
                var entity = req.entity ?? new PurchaseEntity();
                entity.OrganizeId = req.OrganizeId;
                var cgId = _purchaseRepo.SubmitForm(entity, req.keyValue);
                if (req.detailList != null)
                {
                    _purchaseDetailRepo.DeleteItem(cgId, req.OrganizeId);
                    foreach (var detail in req.detailList)
                    {
                        _purchaseDetailRepo.InsertItem(detail, cgId);
                    }
                }
                resp.data = new { cgId };
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("PurchaseDelete")]
        [DefaultAuthorize]
        public IActionResult PurchaseDelete([FromBody] IdRequest par)
        {
            var response = CommonExecute<IdRequest, DefaultResponse>((req, resp) =>
            {
                _purchaseRepo.PurchaseDelete(req.cgId, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("PurchaseStateUpdate")]
        [DefaultAuthorize]
        public IActionResult PurchaseStateUpdate([FromBody] IdRequest par)
        {
            var response = CommonExecute<IdRequest, DefaultResponse>((req, resp) =>
            {
                _purchaseRepo.PurchaseStateUpdate(req.cgId, req.ddzt, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("UpdateFph")]
        [DefaultAuthorize]
        public IActionResult UpdateFph([FromBody] IdRequest par)
        {
            var response = CommonExecute<IdRequest, DefaultResponse>((req, resp) =>
            {
                _purchaseRepo.PurchaseDdbhUpdate(req.cgId, req.ddbh, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetBillStoreGridJson")]
        [DefaultAuthorize]
        public IActionResult GetBillStoreGridJson([FromBody] GridRequest par)
        {
            var response = CommonExecute<GridRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _purchaseBillRepo.GetBillStoreGridJson(p, req.kssj, req.jssj, req.fph, req.OrganizeId, req.fpzt);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("QueryBillStorebyId")]
        [DefaultAuthorize]
        public IActionResult QueryBillStorebyId([FromBody] IdRequest par)
        {
            var response = CommonExecute<IdRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _purchaseDmnService.QueryBillStorebyId(req.fph, req.OrganizeId, req.yfbmCode);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }
    }
}
