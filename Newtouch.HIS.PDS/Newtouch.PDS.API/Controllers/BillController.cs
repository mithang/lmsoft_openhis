using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Domain.Entity.V;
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
    /// dot-151 bổ sung SubmitApplyOutStock (xuất kho thật) — xem ghi chú
    /// operator tại action đó.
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

        public class ApplyOutStockRequest : ParityRequest
        {
            // Tham số gốc: List<ApplyOutStockVEntity> fymx, string slbm
            // (slbm gốc nhận nhưng không dùng).
            public List<ApplyOutStockVEntity> fymx { get; set; }
            public string slbm { get; set; }
            public string yfbmCode { get; set; }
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

        /// <summary>
        /// dot-151: ApplyBillController.SubmitApplyOutStock gốc (gửi phát
        /// thuốc theo đơn lĩnh — xuất kho thật, đóng băng tồn kho).
        ///
        /// Kiểm tra Process trong API host: SubmitApplyOutStockProcess kế
        /// thừa ProcessorFun/AppBase; field applyDmnService resolve được
        /// qua ServiceLocator (Program.cs gán Provider + đăng ký
        /// IApplyDmnService/ISysMedicineStockInfoDmnService Singleton),
        /// NHƯNG OrganizeId/UserIdentity lấy từ OperatorProvider.GetCurrent()
        /// (cookie SSO của Web) — BFF Next.js gọi bằng app-token Bearer nên
        /// GetCurrent() = null → OrganizeId null và UserIdentity.UserCode
        /// ném NullReferenceException. Vì vậy không gọi Process gốc mà tái
        /// tạo đúng Validata + vòng lặp Action của nó tại đây, thay operator
        /// bằng req.OrganizeId/req.UserCode.
        ///
        /// GIỚI HẠN CÒN LẠI (ngoài phạm vi file này): tầng service
        /// ApplyDmnService.SubmitAppOutStock tự đọc
        /// Constants.CurrentYfbm.yfbmCode (kho xuất) thay vì nhận tham số —
        /// CurrentYfbm cũng dựa vào operator nên qua BFF sẽ ném
        /// NullReferenceException tại đó. DTO giữ yfbmCode để khi service
        /// được sửa nhận thêm tham số kho thì truyền thẳng. Đã báo handoff;
        /// không tuyên bố action này chạy được qua BFF trước khi sửa service
        /// hoặc có phiên operator tương ứng.
        /// </summary>
        [HttpPost("SubmitApplyOutStock")]
        [DefaultAuthorize]
        public IActionResult SubmitApplyOutStock([FromBody] ApplyOutStockRequest par)
        {
            var response = CommonExecute<ApplyOutStockRequest, DefaultResponse>((req, resp) =>
            {
                if (req.fymx == null || req.fymx.Count <= 0)
                    throw new NewtouchHIS.Lib.Base.Exceptions.FailedException(
                        "Chi tiết phát thuốc không được để trống");
                // Bản sao sâu như gốc (Request.ToJson().ToObject<...>()):
                // service loại dần phần tử khỏi source trong lúc xử lý.
                var source = Newtonsoft.Json.JsonConvert.DeserializeObject<List<ApplyOutStockVEntity>>(
                    Newtonsoft.Json.JsonConvert.SerializeObject(req.fymx));
                var tmpCount = source.Count;
                var i = 0;
                var errorMsg = new System.Text.StringBuilder();
                while (source.Count > 0 && (++i) <= tmpCount)
                {
                    var curSlId = source[0].sldId;
                    var group = source.Where(p => p.sldId == curSlId).ToList();
                    var result = _applySvc.SubmitAppOutStock(group, source,
                        req.OrganizeId, req.UserCode);
                    if (!string.IsNullOrWhiteSpace(result))
                        errorMsg.Append(result + ";");
                    if (source.Any(p => p.sldId == curSlId))
                        source.Where(p => p.sldId == curSlId).ToList()
                            .ForEach(p => source.Remove(p));
                }
                if (!string.IsNullOrWhiteSpace(errorMsg.ToString()))
                    throw new NewtouchHIS.Lib.Base.Exceptions.FailedException(errorMsg.ToString());
                resp.data = true;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }
    }
}
