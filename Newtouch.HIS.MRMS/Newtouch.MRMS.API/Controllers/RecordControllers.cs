using System;
using System.Collections.Generic;
using Microsoft.AspNetCore.Mvc;
using Newtouch.MRMS.API.Envelope;
using Newtouch.MRMS.API.Services;
using System.IO;
using System.Linq;
using Newtouch.MR.ManageSystem.Domain.IDomainServices;
using Newtouch.MR.ManageSystem.Domain.IRepository;
using Newtouch.MR.ManageSystem.Domain.ValueObjects;

namespace Newtouch.MRMS.API.Controllers
{
    /// <summary>dot-153: boc Record/PatientHistory/Common nguyen logic/guard FA-008/G22.
    /// DCWriter PreView/HandleDCWriter tra loi tuong minh nhu goc (ActiveX khong co ban Core).</summary>
    [ApiController][Route("api/Record")][DefaultAuthorize]
    public class RecordController : ParityBase
    {
        private readonly IEMRDmnService _emr; private readonly IRecordDmnService _rec; private readonly IZybrjbxxDmnService _zy;
        public RecordController(TokenStore t, IEMRDmnService emr, IRecordDmnService rec, IZybrjbxxDmnService zy) : base(t)
        { _emr = emr; _rec = rec; _zy = zy; }

        [HttpPost("PatList")]
        public IActionResult PatList([FromBody] ParityRequest req) => Run(req, r =>
        {
            int typeCode = 0;
            if (!string.IsNullOrWhiteSpace(r.type) && !int.TryParse(r.type, out typeCode))
                throw new FailedException("Loại truy vấn không hợp lệ.");
            var p = ParityPaging.ToPagination(r);
            var rows = _emr.GetPagintionList(p, r.keyword, r.zyh, null, r.blzt, r.rygh, r.OrganizeId, typeCode, r.kssj, r.jssj);
            return ParityPaging.PageResult(rows, p);
        });

        // Goc tra TreeGridJson; API tra list node goc (cung du lieu).
        [HttpPost("GetMedRecordTree")]
        public IActionResult GetMedRecordTree([FromBody] ParityRequest req) => Run(req, r =>
            _emr.GetPatMedRecordTree(r.OrganizeId, r.zyh, r.rygh));

        [HttpPost("LoadMedicalRecordHtml")]
        public IActionResult LoadMedicalRecordHtml([FromBody] ParityRequest req) => Run(req, r =>
        {
            var mr = _rec.GetMedicalRecord(r.blid, r.bllx, r.OrganizeId);
            if (mr == null) throw new FailedException("Không tìm thấy văn bản bệnh án.");
            var name = mr.blxtmc_yj;
            if (string.IsNullOrWhiteSpace(name))
            {
                var rel = _rec.GetZymeddocsrelation(r.blid, r.OrganizeId);
                name = rel != null ? rel.blmc : null;
            }
            // File template DCWriter tren dia may chu thuong khong co o ban Core;
            // tra metadata that + html neu doc duoc, khong bia noi dung.
            string html = null; string note = null;
            try
            {
                var root = Environment.GetEnvironmentVariable("DcWriterFileRoter");
                if (!string.IsNullOrWhiteSpace(root) && !string.IsNullOrWhiteSpace(name))
                {
                    var path = (root + (mr.blxtml ?? "") + name.Trim() + ".html").Replace("~", "").Replace("/", "\\");
                    if (System.IO.File.Exists(path)) html = System.IO.File.ReadAllText(path);
                }
            }
            catch { }
            if (html == null) note = "Chưa đọc được file HTML mẫu DCWriter trên máy chủ; chỉ có metadata văn bản.";
            return new { xmldata = html, templateId = r.blid, templateName = name, note, record = mr };
        });

        [HttpPost("PreView")]
        public IActionResult PreView([FromBody] ParityRequest req) => Run(req, r => new
        { state = "error", message = "Trình xem tài liệu DCSoft Writer (ActiveX, chỉ chạy trên .NET Framework/IE) không khả dụng trên .NET Core/Linux. Trình xem thay thế PreViewV2 cũng chưa xem được vì máy chủ trình soạn thảo KyEmr (KyEmrEdiForUrl) chưa được cấu hình." });

        [HttpPost("HandleDCWriterServicePage")]
        public IActionResult HandleDCWriterServicePage([FromBody] ParityRequest req) => Run(req, r => new
        { state = "error", message = "Trang dịch vụ DCSoft Writer không khả dụng trên .NET Core/Linux." });

        [HttpPost("GetBasyByZYH")]
        public IActionResult GetBasyByZYH([FromBody] ParityRequest req) => Run(req, r =>
            _zy.GetPatBasicInfo_basy(r.OrganizeId, r.zyh));

        [HttpPost("LockRecord")]
        public IActionResult LockRecord([FromBody] ParityRequest req) => Run(req, r =>
        {
            int isToLock = r.isToLock ?? 0;
            if (isToLock != 1 && isToLock != 2) throw new FailedException("Thao tác khóa/mở khóa không hợp lệ.");
            var mr = _rec.GetMedicalRecord(r.blid, r.bllx, r.OrganizeId);
            if (mr == null) throw new FailedException("Không tìm thấy văn bản bệnh án.");
            if (isToLock == 1)
            {
                if (mr.IsLock != 1) { _rec.LockRecord(r.blid, r.bllx, r.OrganizeId, r.UserCode, isToLock); return Ok("Khóa thành công"); }
                return Ok("Đã bị khóa");
            }
            if (mr.IsLock == 1)
            {
                if (mr.LastModifierCode == r.UserCode) { _rec.LockRecord(r.blid, r.bllx, r.OrganizeId, r.UserCode, isToLock); return Ok("Mở khóa thành công"); }
                throw new FailedException("Mở khóa thất bại, vui lòng liên hệ " + mr.LastModifierCode + " để mở khóa");
            }
            return Ok("Chưa bị khóa");
        });

        [HttpPost("updateRecordStu")]
        public IActionResult updateRecordStu([FromBody] ParityRequest req) => Run(req, r =>
        {
            if (string.IsNullOrWhiteSpace(r.recordId)) throw new FailedException("Không tìm thấy thông tin bệnh nhân.");
            if (string.IsNullOrWhiteSpace(r.blzt)) throw new FailedException("Trạng thái bệnh án không được để trống.");
            if (r.blzt != "1" && r.blzt != "2" && r.blzt != "3" && r.blzt != "4")
                throw new FailedException("Trạng thái bệnh án không hợp lệ.");
            // dot-473: recordId la danh sach Id cach nhau dau phay (domain
            // tach/trim/distinct roi UPDATE ... IN (...)). Truoc day rows>0
            // la Ok du mot phan Id khong khop (khong ton tai/khac OrganizeId)
            // = thanh cong gia mot phan, caller khong phat hien duoc.
            // Distinct OrdinalIgnoreCase: collation SQL Server khong phan
            // biet hoa/thuong nen "ABC,abc" chi khop 1 dong, khong bao
            // partial gia. rows < so Id phan biet -> fail ro kem so luong;
            // dong da cap nhat giu nguyen (retry cung blzt idempotent).
            var distinctIds = r.recordId.Split(new[] { ',' }, StringSplitOptions.RemoveEmptyEntries)
                .Select(s => s.Trim())
                .Where(s => s.Length > 0)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Count();
            var rows = _rec.updateRecordStu(r.recordId, r.OrganizeId, r.UserCode, DateTime.Now, r.blzt);
            if (rows <= 0) throw new FailedException("Không tìm thấy thông tin bệnh nhân.");
            if (rows < distinctIds)
                throw new FailedException("Chỉ cập nhật được " + rows + "/" + distinctIds
                    + " hồ sơ; các hồ sơ còn lại không tồn tại hoặc không thuộc tổ chức hiện tại. Vui lòng kiểm tra danh sách hồ sơ trước khi thử lại.");
            return Ok();
        });
    }

    [ApiController][Route("api/PatientHistory")][DefaultAuthorize]
    public class PatientHistoryController : ParityBase
    {
        private readonly IMrbasyRepo _repo; private readonly IPatientHistoryDmnService _svc;
        public PatientHistoryController(TokenStore t, IMrbasyRepo repo, IPatientHistoryDmnService svc) : base(t)
        { _repo = repo; _svc = svc; }

        [HttpPost("GetPagintionHospitalList")]
        public IActionResult GetPagintionHospitalList([FromBody] ParityRequest req) => Run(req, r =>
        { var p = ParityPaging.ToPagination(r); return ParityPaging.PageResult(_repo.GetPagintionHospitalList(p, r.OrganizeId, r.jkkh, r.keyword), p); });

        [HttpPost("GetFormJson")]
        public IActionResult GetFormJson([FromBody] ParityRequest req) => Run(req, r => _repo.FindEntity(r.id));

        [HttpPost("GetPagintionZdList")]
        public IActionResult GetPagintionZdList([FromBody] ParityRequest req) => Run(req, r =>
        {
            var pat = new List<zys_zdVO>();
            if (!string.IsNullOrEmpty(r.id))
            {
                pat.AddRange(_svc.GetmzzdList(r.OrganizeId, r.id));
                pat.AddRange(_svc.GetzdList(r.OrganizeId, r.id));
            }
            return ParityPaging.Grid1(pat);
        });

        [HttpPost("GetPagintionSSList")]
        public IActionResult GetPagintionSSList([FromBody] ParityRequest req) => Run(req, r =>
        {
            IList<zys_ssVO> pat = new List<zys_ssVO>();
            if (!string.IsNullOrEmpty(r.id)) pat = _svc.GetssList(r.OrganizeId, r.id);
            return ParityPaging.Grid1(pat);
        });
    }

    [ApiController][Route("api/Common")][DefaultAuthorize]
    public class CommonController : ParityBase
    {
        private readonly ICommonDmnService _svc; private readonly ISysDiagnosisRepo _diag; private readonly ISysDepartmentRepo _dept;
        public CommonController(TokenStore t, ICommonDmnService svc, ISysDiagnosisRepo diag, ISysDepartmentRepo dept) : base(t)
        { _svc = svc; _diag = diag; _dept = dept; }

        [HttpPost("GetDiagList")]
        public IActionResult GetDiagList([FromBody] ParityRequest req) => Run(req, r => _svc.ZdList(r.OrganizeId, ""));
        [HttpPost("GetDiagnosisList")]
        public IActionResult GetDiagnosisList([FromBody] ParityRequest req) => Run(req, r =>
            _diag.GetList(r.OrganizeId, r.keyword, r.zdlx, string.IsNullOrEmpty(r.ybnhlx) ? null : r.ybnhlx));
        [HttpPost("GetOperationList")]
        public IActionResult GetOperationList([FromBody] ParityRequest req) => Run(req, r =>
            _svc.OpList(r.OrganizeId, r.keyword, r.boolType ?? false));
        [HttpPost("GetAnesList")]
        public IActionResult GetAnesList([FromBody] ParityRequest req) => Run(req, r => _svc.AnesList(r.OrganizeId, r.keyword));
        [HttpPost("GetNotchGradeList")]
        public IActionResult GetNotchGradeList([FromBody] ParityRequest req) => Run(req, r => _svc.NotchGradeList(r.OrganizeId, r.keyword));
        [HttpPost("GetCommonList")]
        public IActionResult GetCommonList([FromBody] ParityRequest req) => Run(req, r => _svc.DicCommonList(r.OrganizeId, r.keyword, r.type));
        [HttpPost("GetDepartment")]
        public IActionResult GetDepartment([FromBody] ParityRequest req) => Run(req, r => _dept.GetList(r.OrganizeId, "1", r.keyword));
        [HttpPost("GetXtbrxz")]
        public IActionResult GetXtbrxz([FromBody] ParityRequest req) => Run(req, r => _svc.BrxzList(r.OrganizeId, r.keyword));
        [HttpPost("GetNationality")]
        public IActionResult GetNationality([FromBody] ParityRequest req) => Run(req, r => _svc.DicNationalityList(r.OrganizeId, r.keyword));
        [HttpPost("GetNationas")]
        public IActionResult GetNationas([FromBody] ParityRequest req) => Run(req, r => _svc.DicNationsList(r.OrganizeId, r.keyword));
        [HttpPost("GetStaffListByDutyCode")]
        public IActionResult GetStaffListByDutyCode([FromBody] ParityRequest req) => Run(req, r =>
            _svc.GetStaffByDutyCode(r.OrganizeId, r.dutyCode, r.keyword));
        [HttpPost("GetHisSfdl")]
        public IActionResult GetHisSfdl([FromBody] ParityRequest req) => Run(req, r => _svc.GetHisSfdl(r.OrganizeId, r.keyword));
    }
}
