using System;
using System.Collections.Generic;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.Infrastructure;
using Newtouch.PDS.API.Envelope;
using Newtouch.PDS.API.Services;

namespace Newtouch.PDS.API.Controllers
{
    /// <summary>
    /// dot-150: bọc ApplyBillController + OutOrInStorageBillController
    /// (BillManage) của PDS Web — phiếu lĩnh, chứng từ nhập/xuất.
    /// yfbmCode do UI chọn kho gửi lên thay Redis CurrentYfbm (ghi rõ).
    /// SubmitApplyOutStock (xuất kho thật) không bọc vòng này.
    /// </summary>
    [ApiController]
    [Route("api/Bill")]
    public class BillController : ApiControllerBase
    {
        private readonly IApplyDmnService _applySvc;

        public BillController(TokenStore tokenStore, IApplyDmnService applySvc)
            : base(tokenStore)
        {
            _applySvc = applySvc;
        }

        public class ApplyGridRequest : ParityRequest
        {
            public int ffzt { get; set; }
            public string djh { get; set; }
            public DateTime startTime { get; set; }
            public DateTime endTime { get; set; }
            public string slbm { get; set; }
            public string yfbmCode { get; set; }
            public string sldId { get; set; }
            public string sldIds { get; set; }
        }

        public class ReceiptRequest : ParityRequest
        {
            public string crkId { get; set; }
            public int djlx { get; set; }
            public string byid { get; set; }
            public string sldId { get; set; }
        }

        [HttpPost("ApplyMainInfoSearch")]
        [DefaultAuthorize]
        public IActionResult ApplyMainInfoSearch([FromBody] ApplyGridRequest par)
        {
            var response = CommonExecute<ApplyGridRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _applySvc.GetApplyMainInfo(p, req.ffzt, req.djh, req.startTime, req.endTime,
                    req.yfbmCode, req.OrganizeId, req.slbm ?? "");
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("ApplyDetailSearch")]
        [DefaultAuthorize]
        public IActionResult ApplyDetailSearch([FromBody] ApplyGridRequest par)
        {
            var response = CommonExecute<ApplyGridRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _applySvc.GetApplyDetails(p, req.sldId, req.OrganizeId);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("ApplyOutStockDetailSearch")]
        [DefaultAuthorize]
        public IActionResult ApplyOutStockDetailSearch([FromBody] ApplyGridRequest par)
        {
            var response = CommonExecute<ApplyGridRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _applySvc.GetApplyOutStockDetail(p, req.sldIds, req.yfbmCode, req.OrganizeId);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("Abandonzt")]
        [DefaultAuthorize]
        public IActionResult Abandonzt([FromBody] ReceiptRequest par)
        {
            var response = CommonExecute<ReceiptRequest, DefaultResponse>((req, resp) =>
            {
                // EnumSLDDeliveryStatus.Abandon — giá trị gốc trong Web controller.
                resp.data = _applySvc.UpgradeStatus(req.sldId, (int)EnumSLDDeliveryStatus.Abandon, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("QueryOutOrInStorageBillDetail")]
        [DefaultAuthorize]
        public IActionResult QueryOutOrInStorageBillDetail([FromBody] ReceiptRequest par)
        {
            var response = CommonExecute<ReceiptRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _applySvc.SelectOutOrInStorageBillDetail(req.crkId, req.djlx);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SelectDrupreparationInfoMX")]
        [DefaultAuthorize]
        public IActionResult SelectDrupreparationInfoMX([FromBody] ReceiptRequest par)
        {
            var response = CommonExecute<ReceiptRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _applySvc.SelectDrupreparationInfoMX(req.byid);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }
    }
}
