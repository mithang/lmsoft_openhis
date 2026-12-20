using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Application.Interface;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.PDS.API.Envelope;
using Newtouch.PDS.API.Services;
using Newtouch.PDS.Requset.PharmacyDepartment;
using Newtouch.HIS.Domain.ValueObjects.PharmacyDrugStorage;

namespace Newtouch.PDS.API.Controllers
{
    /// <summary>
    /// Port của api/PharmacyDepartment (bộ phận kho).
    /// SỬA BUG GỐC: cả hai field _sysPharmacyDepartmentDmnService và
    /// _sysPharmacyDepartmentApp ở bản Framework đều được khai báo nhưng không bao giờ
    /// được gán (ctor chỉ nhận IComponentContext) — mọi action gốc đều sẽ NullReference.
    /// Bản Core inject cả hai qua DI nên các action chạy thật.
    /// QA PHASE 2 (API-03/API-04) + dot-245: helper Base SitePdsApiHelper.Request
    /// đã gắn token (F14, mint qua GetTokenbyProxy, TokenType "Base.web") nên
    /// 3 action Empowerment* nay gắn [DefaultAuthorize] như 3 action parity —
    /// trước dot-245 request chỉ cần Timestamp là qua Authorize tới tầng DB
    /// không cần token. Luồng Base → PDS cần verify live sau deploy.
    /// </summary>
    [ApiController]
    [Route("api/PharmacyDepartment")]
    public class PharmacyDepartmentController : ApiControllerBase
    {
        private readonly ISysPharmacyDepartmentDmnService _sysPharmacyDepartmentDmnService;
        private readonly ISysPharmacyDepartmentApp _sysPharmacyDepartmentApp;
        private readonly ISysPharmacyDepartmentBaseDmnService _baseDmnService;
        private readonly ISysOrganizeDmnService _organizeDmnService;

        public PharmacyDepartmentController(TokenStore tokenStore,
            ISysPharmacyDepartmentDmnService sysPharmacyDepartmentDmnService,
            ISysPharmacyDepartmentApp sysPharmacyDepartmentApp,
            ISysPharmacyDepartmentBaseDmnService baseDmnService,
            ISysOrganizeDmnService organizeDmnService)
            : base(tokenStore)
        {
            _sysPharmacyDepartmentDmnService = sysPharmacyDepartmentDmnService;
            _sysPharmacyDepartmentApp = sysPharmacyDepartmentApp;
            _baseDmnService = baseDmnService;
            _organizeDmnService = organizeDmnService;
        }

        // ---- dot-150: bọc PharmacyDepartmentController của PDS Web (3 action) ----
        // 3 action parity này và 3 action Empowerment* ở dưới đều gắn
        // [DefaultAuthorize] như Stock (dot-245).
        public class DeptGridRequest : ParityRequest
        {
            public string organizeId { get; set; }
        }

        public class DeptFormRequest : ParityRequest
        {
            public int? keyValue { get; set; }
        }

        public class DeptSubmitRequest : ParityRequest
        {
            public SysPharmacyDepartmentVO entity { get; set; }
            public int? keyValue { get; set; }
        }

        [HttpPost("GetGridJson")]
        [DefaultAuthorize]
        public IActionResult GetGridJson([FromBody] DeptGridRequest par)
        {
            var response = CommonExecute<DeptGridRequest, DefaultResponse>((req, resp) =>
            {
                var pagination = ParityPaging.ToPagination(req, "CreateTime desc");
                var rows = _baseDmnService.GetPagintionList(pagination, req.organizeId ?? req.OrganizeId, req.keyword);
                resp.data = ParityPaging.PageResult(rows, pagination);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetFormJson")]
        [DefaultAuthorize]
        public IActionResult GetFormJson([FromBody] DeptFormRequest par)
        {
            var response = CommonExecute<DeptFormRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _baseDmnService.GetFormJson(req.OrganizeId, req.keyValue);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("submitForm")]
        [DefaultAuthorize]
        public IActionResult SubmitForm([FromBody] DeptSubmitRequest par)
        {
            var response = CommonExecute<DeptSubmitRequest, DefaultResponse>((req, resp) =>
            {
                var entity = req.entity ?? new SysPharmacyDepartmentVO();
                var keyValue = req.keyValue;
                if (keyValue.HasValue && keyValue.Value > 0)
                {
                    var existing = _baseDmnService.GetFormJson(req.OrganizeId, keyValue);
                    if (existing == null) throw new FailedException("Không tìm thấy bộ phận cần sửa");
                    if (entity.yfbmCode != null && (string.IsNullOrWhiteSpace(entity.yfbmCode) || entity.yfbmCode.Length > 20))
                        throw new FailedException("Mã bộ phận không được để trống và tối đa 20 ký tự");
                    if (entity.yfbmmc != null && (string.IsNullOrWhiteSpace(entity.yfbmmc) || entity.yfbmmc.Length > 50))
                        throw new FailedException("Tên bộ phận không được để trống và tối đa 50 ký tự");
                    if (entity.ksCode != null && (string.IsNullOrWhiteSpace(entity.ksCode) || entity.ksCode.Length > 20))
                        throw new FailedException("Mã khoa không được để trống và tối đa 20 ký tự");
                    if (entity.py != null && (string.IsNullOrWhiteSpace(entity.py) || entity.py.Length > 50))
                        throw new FailedException("Chữ đầu pinyin không được để trống và tối đa 50 ký tự");
                    if (entity.mzzybz != null && entity.mzzybz != "0" && entity.mzzybz != "1" && entity.mzzybz != "2" && entity.mzzybz != "3")
                        throw new FailedException("Cờ ngoại trú/nội trú không hợp lệ");
                    if (entity.yjbmjb != 0 && entity.yjbmjb != 1 && entity.yjbmjb != 2)
                        throw new FailedException("Cấp khoa dược không hợp lệ");
                    if (entity.yfbmCode != null) existing.yfbmCode = entity.yfbmCode;
                    if (entity.yfbmmc != null) existing.yfbmmc = entity.yfbmmc;
                    if (entity.ksCode != null) existing.ksCode = entity.ksCode;
                    if (entity.py != null) existing.py = entity.py;
                    if (entity.mzzybz != null) existing.mzzybz = entity.mzzybz;
                    if (entity.yjbmjb != 0) existing.yjbmjb = entity.yjbmjb;
                    if (entity.px.HasValue) existing.px = entity.px;
                    var zt = MapFlag(entity.zt);
                    if (zt != null) existing.zt = zt;
                    var fybz = MapFlag(entity.fybz);
                    if (fybz != null) existing.fybz = fybz;
                    var ynwbz = MapFlag(entity.ynwbz);
                    if (ynwbz != null) existing.ynwbz = ynwbz;
                    _baseDmnService.submitForm(existing, keyValue);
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
                    if (!_organizeDmnService.IsMedicalOrganize(entity.OrganizeId))
                        throw new FailedException("Vui lòng chọn cơ sở y tế(Bệnh viện hoặc phòng khám)");
                    if (string.IsNullOrWhiteSpace(entity.yfbmCode) || entity.yfbmCode.Length > 20)
                        throw new FailedException("Mã bộ phận không được để trống và tối đa 20 ký tự");
                    if (string.IsNullOrWhiteSpace(entity.yfbmmc) || entity.yfbmmc.Length > 50)
                        throw new FailedException("Tên bộ phận không được để trống và tối đa 50 ký tự");
                    if (string.IsNullOrWhiteSpace(entity.ksCode) || entity.ksCode.Length > 20)
                        throw new FailedException("Mã khoa không được để trống và tối đa 20 ký tự");
                    if (string.IsNullOrWhiteSpace(entity.py) || entity.py.Length > 50)
                        throw new FailedException("Chữ đầu pinyin không được để trống và tối đa 50 ký tự");
                    if (string.IsNullOrWhiteSpace(entity.mzzybz) || (entity.mzzybz != "0" && entity.mzzybz != "1" && entity.mzzybz != "2" && entity.mzzybz != "3"))
                        throw new FailedException("Cờ ngoại trú/nội trú không hợp lệ");
                    if (entity.yjbmjb != 1 && entity.yjbmjb != 2)
                        throw new FailedException("Cấp khoa dược không hợp lệ");
                    entity.zt = MapFlag(entity.zt) ?? "1";
                    entity.fybz = MapFlag(entity.fybz) ?? "1";
                    entity.ynwbz = MapFlag(entity.ynwbz) ?? "1";
                    _baseDmnService.submitForm(entity, keyValue);
                    resp.data = entity;
                }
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

        [HttpPost("EmpowermentPharmacyDepartmentQuery")]
        [DefaultAuthorize]
        public IActionResult EmpowermentPharmacyDepartmentQuery([FromBody] SysPharmacyDepartmentRequestDto par)
        {
            var response = CommonExecute<SysPharmacyDepartmentRequestDto, DefaultResponse>((req, resp) =>
            {
                resp.data = _sysPharmacyDepartmentDmnService.SelectEmpowermentYfbmByYp(req.ypId, req.organizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("EmpowermentPharmacyDepartment")]
        [DefaultAuthorize]
        public IActionResult EmpowermentPharmacyDepartment([FromBody] EmpowermentPharmacyDepartmentRequestDto par)
        {
            var response = CommonExecute<EmpowermentPharmacyDepartmentRequestDto, DefaultResponse>((req, resp) =>
            {
                resp.data = _sysPharmacyDepartmentApp.EmpowermentPharmacyDepartment(req);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("EmpowermentPharmacyDepartmentAndRemoveOld")]
        [DefaultAuthorize]
        public IActionResult EmpowermentPharmacyDepartmentAndRemoveOld([FromBody] EmpowermentPharmacyDepartmentAndRemoveOldRequestDto par)
        {
            var response = CommonExecute<EmpowermentPharmacyDepartmentAndRemoveOldRequestDto, DefaultResponse>((req, resp) =>
            {
                resp.data = _sysPharmacyDepartmentApp.EmpowermentPharmacyDepartmentAndRemoveOld(req);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }
    }
}
