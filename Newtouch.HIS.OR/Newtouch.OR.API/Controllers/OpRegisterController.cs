using System;
using System.Collections.Generic;
using Microsoft.AspNetCore.Mvc;
using Newtouch.OR.API.Envelope;
using Newtouch.OR.API.Services;
using Newtouch.OR.ManageSystem.Domain.Entity;
using Newtouch.OR.ManageSystem.Domain.IDomainServices;
using Newtouch.OR.ManageSystem.Domain.IRepository;
using Newtouch.OR.ManageSystem.Domain.ValueObjects;
using Newtouch.OR.ManageSystem.Infrastructure;

namespace Newtouch.OR.API.Controllers
{
    /// <summary>
    /// dot-152: bọc nguyên action nghiệp vụ OpRegisterController OR Web
    /// (GetPagintionListForRegistration/getRegistrationInfo/submitForm/
    /// DeleteData + getStaffRecordList), copy nguyên guard G24.
    /// OrganizeId từ req.OrganizeId (BFF session). View-only không bọc.
    /// </summary>
    [ApiController]
    [Route("api/OpRegister")]
    [DefaultAuthorize]
    public class OpRegisterController : ApiControllerBase
    {
        private readonly ICommonDmnService _commonDmnService;
        private readonly IORRegistrationRepo _registrationRepo;
        private readonly IOPRegisterDmnService _registerDmnService;
        private readonly IORArrangementRepo _arrangementRepo;
        private readonly IOROpStaffRecordRepo _staffRecordRepo;
        private readonly IORApplyInfoExpandRepo _expandRepo;
        private readonly ISysStaffRepo _sysStaff;

        public OpRegisterController(TokenStore tokenStore, ICommonDmnService commonDmnService,
            IORRegistrationRepo registrationRepo, IOPRegisterDmnService registerDmnService,
            IORArrangementRepo arrangementRepo, IOROpStaffRecordRepo staffRecordRepo,
            IORApplyInfoExpandRepo expandRepo, ISysStaffRepo sysStaff) : base(tokenStore)
        {
            _commonDmnService = commonDmnService;
            _registrationRepo = registrationRepo;
            _registerDmnService = registerDmnService;
            _arrangementRepo = arrangementRepo;
            _staffRecordRepo = staffRecordRepo;
            _expandRepo = expandRepo;
            _sysStaff = sysStaff;
        }

        public class ListRequest : ParityRequest
        {
            public string bq { get; set; }
            public string djzt { get; set; }
            public string sqzt { get; set; }
            public string arrangeId { get; set; }
            public string ssxh { get; set; }
        }

        public class SubmitRequest : ParityRequest
        {
            public RegistrationListVO entity { get; set; }
        }

        [HttpPost("GetPagintionListForRegistration")]
        public IActionResult GetPagintionListForRegistration([FromBody] ListRequest req) =>
            CreateResponse(CommonExecute<ListRequest, DefaultResponse>((r, resp) =>
            {
                var pagination = ParityPaging.ToPagination(r);
                var list = _registerDmnService.GetPagintionList(pagination, r.OrganizeId, r.keyword, r.bq, r.djzt);
                resp.data = ParityPaging.PageResult(list, pagination);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("getRegistrationInfo")]
        public IActionResult getRegistrationInfo([FromBody] ListRequest req) =>
            CreateResponse(CommonExecute<ListRequest, DefaultResponse>((r, resp) =>
            {
                if (string.IsNullOrWhiteSpace(r.arrangeId))
                {
                    resp.data = new RegistrationListVO();
                    resp.code = ResponseResultCode.SUCCESS;
                    return;
                }
                var result = _registerDmnService.getRegistrationInfo(r.OrganizeId, r.arrangeId, r.sqzt);
                if (result == null)
                {
                    resp.data = new RegistrationListVO();
                    resp.code = ResponseResultCode.SUCCESS;
                    return;
                }
                result.ss = _expandRepo.getApplyExtendByApplyno(r.OrganizeId, result.applyno);
                if (!string.IsNullOrWhiteSpace(result.zlys1) && string.IsNullOrWhiteSpace(result.zlys1name))
                    result.zlys1name = _sysStaff.GetNameByGh(result.zlys1, r.OrganizeId);
                if (!string.IsNullOrWhiteSpace(result.zlys2) && string.IsNullOrWhiteSpace(result.zlys2name))
                    result.zlys2name = _sysStaff.GetNameByGh(result.zlys2, r.OrganizeId);
                if (!string.IsNullOrWhiteSpace(result.xshs) && string.IsNullOrWhiteSpace(result.xshsname))
                    result.xshsname = _sysStaff.GetNameByGh(result.xshs, r.OrganizeId);
                if (!string.IsNullOrWhiteSpace(result.xhhs) && string.IsNullOrWhiteSpace(result.xhhsname))
                    result.xhhsname = _sysStaff.GetNameByGh(result.xhhs, r.OrganizeId);
                // dot-1674: nhanh chua dang ky SQL chi select c.mzys (ma),
                // khong co mzysname nhu nhanh da dang ky (ryxm rylb='5')
                // nen cot Bac si gay me luon trong du don co mzys. Dien ten
                // theo ma nhu 4 vai tro tren (tien le mzysxm=
                // GetNameByGh(mzys) o OPApplyDmnService.GetOpApplybyApplyNo);
                // mzysname khong duoc doc khi ghi (BuildStaffRecordList
                // chi doc entity.mzys, ten tu suy qua GetStaffNameByGh).
                if (!string.IsNullOrWhiteSpace(result.mzys) && string.IsNullOrWhiteSpace(result.mzysname))
                    result.mzysname = _sysStaff.GetNameByGh(result.mzys, r.OrganizeId);
                resp.data = result;
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("submitForm")]
        public IActionResult submitForm([FromBody] SubmitRequest req) =>
            CreateResponse(CommonExecute<SubmitRequest, DefaultResponse>((r, resp) =>
            {
                var entity = r.entity ?? new RegistrationListVO();
                if (string.IsNullOrWhiteSpace(entity.OrganizeId)) entity.OrganizeId = r.OrganizeId;
                var isEdit = !(string.IsNullOrWhiteSpace(r.keyValue) || r.keyValue == "null");
                ORRegistrationEntity regEntity = null;
                if (isEdit)
                {
                    regEntity = _registrationRepo.FindEntity(r.keyValue);
                    if (regEntity == null || regEntity.OrganizeId != r.OrganizeId || regEntity.zt != "1")
                        throw new FailedException("Không tìm thấy đăng ký phẫu thuật");
                    if (string.IsNullOrWhiteSpace(entity.arrangeId)) entity.arrangeId = regEntity.ArrangeId;
                    if (entity.arrangeId != regEntity.ArrangeId)
                        throw new FailedException("Không thể đổi lịch xếp của đăng ký phẫu thuật");
                }
                if (string.IsNullOrWhiteSpace(entity.arrangeId))
                    throw new FailedException("Không tìm thấy lịch xếp phẫu thuật");
                var arrangement = _arrangementRepo.FindEntity(entity.arrangeId);
                if (arrangement == null || arrangement.OrganizeId != r.OrganizeId || arrangement.zt != "1")
                    throw new FailedException("Không tìm thấy lịch xếp phẫu thuật");
                if (!isEdit && arrangement.sqzt != "2")
                    throw new FailedException("Lịch phẫu thuật đã được đăng ký hoặc đã hủy");
                string ssxh = isEdit
                    ? (string.IsNullOrWhiteSpace(entity.ssxh) ? regEntity.ssxh : entity.ssxh)
                    : EFDBBaseFuncHelper.GetOPSsxh(r.OrganizeId);
                var staffRecordList = BuildStaffRecordList(entity, ssxh, r.OrganizeId);
                // dot-474 (rows-affected): repo trả số dòng SqlSugar ghi;
                // mỗi write đúng 1 dòng (Insert mới/Update theo khóa), 0 dòng
                // nghĩa là không ghi được — fail rõ thay vì success giả.
                // dot-551: cả chuỗi ghi trong 1 transaction OrDb (mẫu
                // OPApplyDmnService) — write sau fail thì write trước
                // rollback thay vì commit dở; guard/đọc/GetOPSsxh cấp số
                // ở trên giữ ngoài transaction.
                RunInTransaction(() =>
                {
                    EnsureWritten(_registrationRepo.SubmitForm(entity, r.keyValue, ssxh),
                        "Lưu đăng ký phẫu thuật không thành công, vui lòng tải lại dữ liệu và thử lại");
                    foreach (var ent in staffRecordList)
                        EnsureWritten(_staffRecordRepo.SubmitForm(ent, ""),
                            "Lưu nhân viên phẫu thuật không thành công, vui lòng tải lại dữ liệu và thử lại");
                    EnsureWritten(_arrangementRepo.UpdateSqzt(entity.arrangeId, "4"),
                        "Cập nhật trạng thái lịch xếp phẫu thuật không thành công, vui lòng tải lại dữ liệu và thử lại");
                });
                resp.data = new { message = "Thao tác thành công.", ssxh };
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("getStaffRecordList")]
        public IActionResult getStaffRecordList([FromBody] SubmitRequest req) =>
            CreateResponse(CommonExecute<SubmitRequest, DefaultResponse>((r, resp) =>
            {
                var entity = r.entity ?? new RegistrationListVO();
                resp.data = BuildStaffRecordList(entity, entity.ssxh, r.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("DeleteData")]
        public IActionResult DeleteData([FromBody] ListRequest req) =>
            CreateResponse(CommonExecute<ListRequest, DefaultResponse>((r, resp) =>
            {
                if (string.IsNullOrWhiteSpace(r.keyValue))
                    throw new FailedException("Không tìm thấy đăng ký phẫu thuật");
                var dbEntity = _registrationRepo.FindEntity(r.keyValue);
                if (dbEntity == null || dbEntity.OrganizeId != r.OrganizeId || dbEntity.zt != "1")
                    throw new FailedException("Không tìm thấy đăng ký phẫu thuật");
                if (string.IsNullOrWhiteSpace(r.arrangeId) || r.arrangeId != dbEntity.ArrangeId)
                    throw new FailedException("Không tìm thấy lịch xếp phẫu thuật");
                var arrangement = _arrangementRepo.FindEntity(r.arrangeId);
                if (arrangement == null || arrangement.OrganizeId != r.OrganizeId || arrangement.zt != "1")
                    throw new FailedException("Không tìm thấy lịch xếp phẫu thuật");
                // dot-551: đọc danh sách staff trước, rồi cả chuỗi xóa/
                // trả sqzt về "2" trong 1 transaction OrDb.
                var list = _staffRecordRepo.getIdBySsxh(dbEntity.ssxh);
                RunInTransaction(() =>
                {
                    EnsureWritten(_arrangementRepo.UpdateSqzt(r.arrangeId, "2"),
                        "Cập nhật trạng thái lịch xếp phẫu thuật không thành công, vui lòng tải lại dữ liệu và thử lại");
                    foreach (var obj in list)
                        EnsureWritten(_staffRecordRepo.DeleteForm(obj.Id),
                            "Xóa nhân viên phẫu thuật không thành công, vui lòng tải lại dữ liệu và thử lại");
                    EnsureWritten(_registrationRepo.DeleteForm(r.keyValue),
                        "Xóa đăng ký phẫu thuật không thành công, vui lòng tải lại dữ liệu và thử lại");
                });
                resp.data = new { message = "Thao tác thành công." };
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        // dot-474: rows <= 0 = write không chạm dòng nào (vd dòng bị xóa/
        // đổi giữa lúc kiểm tra tồn tại và lúc ghi) — không được báo success.
        private static void EnsureWritten(int rows, string message)
        {
            if (rows <= 0) throw new FailedException(message);
        }

        // dot-551: transaction xuyên repo trên connection OrDb dùng chung
        // (RepositoryBase.Db đều là OrDb.GetConnection() của SqlSugarScope
        // tĩnh), đúng mẫu OPApplyDmnService.SubmitApplyForm. Lỗi rollback
        // (đã rollback/connection đóng) không được che exception gốc.
        private static void RunInTransaction(Action writes)
        {
            var db = OrDb.GetConnection();
            db.Ado.BeginTran();
            try
            {
                writes();
                db.Ado.CommitTran();
            }
            catch
            {
                try { db.Ado.RollbackTran(); } catch { /* giữ exception gốc */ }
                throw;
            }
        }

        private string GetStaffNameByGh(string gh, string organizeId)
        {
            var staffList = _commonDmnService.GetStafflist(gh, organizeId);
            if (staffList == null || staffList.Count == 0)
                throw new FailedException("Không tìm thấy nhân viên có mã: " + gh);
            return staffList[0].ryxm;
        }

        private List<OROpStaffRecordEntity> BuildStaffRecordList(RegistrationListVO entity, string ssxh, string organizeId)
        {
            var list = new List<OROpStaffRecordEntity>();
            void Add(string gh, string rylb, int px)
            {
                if (string.IsNullOrWhiteSpace(gh)) return;
                list.Add(new OROpStaffRecordEntity
                {
                    ssxh = ssxh,
                    rylb = rylb,
                    rygh = gh,
                    ryxm = GetStaffNameByGh(gh, organizeId),
                    px = px,
                    zt = "1",
                    OrganizeId = organizeId,
                });
            }
            Add(entity.ysgh, "1", 1);
            Add(entity.zlys1, "2", 1);
            Add(entity.zlys2, "2", 2);
            Add(entity.xhhs, "3", 1);
            Add(entity.xshs, "4", 1);
            Add(entity.mzys, "5", 1);
            return list;
        }
    }
}
