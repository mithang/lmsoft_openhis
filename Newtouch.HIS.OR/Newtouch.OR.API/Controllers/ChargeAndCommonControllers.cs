using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.OR.API.Envelope;
using Newtouch.OR.API.Services;
using Newtouch.OR.ManageSystem.Domain.DTO.InputDto;
using Newtouch.OR.ManageSystem.Domain.IDomainServices;
using Newtouch.OR.ManageSystem.Domain.IRepository;
using Newtouch.OR.ManageSystem.Domain.ValueObjects;

namespace Newtouch.OR.API.Controllers
{
    /// <summary>
    /// dot-152: bọc SysChargeTemplateController + CommonController (Operation)
    /// + SysBaseDataController của OR Web. KHÔNG bọc
    /// SystemManage/Common/GetNewFieldUniqueValueDB (cấm probe/sinh mã).
    /// OrganizeId/UserCode từ req (BFF session). View-only không bọc.
    /// </summary>
    [ApiController]
    [Route("api/SysChargeTemplate")]
    [DefaultAuthorize]
    public class SysChargeTemplateController : ApiControllerBase
    {
        private readonly ISysConfigRepo _sysConfigRepo;
        private readonly ISysChargeItemDmnService _chargeItemDmnService;

        public SysChargeTemplateController(TokenStore tokenStore, ISysConfigRepo sysConfigRepo,
            ISysChargeItemDmnService chargeItemDmnService) : base(tokenStore)
        {
            _sysConfigRepo = sysConfigRepo;
            _chargeItemDmnService = chargeItemDmnService;
        }

        public class SubmitRequest : ParityRequest
        {
            public SysChargeTemplateDto entity { get; set; }
            public string xmListStr { get; set; }
        }

        [HttpPost("ChargeTemplate_GetGridJson")]
        public IActionResult ChargeTemplate_GetGridJson([FromBody] ParityRequest req) =>
            CreateResponse(CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                var opdept = _sysConfigRepo.GetValueByCode("OperationDeptConfig", r.OrganizeId);
                var pagination = ParityPaging.ToPagination(r);
                var list = _chargeItemDmnService.Search(pagination, r.keyword, opdept, r.OrganizeId);
                resp.data = ParityPaging.PageResult(list, pagination);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("ChargeTemplate_SubmitForm")]
        public IActionResult ChargeTemplate_SubmitForm([FromBody] SubmitRequest req) =>
            CreateResponse(CommonExecute<SubmitRequest, DefaultResponse>((r, resp) =>
            {
                var entity = r.entity ?? new SysChargeTemplateDto();
                var opdept = _sysConfigRepo.GetValueByCode("OperationDeptConfig", r.OrganizeId);
                entity.zt = entity.zt == "true" ? "1" : "0";
                entity.OrganizeId = r.OrganizeId;
                entity.ks = string.IsNullOrWhiteSpace(opdept) ? "" : opdept;
                _chargeItemDmnService.ChargeTemplate_SubmitForm(entity, r.xmListStr, r.UserCode);
                resp.data = new { message = "Thao tác thành công." };
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetDicChargeItems")]
        public IActionResult GetDicChargeItems([FromBody] ParityRequest req) =>
            CreateResponse(CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                resp.data = _chargeItemDmnService.GetDicChargeItems(100, r.OrganizeId, "2", r.keyword);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("ChargeTemplate_EditForm_Data")]
        public IActionResult ChargeTemplate_EditForm_Data([FromBody] ParityRequest req) =>
            CreateResponse(CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                SysChargeTemplateInfoVM vm = null;
                if (!string.IsNullOrWhiteSpace(r.keyValue))
                    vm = _chargeItemDmnService.GetSysChargeTemplateInfo(r.keyValue, r.OrganizeId);
                resp.data = vm ?? new SysChargeTemplateInfoVM();
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetChargeTemplateChargeItemList")]
        public IActionResult GetChargeTemplateChargeItemList([FromBody] ParityRequest req) =>
            CreateResponse(CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                resp.data = _chargeItemDmnService.GetChargeTemplateChargeItemList(r.keyValue, r.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));
    }

    [ApiController]
    [Route("api/Common")]
    [DefaultAuthorize]
    public class CommonController : ApiControllerBase
    {
        private readonly ICommonDmnService _commonDmnService;

        public CommonController(TokenStore tokenStore, ICommonDmnService commonDmnService) : base(tokenStore)
        {
            _commonDmnService = commonDmnService;
        }

        public class LookupRequest : ParityRequest
        {
            public string code { get; set; }
            public string[] ssdmData { get; set; }
        }

        [HttpPost("Getbqlist")]
        public IActionResult Getbqlist([FromBody] LookupRequest req) =>
            CreateResponse(CommonExecute<LookupRequest, DefaultResponse>((r, resp) =>
            {
                resp.data = _commonDmnService.GetBqlist(r.code, r.OrganizeId, null);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetOplist")]
        public IActionResult GetOplist([FromBody] LookupRequest req) =>
            CreateResponse(CommonExecute<LookupRequest, DefaultResponse>((r, resp) =>
            {
                resp.data = _commonDmnService.GetOplist(r.code, r.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetOperationAjax")]
        public IActionResult GetOperationAjax([FromBody] LookupRequest req) =>
            CreateResponse(CommonExecute<LookupRequest, DefaultResponse>((r, resp) =>
            {
                string[] ssdmData = !string.IsNullOrWhiteSpace(r.code) ? r.code.Split(',') : null;
                resp.data = FilterOperations(ssdmData, r.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetOperations")]
        public IActionResult GetOperations([FromBody] LookupRequest req) =>
            CreateResponse(CommonExecute<LookupRequest, DefaultResponse>((r, resp) =>
            {
                resp.data = FilterOperations(r.ssdmData, r.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        private List<OperationDicVO> FilterOperations(string[] ssdmData, string organizeId)
        {
            // dot-1682: dicCache goc (Web CommonController.GetOperations)
            // la TOAN danh muc roi loc partial trong bo nho; overload
            // string[] o Infrastructure lai exact-match ssdm IN (...) va
            // nem FailedException khi rong, nen nhanh rong Take(100)
            // khong bao gio toi va tim partial ma/ten chi con exact code.
            // Overload string rong tra toan danh muc zt='1' cua org
            // (tien le ClientsDataController.GetOperations("", org)).
            // Chi doc; payload/key/endpoint nguyen.
            var dicCache = _commonDmnService.GetOperations("", organizeId);
            if (ssdmData == null || ssdmData.Length == 0 || string.IsNullOrWhiteSpace(string.Join(",", ssdmData)))
                return dicCache.Take(100).ToList();
            if (ssdmData.Length == 1)
                return dicCache.Where(p => p.ssdm == ssdmData[0] || p.ssmc == ssdmData[0]
                    || (p.ssdm != null && p.ssdm.Contains(ssdmData[0]))
                    || (p.ssmc != null && p.ssmc.Contains(ssdmData[0]))).ToList();
            return dicCache.Where(p => ssdmData.Contains(p.ssdm)).ToList();
        }

        [HttpPost("GetStafflist")]
        public IActionResult GetStafflist([FromBody] LookupRequest req) =>
            CreateResponse(CommonExecute<LookupRequest, DefaultResponse>((r, resp) =>
            {
                resp.data = _commonDmnService.GetStafflist(r.code, r.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetAneslist")]
        public IActionResult GetAneslist([FromBody] LookupRequest req) =>
            CreateResponse(CommonExecute<LookupRequest, DefaultResponse>((r, resp) =>
            {
                resp.data = _commonDmnService.GetAneslistlist(r.code, r.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetRoomlist")]
        public IActionResult GetRoomlist([FromBody] LookupRequest req) =>
            CreateResponse(CommonExecute<LookupRequest, DefaultResponse>((r, resp) =>
            {
                resp.data = _commonDmnService.GetRoomlist(r.code, r.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetNotchGradelist")]
        public IActionResult GetNotchGradelist([FromBody] LookupRequest req) =>
            CreateResponse(CommonExecute<LookupRequest, DefaultResponse>((r, resp) =>
            {
                resp.data = _commonDmnService.GetNotchGradelist(r.code, r.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));
    }

    [ApiController]
    [Route("api/BaseData")]
    [DefaultAuthorize]
    public class BaseDataController : ApiControllerBase
    {
        private readonly ISysDiagnosisRepo _sysDiagnosisRepo;
        private readonly IOROperationRepo _operationRepo;
        private readonly IORStaffRepo _staffRepo;

        public BaseDataController(TokenStore tokenStore, ISysDiagnosisRepo sysDiagnosisRepo,
            IOROperationRepo operationRepo, IORStaffRepo staffRepo) : base(tokenStore)
        {
            _sysDiagnosisRepo = sysDiagnosisRepo;
            _operationRepo = operationRepo;
            _staffRepo = staffRepo;
        }

        public class BaseDataRequest : ParityRequest
        {
            public string zdlx { get; set; }
            public string ybnhlx { get; set; }
            public bool type { get; set; }
        }

        [HttpPost("GetDiagnosisList")]
        public IActionResult GetDiagnosisList([FromBody] BaseDataRequest req) =>
            CreateResponse(CommonExecute<BaseDataRequest, DefaultResponse>((r, resp) =>
            {
                var ybnhlx = string.IsNullOrEmpty(r.ybnhlx) ? null : r.ybnhlx;
                resp.data = _sysDiagnosisRepo.GetList(r.OrganizeId, r.keyword, r.zdlx, ybnhlx);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetOperationList")]
        public IActionResult GetOperationList([FromBody] BaseDataRequest req) =>
            CreateResponse(CommonExecute<BaseDataRequest, DefaultResponse>((r, resp) =>
            {
                resp.data = _operationRepo.OpList(r.OrganizeId, r.keyword, r.type);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetFloatStaffList")]
        public IActionResult GetFloatStaffList([FromBody] BaseDataRequest req) =>
            CreateResponse(CommonExecute<BaseDataRequest, DefaultResponse>((r, resp) =>
            {
                resp.data = _staffRepo.GetFloatStaffList(r.OrganizeId, r.keyword);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));
    }
}
