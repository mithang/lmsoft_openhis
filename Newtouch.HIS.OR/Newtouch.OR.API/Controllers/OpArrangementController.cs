using System;
using Microsoft.AspNetCore.Mvc;
using Newtouch.OR.API.Envelope;
using Newtouch.OR.API.Services;
using Newtouch.OR.ManageSystem.Domain.DTO;
using Newtouch.OR.ManageSystem.Domain.Entity;
using Newtouch.OR.ManageSystem.Domain.IDomainServices;
using Newtouch.OR.ManageSystem.Domain.IRepository;
using Newtouch.OR.ManageSystem.Domain.ValueObjects;
using Newtouch.OR.ManageSystem.Infrastructure;
using NewtouchHIS.Lib.Base.Extension;

namespace Newtouch.OR.API.Controllers
{
    /// <summary>
    /// dot-152: bọc nguyên action nghiệp vụ OpArrangementController OR Web
    /// (GetGridList/submitForm/getArrangeIdByApplyId/GetArrangeObjByApplyId/
    /// GetApplyInfoByKey/DeleteForm), copy nguyên guard G23/FA-009.
    /// OrganizeId từ req.OrganizeId (BFF session). View-only không bọc.
    /// </summary>
    [ApiController]
    [Route("api/OpArrangement")]
    [DefaultAuthorize]
    public class OpArrangementController : ApiControllerBase
    {
        private readonly IOpArrangementDmnService _arrangementDmnService;
        private readonly IORArrangementRepo _arrangementRepo;
        private readonly IORApplyInfoRepo _applyInfoRepo;
        private readonly IORApplyInfoExpandRepo _expandRepo;
        private readonly ISysStaffRepo _sysStaff;

        public OpArrangementController(TokenStore tokenStore, IOpArrangementDmnService arrangementDmnService,
            IORArrangementRepo arrangementRepo, IORApplyInfoRepo applyInfoRepo,
            IORApplyInfoExpandRepo expandRepo, ISysStaffRepo sysStaff) : base(tokenStore)
        {
            _arrangementDmnService = arrangementDmnService;
            _arrangementRepo = arrangementRepo;
            _applyInfoRepo = applyInfoRepo;
            _expandRepo = expandRepo;
            _sysStaff = sysStaff;
        }

        public class GridRequest : ParityRequest
        {
            public QueryArrangeDto queryParams { get; set; }
        }

        public class SubmitRequest : ParityRequest
        {
            public ORArrangementEntity entity { get; set; }
        }

        public class ApplyIdRequest : ParityRequest
        {
            public string ApplyId { get; set; }
        }

        [HttpPost("GetGridList")]
        public IActionResult GetGridList([FromBody] GridRequest req) =>
            CreateResponse(CommonExecute<GridRequest, DefaultResponse>((r, resp) =>
            {
                var dto = r.queryParams ?? new QueryArrangeDto();
                if (dto.ksrq != null)
                    dto.ksrq = string.Format("{0:yyyy-MM-dd HH:mm:ss.fff}", dto.ksrq).ToDate();
                if (dto.jsrq != null)
                    dto.jsrq = string.Format("{0:yyyy-MM-dd HH:mm:ss.fff}", dto.jsrq).ToDate();
                if (string.IsNullOrWhiteSpace(dto.orgId)) dto.orgId = r.OrganizeId;
                var list = _arrangementDmnService.GetArrangeList(dto);
                resp.data = new { rows = list, total = list.Count, page = 1, records = list.Count };
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("submitForm")]
        public IActionResult submitForm([FromBody] SubmitRequest req) =>
            CreateResponse(CommonExecute<SubmitRequest, DefaultResponse>((r, resp) =>
            {
                var entity = r.entity ?? new ORArrangementEntity();
                if (string.IsNullOrWhiteSpace(entity.OrganizeId)) entity.OrganizeId = r.OrganizeId;
                var applyId = r.keyValue;
                if (string.IsNullOrWhiteSpace(applyId))
                    throw new FailedException("Không tìm thấy đơn phẫu thuật hợp lệ");
                var apply = _applyInfoRepo.FindEntity(p => p.Id == applyId && p.OrganizeId == r.OrganizeId && p.zt == "1");
                if (apply == null)
                    throw new FailedException("Không tìm thấy đơn phẫu thuật hợp lệ");
                if (apply.sqzt == ((int)EnumSqzt.yqx).ToString())
                    throw new FailedException("Đơn phẫu thuật đã bị hủy, không thể sắp xếp!");
                if (!string.IsNullOrEmpty(entity.oproom) && entity.oproom.Length > 20)
                    throw new FailedException("Phòng mổ tối đa 20 ký tự");
                if (!string.IsNullOrEmpty(entity.oporder) && entity.oporder.Length > 2)
                    throw new FailedException("Thứ tự mổ tối đa 2 ký tự");
                var arrangeId = _arrangementDmnService.getArrangeIdByApplyId(applyId, r.OrganizeId);
                // dot-474 (rows-affected): repo trả số dòng SqlSugar ghi;
                // mỗi write đúng 1 dòng (Insert mới/Update theo khóa), 0 dòng
                // nghĩa là không ghi được — fail rõ thay vì success giả.
                // dot-551: cả chuỗi ghi trong 1 transaction OrDb (mẫu
                // OPApplyDmnService) — write sau fail thì write trước
                // rollback thay vì commit dở; guard/đọc ở trên giữ ngoài.
                RunInTransaction(() =>
                {
                    EnsureWritten(_arrangementRepo.SubmitForm(entity, applyId, arrangeId),
                        "Lưu lịch xếp phẫu thuật không thành công, vui lòng tải lại dữ liệu và thử lại");
                    EnsureWritten(_applyInfoRepo.UpdateSqzt(applyId, "2"),
                        "Cập nhật trạng thái đơn phẫu thuật không thành công, vui lòng tải lại dữ liệu và thử lại");
                });
                resp.data = new { message = "Thao tác thành công." };
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("getArrangeIdByApplyId")]
        public IActionResult getArrangeIdByApplyId([FromBody] ApplyIdRequest req) =>
            CreateResponse(CommonExecute<ApplyIdRequest, DefaultResponse>((r, resp) =>
            {
                resp.data = new { arrangeId = _arrangementDmnService.getArrangeIdByApplyId(r.ApplyId, r.OrganizeId) };
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetArrangeObjByApplyId")]
        public IActionResult GetArrangeObjByApplyId([FromBody] ApplyIdRequest req) =>
            CreateResponse(CommonExecute<ApplyIdRequest, DefaultResponse>((r, resp) =>
            {
                if (string.IsNullOrWhiteSpace(r.ApplyId))
                {
                    resp.data = new ArrangeListVO();
                    resp.code = ResponseResultCode.SUCCESS;
                    return;
                }
                var result = _arrangementDmnService.GetArrangeObjByApplyId(r.ApplyId, r.OrganizeId);
                if (result == null)
                {
                    resp.data = new ArrangeListVO();
                    resp.code = ResponseResultCode.SUCCESS;
                    return;
                }
                if (!string.IsNullOrWhiteSpace(result.zlys1) && string.IsNullOrWhiteSpace(result.zlys1name))
                    result.zlys1name = _sysStaff.GetNameByGh(result.zlys1, r.OrganizeId);
                if (!string.IsNullOrWhiteSpace(result.zlys2) && string.IsNullOrWhiteSpace(result.zlys2name))
                    result.zlys2name = _sysStaff.GetNameByGh(result.zlys2, r.OrganizeId);
                if (!string.IsNullOrWhiteSpace(result.xshs) && string.IsNullOrWhiteSpace(result.xshsname))
                    result.xshsname = _sysStaff.GetNameByGh(result.xshs, r.OrganizeId);
                if (!string.IsNullOrWhiteSpace(result.xhhs) && string.IsNullOrWhiteSpace(result.xhhsname))
                    result.xhhsname = _sysStaff.GetNameByGh(result.xhhs, r.OrganizeId);
                resp.data = result;
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("GetApplyInfoByKey")]
        public IActionResult GetApplyInfoByKey([FromBody] ParityRequest req) =>
            CreateResponse(CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                var applyVO = new ApplyVO();
                var entity = _arrangementDmnService.GetApplyInfoByKey(r.keyValue, r.OrganizeId);
                if (entity == null)
                {
                    resp.data = applyVO;
                    resp.code = ResponseResultCode.SUCCESS;
                    return;
                }
                if (entity.sqzt == null) entity.sqzt = "1";
                entity.sqzt = ((EnumSqzt)int.Parse(entity.sqzt)).GetDescription();
                applyVO.AnesCode = entity.AnesCode;
                applyVO.Applyno = entity.Applyno;
                applyVO.bq = entity.bq;
                applyVO.ch = entity.ch;
                applyVO.CreateTime = entity.CreateTime;
                applyVO.CreatorCode = entity.CreatorCode;
                applyVO.csrq = entity.csrq;
                applyVO.Id = entity.Id;
                applyVO.isgl = entity.isgl;
                applyVO.ks = entity.ks;
                applyVO.LastModifierCode = entity.LastModifierCode;
                applyVO.LastModifyTime = entity.LastModifyTime;
                applyVO.mzys = entity.mzys;
                // dot-1357: dien ten bac si gay me tu Sys_Staff theo ma mzys,
                // cung cach zlys/xhhs o GetArrangeObjByApplyId va mzysxm o
                // OPApplyDmnService.GetOpApplybyApplyNo. mzys rong -> giu null;
                // khong khop nhan vien -> GetNameByGh tra null (null-safe).
                if (!string.IsNullOrWhiteSpace(entity.mzys))
                    applyVO.mzysName = _sysStaff.GetNameByGh(entity.mzys, r.OrganizeId);
                applyVO.OrganizeId = entity.OrganizeId;
                applyVO.ryrq = entity.ryrq;
                applyVO.sfz = entity.sfz;
                applyVO.sqzt = entity.sqzt;
                applyVO.ss = _expandRepo.getApplyExtendByApplyno(r.OrganizeId, entity.Applyno);
                applyVO.ssbw = entity.ssbw;
                applyVO.sssj = entity.sssj;
                applyVO.xb = entity.xb;
                applyVO.xm = entity.xm;
                applyVO.ysgh = entity.ysgh;
                applyVO.ysxm = entity.ysxm;
                applyVO.zd = entity.zd;
                applyVO.zt = entity.zt;
                applyVO.zyh = entity.zyh;
                applyVO.ssmcn = entity.ssmcn;
                applyVO.ssdm = entity.ssdm;
                resp.data = applyVO;
                resp.code = ResponseResultCode.SUCCESS;
            }, req));

        [HttpPost("DeleteForm")]
        public IActionResult DeleteForm([FromBody] ParityRequest req) =>
            CreateResponse(CommonExecute<ParityRequest, DefaultResponse>((r, resp) =>
            {
                if (string.IsNullOrWhiteSpace(r.keyValue))
                    throw new FailedException("Không tìm thấy lịch xếp phẫu thuật");
                var arrangeId = _arrangementDmnService.getArrangeIdByApplyId(r.keyValue, r.OrganizeId);
                if (string.IsNullOrWhiteSpace(arrangeId))
                    throw new FailedException("Không tìm thấy lịch xếp phẫu thuật");
                var arrange = _arrangementRepo.FindEntity(arrangeId);
                var wasArranged = arrange != null && arrange.sqzt == "2";
                // dot-551: xóa lịch + trả sqzt về "1" cùng 1 transaction.
                RunInTransaction(() =>
                {
                    EnsureWritten(_arrangementRepo.DeleteForm(arrangeId),
                        "Xóa lịch xếp phẫu thuật không thành công, vui lòng tải lại dữ liệu và thử lại");
                    if (wasArranged)
                        EnsureWritten(_applyInfoRepo.UpdateSqzt(r.keyValue, "1"),
                            "Cập nhật trạng thái đơn phẫu thuật không thành công, vui lòng tải lại dữ liệu và thử lại");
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
    }
}
