using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.HIS.Domain.IDomainServices.PharmacyDrugStorage;
using Newtouch.HIS.Domain.ValueObjects.PharmacyDrugStorage;
using Newtouch.PDS.API.Envelope;
using Newtouch.PDS.API.Services;

namespace Newtouch.PDS.API.Controllers
{
    /// <summary>
    /// dot-150: bọc PharmacyWindowController của PDS Web (4 action) — cùng
    /// domain service + validation/merge-skip-null/MapFlag của bản Web.
    /// </summary>
    [ApiController]
    [Route("api/PharmacyWindow")]
    public class PharmacyWindowController : ApiControllerBase
    {
        private readonly ISysPharmacyWindowDmnService _windowSvc;
        private readonly ISysOrganizeDmnService _organizeSvc;
        private readonly ISysPharmacyDepartmentBaseDmnService _deptBaseSvc;

        public PharmacyWindowController(TokenStore tokenStore,
            ISysPharmacyWindowDmnService windowSvc,
            ISysOrganizeDmnService organizeSvc,
            ISysPharmacyDepartmentBaseDmnService deptBaseSvc)
            : base(tokenStore)
        {
            _windowSvc = windowSvc;
            _organizeSvc = organizeSvc;
            _deptBaseSvc = deptBaseSvc;
        }

        public class ListRequest : ParityRequest
        {
            public string organizeId { get; set; }
        }

        public class FormRequest : ParityRequest
        {
            public int? keyValue { get; set; }
        }

        public class SubmitRequest : ParityRequest
        {
            public SysPharmacyWindowVO entity { get; set; }
            public int? keyValue { get; set; }
        }

        public class DeptListRequest : ParityRequest
        {
            public string organizeId { get; set; }
            public byte? yjbmjb { get; set; }
        }

        [HttpPost("GetWindowsInformation")]
        [DefaultAuthorize]
        public IActionResult GetWindowsInformation([FromBody] ListRequest par)
        {
            var response = CommonExecute<ListRequest, DefaultResponse>((req, resp) =>
            {
                var pagination = ParityPaging.ToPagination(req, "CreateTime desc");
                var rows = _windowSvc.GetPagintionList(pagination, req.organizeId ?? req.OrganizeId, req.keyword);
                resp.data = ParityPaging.PageResult(rows, pagination);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetFormJson")]
        [DefaultAuthorize]
        public IActionResult GetFormJson([FromBody] FormRequest par)
        {
            var response = CommonExecute<FormRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _windowSvc.GetFormJson(req.OrganizeId, req.keyValue);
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
                var entity = req.entity ?? new SysPharmacyWindowVO();
                var keyValue = req.keyValue;
                if (keyValue.HasValue && keyValue.Value > 0)
                {
                    var existing = _windowSvc.GetFormJson(req.OrganizeId, keyValue);
                    if (existing == null) throw new FailedException("Không tìm thấy cửa sổ cần sửa");
                    if (entity.yfckCode != null && (string.IsNullOrWhiteSpace(entity.yfckCode) || entity.yfckCode.Length > 20))
                        throw new FailedException("Mã cửa sổ không được để trống và tối đa 20 ký tự");
                    if (entity.yfckmc != null && (string.IsNullOrWhiteSpace(entity.yfckmc) || entity.yfckmc.Length > 50))
                        throw new FailedException("Tên cửa sổ không được để trống và tối đa 50 ký tự");
                    if (entity.yfckCode != null) existing.yfckCode = entity.yfckCode;
                    if (entity.yfckmc != null) existing.yfckmc = entity.yfckmc;
                    if (entity.px.HasValue) existing.px = entity.px;
                    var zt = MapFlag(entity.zt);
                    if (zt != null) existing.zt = zt;
                    _windowSvc.submitForm(existing, keyValue);
                    resp.data = existing;
                }
                else
                {
                    // dot-1400: FE Next.js không gửi entity.OrganizeId được (BFF
                    // sanitize chặn khóa identity organizeid ở mọi độ sâu) nên
                    // tạo mới luôn Fail "Vui lòng chọn tổ chức". Điền từ
                    // req.OrganizeId (session BFF/identity) như SysMedicine/
                    // Dictionaries/AntibioticType cùng API; vẫn kiểm tra
                    // IsMedicalOrganize ngay dưới.
                    if (string.IsNullOrWhiteSpace(entity.OrganizeId))
                        entity.OrganizeId = req.OrganizeId;
                    if (string.IsNullOrWhiteSpace(entity.OrganizeId))
                        throw new FailedException("Vui lòng chọn tổ chức");
                    if (!_organizeSvc.IsMedicalOrganize(entity.OrganizeId))
                        throw new FailedException("Vui lòng chọn cơ sở y tế(Bệnh viện hoặc phòng khám)");
                    if (string.IsNullOrWhiteSpace(entity.yfckCode) || entity.yfckCode.Length > 20)
                        throw new FailedException("Mã cửa sổ không được để trống và tối đa 20 ký tự");
                    if (string.IsNullOrWhiteSpace(entity.yfckmc) || entity.yfckmc.Length > 50)
                        throw new FailedException("Tên cửa sổ không được để trống và tối đa 50 ký tự");
                    entity.zt = MapFlag(entity.zt) ?? "1";
                    _windowSvc.submitForm(entity, keyValue);
                    resp.data = entity;
                }
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("PharmacyDepartmentList")]
        [DefaultAuthorize]
        public IActionResult PharmacyDepartmentList([FromBody] DeptListRequest par)
        {
            var response = CommonExecute<DeptListRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _deptBaseSvc.GetList(req.organizeId ?? req.OrganizeId, req.yjbmjb);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        private static string MapFlag(string value)
        {
            if (value == "true" || value == "1") return "1";
            if (value == "false" || value == "0") return "0";
            return null;
        }
    }
}
