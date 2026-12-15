using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Application.Interface;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.HIS.Domain.IDomainServices.PharmacyDrugStorage;
using Newtouch.HIS.Domain.ValueObjects.PharmacyDrugStorage;
using Newtouch.PDS.API.Envelope;
using Newtouch.PDS.API.Services;
using Newtouch.PDS.Requset.PharmacyDepartment;

namespace Newtouch.PDS.API.Controllers
{
    /// <summary>
    /// dot-150: bọc SysMedicineController PDS Web (danh mục thuốc hệ thống):
    /// grid/form/lookup phụ + submitForm (validate NOT NULL G39 + ủy quyền
    /// kho đúng bản Web). organizeId từ client ở bản Web được ghi đè bằng
    /// OrganizeId của session BFF, trừ model.OrganizeId="*" (thuốc dùng chung).
    /// </summary>
    [ApiController]
    [Route("api/SysMedicine")]
    public class SysMedicineController : ApiControllerBase
    {
        private readonly ISysMedicineDmnService _medicineSvc;
        private readonly ISysMedicineBaseDmnService _baseSvc;
        private readonly ISysPharmacyDepartmentBaseDmnService _deptBaseSvc;
        private readonly ISysPharmacyDepartmentDmnService _deptSvc;
        private readonly ISysPharmacyDepartmentApp _deptApp;
        private readonly ISysOrganizeDmnService _organizeSvc;

        public SysMedicineController(TokenStore tokenStore,
            ISysMedicineDmnService medicineSvc,
            ISysMedicineBaseDmnService baseSvc,
            ISysPharmacyDepartmentBaseDmnService deptBaseSvc,
            ISysPharmacyDepartmentDmnService deptSvc,
            ISysPharmacyDepartmentApp deptApp,
            ISysOrganizeDmnService organizeSvc)
            : base(tokenStore)
        {
            _medicineSvc = medicineSvc;
            _baseSvc = baseSvc;
            _deptBaseSvc = deptBaseSvc;
            _deptSvc = deptSvc;
            _deptApp = deptApp;
            _organizeSvc = organizeSvc;
        }

        public class GridRequest : ParityRequest
        {
            public string zt { get; set; }
            public string ypflCode { get; set; }
        }

        public class LookupRequest : ParityRequest
        {
            public string code { get; set; }
            public string lx { get; set; }
            public string name { get; set; }
            public string Id { get; set; }
            public int? keyValue { get; set; }
            public string ypId { get; set; }
            public string treeidFieldName { get; set; }
        }

        public class SubmitRequest : ParityRequest
        {
            public SysMedicineVO model { get; set; }
            public List<string> p { get; set; }
            public string ypCode { get; set; }
            public int? keyValue { get; set; }
        }

        [HttpPost("GetGridJson")]
        [DefaultAuthorize]
        public IActionResult GetGridJson([FromBody] GridRequest par)
        {
            var response = CommonExecute<GridRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _medicineSvc.GetPaginationList(req.OrganizeId, p, req.zt, req.ypflCode, req.keyword);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetFormJson")]
        [DefaultAuthorize]
        public IActionResult GetFormJson([FromBody] LookupRequest par)
        {
            var response = CommonExecute<LookupRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _medicineSvc.GetFormJson(req.keyValue ?? 0);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("submitForm")]
        [DefaultAuthorize]
        public IActionResult SubmitForm([FromBody] SubmitRequest par)
        {
            var response = CommonExecute<SubmitRequest, DefaultResponse>((req, resp) =>
            {
                var model = req.model ?? new SysMedicineVO();
                model.zt = model.zt == "true" || model.zt == "1" ? "1" : "0";
                model.ycmc = model.ycmc ?? "";
                if (string.IsNullOrWhiteSpace(model.OrganizeId)) model.OrganizeId = req.OrganizeId;
                if (!_organizeSvc.IsMedicalOrganize(model.OrganizeId) && !model.OrganizeId.Equals("*"))
                    throw new FailedException("Vui lòng chọn cơ sở y tế(Bệnh viện hoặc phòng khám)");
                if (string.IsNullOrWhiteSpace(model.ypCode)) throw new FailedException("Vui lòng nhập mã thuốc.");
                if (string.IsNullOrWhiteSpace(model.ypmc)) throw new FailedException("Vui lòng nhập tên thuốc.");
                if (string.IsNullOrWhiteSpace(model.py)) throw new FailedException("Vui lòng nhập chữ đầu pinyin.");
                if (string.IsNullOrWhiteSpace(model.dlCode)) throw new FailedException("Vui lòng chọn nhóm lớn.");
                if (string.IsNullOrWhiteSpace(model.zfxz)) throw new FailedException("Vui lòng chọn tính chất tự trả.");
                if (string.IsNullOrWhiteSpace(model.djdw)) throw new FailedException("Vui lòng nhập đơn vị định giá.");
                if (string.IsNullOrWhiteSpace(model.bzdw)) throw new FailedException("Vui lòng nhập kho thuốc.");
                if (string.IsNullOrWhiteSpace(model.zxdw)) throw new FailedException("Vui lòng nhập đơn vị nhỏ nhất.");
                if (string.IsNullOrWhiteSpace(model.ybbz)) throw new FailedException("Vui lòng chọn cờ BHYT.");
                _medicineSvc.SubmitMedicine(model, req.keyValue);
                var t = SubmitEmpowerment(req.p, req.ypCode ?? model.ypCode, model.OrganizeId, req.keyValue, req.UserCode);
                resp.msg = string.IsNullOrWhiteSpace(t)
                    ? "Thao tác thành công."
                    : "Lưu thông tin thuốc thành công,nhưng ủy quyền nhà thuốc/kho thuốc thất bại," + t;
                resp.data = model;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        private string SubmitEmpowerment(List<string> p, string ypCode, string organizeId, int? keyValue, string userCode)
        {
            var epds = (p ?? new List<string>())
                .Where(x => !string.IsNullOrWhiteSpace(x) && !x.Equals("false", StringComparison.OrdinalIgnoreCase))
                .Distinct().ToList();
            if (epds.Count == 0 || string.IsNullOrWhiteSpace(ypCode)) return "";
            if (keyValue == null)
            {
                var result = new StringBuilder();
                foreach (var code in epds)
                {
                    result.Append(_deptApp.EmpowermentPharmacyDepartment(new EmpowermentPharmacyDepartmentRequestDto
                    {
                        bmypId = Guid.NewGuid().ToString(),
                        yfbmCode = code,
                        Ypdm = ypCode,
                        OrganizeId = organizeId,
                        Ypkw = "",
                        Zcxh = "",
                        px = null,
                        Pxfs1 = "",
                        Pxfs2 = "",
                        Kcsx = 0,
                        Kcxx = 0,
                        Jhd = 0,
                        Jhl = 0,
                        Ypsxdm = null,
                        Sysx = 0,
                        Ylsx = 0,
                        zt = "1",
                        CreateTime = DateTime.Now,
                        CreatorCode = userCode,
                        LastModifierCode = "",
                        LastModifyTime = null,
                        Timestamp = DateTime.Now,
                    }));
                }
                return result.ToString();
            }
            var request = new EmpowermentPharmacyDepartmentAndRemoveOldRequestDto
            {
                epds = epds.Select(code => new EmpowermentPharmacyDepartment
                {
                    bmypId = Guid.NewGuid().ToString(),
                    yfbmCode = code,
                    Ypdm = ypCode,
                    OrganizeId = organizeId,
                    Ypkw = "",
                    Zcxh = "",
                    px = null,
                    Pxfs1 = "",
                    Pxfs2 = "",
                    Kcsx = 0,
                    Kcxx = 0,
                    Jhd = 0,
                    Jhl = 0,
                    Ypsxdm = null,
                    Sysx = 0,
                    Ylsx = 0,
                    zt = "1",
                    CreateTime = DateTime.Now,
                    CreatorCode = userCode,
                    LastModifierCode = "",
                    LastModifyTime = null,
                }).ToList(),
                Timestamp = DateTime.Now,
            };
            return _deptApp.EmpowermentPharmacyDepartmentAndRemoveOld(request);
        }

        [HttpPost("GetPcSelectJson")]
        [DefaultAuthorize]
        public IActionResult GetPcSelectJson([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _baseSvc.GetOrderFrequencyList(req.OrganizeId)
                    .Select(x => new { id = x.yzpcCode, text = x.yzpcmc }).ToList();
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetKssById")]
        [DefaultAuthorize]
        public IActionResult GetKssById([FromBody] LookupRequest par)
        {
            var response = CommonExecute<LookupRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _baseSvc.GetKssInfo(req.Id, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetAllYfbm")]
        [DefaultAuthorize]
        public IActionResult GetAllYfbm([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                // Gốc trả double-encoded JSON; API trả mảng thật (chuẩn hóa tầng API).
                resp.data = _deptBaseSvc.GetEffectiveList(req.OrganizeId, null);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetEmpowermentPharmacyDepartment")]
        [DefaultAuthorize]
        public IActionResult GetEmpowermentPharmacyDepartment([FromBody] LookupRequest par)
        {
            var response = CommonExecute<LookupRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _deptSvc.SelectEmpowermentYfbmByYp(req.ypId, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetItemDetailsByCode")]
        [DefaultAuthorize]
        public IActionResult GetItemDetailsByCode([FromBody] LookupRequest par)
        {
            var response = CommonExecute<LookupRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _medicineSvc.GetTradePricePlus(req.name);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetUsageFloat")]
        [DefaultAuthorize]
        public IActionResult GetUsageFloat([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _medicineSvc.GetUsageFloat(req.keyword);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetListSelectJson")]
        [DefaultAuthorize]
        public IActionResult GetListSelectJson([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _baseSvc.GetValidList(req.keyword);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetSelectJson")]
        [DefaultAuthorize]
        public IActionResult GetSelectJson([FromBody] LookupRequest par)
        {
            var response = CommonExecute<LookupRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _baseSvc.GetValidListByItemCode(req.code, "")
                    .Select(x => new { id = x.Code, text = x.Name }).ToList();
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetTreeSelectJson")]
        [DefaultAuthorize]
        public IActionResult GetTreeSelectJson([FromBody] LookupRequest par)
        {
            var response = CommonExecute<LookupRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _baseSvc.GetsfdlValidList(req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetypjxListSelectJson")]
        [DefaultAuthorize]
        public IActionResult GetypjxListSelectJson([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _baseSvc.GetypjxValidList(req.keyword);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetypdwListSelectJson")]
        [DefaultAuthorize]
        public IActionResult GetypdwListSelectJson([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _baseSvc.GetypdwValidList(req.keyword);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetFloatingYPXXJson")]
        [DefaultAuthorize]
        public IActionResult GetFloatingYPXXJson([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _medicineSvc.GetYbMedicineList(req.OrganizeId, req.keyword);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetYbName")]
        [DefaultAuthorize]
        public IActionResult GetYbName([FromBody] LookupRequest par)
        {
            var response = CommonExecute<LookupRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _medicineSvc.GetYbName(req.OrganizeId, req.lx, req.keyword);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetFloatingYPXNHXXJson")]
        [DefaultAuthorize]
        public IActionResult GetFloatingYPXNHXXJson([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _medicineSvc.GetYbXNHMedicineList(req.keyword);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }
    }
}
