using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.PDS.API.Envelope;
using Newtouch.PDS.API.Services;

namespace Newtouch.PDS.API.Controllers
{
    /// <summary>
    /// dot-150: bọc DictionariesController của PDS Web (15 action json):
    /// lý do lãi/lỗ (syyy), cấu hình phát thuốc kho→nhà thuốc (Fypz),
    /// cấu hình phát thuốc cho khoa (KsFypz). Cùng repo + validation G35
    /// của bản Web; Error(...) của Web thành FailedException (envelope FAIL).
    /// Delete là xóa cứng như gốc — UI phải xác nhận trước khi gọi.
    /// </summary>
    [ApiController]
    [Route("api/Dictionaries")]
    public class DictionariesController : ApiControllerBase
    {
        private readonly ISysMedicineProfitLossReasonRepo _syyyRepo;
        private readonly ISysDispensingaConfigRepo _fypzRepo;
        private readonly ISysYpksfypzEntityRepo _ksFypzRepo;

        public DictionariesController(TokenStore tokenStore,
            ISysMedicineProfitLossReasonRepo syyyRepo,
            ISysDispensingaConfigRepo fypzRepo,
            ISysYpksfypzEntityRepo ksFypzRepo)
            : base(tokenStore)
        {
            _syyyRepo = syyyRepo;
            _fypzRepo = fypzRepo;
            _ksFypzRepo = ksFypzRepo;
        }

        public class KeyRequest : ParityRequest
        {
            public string keyValue { get; set; }
            public string yjbmjb { get; set; }
        }

        public class SyyySubmitRequest : ParityRequest
        {
            public SysMedicineProfitLossReasonEntity entity { get; set; }
            public string keyValue { get; set; }
        }

        public class FypzSubmitRequest : ParityRequest
        {
            public SysDispensingaConfigEntity entity { get; set; }
            public string keyValue { get; set; }
        }

        public class KsFypzSubmitRequest : ParityRequest
        {
            public SysYpksfypzEntity entity { get; set; }
            public string keyValue { get; set; }
        }

        // ---- syyy: lý do lãi/lỗ ----
        [HttpPost("GetPagintionGridJson")]
        [DefaultAuthorize]
        public IActionResult GetPagintionGridJson([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                resp.data = ParityPaging.PageResult(_syyyRepo.GetPagintionList(p, req.keyword), p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetSyyyFormJson")]
        [DefaultAuthorize]
        public IActionResult GetSyyyFormJson([FromBody] KeyRequest par)
        {
            var response = CommonExecute<KeyRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _syyyRepo.FindEntity(p => p.syyyId == req.keyValue);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SubmitSyyyForm")]
        [DefaultAuthorize]
        public IActionResult SubmitSyyyForm([FromBody] SyyySubmitRequest par)
        {
            var response = CommonExecute<SyyySubmitRequest, DefaultResponse>((req, resp) =>
            {
                var dto = req.entity ?? new SysMedicineProfitLossReasonEntity();
                var isCreate = string.IsNullOrEmpty(req.keyValue);
                if (isCreate || dto.syyy != null)
                {
                    if (string.IsNullOrWhiteSpace(dto.syyy)) throw new FailedException("Vui lòng nhập lý do lãi lỗ");
                    if (dto.syyy.Length > 100) throw new FailedException("Lý do lãi lỗ tối đa 100 ký tự");
                }
                if (isCreate || dto.sybz != null)
                {
                    if (string.IsNullOrWhiteSpace(dto.sybz)) throw new FailedException("Vui lòng chọn loại lãi lỗ");
                    if (dto.sybz != "0" && dto.sybz != "1") throw new FailedException("Loại lãi lỗ không hợp lệ");
                }
                if (!isCreate && _syyyRepo.FindEntity(p => p.syyyId == req.keyValue) == null)
                    throw new FailedException("Không tìm thấy bản ghi cần sửa");
                if (string.IsNullOrWhiteSpace(dto.CreatorCode)) dto.CreatorCode = req.UserCode;
                if (dto.CreateTime == default(DateTime)) dto.CreateTime = DateTime.Now;
                dto.LastModifierCode = req.UserCode;
                dto.LastModifyTime = DateTime.Now;
                var rows = _syyyRepo.SubmitForm(dto, req.keyValue);
                if (rows <= 0) throw new FailedException("Không tìm thấy bản ghi cần sửa");
                resp.data = dto;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("DeleteSyyyForm")]
        [DefaultAuthorize]
        public IActionResult DeleteSyyyForm([FromBody] KeyRequest par)
        {
            var response = CommonExecute<KeyRequest, DefaultResponse>((req, resp) =>
            {
                if (string.IsNullOrWhiteSpace(req.keyValue)) throw new FailedException("Vui lòng chọn một bản ghi");
                var rows = _syyyRepo.DeleteForm(req.keyValue);
                if (rows <= 0) throw new FailedException("Không tìm thấy bản ghi cần xóa");
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        // ---- Fypz: cấu hình phát thuốc kho -> nhà thuốc ----
        [HttpPost("GetFypzPagintionGridJson")]
        [DefaultAuthorize]
        public IActionResult GetFypzPagintionGridJson([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                resp.data = ParityPaging.PageResult(_fypzRepo.GetPagintionList(p, req.keyword, req.OrganizeId), p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetFypzFormJson")]
        [DefaultAuthorize]
        public IActionResult GetFypzFormJson([FromBody] KeyRequest par)
        {
            var response = CommonExecute<KeyRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _fypzRepo.FindEntity(p => p.Id == req.keyValue);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SubmitFypzForm")]
        [DefaultAuthorize]
        public IActionResult SubmitFypzForm([FromBody] FypzSubmitRequest par)
        {
            var response = CommonExecute<FypzSubmitRequest, DefaultResponse>((req, resp) =>
            {
                var dto = req.entity ?? new SysDispensingaConfigEntity();
                var isCreate = string.IsNullOrEmpty(req.keyValue);
                if (isCreate || dto.ykCode != null)
                {
                    if (string.IsNullOrWhiteSpace(dto.ykCode)) throw new FailedException("Vui lòng chọn kho thuốc");
                    if (dto.ykCode.Length > 50) throw new FailedException("Mã kho thuốc tối đa 50 ký tự");
                    if (!IsYfbmCode(req.OrganizeId, dto.ykCode)) throw new FailedException("Kho thuốc không tồn tại");
                }
                if (isCreate || dto.yfCode != null)
                {
                    if (string.IsNullOrWhiteSpace(dto.yfCode)) throw new FailedException("Vui lòng chọn nhà thuốc");
                    if (dto.yfCode.Length > 50) throw new FailedException("Mã nhà thuốc tối đa 50 ký tự");
                    if (!IsYfbmCode(req.OrganizeId, dto.yfCode)) throw new FailedException("Nhà thuốc không tồn tại");
                }
                string ykCode = dto.ykCode, yfCode = dto.yfCode;
                if (isCreate)
                {
                    dto.OrganizeId = req.OrganizeId;
                }
                else
                {
                    var existing = _fypzRepo.FindEntity(p => p.Id == req.keyValue);
                    if (existing == null) throw new FailedException("Không tìm thấy bản ghi cần sửa");
                    if (existing.OrganizeId != req.OrganizeId) throw new FailedException("Không có quyền sửa bản ghi của tổ chức khác");
                    if (ykCode == null) ykCode = existing.ykCode;
                    if (yfCode == null) yfCode = existing.yfCode;
                    dto.OrganizeId = existing.OrganizeId;
                }
                var dup = isCreate
                    ? _fypzRepo.FindEntity(p => p.ykCode == ykCode && p.yfCode == yfCode && p.OrganizeId == dto.OrganizeId)
                    : _fypzRepo.FindEntity(p => p.ykCode == ykCode && p.yfCode == yfCode && p.OrganizeId == dto.OrganizeId && p.Id != req.keyValue);
                if (dup != null) throw new FailedException("Cấu hình phát thuốc đã tồn tại");
                if (string.IsNullOrWhiteSpace(dto.CreatorCode)) dto.CreatorCode = req.UserCode;
                if (dto.CreateTime == default(DateTime)) dto.CreateTime = DateTime.Now;
                dto.LastModifierCode = req.UserCode;
                dto.LastModifyTime = DateTime.Now;
                var rows = _fypzRepo.SubmitForm(dto, req.keyValue);
                if (rows <= 0) throw new FailedException("Không tìm thấy bản ghi cần sửa");
                resp.data = dto;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("DeleteFypzForm")]
        [DefaultAuthorize]
        public IActionResult DeleteFypzForm([FromBody] KeyRequest par)
        {
            var response = CommonExecute<KeyRequest, DefaultResponse>((req, resp) =>
            {
                if (string.IsNullOrWhiteSpace(req.keyValue)) throw new FailedException("Vui lòng chọn một bản ghi");
                var rows = _fypzRepo.DeleteForm(req.keyValue, req.OrganizeId);
                if (rows <= 0) throw new FailedException("Không tìm thấy bản ghi cần xóa");
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetCodeSelectJson")]
        [DefaultAuthorize]
        public IActionResult GetCodeSelectJson([FromBody] KeyRequest par)
        {
            var response = CommonExecute<KeyRequest, DefaultResponse>((req, resp) =>
            {
                var data = _fypzRepo.GetCodeName(req.OrganizeId, Convert.ToInt32(req.yjbmjb));
                resp.data = ToSelect(data);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetYFYKCodeSelectJson")]
        [DefaultAuthorize]
        public IActionResult GetYFYKCodeSelectJson([FromBody] KeyRequest par)
        {
            var response = CommonExecute<KeyRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = ToSelect(_fypzRepo.GetYFYKCodeName(req.OrganizeId));
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        // ---- KsFypz: cấu hình phát thuốc cho khoa ----
        [HttpPost("GetKsFypzGridJson")]
        [DefaultAuthorize]
        public IActionResult GetKsFypzGridJson([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                resp.data = ParityPaging.PageResult(_ksFypzRepo.GetPagintionList(p, req.keyword, req.OrganizeId), p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetKsFypzFormJson")]
        [DefaultAuthorize]
        public IActionResult GetKsFypzFormJson([FromBody] KeyRequest par)
        {
            var response = CommonExecute<KeyRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _ksFypzRepo.FindEntity(p => p.Id == req.keyValue);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SubmitKsFypzForm")]
        [DefaultAuthorize]
        public IActionResult SubmitKsFypzForm([FromBody] KsFypzSubmitRequest par)
        {
            var response = CommonExecute<KsFypzSubmitRequest, DefaultResponse>((req, resp) =>
            {
                var dto = req.entity ?? new SysYpksfypzEntity();
                var isCreate = string.IsNullOrEmpty(req.keyValue);
                if (isCreate || dto.ksCode != null)
                {
                    if (string.IsNullOrWhiteSpace(dto.ksCode)) throw new FailedException("Vui lòng chọn khoa");
                    if (dto.ksCode.Length > 50) throw new FailedException("Mã khoa tối đa 50 ký tự");
                    if (!IsDepartmentCode(req.OrganizeId, dto.ksCode)) throw new FailedException("Khoa không tồn tại");
                }
                if (isCreate || dto.yfCode != null)
                {
                    if (string.IsNullOrWhiteSpace(dto.yfCode)) throw new FailedException("Vui lòng chọn nhà thuốc");
                    if (dto.yfCode.Length > 50) throw new FailedException("Mã nhà thuốc tối đa 50 ký tự");
                    if (!IsYfbmCode(req.OrganizeId, dto.yfCode)) throw new FailedException("Nhà thuốc không tồn tại");
                }
                string ksCode = dto.ksCode, yfCode = dto.yfCode;
                if (isCreate)
                {
                    dto.OrganizeId = req.OrganizeId;
                }
                else
                {
                    var existing = _ksFypzRepo.FindEntity(p => p.Id == req.keyValue);
                    if (existing == null) throw new FailedException("Không tìm thấy bản ghi cần sửa");
                    if (existing.OrganizeId != req.OrganizeId) throw new FailedException("Không có quyền sửa bản ghi của tổ chức khác");
                    if (ksCode == null) ksCode = existing.ksCode;
                    if (yfCode == null) yfCode = existing.yfCode;
                    dto.OrganizeId = existing.OrganizeId;
                }
                var dup = isCreate
                    ? _ksFypzRepo.FindEntity(p => p.ksCode == ksCode && p.yfCode == yfCode && p.OrganizeId == dto.OrganizeId)
                    : _ksFypzRepo.FindEntity(p => p.ksCode == ksCode && p.yfCode == yfCode && p.OrganizeId == dto.OrganizeId && p.Id != req.keyValue);
                if (dup != null) throw new FailedException("Cấu hình phát thuốc cho khoa đã tồn tại");
                if (string.IsNullOrWhiteSpace(dto.CreatorCode)) dto.CreatorCode = req.UserCode;
                if (dto.CreateTime == default(DateTime)) dto.CreateTime = DateTime.Now;
                var rows = _ksFypzRepo.SubmitForm(dto, req.keyValue);
                if (rows <= 0) throw new FailedException("Không tìm thấy bản ghi cần sửa");
                resp.data = dto;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("DeleteKsFypzForm")]
        [DefaultAuthorize]
        public IActionResult DeleteKsFypzForm([FromBody] KeyRequest par)
        {
            var response = CommonExecute<KeyRequest, DefaultResponse>((req, resp) =>
            {
                if (string.IsNullOrWhiteSpace(req.keyValue)) throw new FailedException("Vui lòng chọn một bản ghi");
                var rows = _ksFypzRepo.DeleteForm(req.keyValue, req.OrganizeId);
                if (rows <= 0) throw new FailedException("Không tìm thấy bản ghi cần xóa");
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetKsCodeSelectJson")]
        [DefaultAuthorize]
        public IActionResult GetKsCodeSelectJson([FromBody] KeyRequest par)
        {
            var response = CommonExecute<KeyRequest, DefaultResponse>((req, resp) =>
            {
                var data = _ksFypzRepo.GetCodeName(req.OrganizeId, Convert.ToInt32(req.yjbmjb));
                resp.data = ToSelect(data);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        private bool IsYfbmCode(string organizeId, string code)
        {
            var list = _fypzRepo.GetYFYKCodeName(organizeId);
            return list != null && list.Any(x => x.code == code);
        }

        private bool IsDepartmentCode(string organizeId, string code)
        {
            var list = _ksFypzRepo.GetCodeName(organizeId, 0);
            return list != null && list.Any(x => x.code == code);
        }

        private static List<object> ToSelect(IEnumerable<Newtouch.HIS.Domain.VO.CodeNameVO> data)
        {
            var list = new List<object> { new { id = "", text = "Chưa chọn" } };
            if (data != null)
            {
                foreach (var item in data) list.Add(new { id = item.code, text = item.name });
            }
            return list;
        }
    }
}
