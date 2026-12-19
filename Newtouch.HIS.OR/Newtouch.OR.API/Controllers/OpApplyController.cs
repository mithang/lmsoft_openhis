using System;
using Microsoft.AspNetCore.Mvc;
using Newtouch.OR.API.Envelope;
using Newtouch.OR.API.Services;
using Newtouch.OR.ManageSystem.Domain.DTO;
using Newtouch.OR.ManageSystem.Domain.DTO.InputDto;
using Newtouch.OR.ManageSystem.Domain.Entity;
using Newtouch.OR.ManageSystem.Domain.IDomainServices;
using Newtouch.OR.ManageSystem.Domain.IRepository;
using Newtouch.OR.ManageSystem.Infrastructure;

namespace Newtouch.OR.API.Controllers
{
    /// <summary>
    /// dot-152: bọc nguyên action nghiệp vụ OpApplyController OR Web
    /// (GetPatGridList/GetPatInfo/GetGridListOP/GetFormJson/SubmitForm/
    /// SubmitForm1/DeleteApply/DeleteApplyExtend + lookup bq/op/staff/anes).
    /// Cùng domain service/repo gốc, copy nguyên validation/guard G23;
    /// UserIdentity.rygh của Web thay bằng req.rygh (BFF lấy từ session thật),
    /// OrganizeId thay bằng req.OrganizeId. Error(...) -> FailedException.
    /// View-only (Index/ApplyCard/ApplyOPDetail/ApplyIndex/OpApplyCard)
    /// không bọc — Next.js tự dựng trang.
    /// </summary>
    [ApiController]
    [Route("api/OpApply")]
    [DefaultAuthorize]
    public class OpApplyController : ApiControllerBase
    {
        private readonly IOPApplyDmnService _applyDmnService;
        private readonly ICommonDmnService _commonDmnService;
        private readonly IORApplyInfoRepo _applyInfoRepo;
        private readonly IORApplyInfoExpandRepo _expandRepo;

        public OpApplyController(TokenStore tokenStore, IOPApplyDmnService applyDmnService,
            ICommonDmnService commonDmnService, IORApplyInfoRepo applyInfoRepo,
            IORApplyInfoExpandRepo expandRepo) : base(tokenStore)
        {
            _applyDmnService = applyDmnService;
            _commonDmnService = commonDmnService;
            _applyInfoRepo = applyInfoRepo;
            _expandRepo = expandRepo;
        }

        public class PatRequest : ParityRequest
        {
            public string bq { get; set; }
            public string zyh { get; set; }
            public string sqlx { get; set; }
            public string code { get; set; }
            public string ssmcn { get; set; }
        }

        public class SubmitRequest : ParityRequest
        {
            public OpApplySubmitDTO entity { get; set; }
        }

        public class Submit1Request : ParityRequest
        {
            public OpApplyDTO entity { get; set; }
            public string datas { get; set; }
        }

        [HttpPost("Getbqlist")]
        public IActionResult Getbqlist([FromBody] PatRequest req) =>
            CreateResponse(CommonExecute<PatRequest, DefaultResponse>((r, resp) =>
            {
                resp.data = _commonDmnService.GetBqlist(r.code, r.OrganizeId, null);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetOplist")]
        public IActionResult GetOplist([FromBody] PatRequest req) =>
            CreateResponse(CommonExecute<PatRequest, DefaultResponse>((r, resp) =>
            {
                resp.data = _commonDmnService.GetOplist(r.code, r.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetStafflist")]
        public IActionResult GetStafflist([FromBody] PatRequest req) =>
            CreateResponse(CommonExecute<PatRequest, DefaultResponse>((r, resp) =>
            {
                resp.data = _commonDmnService.GetStafflist(r.code, r.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetAneslist")]
        public IActionResult GetAneslist([FromBody] PatRequest req) =>
            CreateResponse(CommonExecute<PatRequest, DefaultResponse>((r, resp) =>
            {
                resp.data = _commonDmnService.GetAneslistlist(r.code, r.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetPatGridList")]
        public IActionResult GetPatGridList([FromBody] PatRequest req) =>
            CreateResponse(CommonExecute<PatRequest, DefaultResponse>((r, resp) =>
            {
                var pat = _applyDmnService.GetPatList(r.keyword, null, r.bq, r.rygh, r.OrganizeId, 1);
                resp.data = new { rows = pat, total = pat.Count, page = 1, records = pat.Count };
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetPatInfo")]
        public IActionResult GetPatInfo([FromBody] PatRequest req) =>
            CreateResponse(CommonExecute<PatRequest, DefaultResponse>((r, resp) =>
            {
                // dot-1698: zyh va keyword deu rong thi GetPatList bo loc
                // benh nhan va pat[0] la benh nhan DAU TIEN trong khu cua
                // nhan vien (sai benh nhan); FE bat buoc zyh, endpoint doc
                // truc tiep thi khong. Tra null nhu khong tim thay, nhu
                // GetGridListOP guard zyh rong ke ben. Chi doc.
                if (string.IsNullOrWhiteSpace(r.zyh) && string.IsNullOrWhiteSpace(r.keyword))
                {
                    resp.data = null;
                    resp.code = ResponseResultCode.SUCCESS;
                    return;
                }
                var pat = _applyDmnService.GetPatList(r.keyword, r.zyh, r.bq, r.rygh, r.OrganizeId, 1);
                resp.data = pat.Count > 0 ? (object)pat[0] : null;
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetGridListOP")]
        public IActionResult GetGridListOP([FromBody] PatRequest req) =>
            CreateResponse(CommonExecute<PatRequest, DefaultResponse>((r, resp) =>
            {
                if (string.IsNullOrWhiteSpace(r.zyh))
                {
                    resp.data = new { rows = new object[0], total = 0, page = 1, records = 0 };
                    resp.code = ResponseResultCode.SUCCESS;
                    return;
                }
                var oplist = _applyDmnService.GetOpApplybyzyh(r.zyh, r.sqlx, r.OrganizeId);
                // dot-1682: records truoc day hardcode 1 (ke thua Web goc)
                // trong khi total=Count; FE GridPanel lay records||total
                // lam tong dong nen luon hien "Tong 1 dong"/1 trang du
                // nhieu don. records=Count nhu GetPatGridList ke ben.
                resp.data = new { rows = oplist, page = 1, records = oplist.Count, total = oplist.Count };
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetFormJson")]
        public IActionResult GetFormJson([FromBody] ParityRequest req) =>
            CreateResponse(CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                resp.data = string.IsNullOrWhiteSpace(r.keyValue)
                    ? new OpApplySubmitDTO()
                    : _applyDmnService.GetOpApplybyApplyNo(r.keyValue, r.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("SubmitForm")]
        public IActionResult SubmitForm([FromBody] SubmitRequest req) =>
            CreateResponse(CommonExecute<SubmitRequest, DefaultResponse>((r, resp) =>
            {
                var entity = r.entity ?? new OpApplySubmitDTO();
                if (string.IsNullOrWhiteSpace(entity.zyh))
                    throw new FailedException("Thông tin bệnh nhân không được để trống");
                entity.staffgh = r.rygh;
                if (string.IsNullOrWhiteSpace(entity.OrganizeId)) entity.OrganizeId = r.OrganizeId;
                string applyno = _applyDmnService.SubmitApplyForm(entity, r.keyValue);
                resp.data = new { message = "Gửi đơn thành công", applyno };
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("SubmitForm1")]
        public IActionResult SubmitForm1([FromBody] Submit1Request req) =>
            CreateResponse(CommonExecute<Submit1Request, DefaultResponse>((r, resp) =>
            {
                var entity = r.entity;
                if (entity == null)
                    throw new FailedException("Thông tin chưa đầy đủ, Gửi đơn thất bại.");
                if (string.IsNullOrWhiteSpace(entity.sq_zyh))
                    throw new FailedException("Thông tin bệnh nhân không được để trống");
                if (string.IsNullOrWhiteSpace(entity.staffgh)) entity.staffgh = r.rygh;
                if (string.IsNullOrWhiteSpace(entity.organizeid)) entity.organizeid = r.OrganizeId;
                string applyno = _applyDmnService.SubmitApplyForm(entity, r.keyValue, r.datas);
                if (!string.IsNullOrWhiteSpace(r.keyValue))
                    _expandRepo.DeleteForm(r.keyValue, r.OrganizeId);
                if (entity.ss != null)
                {
                    for (var i = 0; i < entity.ss.Count; i++)
                    {
                        var ssObj = new ORApplyInfoExpandEntity
                        {
                            OrganizeId = entity.organizeid,
                            Applyno = applyno,
                            zyh = entity.sq_zyh,
                            ssmc = entity.ss[i].ssmc,
                            ssdm = entity.ss[i].ssdm,
                            px = i + 1,
                        };
                        _expandRepo.SubmitForm(ssObj, null);
                    }
                }
                resp.data = new { message = $"Gửi đơn thành công, Số đơn đăng ký phẫu thuật:{applyno}", applyno };
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("DeleteApply")]
        public IActionResult DeleteApply([FromBody] PatRequest req) =>
            CreateResponse(CommonExecute<PatRequest, DefaultResponse>((r, resp) =>
            {
                var ety = _applyInfoRepo.FindEntity(p => p.Applyno == r.keyValue && p.OrganizeId == r.OrganizeId && p.zt == "1");
                if (ety == null)
                    throw new FailedException("Không tìm thấy đơn phẫu thuật hợp lệ");
                ety.sqzt = ((int)EnumSqzt.yqx).ToString();
                EntityHelper.Modify(ety, ety.Id);
                _applyInfoRepo.Update(ety);
                resp.data = new { message = "Hủy đơn thành công" };
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("DeleteApplyExtend")]
        public IActionResult DeleteApplyExtend([FromBody] ParityRequest req) =>
            CreateResponse(CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                if (string.IsNullOrWhiteSpace(r.keyValue))
                    throw new FailedException("Không tìm thấy phẫu thuật phụ trợ");
                var exists = _expandRepo.FindEntity(p => p.Applyno == r.keyValue && p.OrganizeId == r.OrganizeId && p.zt == "1");
                if (exists == null)
                    throw new FailedException("Không tìm thấy phẫu thuật phụ trợ");
                _expandRepo.DeleteForm(r.keyValue, r.OrganizeId);
                resp.data = new { message = "Thao tác thành công." };
                resp.code = ResponseResultCode.SUCCESS;
            }, req));
    }
}
