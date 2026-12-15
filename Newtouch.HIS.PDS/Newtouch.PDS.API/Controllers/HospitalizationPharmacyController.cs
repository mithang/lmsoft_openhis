using System;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.HIS.Domain.ValueObjects;
using Newtouch.HIS.Domain.ValueObjects.HospitalizationPharmacy;
using Newtouch.PDS.API.Envelope;
using Newtouch.PDS.API.Services;

namespace Newtouch.PDS.API.Controllers
{
    /// <summary>
    /// dot-150: bọc phần ĐỌC của HospitalizationPharmacyController PDS Web
    /// (phát thuốc nội trú) — cùng IDispenseIndexInfoDmnService. Bản Web lấy
    /// yfbmCode từ Redis CurrentYfbm theo user đăng nhập; BFF Next.js không có
    /// phiên user .NET nên yfbmCode do UI chọn kho gửi lên (ghi rõ khác biệt),
    /// OrganizeId vẫn ghi đè từ session BFF. Action ghi (DispensingDrugs,
    /// ExecuteReturnDrug...) chưa bọc vòng này — tồn kho/phát thuốc thật,
    /// cần vòng riêng có probe đảo ngược.
    /// </summary>
    [ApiController]
    [Route("api/HospitalizationPharmacy")]
    public class HospitalizationPharmacyController : ApiControllerBase
    {
        private readonly IDispenseIndexInfoDmnService _disp;
        private readonly ISysMedicineRepo _medicineRepo;
        private readonly ISysWardRepo _wardRepo;

        public HospitalizationPharmacyController(TokenStore tokenStore,
            IDispenseIndexInfoDmnService disp,
            ISysMedicineRepo medicineRepo,
            ISysWardRepo wardRepo)
            : base(tokenStore)
        {
            _disp = disp;
            _medicineRepo = medicineRepo;
            _wardRepo = wardRepo;
        }

        public class YfbmRequest : ParityRequest
        {
            public string yfbmCode { get; set; }
            public string bylx { get; set; }
            public string SqdArr { get; set; }
        }

        public class DetailRequest : ParityRequest
        {
            public HospitalizationDispenseDrugParam queryParam { get; set; }
        }

        public class ReturnDetailRequest : ParityRequest
        {
            public HospitalizationReturnDrugParam queryParam { get; set; }
        }

        public class GridRequest : ParityRequest
        {
            public QueryZYFYInfoReqVO queryParam { get; set; }
            public string operatetime { get; set; }
        }

        public class ZycfRequest : ParityRequest
        {
            public ZycfcxVo queryParam { get; set; }
        }

        private static void NormalizeDates(HospitalizationReturnDrugParam q)
        {
            if (q.Kssj.Year <= 1970) q.Kssj = new DateTime(1970, 1, 1);
            if (q.Jssj.Year <= 1970) q.Jssj = DateTime.Now.AddHours(2);
        }

        [HttpPost("DispensePatientInfoQuery")]
        [DefaultAuthorize]
        public IActionResult DispensePatientInfoQuery([FromBody] YfbmRequest par)
        {
            var response = CommonExecute<YfbmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _disp.GetDispensePatientInfo(req.yfbmCode, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetDispenseDrugDetail")]
        [DefaultAuthorize]
        public IActionResult GetDispenseDrugDetail([FromBody] DetailRequest par)
        {
            var response = CommonExecute<DetailRequest, DefaultResponse>((req, resp) =>
            {
                var q = req.queryParam ?? new HospitalizationDispenseDrugParam();
                q.OrganizeId = req.OrganizeId;
                NormalizeDates(q);
                resp.data = string.IsNullOrWhiteSpace(q.Zyh)
                    ? new System.Collections.Generic.List<YPFYPatientInfoVO>()
                    : _disp.SelectDispenseDrugDetail(q);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("DispenseApplySendInfoQuery")]
        [DefaultAuthorize]
        public IActionResult DispenseApplySendInfoQuery([FromBody] YfbmRequest par)
        {
            var response = CommonExecute<YfbmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _disp.GetDeptApplySendInfo(req.yfbmCode, req.OrganizeId, req.bylx);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetDeptApplySendList")]
        [DefaultAuthorize]
        public IActionResult GetDeptApplySendList([FromBody] YfbmRequest par)
        {
            var response = CommonExecute<YfbmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _disp.SelectDeptApplySendList(req.SqdArr, req.OrganizeId, req.yfbmCode);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetDeptApplyReturnList")]
        [DefaultAuthorize]
        public IActionResult GetDeptApplyReturnList([FromBody] YfbmRequest par)
        {
            var response = CommonExecute<YfbmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _disp.SelectDeptApplyReturnList(req.SqdArr, req.OrganizeId, req.yfbmCode);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetYPSelectJson")]
        [DefaultAuthorize]
        public IActionResult GetYPSelectJson([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                // Gốc dùng TopOrganizeId (config) — BFF gửi TopOrganizeId từ session.
                resp.data = _medicineRepo.GetMedicineListByOrg(
                    string.IsNullOrWhiteSpace(req.TopOrganizeId) ? req.OrganizeId : req.TopOrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetBQSelectJson")]
        [DefaultAuthorize]
        public IActionResult GetBQSelectJson([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _wardRepo.GetListByOrgId(req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetZYFYCXDBGridJson")]
        [DefaultAuthorize]
        public IActionResult GetZYFYCXDBGridJson([FromBody] GridRequest par)
        {
            var response = CommonExecute<GridRequest, DefaultResponse>((req, resp) =>
            {
                var q = req.queryParam ?? new QueryZYFYInfoReqVO();
                q.organizeId = req.OrganizeId;
                var p = ParityPaging.ToPagination(req);
                resp.data = ParityPaging.PageResult(_disp.GetYzCzjlList(p, q), p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetZYFYCXDBGridJsonV2")]
        [DefaultAuthorize]
        public IActionResult GetZYFYCXDBGridJsonV2([FromBody] GridRequest par)
        {
            var response = CommonExecute<GridRequest, DefaultResponse>((req, resp) =>
            {
                var q = req.queryParam ?? new QueryZYFYInfoReqVO();
                q.organizeId = req.OrganizeId;
                var p = ParityPaging.ToPagination(req);
                resp.data = ParityPaging.PageResult(_disp.GetYzCzjlListV2(p, q), p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetZytybrGridJsonV2")]
        [DefaultAuthorize]
        public IActionResult GetZytybrGridJsonV2([FromBody] YfbmRequest par)
        {
            var response = CommonExecute<YfbmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _disp.GetReturnDispensePatientInfo(req.yfbmCode, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetReturnDrugDetail")]
        [DefaultAuthorize]
        public IActionResult GetReturnDrugDetail([FromBody] ReturnDetailRequest par)
        {
            return ReturnDetail(par, q => _disp.SelectReturnDrugDetail(q));
        }

        [HttpPost("GetReturnDrugDetailNoBatch")]
        [DefaultAuthorize]
        public IActionResult GetReturnDrugDetailNoBatch([FromBody] ReturnDetailRequest par)
        {
            return ReturnDetail(par, q => _disp.SelectReturnDrugDetailNoBatch(q));
        }

        [HttpPost("GetReturnDrugDetailV2")]
        [DefaultAuthorize]
        public IActionResult GetReturnDrugDetailV2([FromBody] ReturnDetailRequest par)
        {
            return ReturnDetail(par, q => _disp.SelectReturnDrugDetailV2(q));
        }

        [HttpPost("GetReturnDrugDetailNoBatchV2")]
        [DefaultAuthorize]
        public IActionResult GetReturnDrugDetailNoBatchV2([FromBody] ReturnDetailRequest par)
        {
            return ReturnDetail(par, q => _disp.SelectReturnDrugDetailNoBatchV2(q));
        }

        private IActionResult ReturnDetail(ReturnDetailRequest par,
            Func<HospitalizationReturnDrugParam, object> query)
        {
            var response = CommonExecute<ReturnDetailRequest, DefaultResponse>((req, resp) =>
            {
                var q = req.queryParam ?? new HospitalizationReturnDrugParam();
                q.OrganizeId = req.OrganizeId;
                NormalizeDates(q);
                resp.data = query(q);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetZyTyApplyNo")]
        [DefaultAuthorize]
        public IActionResult GetZyTyApplyNo([FromBody] ReturnDetailRequest par)
        {
            var response = CommonExecute<ReturnDetailRequest, DefaultResponse>((req, resp) =>
            {
                var q = req.queryParam ?? new HospitalizationReturnDrugParam();
                q.OrganizeId = req.OrganizeId;
                NormalizeDates(q);
                resp.data = _disp.GetZyTyApplyNo(q);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetFybdBrxxTree")]
        [DefaultAuthorize]
        public IActionResult GetFybdBrxxTree([FromBody] YfbmRequest par)
        {
            var response = CommonExecute<YfbmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _disp.GetFybdBrxxTree(req.yfbmCode, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetFybdList")]
        [DefaultAuthorize]
        public IActionResult GetFybdList([FromBody] GridRequest par)
        {
            var response = CommonExecute<GridRequest, DefaultResponse>((req, resp) =>
            {
                var src = req.queryParam ?? new QueryZYFYInfoReqVO();
                var q = new QueryZYFYInfoReqVOV2
                {
                    organizeId = req.OrganizeId,
                    yfbmCode = src.yfbmCode,
                    Zyh = src.Zyh,
                    bqCode = src.bqCode,
                    Kssj = src.Kssj,
                    Jssj = src.Jssj,
                    operateType = "1",
                    operatetime = req.operatetime,
                };
                var p = ParityPaging.ToPagination(req);
                resp.data = ParityPaging.PageResult(_disp.GetFybdList(p, q), p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetFybdComboboxList")]
        [DefaultAuthorize]
        public IActionResult GetFybdComboboxList([FromBody] GridRequest par)
        {
            var response = CommonExecute<GridRequest, DefaultResponse>((req, resp) =>
            {
                var q = req.queryParam ?? new QueryZYFYInfoReqVO();
                q.organizeId = req.OrganizeId;
                resp.data = _disp.GetFybdComboboxList(q);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetZycfGridJson")]
        [DefaultAuthorize]
        public IActionResult GetZycfGridJson([FromBody] ZycfRequest par)
        {
            var response = CommonExecute<ZycfRequest, DefaultResponse>((req, resp) =>
            {
                var q = req.queryParam ?? new ZycfcxVo();
                q.organizeId = req.OrganizeId;
                var p = ParityPaging.ToPagination(req);
                resp.data = ParityPaging.PageResult(_disp.GetZycfList(p, q), p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetZycfGridDetailJson")]
        [DefaultAuthorize]
        public IActionResult GetZycfGridDetailJson([FromBody] ZycfRequest par)
        {
            var response = CommonExecute<ZycfRequest, DefaultResponse>((req, resp) =>
            {
                var q = req.queryParam ?? new ZycfcxVo();
                q.organizeId = req.OrganizeId;
                var p = ParityPaging.ToPagination(req);
                resp.data = ParityPaging.PageResult(_disp.GetZycfDetailList(p, q), p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }
    }
}
