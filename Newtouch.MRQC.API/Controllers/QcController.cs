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

        public QcController(
            TokenStore tokenStore,
            IMrApplyDmnService mrApplyDmn,
            IQcBlzkDmnService qcBlzkDmn,
            ICommonDmnService commonDmn,
            IQcItemDataRepo qcItemDataRepo)
            : base(tokenStore)
        {
            _mrApplyDmn = mrApplyDmn;
            _qcBlzkDmn = qcBlzkDmn;
            _commonDmn = commonDmn;
            _qcItemDataRepo = qcItemDataRepo;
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
        /// </summary>
        [HttpPost("UpdateApplyStatus")]
        [DefaultAuthorize]
        public IActionResult UpdateApplyStatus([FromBody] UpdateApplyStatusRequest par)
        {
            var response = CommonExecute<UpdateApplyStatusRequest, DefaultResponse>((req, resp) =>
            {
                _mrApplyDmn.UpdateApplyStatus(req.shbhlist, req.OrganizeId, req.deptCode, req.userCode);
                resp.data = true;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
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
