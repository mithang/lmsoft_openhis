using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Domain.IDomainServices.PharmacyDrugStorage;
using Newtouch.HIS.Domain.ValueObjects.PharmacyDrugStorage;
using Newtouch.PDS.API.Envelope;
using Newtouch.PDS.API.Services;

namespace Newtouch.PDS.API.Controllers
{
    /// <summary>
    /// dot-150: bọc AntibioticTypeController của PDS Web (7 action) — cùng
    /// domain service ISysMedicineAntibioticTypeDmnService, cùng validation +
    /// merge-skip-null + bảo vệ tổ chức của bản Web (G37). Xóa là xóa mềm zt=0.
    /// </summary>
    [ApiController]
    [Route("api/AntibioticType")]
    public class AntibioticTypeController : ApiControllerBase
    {
        private readonly ISysMedicineAntibioticTypeDmnService _svc;

        public AntibioticTypeController(TokenStore tokenStore, ISysMedicineAntibioticTypeDmnService svc)
            : base(tokenStore)
        {
            _svc = svc;
        }

        public class ListRequest : ParityRequest
        {
            public string typelevel { get; set; }
            public string parentId { get; set; }
        }

        public class IdRequest : ParityRequest
        {
            public string Id { get; set; }
            public string parentId { get; set; }
        }

        public class SubmitRequest : ParityRequest
        {
            public SysMedicineAntibioticTypeVO entity { get; set; }
        }

        [HttpPost("SelectGridList")]
        [DefaultAuthorize]
        public IActionResult SelectGridList([FromBody] ListRequest par)
        {
            var response = CommonExecute<ListRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _svc.GetValidListByOrg(req.OrganizeId, req.typelevel, req.parentId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetById")]
        [DefaultAuthorize]
        public IActionResult GetById([FromBody] IdRequest par)
        {
            var response = CommonExecute<IdRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _svc.GetById(req.OrganizeId, req.Id);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetSelectJson")]
        [DefaultAuthorize]
        public IActionResult GetSelectJson([FromBody] IdRequest par)
        {
            var response = CommonExecute<IdRequest, DefaultResponse>((req, resp) =>
            {
                var data = _svc.GetListByParentId(req.OrganizeId, req.parentId);
                resp.data = data.Select(item => new { id = item.Id + "|" + item.qxjb, text = item.typeName }).ToList();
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
                var input = req.entity ?? new SysMedicineAntibioticTypeVO();
                // Validation + merge đúng bản Web (G37 F37-3 / G37-POST1).
                var isCreate = string.IsNullOrEmpty(input.Id);
                var typeName = input.typeName == null ? null : input.typeName.Trim();
                if (typeName != null)
                {
                    if (string.IsNullOrEmpty(typeName)) throw new FailedException("Tên loại kháng sinh không được để trống");
                    if (typeName.Length > 50) throw new FailedException("Tên loại kháng sinh tối đa 50 ký tự");
                }
                else if (isCreate) throw new FailedException("Tên loại kháng sinh không được để trống");
                var typelevel = input.typelevel == null ? null : input.typelevel.Trim();
                if (typelevel != null)
                {
                    if (string.IsNullOrEmpty(typelevel)) throw new FailedException("Cấp loại không được để trống");
                    if (typelevel.Length > 2) throw new FailedException("Cấp loại tối đa 2 ký tự");
                }
                else if (isCreate) throw new FailedException("Cấp loại không được để trống");
                if (input.qxjb != null && input.qxjb.Length > 2) throw new FailedException("Cấp quyền tối đa 2 ký tự");
                if (input.qxjbmc != null && input.qxjbmc.Length > 50) throw new FailedException("Tên cấp quyền tối đa 50 ký tự");
                if (input.parentId != null && input.parentId.Length > 50) throw new FailedException("Mã cấp trên tối đa 50 ký tự");

                if (!isCreate)
                {
                    var existing = _svc.GetById(req.OrganizeId, input.Id);
                    if (existing == null) throw new FailedException("Không tìm thấy loại kháng sinh cần sửa");
                    if (existing.OrganizeId != req.OrganizeId) throw new FailedException("Không có quyền sửa loại kháng sinh của tổ chức khác");
                    if (typeName != null) existing.typeName = typeName;
                    if (typelevel != null) existing.typelevel = typelevel;
                    if (input.qxjb != null) existing.qxjb = input.qxjb;
                    if (input.qxjbmc != null) existing.qxjbmc = input.qxjbmc;
                    if (input.parentId != null) existing.parentId = input.parentId;
                    _svc.SubmitForm(existing);
                    resp.data = existing;
                }
                else
                {
                    input.typeName = typeName;
                    input.typelevel = typelevel;
                    input.OrganizeId = req.OrganizeId;
                    input.zt = "1";
                    _svc.SubmitForm(input);
                    resp.data = input;
                }
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("DeleteData")]
        [DefaultAuthorize]
        public IActionResult DeleteData([FromBody] IdRequest par)
        {
            var response = CommonExecute<IdRequest, DefaultResponse>((req, resp) =>
            {
                var entity = _svc.GetById(req.OrganizeId, req.Id);
                if (entity == null) throw new FailedException("Không tìm thấy loại kháng sinh cần xóa");
                entity.zt = "0";
                _svc.SubmitForm(entity);
                resp.data = entity;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }
    }
}
