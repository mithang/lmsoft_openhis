using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.MRQC.API.Envelope;
using Newtouch.MRQC.API.Requests;
using Newtouch.MRQC.API.Services;
using Newtouch.MRQC.Domain;

namespace Newtouch.MRQC.API.Controllers
{
    /// <summary>
    /// dot-143: endpoint QC cho cổng Next.js web-mrqc, bọc đúng domain
    /// service/repository mà web .NET MRQC gốc gọi (ApplyController,
    /// MedicalCenterController, SysItemController) — cùng dữ liệu, cùng
    /// điều kiện lọc, không viết lại logic nghiệp vụ.
    ///
    /// Xác thực: [DefaultAuthorize] token Redis như Default/Query (BFF lấy
    /// token bằng tài khoản dịch vụ svc-nextjs qua Auth/GetToken, mẫu
    /// CIS.API dot-76). Người dùng thật (userCode/deptCode) do BFF truyền
    /// từ phiên đăng nhập đã kiểm chứng phía server — token dịch vụ không
    /// mang danh tính người dùng, đúng giới hạn đã ghi ở README MRQC.API.
    /// </summary>
    [ApiController]
    [Route("api/Qc")]
    public class QcController : ApiControllerBase
    {
        private readonly IMrApplyDmnService _mrApplyDmn;
        private readonly IQcBlzkDmnService _qcBlzkDmn;
        private readonly ICommonDmnService _commonDmn;
        private readonly IQcItemDataRepo _qcItemDataRepo;
        private readonly IMrApplyRepo _mrApplyRepo;

        public QcController(
            TokenStore tokenStore,
            IMrApplyDmnService mrApplyDmn,
            IQcBlzkDmnService qcBlzkDmn,
            ICommonDmnService commonDmn,
            IQcItemDataRepo qcItemDataRepo,
            IMrApplyRepo mrApplyRepo)
            : base(tokenStore)
        {
            _mrApplyDmn = mrApplyDmn;
            _qcBlzkDmn = qcBlzkDmn;
            _commonDmn = commonDmn;
            _qcItemDataRepo = qcItemDataRepo;
            _mrApplyRepo = mrApplyRepo;
        }

        /// <summary>Apply/GetBlApplyList gốc: {rows,total,page,records}.</summary>
        [HttpPost("GetBlApplyList")]
        [DefaultAuthorize]
        public IActionResult GetBlApplyList([FromBody] GetBlApplyListRequest par)
        {
            var response = CommonExecute<GetBlApplyListRequest, DefaultResponse>((req, resp) =>
            {
                var pagination = new NewtouchHIS.Lib.Base.Model.Pagination
                {
                    page = req.page ?? 1,
                    rows = req.rows ?? 15,
                    sidx = req.sidx,
                    sord = req.sord,
                };
                var rows = _mrApplyDmn.GetBlApplyList(pagination, req.OrganizeId, req.applyStutas ?? "", req.ksrq, req.jsrq);
                resp.data = new
                {
                    rows,
                    total = pagination.total,
                    page = pagination.page,
                    records = pagination.records,
                };
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>
        /// Phần ghi cục bộ của Apply/ApprovalApply gốc. BFF phải gọi Manage
        /// MedicalApplyHandle/ModifyApplyApprove trước (đúng thứ tự gốc:
        /// central trước, cục bộ sau, không transaction xuyên hệ thống).
        ///
        /// dot-470 (partial success): domain UpdateApplyStatus chỉ throw khi
        /// UPDATE 0 dòng; cập nhật được 1 phần danh sách (id không tồn tại /
        /// zt != '1' / khác OrganizeId / token bị domain lọc bỏ im lặng) vẫn
        /// trả data=true. Kiểm tra trước khi ghi: mọi id phân biệt phải khớp
        /// đúng predicate của UPDATE domain (id + OrganizeId + zt='1'), thiếu
        /// bất kỳ id nào thì throw FailedException (envelope FAIL) TRƯỚC khi
        /// ghi — không partial write, caller không nhận thành công giả.
        /// Không lọc ApplyStatus để giữ nguyên khả năng retry/idempotency
        /// của domain (đơn đã duyệt vẫn cập nhật lại được như trước).
        /// </summary>
        [HttpPost("UpdateApplyStatus")]
        [DefaultAuthorize]
        public IActionResult UpdateApplyStatus([FromBody] UpdateApplyStatusRequest par)
        {
            var response = CommonExecute<UpdateApplyStatusRequest, DefaultResponse>((req, resp) =>
            {
                var ids = ParseApplyIds(req.shbhlist);
                var matched = _mrApplyRepo
                    .IQueryable(p => ids.Contains(p.Id) && p.OrganizeId == req.OrganizeId && p.zt == "1")
                    .Select(p => p.Id)
                    .ToList();
                var matchedCount = new HashSet<string>(matched, StringComparer.OrdinalIgnoreCase).Count;
                if (matchedCount != ids.Count)
                {
                    throw new FailedException(
                        "Phê duyệt thất bại, không tìm thấy đủ đơn chờ phê duyệt, vui lòng làm mới danh sách chờ phê duyệt");
                }
                _mrApplyDmn.UpdateApplyStatus(req.shbhlist, req.OrganizeId, req.deptCode, req.userCode);
                resp.data = true;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>
        /// Parse shbhlist đúng cách domain (split ',' + trim + bỏ token rỗng)
        /// nhưng token chứa ký tự ngoài [chữ/số/gạch nối/gạch dưới] thì throw rõ thay vì bị
        /// domain lọc bỏ im lặng. dot-545: cho phép '_' — domain dot-489 đã
        /// bỏ lọc charset + chạy UPDATE trong transaction với rows-check,
        /// nên id hợp lệ chứa '_' phải qua được tới pre-check/domain thay
        /// vì bị guard dot-470 chặn oan; id '_' không có dòng thật vẫn fail
        /// rõ ở pre-check matchedCount phía trên. Distinct không phân biệt
        /// hoa/thường (collation SQL Server mặc định) để id trùng không gây
        /// false-partial.
        /// </summary>
        private static List<string> ParseApplyIds(string shbhlist)
        {
            var tokens = (shbhlist ?? "").Split(new[] { ',' }, StringSplitOptions.RemoveEmptyEntries)
                .Select(s => s.Trim())
                .Where(s => s.Length > 0)
                .ToList();
            if (tokens.Count == 0 || tokens.Any(s => !s.All(c => char.IsLetterOrDigit(c) || c == '-' || c == '_')))
            {
                throw new FailedException(
                    "Phê duyệt thất bại, không tìm thấy đơn chờ phê duyệt, vui lòng làm mới danh sách chờ phê duyệt");
            }
            return tokens.Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        }

        /// <summary>SysItem/GetZkxmList gốc: hạng mục theo BlmbId, sắp Px.</summary>
        [HttpPost("GetZkxmList")]
        [DefaultAuthorize]
        public IActionResult GetZkxmList([FromBody] GetZkxmListRequest par)
        {
            var response = CommonExecute<GetZkxmListRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _qcItemDataRepo.IQueryable()
                    .Where(p => p.BlmbId == req.keyword && p.OrganizeId == req.OrganizeId && p.zt == "1")
                    .OrderBy(p => p.Px).ToList();
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>SysItem/GetItemMXData gốc: 0/1 dòng theo Id.</summary>
        [HttpPost("GetItemMXData")]
        [DefaultAuthorize]
        public IActionResult GetItemMXData([FromBody] QcItemIdRequest par)
        {
            var response = CommonExecute<QcItemIdRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _qcItemDataRepo.IQueryable(p => p.Id == req.Id && p.OrganizeId == req.OrganizeId && p.zt == "1").ToList();
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>MedicalCenter/GetTyzkxm gốc: hạng mục theo loại + từ khóa tên.</summary>
        [HttpPost("GetTyzkxm")]
        [DefaultAuthorize]
        public IActionResult GetTyzkxm([FromBody] GetTyzkxmRequest par)
        {
            var response = CommonExecute<GetTyzkxmRequest, DefaultResponse>((req, resp) =>
            {
                var keyword = req.keyword ?? "";
                resp.data = _qcItemDataRepo.IQueryable(p => p.BlmbId == req.bllx && p.OrganizeId == req.OrganizeId && p.zt == "1" && p.Name.Contains(keyword)).ToList();
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>SysItem/SubmitForm gốc (insert/update theo czlx).</summary>
        [HttpPost("SubmitForm")]
        [DefaultAuthorize]
        public IActionResult SubmitForm([FromBody] SubmitQcItemRequest par)
        {
            var response = CommonExecute<SubmitQcItemRequest, DefaultResponse>((req, resp) =>
            {
                _qcBlzkDmn.SubmitForm(req.item, req.OrganizeId, req.userCode);
                resp.data = true;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>SysItem/ZkDetailDel gốc: xóa cứng theo Id + tổ chức.</summary>
        [HttpPost("ZkDetailDel")]
        [DefaultAuthorize]
        public IActionResult ZkDetailDel([FromBody] QcItemIdRequest par)
        {
            var response = CommonExecute<QcItemIdRequest, DefaultResponse>((req, resp) =>
            {
                _qcItemDataRepo.DeleteForm(req.Id, req.OrganizeId);
                resp.data = true;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>MedicalCenter/Getybbxbldata gốc: hạng mục + điểm đã chấm.</summary>
        [HttpPost("Getybbxbldata")]
        [DefaultAuthorize]
        public IActionResult Getybbxbldata([FromBody] GetScoreDataRequest par)
        {
            var response = CommonExecute<GetScoreDataRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _qcBlzkDmn.Getybbxbldata(req.bllx, req.OrganizeId, req.zyh);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>MedicalCenter/SaveScoreDate gốc: thay toàn bộ điểm của hồ sơ.</summary>
        [HttpPost("SaveScoreDate")]
        [DefaultAuthorize]
        public IActionResult SaveScoreDate([FromBody] SaveScoreRequest par)
        {
            var response = CommonExecute<SaveScoreRequest, DefaultResponse>((req, resp) =>
            {
                _qcBlzkDmn.SaveScoreDate(req.entity, req.OrganizeId, req.userCode, req.bllx, req.blmc, req.zyh);
                resp.data = true;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>SystemManage/Common/GetStaffListByDutyCode gốc.</summary>
        [HttpPost("GetStaffByDutyCode")]
        [DefaultAuthorize]
        public IActionResult GetStaffByDutyCode([FromBody] GetStaffByDutyCodeRequest par)
        {
            var response = CommonExecute<GetStaffByDutyCodeRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _commonDmn.GetStaffByDutyCode(req.OrganizeId, req.dutyCode, req.keyword);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }
    }
}
