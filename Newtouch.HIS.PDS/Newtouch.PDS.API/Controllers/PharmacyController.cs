using System;
using System.Collections.Generic;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Application.Interface;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.HIS.Domain.ValueObjects;
using Newtouch.PDS.API.Envelope;
using Newtouch.PDS.API.Services;

namespace Newtouch.PDS.API.Controllers
{
    /// <summary>
    /// dot-150: bọc PharmacyController PDS Web (lĩnh thuốc nội bộ).
    /// yfbmCode (bộ phận lĩnh hiện tại) do UI chọn kho gửi lên thay cho
    /// Redis CurrentYfbm của phiên .NET (khác biệt ghi rõ).
    /// RequisitionGetNewDjh (cấp số chứng từ, side-effect sequence) KHÔNG
    /// bọc vòng này; SubmitRequisition bọc nhưng UI phải xác nhận vì gốc
    /// không có action hủy.
    /// </summary>
    [ApiController]
    [Route("api/Pharmacy")]
    public class PharmacyController : ApiControllerBase
    {
        private readonly IRequisitionDmnService _requisitionSvc;
        private readonly IDepartmentMedicineInfoDmnService _deptMedicineSvc;
        private readonly ISysPharmacyDepartmentApp _deptApp;

        public PharmacyController(TokenStore tokenStore,
            IRequisitionDmnService requisitionSvc,
            IDepartmentMedicineInfoDmnService deptMedicineSvc,
            ISysPharmacyDepartmentApp deptApp)
            : base(tokenStore)
        {
            _requisitionSvc = requisitionSvc;
            _deptMedicineSvc = deptMedicineSvc;
            _deptApp = deptApp;
        }

        public class SeleRequest : ParityRequest
        {
            public string yfbmCode { get; set; }
            public string fybm { get; set; }
            public string ypCode { get; set; }
        }

        public class GridRequest : ParityRequest
        {
            public DateTime? startDate { get; set; }
            public DateTime? endDate { get; set; }
            public string sldh { get; set; }
            public string slbm { get; set; }
            public string ckbm { get; set; }
            public int? ffzt { get; set; }
            public string from { get; set; }
            public string yfbmCode { get; set; }
        }

        public class DetailRequest : ParityRequest
        {
            public string sldId { get; set; }
        }

        public class SubmitRequest : ParityRequest
        {
            public string sldh { get; set; }
            public string fybmCode { get; set; }
            public string slbmCode { get; set; }
            public List<RequisitionDepartmentMedicineSubmitItemVO> slmxList { get; set; }
        }

        [HttpPost("RequisitionFybmSele")]
        [DefaultAuthorize]
        public IActionResult RequisitionFybmSele([FromBody] SeleRequest par)
        {
            var response = CommonExecute<SeleRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _deptApp.GetTheUpperYkbmCodeList(req.keyword, req.yfbmCode, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("RequisitionSrmSele")]
        [DefaultAuthorize]
        public IActionResult RequisitionSrmSele([FromBody] SeleRequest par)
        {
            var response = CommonExecute<SeleRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = string.IsNullOrWhiteSpace(req.fybm)
                    ? new List<RequisitionDepartmentMedicineSeleVO>()
                    : _deptMedicineSvc.GetRequisitionDepartmentMedicineSeleVOList(
                        (req.keyword ?? "").Trim(), req.fybm, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("RequisitionGridJson")]
        [DefaultAuthorize]
        public IActionResult RequisitionGridJson([FromBody] GridRequest par)
        {
            var response = CommonExecute<GridRequest, DefaultResponse>((req, resp) =>
            {
                // Đúng logic ép bộ phận/trạng thái theo "from" của bản Web.
                string slbm = req.slbm, ckbm = req.ckbm, allUseableFfzt = "0,1,2,3";
                if (req.from == "slck")
                {
                    ckbm = req.yfbmCode;
                    allUseableFfzt = "0,1";
                }
                else if (req.from == null || req.from == "query")
                {
                    slbm = req.yfbmCode;
                }
                else
                {
                    resp.data = ParityPaging.PageResult(new List<RequisitionSelectVO>(), ParityPaging.ToPagination(req));
                    resp.code = ResponseResultCode.SUCCESS;
                    return;
                }
                var p = ParityPaging.ToPagination(req);
                var rows = _requisitionSvc.RequisitionSearch(p, req.OrganizeId,
                    req.startDate, req.endDate, req.sldh, slbm, ckbm, req.ffzt, allUseableFfzt);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("RequisitionDetailList")]
        [DefaultAuthorize]
        public IActionResult RequisitionDetailList([FromBody] DetailRequest par)
        {
            var response = CommonExecute<DetailRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _requisitionSvc.RequisitionDetailListBySlId(req.sldId, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetYpKcslAndYpdw")]
        [DefaultAuthorize]
        public IActionResult GetYpKcslAndYpdw([FromBody] SeleRequest par)
        {
            var response = CommonExecute<SeleRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _deptMedicineSvc.GetYpKcslAndYpdw(req.yfbmCode, req.ypCode, req.OrganizeId, req.fybm)
                    ?? new DepartmentMedicineStockUnitVO();
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SubmitRequisition")]
        [DefaultAuthorize]
        public IActionResult SubmitRequisition([FromBody] SubmitRequest par)
        {
            var response = CommonExecute<SubmitRequest, DefaultResponse>((req, resp) =>
            {
                if (string.IsNullOrWhiteSpace(req.sldh)) throw new FailedException("Thiếu số đơn lĩnh");
                if (string.IsNullOrWhiteSpace(req.fybmCode)) throw new FailedException("Vui lòng chọn bộ phận xuất");
                if (string.IsNullOrWhiteSpace(req.slbmCode)) throw new FailedException("Vui lòng chọn bộ phận lĩnh");
                if (req.slmxList == null || req.slmxList.Count == 0) throw new FailedException("Đơn lĩnh chưa có dòng thuốc");
                var ok = _requisitionSvc.SubmitRequisition(req.sldh, req.fybmCode, req.slbmCode, req.slmxList, req.OrganizeId);
                if (!ok) throw new FailedException("Gửi đơn lĩnh thất bại");
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }
    }
}
