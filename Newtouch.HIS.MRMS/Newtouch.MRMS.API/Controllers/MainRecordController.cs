using System;
using System.Collections.Generic;
using Microsoft.AspNetCore.Mvc;
using Newtouch.MRMS.API.Envelope;
using Newtouch.MRMS.API.Services;
using Newtouch.MR.ManageSystem.Domain.DTO.InputDto;
using Newtouch.MR.ManageSystem.Domain.IDomainServices;
using Newtouch.MR.ManageSystem.Domain.IRepository;
using Newtouch.MR.ManageSystem.Domain.ValueObjects;
using Newtouch.MR.ManageSystem.Infrastructure;

namespace Newtouch.MRMS.API.Controllers
{
    /// <summary>
    /// dot-153: boc nguyen action nghiep vu MainRecordController (MRHomePage)
    /// cua MRMS Web: cung domain/repo goc, cung guard G20/FA-008; Error(...)
    /// thanh FailedException, Success thanh resp.data.
    /// MedicalRecordExportQuery KHONG boc (hard-ban: export ghi CSV dia may chu).
    /// View Main/MainPreView/... thanh trang Next /trang-dau-benh-an/**.
    /// </summary>
    [ApiController]
    [Route("api/MainRecord")]
    [DefaultAuthorize]
    public class MainRecordController : ApiControllerBase
    {
        private readonly IMainRecordDmnService _svc;
        private readonly IEMRDmnService _emr;
        private readonly IMrbasyzdRepo _zdRepo;
        private readonly IMrbasyRepo _basyRepo;
        public MainRecordController(TokenStore t, IMainRecordDmnService svc, IEMRDmnService emr, IMrbasyzdRepo zd, IMrbasyRepo basy) : base(t)
        { _svc = svc; _emr = emr; _zdRepo = zd; _basyRepo = basy; }

        public class ZdRequest : ParityRequest { public List<BasyZdDto> dto { get; set; } }
        public class OpRequest : ParityRequest { public List<BasyOpDto> dto { get; set; } }
        public class PatBasicRequest : ParityRequest { public BasyVO dto { get; set; } public BasyRelVO reldto { get; set; } }
        public class SubmitMrRequest : ParityRequest { public List<BasyOpDto> opdto { get; set; } public List<BasyZdDto> zddto { get; set; } }

        private IActionResult Run(ParityRequest req, Func<ParityRequest, object> f)
        {
            var resp = CommonExecute<ParityRequest, DefaultResponse>((r, x) =>
            { x.data = f(r); x.code = ResponseResultCode.SUCCESS; }, req);
            return CreateResponse(resp);
        }
        private IActionResult Run<T>(T req, Func<T, object> f) where T : ParityRequest
        {
            var resp = CommonExecute<T, DefaultResponse>((r, x) =>
            { x.data = f(r); x.code = ResponseResultCode.SUCCESS; }, req);
            return CreateResponse(resp);
        }

        [HttpPost("GetGridList")]
        public IActionResult GetGridList([FromBody] ParityRequest req) => Run(req, r =>
        {
            var p = ParityPaging.ToPagination(r);
            var list = _svc.PatMainList(p, r.OrganizeId, r.ksrq, r.jsrq, r.bazt, null, r.keyword, r.sfzh, r.cykb);
            return ParityPaging.PageResult(list, p);
        });

        [HttpPost("GetEMRPatGridList")]
        public IActionResult GetEMRPatGridList([FromBody] ParityRequest req) => Run(req, r =>
        {
            var p = ParityPaging.ToPagination(r);
            var cybz = Convert.ToInt32(EnumZYBZ.Ycy);
            var list = _emr.GetPatList(p, r.keyword, null, r.cyts, r.blzt, r.rygh, r.OrganizeId, cybz);
            return ParityPaging.PageResult(list, p);
        });

        [HttpPost("GetFormJson")]
        public IActionResult GetFormJson([FromBody] ParityRequest req) => Run(req, r =>
        {
            BasyVO entity = new BasyVO();
            if (!string.IsNullOrWhiteSpace(r.keyValue)) entity = _svc.GetMainRecord(r.OrganizeId, r.keyValue);
            else if (!string.IsNullOrWhiteSpace(r.zyh)) entity = _svc.GetMainRecordbybrjbxx(r.OrganizeId, r.zyh);
            return entity;
        });

        [HttpPost("GetFormJsonFee")]
        public IActionResult GetFormJsonFee([FromBody] ParityRequest req) => Run(req, r =>
        {
            BasyVO entity;
            var keyValue = r.keyValue;
            if (string.IsNullOrWhiteSpace(keyValue))
            {
                var ety = _basyRepo.FindEntity(p => p.ZYH == r.zyh && p.OrganizeId == r.OrganizeId && p.zt == "1");
                if (ety != null) { keyValue = ety.Id; entity = _svc.GetMainRecord(r.OrganizeId, keyValue); }
                else entity = _svc.GetMainRecordbybrjbxx(r.OrganizeId, r.zyh);
            }
            else entity = _svc.GetMainRecord(r.OrganizeId, keyValue);
            if (entity == null) throw new FailedException("Không tìm thấy trang đầu bệnh án.");
            return _svc.GetMainRecordZyFeeDetail(entity, r.OrganizeId, r.zyh);
        });

        [HttpPost("GetZdGridList")]
        public IActionResult GetZdGridList([FromBody] ParityRequest req) => Run(req, r =>
        {
            var list = _svc.GetDiagLsit(r.OrganizeId, r.bah, r.zyh);
            if (list.Count == 0 && !string.IsNullOrWhiteSpace(r.bah))
            {
                var exists = _zdRepo.FindEntity(p => p.OrganizeId == r.OrganizeId && p.BAH == r.bah && p.zt == "1");
                if (exists == null) list = _svc.GetPatHisZDInfo(r.bah, r.zyh, r.OrganizeId, 2);
            }
            return ParityPaging.Grid1(list);
        });

        [HttpPost("GetOpGridList")]
        public IActionResult GetOpGridList([FromBody] ParityRequest req) => Run(req, r =>
        {
            var list = _svc.GetOPLsit(r.OrganizeId, r.bah, r.zyh);
            if (list.Count == 0 && !string.IsNullOrWhiteSpace(r.bah))
            {
                var exists = _basyRepo.FindEntity(p => p.OrganizeId == r.OrganizeId && p.BAH == r.bah && p.zt == "1");
                if (exists == null) list = _svc.GetPatHisOperInfo(r.bah, r.zyh, r.OrganizeId);
            }
            return ParityPaging.Grid1(list);
        });

        // Guard quyet toan/tham so chan doan dung nguyen logic goc (G20).
        private string SubmitZdGuarded(List<BasyZdDto> dto, string zyh, string code, string orgId)
        {
            var jsbrxx = _svc.SettlementQuery(zyh, orgId);
            var dtcsxx = _svc.DiagnosticSave(code, orgId);
            if (dtcsxx == null || dtcsxx.Count == 0)
                throw new FailedException("Không tìm thấy thông tin tham số chẩn đoán.");
            if (jsbrxx.Count > 0)
            {
                var uptime = dtcsxx[0].LastModifyTime.ToString() == null || dtcsxx[0].LastModifyTime.ToString() == "" ? dtcsxx[0].CreateTime : dtcsxx[0].LastModifyTime;
                if ((jsbrxx[0].CreateTime > uptime) && (dtcsxx[0].Value == "OFF" || dtcsxx[0].Value == "off"))
                    return "Bệnh nhân đã quyết toán không thể thêm thông tin chẩn đoán";
                if ((jsbrxx[0].CreateTime < uptime) && (dtcsxx[0].Value == "ON" || dtcsxx[0].Value == "on"))
                { _svc.ZdListSubmit(dto, orgId); return "Lưu thông tin chẩn đoán thành công"; }
                return "Không thể thêm thông tin chẩn đoán";
            }
            _svc.ZdListSubmit(dto, orgId);
            return "Lưu thông tin chẩn đoán thành công";
        }

        [HttpPost("SubmitZdList")]
        public IActionResult SubmitZdList([FromBody] ZdRequest req) => Run(req, r =>
        {
            if (r.dto == null || r.dto.Count == 0)
                throw new FailedException("Danh sách chẩn đoán không được để trống.");
            return new { data = SubmitZdGuarded(r.dto, r.zyh, r.diagCode, r.OrganizeId) };
        });

        [HttpPost("SubmitOpList")]
        public IActionResult SubmitOpList([FromBody] OpRequest req) => Run(req, r =>
        {
            if (r.dto == null || r.dto.Count == 0)
                throw new FailedException("Danh sách phẫu thuật không được để trống.");
            _svc.OpListSubmit(r.dto, r.OrganizeId);
            return new { message = "Lưu phẫu thuật thành công" };
        });

        [HttpPost("SubmitPatBasic")]
        public IActionResult SubmitPatBasic([FromBody] PatBasicRequest req) => Run(req, r =>
        {
            var dto = r.dto ?? new BasyVO();
            if (!string.IsNullOrWhiteSpace(r.keyValue))
            {
                if (!string.IsNullOrWhiteSpace(dto.Id) && dto.Id != r.keyValue)
                    throw new FailedException("Thông tin bệnh án bất thường, Vui lòng làm mới và thử lại");
                dto.Id = r.keyValue;
            }
            _svc.PatBasicSubmit(dto, r.reldto, r.OrganizeId, r.rygh);
            return new { message = "Thao tác thành công." };
        });

        [HttpPost("SubmitMR")]
        public IActionResult SubmitMR([FromBody] SubmitMrRequest req) => Run(req, r =>
        {
            if ((r.zddto == null || r.zddto.Count == 0) && (r.opdto == null || r.opdto.Count == 0))
                throw new FailedException("Không có dữ liệu để lưu.");
            string zdMsg = null;
            if (r.zddto != null && r.zddto.Count > 0)
                zdMsg = SubmitZdGuarded(r.zddto, r.zyh, r.diagCode, r.OrganizeId);
            if (r.opdto != null && r.opdto.Count > 0)
                _svc.OpListSubmit(r.opdto, r.OrganizeId);
            return new { message = "Thao tác thành công.", zd = zdMsg };
        });

        // dot-473: repo tra rows 0/1 nhung truoc day controller luon boc
        // SUCCESS {rows} ke ca rows=0; caller ParityWriteForm khong doc
        // rows nen hien "Thao tac thanh cong" gia khi Id/ZYH/XM khong
        // khop. Nay thieu dinh danh -> fail truoc khi ghi; rows<=0 ->
        // fail ro (Updatebazt/CXUpdatebazt ghi 2 DB: mot phan co the da
        // cap nhat truoc khi phan con lai khong khop, message noi kiem
        // tra truoc khi thu lai). Thanh cong giu nguyen payload {rows}.
        private static void RequireArchiveIdentity(ParityRequest r)
        {
            if (string.IsNullOrWhiteSpace(r.dataId) || string.IsNullOrWhiteSpace(r.zyhArchive)
                || string.IsNullOrWhiteSpace(r.XM))
                throw new FailedException("Thiếu thông tin định danh hồ sơ (Id, số nhập viện, họ tên) để lưu trữ/hủy lưu trữ.");
        }

        [HttpPost("guidang")]
        public IActionResult guidang([FromBody] ParityRequest req) => Run(req, r =>
        {
            RequireArchiveIdentity(r);
            var rows = _basyRepo.Updatebazt(r.dataId, r.zyhArchive, r.XM);
            if (rows <= 0)
                throw new FailedException("Lưu trữ hồ sơ không thành công: không tìm thấy hồ sơ khớp Id, số nhập viện và họ tên. Vui lòng kiểm tra lại thông tin hồ sơ trước khi thử lại.");
            return new { rows };
        });

        [HttpPost("CXguidang")]
        public IActionResult CXguidang([FromBody] ParityRequest req) => Run(req, r =>
        {
            RequireArchiveIdentity(r);
            var rows = _basyRepo.CXUpdatebazt(r.dataId, r.zyhArchive, r.XM, r.OrganizeId, r.UserCode, DateTime.Now);
            if (rows <= 0)
                throw new FailedException("Hủy lưu trữ hồ sơ không thành công: không tìm thấy hồ sơ khớp Id, số nhập viện và họ tên. Vui lòng kiểm tra lại thông tin hồ sơ trước khi thử lại.");
            return new { rows };
        });

        [HttpPost("CXGDZT")]
        public IActionResult CXGDZT([FromBody] ParityRequest req) => Run(req, r =>
        {
            RequireArchiveIdentity(r);
            var rows = _basyRepo.CXGDZT(r.dataId, r.zyhArchive, r.XM, r.OrganizeId, r.UserCode, DateTime.Now);
            if (rows <= 0)
                throw new FailedException("Hủy lưu trữ hồ sơ không thành công: không tìm thấy hồ sơ khớp Id, số nhập viện và họ tên. Vui lòng kiểm tra lại thông tin hồ sơ trước khi thử lại.");
            return new { rows };
        });

        [HttpPost("AjaxValueIndex")]
        public IActionResult AjaxValueIndex([FromBody] ParityRequest req) => Run(req, r =>
            new { orgId = r.OrganizeId, ReportServerHOST = (string)null, note = "Report server chua cau hinh; bao cao dung API thong ke du lieu goc (dot-153)." });

        [HttpPost("SettlementQuery")]
        public IActionResult SettlementQuery([FromBody] ParityRequest req) => Run(req, r =>
            _svc.SettlementQuery(r.zyh, r.OrganizeId));

        [HttpPost("DiagnosticSave")]
        public IActionResult DiagnosticSave([FromBody] ParityRequest req) => Run(req, r =>
            _svc.DiagnosticSave(r.diagCode, r.OrganizeId));
    }
}
