using Microsoft.AspNetCore.Mvc;
using Newtouch.OR.API.Envelope;
using Newtouch.OR.API.Services;
using Newtouch.OR.ManageSystem.Domain.Entity;
using Newtouch.OR.ManageSystem.Domain.IRepository;

namespace Newtouch.OR.API.Controllers
{
    /// <summary>
    /// dot-152: bọc nguyên action nghiệp vụ (không view) của các controller
    /// danh mục OR Web (OPAnesthesia/OPStaff/OpNotchGrade/OpOperation/OpRoom):
    /// cùng repo gốc, cùng guard xóa theo cơ sở (G23/G24); Error(...) của Web
    /// thành FailedException (envelope FAIL), Success thành resp.data.
    /// OrganizeId lấy từ BFF session (req.OrganizeId), không tin client browser.
    /// </summary>

    [ApiController]
    [Route("api/OPAnesthesia")]
    [DefaultAuthorize]
    public class OPAnesthesiaController : ApiControllerBase
    {
        private readonly IORAnesthesiaRepo _repo;
        public OPAnesthesiaController(TokenStore tokenStore, IORAnesthesiaRepo repo) : base(tokenStore) { _repo = repo; }

        public class SubmitRequest : ParityRequest { public ORAnesthesiaEntity entity { get; set; } }

        [HttpPost("GetGridList")]
        public IActionResult GetGridList([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                var pagination = ParityPaging.ToPagination(r);
                var list = _repo.GetPagintionList(pagination, r.keyword, r.OrganizeId);
                // dot-1682: records/total hardcode 1/1 lam FE hien tong 1 dong;
                // dung PageResult nhu GetPagintionList ke ben (cung repo/pagination).
                resp.data = ParityPaging.PageResult(list, pagination);
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("GetPagintionList")]
        public IActionResult GetPagintionList([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                var pagination = ParityPaging.ToPagination(r);
                var list = _repo.GetPagintionList(pagination, r.keyword, r.OrganizeId);
                resp.data = ParityPaging.PageResult(list, pagination);
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("GetFormJson")]
        public IActionResult GetFormJson([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                // dot-1689: GetFormJson truoc day FindEntity(keyValue) khong
                // loc co so/hieu luc nen doc duoc ban ghi co so khac/da xoa
                // neu biet Id; dung predicate nhu DeleteData cung controller
                // (Id + OrganizeId session + zt=1). Chi doc.
                resp.data = _repo.FindEntity(p => p.Id == r.keyValue && p.OrganizeId == r.OrganizeId && p.zt == "1");
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("submitForm")]
        public IActionResult submitForm([FromBody] SubmitRequest req)
        {
            var response = CommonExecute<SubmitRequest, DefaultResponse>((r, resp) =>
            {
                var entity = r.entity ?? new ORAnesthesiaEntity();
                if (string.IsNullOrWhiteSpace(entity.OrganizeId)) entity.OrganizeId = r.OrganizeId;
                _repo.SubmitForm(entity, r.keyValue);
                resp.data = new { message = "Thao tác thành công." };
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("DeleteData")]
        public IActionResult DeleteData([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                if (string.IsNullOrWhiteSpace(r.keyValue))
                    throw new FailedException("Không tìm thấy phương pháp gây mê");
                var dbEntity = _repo.FindEntity(p => p.Id == r.keyValue && p.OrganizeId == r.OrganizeId && p.zt == "1");
                if (dbEntity == null)
                    throw new FailedException("Không tìm thấy phương pháp gây mê");
                _repo.DeleteForm(r.keyValue);
                resp.data = new { message = "Thao tác thành công." };
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }
    }

    [ApiController]
    [Route("api/OPStaff")]
    [DefaultAuthorize]
    public class OPStaffController : ApiControllerBase
    {
        private readonly IORStaffRepo _repo;
        public OPStaffController(TokenStore tokenStore, IORStaffRepo repo) : base(tokenStore) { _repo = repo; }

        public class SubmitRequest : ParityRequest { public ORStaffEntity entity { get; set; } }

        [HttpPost("GetGridList")]
        public IActionResult GetGridList([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                var pagination = ParityPaging.ToPagination(r);
                var list = _repo.GetPagintionList(pagination, r.keyword, r.OrganizeId);
                // dot-1682: records/total hardcode 1/1 lam FE hien tong 1 dong;
                // dung PageResult nhu GetPagintionList ke ben (cung repo/pagination).
                resp.data = ParityPaging.PageResult(list, pagination);
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("GetPagintionList")]
        public IActionResult GetPagintionList([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                var pagination = ParityPaging.ToPagination(r);
                var list = _repo.GetPagintionList(pagination, r.keyword, r.OrganizeId);
                resp.data = ParityPaging.PageResult(list, pagination);
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("GetFormJson")]
        public IActionResult GetFormJson([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                // dot-1689: GetFormJson truoc day FindEntity(keyValue) khong
                // loc co so/hieu luc nen doc duoc ban ghi co so khac/da xoa
                // neu biet Id; dung predicate nhu DeleteData cung controller
                // (Id + OrganizeId session + zt=1). Chi doc.
                resp.data = _repo.FindEntity(p => p.Id == r.keyValue && p.OrganizeId == r.OrganizeId && p.zt == "1");
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("submitForm")]
        public IActionResult submitForm([FromBody] SubmitRequest req)
        {
            var response = CommonExecute<SubmitRequest, DefaultResponse>((r, resp) =>
            {
                var entity = r.entity ?? new ORStaffEntity();
                if (string.IsNullOrWhiteSpace(entity.OrganizeId)) entity.OrganizeId = r.OrganizeId;
                _repo.SubmitForm(entity, r.keyValue);
                resp.data = new { message = "Thao tác thành công." };
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("DeleteData")]
        public IActionResult DeleteData([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                if (string.IsNullOrWhiteSpace(r.keyValue))
                    throw new FailedException("Không tìm thấy nhân viên phẫu thuật");
                var dbEntity = _repo.FindEntity(p => p.Id == r.keyValue && p.OrganizeId == r.OrganizeId && p.zt == "1");
                if (dbEntity == null)
                    throw new FailedException("Không tìm thấy nhân viên phẫu thuật");
                _repo.DeleteForm(r.keyValue);
                resp.data = new { message = "Thao tác thành công." };
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }
    }

    [ApiController]
    [Route("api/OpNotchGrade")]
    [DefaultAuthorize]
    public class OpNotchGradeController : ApiControllerBase
    {
        private readonly IORNotchGradeRepo _repo;
        public OpNotchGradeController(TokenStore tokenStore, IORNotchGradeRepo repo) : base(tokenStore) { _repo = repo; }

        public class SubmitRequest : ParityRequest { public ORNotchGradeEntity entity { get; set; } }

        [HttpPost("GetGridList")]
        public IActionResult GetGridList([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                var pagination = ParityPaging.ToPagination(r);
                var list = _repo.GetPagintionList(pagination, r.keyword, r.OrganizeId);
                // dot-1682: records/total hardcode 1/1 lam FE hien tong 1 dong;
                // dung PageResult nhu GetPagintionList ke ben (cung repo/pagination).
                resp.data = ParityPaging.PageResult(list, pagination);
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("GetPagintionList")]
        public IActionResult GetPagintionList([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                var pagination = ParityPaging.ToPagination(r);
                var list = _repo.GetPagintionList(pagination, r.keyword, r.OrganizeId);
                resp.data = ParityPaging.PageResult(list, pagination);
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("GetFormJson")]
        public IActionResult GetFormJson([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                // dot-1689: GetFormJson truoc day FindEntity(keyValue) khong
                // loc co so/hieu luc nen doc duoc ban ghi co so khac/da xoa
                // neu biet Id; dung predicate nhu DeleteData cung controller
                // (Id + OrganizeId session + zt=1). Chi doc.
                resp.data = _repo.FindEntity(p => p.Id == r.keyValue && p.OrganizeId == r.OrganizeId && p.zt == "1");
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("submitForm")]
        public IActionResult submitForm([FromBody] SubmitRequest req)
        {
            var response = CommonExecute<SubmitRequest, DefaultResponse>((r, resp) =>
            {
                var entity = r.entity ?? new ORNotchGradeEntity();
                if (string.IsNullOrWhiteSpace(entity.OrganizeId)) entity.OrganizeId = r.OrganizeId;
                _repo.SubmitForm(entity, r.keyValue);
                resp.data = new { message = "Thao tác thành công." };
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("DeleteData")]
        public IActionResult DeleteData([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                if (string.IsNullOrWhiteSpace(r.keyValue))
                    throw new FailedException("Không tìm thấy cấp vết mổ");
                var dbEntity = _repo.FindEntity(p => p.Id == r.keyValue && p.OrganizeId == r.OrganizeId && p.zt == "1");
                if (dbEntity == null)
                    throw new FailedException("Không tìm thấy cấp vết mổ");
                _repo.DeleteForm(r.keyValue);
                resp.data = new { message = "Thao tác thành công." };
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }
    }

    [ApiController]
    [Route("api/OpOperation")]
    [DefaultAuthorize]
    public class OpOperationController : ApiControllerBase
    {
        private readonly IOROperationRepo _repo;
        public OpOperationController(TokenStore tokenStore, IOROperationRepo repo) : base(tokenStore) { _repo = repo; }

        public class SubmitRequest : ParityRequest { public OROperationEntity entity { get; set; } }

        [HttpPost("GetGridList")]
        public IActionResult GetGridList([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                var pagination = ParityPaging.ToPagination(r);
                var list = _repo.GetPagintionList(pagination, r.keyword, r.OrganizeId);
                // dot-1682: records/total hardcode 1/1 lam FE hien tong 1 dong;
                // dung PageResult nhu GetPagintionList ke ben (cung repo/pagination).
                resp.data = ParityPaging.PageResult(list, pagination);
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("GetPagintionList")]
        public IActionResult GetPagintionList([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                var pagination = ParityPaging.ToPagination(r);
                var list = _repo.GetPagintionList(pagination, r.keyword, r.OrganizeId);
                resp.data = ParityPaging.PageResult(list, pagination);
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("GetFormJson")]
        public IActionResult GetFormJson([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                // dot-1689: GetFormJson truoc day FindEntity(keyValue) khong
                // loc co so/hieu luc nen doc duoc ban ghi co so khac/da xoa
                // neu biet Id; dung predicate nhu DeleteData cung controller
                // (Id + OrganizeId session + zt=1). Chi doc.
                resp.data = _repo.FindEntity(p => p.Id == r.keyValue && p.OrganizeId == r.OrganizeId && p.zt == "1");
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("submitForm")]
        public IActionResult submitForm([FromBody] SubmitRequest req)
        {
            var response = CommonExecute<SubmitRequest, DefaultResponse>((r, resp) =>
            {
                var entity = r.entity ?? new OROperationEntity();
                if (string.IsNullOrWhiteSpace(entity.OrganizeId)) entity.OrganizeId = r.OrganizeId;
                _repo.SubmitForm(entity, r.keyValue);
                resp.data = new { message = "Thao tác thành công." };
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("DeleteData")]
        public IActionResult DeleteData([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                if (string.IsNullOrWhiteSpace(r.keyValue))
                    throw new FailedException("Không tìm thấy phẫu thuật");
                var dbEntity = _repo.FindEntity(p => p.Id == r.keyValue && p.OrganizeId == r.OrganizeId && p.zt == "1");
                if (dbEntity == null)
                    throw new FailedException("Không tìm thấy phẫu thuật");
                _repo.DeleteForm(r.keyValue);
                resp.data = new { message = "Thao tác thành công." };
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }
    }

    [ApiController]
    [Route("api/OpRoom")]
    [DefaultAuthorize]
    public class OpRoomController : ApiControllerBase
    {
        private readonly IORRoomRepo _repo;
        public OpRoomController(TokenStore tokenStore, IORRoomRepo repo) : base(tokenStore) { _repo = repo; }

        public class SubmitRequest : ParityRequest { public ORRoomEntity entity { get; set; } }

        [HttpPost("GetGridList")]
        public IActionResult GetGridList([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                var pagination = ParityPaging.ToPagination(r);
                var list = _repo.GetPagintionList(pagination, r.keyword, r.OrganizeId);
                // dot-1682: records/total hardcode 1/1 lam FE hien tong 1 dong;
                // dung PageResult nhu GetPagintionList ke ben (cung repo/pagination).
                resp.data = ParityPaging.PageResult(list, pagination);
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("GetPagintionList")]
        public IActionResult GetPagintionList([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                var pagination = ParityPaging.ToPagination(r);
                var list = _repo.GetPagintionList(pagination, r.keyword, r.OrganizeId);
                resp.data = ParityPaging.PageResult(list, pagination);
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("GetFormJson")]
        public IActionResult GetFormJson([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                // dot-1689: GetFormJson truoc day FindEntity(keyValue) khong
                // loc co so/hieu luc nen doc duoc ban ghi co so khac/da xoa
                // neu biet Id; dung predicate nhu DeleteData cung controller
                // (Id + OrganizeId session + zt=1). Chi doc.
                resp.data = _repo.FindEntity(p => p.Id == r.keyValue && p.OrganizeId == r.OrganizeId && p.zt == "1");
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("submitForm")]
        public IActionResult submitForm([FromBody] SubmitRequest req)
        {
            var response = CommonExecute<SubmitRequest, DefaultResponse>((r, resp) =>
            {
                var entity = r.entity ?? new ORRoomEntity();
                if (string.IsNullOrWhiteSpace(entity.OrganizeId)) entity.OrganizeId = r.OrganizeId;
                _repo.SubmitForm(entity, r.keyValue);
                resp.data = new { message = "Thao tác thành công." };
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }

        [HttpPost("DeleteData")]
        public IActionResult DeleteData([FromBody] ParityRequest req)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                if (string.IsNullOrWhiteSpace(r.keyValue))
                    throw new FailedException("Không tìm thấy phòng phẫu thuật");
                var dbEntity = _repo.FindEntity(p => p.Id == r.keyValue && p.OrganizeId == r.OrganizeId && p.zt == "1");
                if (dbEntity == null)
                    throw new FailedException("Không tìm thấy phòng phẫu thuật");
                _repo.DeleteForm(r.keyValue);
                resp.data = new { message = "Thao tác thành công." };
                resp.code = ResponseResultCode.SUCCESS;
            }, req);
            return CreateResponse(response);
        }
    }
}
