using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Newtouch.EMR.API.Models;
using Newtouch.EMR.API.Requests;
using Newtouch.EMR.Domain.BusinessObjects;
using Newtouch.EMR.Domain.DTO;
using Newtouch.EMR.Domain.Entity;
using Newtouch.EMR.Domain.IDomainServices;
using Newtouch.EMR.Domain.IRepository;
using Newtouch.EMR.Domain.ValueObjects.MedicalRecord;
using Newtouch.EMR.Infrastructure;
using Newtouch.Infrastructure;
using NewtouchHIS.Lib.Base.Exceptions;
using NewtouchHIS.Lib.Base.Extension;
using NewtouchHIS.Lib.Base.Model;
using NewtouchHIS.Lib.Framework.Operator;
using StackExchange.Redis;
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;

namespace Newtouch.EMR.API.Controllers
{
    /// <summary>
    /// dot-145: API bọc domain service/repo gốc mà web .NET EMR gọi, cho
    /// web-emr (Next.js) qua BFF. POST api/Emr/&lt;Name&gt;, token dịch vụ
    /// (Auth/GetToken TokenType=EMR) kiểm bởi CommonExecute mặc định,
    /// envelope {code:10000,msg,data}; list phân trang {rows,total,page,records}.
    ///
    /// AN TOÀN:
    /// - OrganizeId/identity lấy từ body do BFF truyền (session đã kiểm
    ///   chứng phía BFF); backend chỉ xác thực token dịch vụ — giới hạn
    ///   đã ghi trong contract, không có chữ ký từng user.
    /// - Mọi FindEntity/Delete/Update theo key đều kèm predicate
    ///   OrganizeId (không IDOR chéo tổ chức); entity ghi ép
    ///   OrganizeId/CreatorCode từ identity, không tin client.
    /// - File văn bản: đường dẫn suy từ DB (blxtml/mblj), neo vào
    ///   AppSettings:EmrFileRoot (trống = thư mục làm việc hiện tại),
    ///   containment guard trong root, backup trước khi ghi; KHÔNG nhận
    ///   bllj từ client.
    /// - KHÔNG gọi BljgData/BljghDataDealwith (hard-ban SQLi): khác biệt
    ///   so với web gốc ở DeleteRecord (không chạy chuyển đổi bảng dọc).
    /// </summary>
    [ApiController]
    [Route("api/Emr")]
    public partial class EmrController : ApiControllerBase<EmrController>
    {
        private readonly IConfiguration _config;
        private readonly IZybrjbxxDmnService _zybrjbxxDmnService;
        private readonly IZybrjbxxRepo _zybrjbxxRepo;
        private readonly IMedicalRecordDmnService _medicalRecordDmnService;
        private readonly IZymeddocsrelationRepo _zymeddocsrelationRepo;
        private readonly IBlmblbRepo _blmblbRepo;
        private readonly IBlmblbDmnService _blmblbDmnService;
        private readonly ICommonDmnService _commonDmnService;
        private readonly INursingRecordDmnService _nursingRecordDmnService;
        private readonly INursingRecordWZDmnService _nursingRecordWZDmnService;
        private readonly INursingRecordSSDmnService _nursingRecordSSDmnService;
        private readonly Ibl_ElementDomainRepo _elementDomainRepo;
        private readonly Ibl_ElementDomain_DetailRepo _elementDomainDetailRepo;
        private readonly Ibl_bllxRepo _bllxRepo;
        private readonly IMedicalRulesDmnService _medicalRulesDmnService;
        private readonly IMrWritingRulesRepo _mrWritingRulesRepo;
        private readonly IBlctglRepo _blctglRepo;
        private readonly IBlysRepo _blysRepo;
        private readonly IOutpatientDmnService _outpatientDmnService;
        private readonly IMRHomePageDmnService _mrHomePageDmnService;
        private readonly IMrbasyRepo _mrbasyRepo;
        private readonly IMrbasyzdRepo _mrbasyzdRepo;
        private readonly IHljlDataRepo _hljlDataRepo;
        private readonly IBlmbqxkzRepo _blmbqxkzRepo;
        // dot-162: ISysStaffRepo của EMR (SysOrgInterfaces, đọc Sys_Staff
        // BaseDb) — namespace đầy đủ để không trùng ISysStaffRepo của
        // Base Infra (Newtouch.HIS.Domain.IRepository) mà Program.cs
        // đăng ký riêng cho Auth/GetTokenbyProxy.
        private readonly Newtouch.EMR.Domain.IRepository.ISysStaffRepo _sysStaffRepo;

        public EmrController(IConnectionMultiplexer redis, IConfiguration config,
            IZybrjbxxDmnService zybrjbxxDmnService, IZybrjbxxRepo zybrjbxxRepo,
            IMedicalRecordDmnService medicalRecordDmnService,
            IZymeddocsrelationRepo zymeddocsrelationRepo,
            IBlmblbRepo blmblbRepo, IBlmblbDmnService blmblbDmnService,
            ICommonDmnService commonDmnService,
            INursingRecordDmnService nursingRecordDmnService,
            INursingRecordWZDmnService nursingRecordWZDmnService,
            INursingRecordSSDmnService nursingRecordSSDmnService,
            Ibl_ElementDomainRepo elementDomainRepo,
            Ibl_ElementDomain_DetailRepo elementDomainDetailRepo,
            Ibl_bllxRepo bllxRepo, IMedicalRulesDmnService medicalRulesDmnService,
            IMrWritingRulesRepo mrWritingRulesRepo, IBlctglRepo blctglRepo,
            IBlysRepo blysRepo, IOutpatientDmnService outpatientDmnService,
            IMRHomePageDmnService mrHomePageDmnService, IMrbasyRepo mrbasyRepo,
            IMrbasyzdRepo mrbasyzdRepo, IHljlDataRepo hljlDataRepo,
            IBlmbqxkzRepo blmbqxkzRepo,
            Newtouch.EMR.Domain.IRepository.ISysStaffRepo sysStaffRepo) : base(redis)
        {
            _config = config;
            _zybrjbxxDmnService = zybrjbxxDmnService;
            _zybrjbxxRepo = zybrjbxxRepo;
            _medicalRecordDmnService = medicalRecordDmnService;
            _zymeddocsrelationRepo = zymeddocsrelationRepo;
            _blmblbRepo = blmblbRepo;
            _blmblbDmnService = blmblbDmnService;
            _commonDmnService = commonDmnService;
            _nursingRecordDmnService = nursingRecordDmnService;
            _nursingRecordWZDmnService = nursingRecordWZDmnService;
            _nursingRecordSSDmnService = nursingRecordSSDmnService;
            _elementDomainRepo = elementDomainRepo;
            _elementDomainDetailRepo = elementDomainDetailRepo;
            _bllxRepo = bllxRepo;
            _medicalRulesDmnService = medicalRulesDmnService;
            _mrWritingRulesRepo = mrWritingRulesRepo;
            _blctglRepo = blctglRepo;
            _blysRepo = blysRepo;
            _outpatientDmnService = outpatientDmnService;
            _mrHomePageDmnService = mrHomePageDmnService;
            _mrbasyRepo = mrbasyRepo;
            _mrbasyzdRepo = mrbasyzdRepo;
            _hljlDataRepo = hljlDataRepo;
            _blmbqxkzRepo = blmbqxkzRepo;
            _sysStaffRepo = sysStaffRepo;
        }

        #region Helpers

        /// <summary>Chạy action qua CommonExecute (kiểm token mặc định);
        /// FailedException (lỗi nghiệp vụ domain) giữ nguyên Msg tiếng Việt
        /// thay vì Message chung của Exception.</summary>
        private ContentResult Run<TReq>(TReq req, Action<TReq, DefaultResponse> action)
            where TReq : EmrRequestBase
        {
            return Run(req, action, requireIdentity: false);
        }

        /// <summary>dot-471: action ghi phải có ít nhất một mã identity
        /// (userCode hoặc rygh) từ envelope BFF. Cả hai trống/whitespace thì
        /// fail rõ trước khi action chạy, không ghi CreatorCode/modifier
        /// rỗng và không bịa user thay thế. Action đọc vẫn dùng Run như cũ;
        /// identity hợp lệ giữ nguyên fallback UserCode/Rygh hiện có.</summary>
        private ContentResult RunWrite<TReq>(TReq req, Action<TReq, DefaultResponse> action)
            where TReq : EmrRequestBase
        {
            return Run(req, action, requireIdentity: true);
        }

        private ContentResult Run<TReq>(TReq req, Action<TReq, DefaultResponse> action,
            bool requireIdentity)
            where TReq : EmrRequestBase
        {
            Action<TReq, DefaultResponse> ac = (r, resp) =>
            {
                if (r == null)
                {
                    resp.code = APIRequestHelper.ResponseResultCode.FAIL;
                    resp.msg = "Dữ liệu yêu cầu không được để trống.";
                    return;
                }
                if (requireIdentity
                    && string.IsNullOrWhiteSpace(r.userCode)
                    && string.IsNullOrWhiteSpace(r.rygh))
                {
                    resp.code = APIRequestHelper.ResponseResultCode.FAIL;
                    resp.msg = "Thiếu mã người dùng (userCode/rygh); vui lòng đăng nhập lại trước khi ghi dữ liệu.";
                    resp.sub_code = "EMR_IDENTITY_REQUIRED";
                    resp.sub_msg = resp.msg;
                    resp.data = null;
                    return;
                }
                try
                {
                    action(r, resp);
                    if (resp.code == 0)
                        resp.code = APIRequestHelper.ResponseResultCode.SUCCESS;
                }
                catch (FailedException ex)
                {
                    resp.code = APIRequestHelper.ResponseResultCode.FAIL;
                    resp.msg = ex.Msg ?? ex.Message;
                    resp.data = null;
                }
            };
            return CreateResponse(CommonExecute(ac, req));
        }

        private static string Org(EmrRequestBase req)
        {
            if (string.IsNullOrWhiteSpace(req.OrganizeId))
                throw new FailedException("Mã tổ chức không được để trống.");
            return req.OrganizeId.Trim();
        }

        private static string UserCode(EmrRequestBase req)
        {
            return !string.IsNullOrWhiteSpace(req.userCode) ? req.userCode.Trim()
                : (req.rygh ?? "").Trim();
        }

        private static string Rygh(EmrRequestBase req)
        {
            return !string.IsNullOrWhiteSpace(req.rygh) ? req.rygh.Trim()
                : (req.userCode ?? "").Trim();
        }

        private static OperatorModel Operator(EmrRequestBase req)
        {
            return new OperatorModel
            {
                UserCode = UserCode(req),
                rygh = Rygh(req),
                UserName = req.userName,
                DepartmentCode = req.deptCode,
                DepartmentName = req.deptName,
                StaffId = req.staffId,
                OrganizeId = Org(req),
            };
        }

        private static Pagination Page(int? page, int? rows)
        {
            var pagination = new Pagination();
            if (page.HasValue && page.Value > 0) pagination.page = page.Value;
            if (rows.HasValue && rows.Value > 0) pagination.rows = rows.Value;
            return pagination;
        }

        private static object Paged(object rows, Pagination pagination)
        {
            return new
            {
                rows = rows,
                total = pagination.total,
                page = pagination.page,
                records = pagination.records,
            };
        }

        private static DateTime? ParseDate(string value)
        {
            if (string.IsNullOrWhiteSpace(value)) return null;
            DateTime dt;
            string[] formats = { "yyyy-MM-dd", "yyyy-MM-dd HH:mm:ss", "dd/MM/yyyy", "dd/MM/yyyy HH:mm:ss" };
            if (DateTime.TryParseExact(value.Trim(), formats, CultureInfo.InvariantCulture,
                    DateTimeStyles.None, out dt))
                return dt;
            if (DateTime.TryParse(value.Trim(), new CultureInfo("vi-VN"),
                    DateTimeStyles.None, out dt))
                return dt;
            throw new FailedException("Ngày không đúng định dạng.");
        }

        private static void Require(string value, string message)
        {
            if (string.IsNullOrWhiteSpace(value))
                throw new FailedException(message);
        }

        #endregion

        #region File gốc dùng chung (EmrFileRoot)

        private string FileRoot()
        {
            var root = _config.GetValue<string>("AppSettings:EmrFileRoot");
            if (string.IsNullOrWhiteSpace(root))
                root = Directory.GetCurrentDirectory();
            return Path.GetFullPath(root);
        }

        /// <summary>Neo đường dẫn DB (~/File/... hoặc tương đối) vào
        /// EmrFileRoot và chặn thoát ra ngoài root (../, tuyệt đối ngoài
        /// root). Trả đường dẫn tuyệt đối đã chuẩn hóa.</summary>
        private string ResolveWithinRoot(string dbPath)
        {
            if (string.IsNullOrWhiteSpace(dbPath))
                throw new FailedException("Đường dẫn lưu trữ không hợp lệ.");
            var rel = dbPath.Trim().Replace('\\', '/');
            if (rel.StartsWith("~/")) rel = rel.Substring(2);
            else if (rel == "~") rel = "";
            var root = FileRoot().TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
            string full;
            try
            {
                full = Path.IsPathRooted(rel)
                    ? Path.GetFullPath(rel)
                    : Path.GetFullPath(Path.Combine(root, rel));
            }
            catch
            {
                throw new FailedException("Đường dẫn lưu trữ không hợp lệ.");
            }
            if (full != root && !full.StartsWith(root + Path.DirectorySeparatorChar, StringComparison.Ordinal))
                throw new FailedException("Đường dẫn lưu trữ không hợp lệ.");
            return full;
        }

        private static string SafeFileName(string name)
        {
            var n = (name ?? "").Trim();
            if (n.Length == 0 || n.IndexOfAny(new[] { '/', '\\' }) >= 0
                || n.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0)
                throw new FailedException("Tên bệnh án không hợp lệ.");
            return n;
        }

        private static string BackupFile(string fullPath)
        {
            if (!System.IO.File.Exists(fullPath)) return null;
            var backup = fullPath + ".bak-" + DateTime.Now.ToString("yyyyMMddHHmmssfff");
            System.IO.File.Copy(fullPath, backup, false);
            return backup;
        }

        #endregion

        #region Bệnh nhân nội trú (PatInfoController web gốc)

        [HttpPost]
        [Route("GetMyPatients")]
        public ContentResult GetMyPatients([FromBody] GetMyPatientsRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                // Ép ysgh = rygh của identity BFF, không nhận ys từ client
                // (web gốc mặc định UserIdentity.rygh).
                var rows = _zybrjbxxDmnService.GetmyPatientList(new PatientmyRequestDto
                {
                    pagination = pagination,
                    ysgh = Rygh(req),
                    ksrq = ParseDate(req.ksrq),
                    jsrq = ParseDate(req.jsrq),
                    zyh = req.zyh,
                }, Org(req));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("GetZbqPatients")]
        public ContentResult GetZbqPatients([FromBody] GetZbqPatientsRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                pagination.sidx = " cwmc";
                pagination.sord = " asc";
                if (!req.rows.HasValue) pagination.rows = 15;
                var rows = _zybrjbxxDmnService.GetzbqPatientList(new PatientzbqRequestDto
                {
                    pagination = pagination,
                    bqcode = req.bqcode,
                    cw = req.cw,
                    ysgh = Rygh(req),
                }, Org(req));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("GetYcqPatients")]
        public ContentResult GetYcqPatients([FromBody] GetYcqPatientsRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _zybrjbxxDmnService.GetycqPatientList(new PatientycqRequestDto
                {
                    pagination = pagination,
                    ysgh = Rygh(req),
                    cqksrq = ParseDate(req.cqksrq),
                    cqjsrq = ParseDate(req.cqjsrq),
                    zyh = req.zyh,
                }, Org(req));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("GetPatList")]
        public ContentResult GetPatList([FromBody] GetPatListRequest par)
        {
            return Run(par, (req, resp) =>
            {
                int type;
                if (!int.TryParse(req.type, out type))
                    throw new FailedException("Loại danh sách bệnh nhân không hợp lệ.");
                var pagination = Page(req.page, req.rows);
                var rows = _zybrjbxxDmnService.GetPatList(pagination, req.keyword,
                    req.zyh, req.cyts, req.blzt, Rygh(req), Org(req), type, req.bq);
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("CommitRecord")]
        public ContentResult CommitRecord([FromBody] CommitBackRecordRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                _zybrjbxxRepo.CommitRecord(req.zyh, Org(req), Rygh(req));
                resp.msg = "Bệnh án đã nộp";
            });
        }

        [HttpPost]
        [Route("BackRecord")]
        public ContentResult BackRecord([FromBody] CommitBackRecordRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                _zybrjbxxRepo.BackRecord(req.zyh, Org(req), Rygh(req));
                resp.msg = "Bệnh án đã trả lại";
            });
        }

        #endregion

        #region Cây / meta / nội dung văn bản bệnh án

        [HttpPost]
        [Route("GetRecordTree")]
        public ContentResult GetRecordTree([FromBody] GetRecordTreeRequest par)
        {
            return Run(par, (req, resp) =>
            {
                Require(req.zyh, "Số nhập viện không được để trống.");
                resp.data = _zybrjbxxDmnService.GetPatMedRecordTree(Org(req), req.zyh, Rygh(req));
            });
        }

        [HttpPost]
        [Route("GetOutRecordTree")]
        public ContentResult GetOutRecordTree([FromBody] GetOutRecordTreeRequest par)
        {
            return Run(par, (req, resp) =>
            {
                Require(req.mzh, "Số khám không được để trống.");
                resp.data = _outpatientDmnService.GetOutPatMedRecordTree(Org(req), req.mzh, Rygh(req));
            });
        }

        /// <summary>Kiểm relation thuộc tổ chức (+ zyh khi có) trước mọi
        /// thao tác trên văn bản — GetMedicalRecord gốc không lọc org.</summary>
        private ZymeddocsrelationEntity RequireRelation(string orgId, string blid, string zyh)
        {
            Require(blid, "Mã bệnh án không được để trống.");
            var rel = string.IsNullOrWhiteSpace(zyh)
                ? _zymeddocsrelationRepo.FindEntity(p => p.blId == blid && p.OrganizeId == orgId && p.zt == "1")
                : _zymeddocsrelationRepo.FindEntity(p => p.blId == blid && p.OrganizeId == orgId && p.zyh == zyh && p.zt == "1");
            if (rel == null)
                throw new FailedException("Không tìm thấy bệnh án.");
            return rel;
        }

        private static object MetaOf(ZymeddocsrelationEntity rel, medicalRecordVO mr)
        {
            // Không trả XmlConten/OldXmlConten (nội dung lớn) và không trả
            // đường dẫn tuyệt đối trên đĩa.
            return new
            {
                id = rel.Id,
                blid = rel.blId,
                zyh = rel.zyh,
                blmc = rel.blmc,
                blbt = rel.blbt,
                bllx = rel.bllx,
                mbId = rel.mbId,
                blzt = rel.blzt,
                blrq = rel.blrq,
                ysgh = rel.ysgh,
                ysxm = rel.ysxm,
                parentId = rel.ParentId,
                isParent = rel.IsParent,
                planStu = rel.PlanStu,
                doctype = rel.doctype,
                creatorCode = rel.CreatorCode,
                createTime = rel.CreateTime,
                lastModifierCode = rel.LastModifierCode,
                lastModifyTime = rel.LastModifyTime,
                blxtmc_yj = mr != null ? mr.blxtmc_yj : null,
                isLock = mr != null ? mr.IsLock : null,
                lockUserCode = mr != null ? mr.LastModifierCode : null,
            };
        }

        [HttpPost]
        [Route("GetRecordMeta")]
        public ContentResult GetRecordMeta([FromBody] GetRecordMetaRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var rel = RequireRelation(Org(req), req.blid, req.zyh);
                var mr = _medicalRecordDmnService.GetMedicalRecord(req.blid, rel.bllx);
                resp.data = MetaOf(rel, mr);
            });
        }

        /// <summary>Đọc file HTML gốc dùng chung. KHÁC web gốc
        /// (LoadMedicalRecordHtml): KHÔNG khóa văn bản, KHÔNG ghi backup
        /// lịch sử khi đọc — chỉ đọc thuần.</summary>
        private string ReadRecordHtml(ZymeddocsrelationEntity rel, string bllx)
        {
            var mr = _medicalRecordDmnService.GetMedicalRecord(rel.blId, bllx);
            if (string.IsNullOrWhiteSpace(mr.blxtml) || string.IsNullOrWhiteSpace(mr.blxtmc_yj))
                throw new FailedException("Không tìm thấy tệp bệnh án.");
            var dir = ResolveWithinRoot(mr.blxtml);
            var full = Path.GetFullPath(Path.Combine(dir, SafeFileName(mr.blxtmc_yj) + ".html"));
            if (!full.StartsWith(dir.TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar,
                    StringComparison.Ordinal))
                throw new FailedException("Đường dẫn lưu trữ không hợp lệ.");
            if (!System.IO.File.Exists(full))
                throw new FailedException("Không tìm thấy tệp bệnh án.");
            return System.IO.File.ReadAllText(full);
        }

        [HttpPost]
        [Route("GetRecordContent")]
        public ContentResult GetRecordContent([FromBody] GetRecordContentRequest par)
        {
            return Run(par, (req, resp) =>
            {
                Require(req.zyh, "Số nhập viện không được để trống.");
                var rel = RequireRelation(Org(req), req.blid, req.zyh);
                var bllx = !string.IsNullOrWhiteSpace(req.bllx) ? req.bllx : rel.bllx;
                var mr = _medicalRecordDmnService.GetMedicalRecord(req.blid, bllx);
                resp.data = new
                {
                    html = ReadRecordHtml(rel, bllx),
                    meta = MetaOf(rel, mr),
                };
            });
        }

        [HttpPost]
        [Route("GetTemplateContent")]
        public ContentResult GetTemplateContent([FromBody] GetTemplateContentRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var orgId = Org(req);
                Require(req.mbbh, "Mã mẫu bệnh án không được để trống.");
                var mb = _blmblbRepo.FindEntity(p => p.Id == req.mbbh
                    && (p.OrganizeId == orgId || p.OrganizeId == "*") && p.zt == "1");
                if (mb == null)
                    throw new FailedException("Không tìm thấy mẫu bệnh án.");
                // Như LoadTemplateHtml web gốc: mblj .xml -> .html, thiếu
                // tệp thì mẫu trống newFile.html trong thư mục mẫu.
                var templatePath = _config.GetValue<string>("AppSettings:BlTemplatePath");
                string full = null;
                if (!string.IsNullOrWhiteSpace(mb.mblj))
                {
                    var candidate = ResolveWithinRoot(mb.mblj.Replace("xml", "html"));
                    if (System.IO.File.Exists(candidate)) full = candidate;
                }
                if (full == null && !string.IsNullOrWhiteSpace(templatePath))
                {
                    var fallback = ResolveWithinRoot(templatePath.TrimEnd('/') + "/newFile.html");
                    if (System.IO.File.Exists(fallback)) full = fallback;
                }
                if (full == null)
                    throw new FailedException("Không tìm thấy tệp mẫu bệnh án.");
                object pat = null;
                if (!string.IsNullOrWhiteSpace(req.zyh))
                {
                    pat = mb.bllx == "5"
                        ? (object)_mrHomePageDmnService.GetMainRecordbybrjbxx(orgId, req.zyh)
                        : _medicalRecordDmnService.GetBlZybrjbxx(orgId, req.zyh, UserCode(req), true);
                }
                resp.data = new
                {
                    html = System.IO.File.ReadAllText(full),
                    template = mb,
                    pat = pat,
                };
            });
        }

        [HttpPost]
        [Route("LockRecord")]
        public ContentResult LockRecord([FromBody] LockRecordRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var orgId = Org(req);
                var rel = RequireRelation(orgId, req.blid, null);
                var bllx = rel.bllx;
                // Logic như MedicalRecordController.LockRecord web gốc:
                // isLock=1 khóa, còn lại mở khóa (chỉ người đang khóa).
                var mr = _medicalRecordDmnService.GetMedicalRecord(req.blid, bllx);
                if (req.isLock == 1)
                {
                    if (mr.IsLock != 1)
                    {
                        _medicalRecordDmnService.LockRecord(req.blid, bllx, orgId, UserCode(req), 1);
                        resp.msg = "Khóa thành công";
                    }
                    else
                    {
                        resp.msg = "Bệnh án đã bị khóa.";
                    }
                }
                else
                {
                    if (mr.IsLock == 1)
                    {
                        if (mr.LastModifierCode == UserCode(req))
                        {
                            _medicalRecordDmnService.LockRecord(req.blid, bllx, orgId, UserCode(req), req.isLock);
                            resp.msg = "Mở khóa thành công";
                        }
                        else
                        {
                            throw new FailedException("Mở khóa thất bại, vui lòng nhờ "
                                + mr.LastModifierCode + " mở khóa");
                        }
                    }
                    else
                    {
                        resp.msg = "Chưa bị khóa";
                    }
                }
            });
        }

        #endregion

        #region Ghi nội dung văn bản (Save/Create/Delete/Merge)

        private void SaveDocData(string orgId, string blid, string zyh, string bllx,
            List<Blyyjgh> docData)
        {
            _medicalRecordDmnService.BLJG_Delete(blid, orgId);
            if (docData == null || docData.Count == 0) return;
            var list = new List<bl_ysjgnrEntity>();
            foreach (var item in docData)
            {
                list.Add(new bl_ysjgnrEntity
                {
                    blid = blid,
                    zyh = zyh,
                    bllx = bllx,
                    yscode = item.keyCode,
                    ysvalue = item.keyValue ?? "",
                    ysmc = item.keyName,
                    ysid = item.keyId,
                    OrganizeId = orgId,
                });
            }
            _medicalRecordDmnService.BLJG_Save(list);
        }

        /// <summary>Sửa văn bản hiện có như UpdatePatientBl web gốc, nhưng
        /// đường dẫn suy từ DB blxtml (không nhận bllj client), containment
        /// trong EmrFileRoot và backup file trước khi ghi.</summary>
        [HttpPost]
        [Route("SaveRecordContent")]
        public ContentResult SaveRecordContent([FromBody] SaveRecordContentRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var orgId = Org(req);
                Require(req.zyh, "Số nhập viện không được để trống.");
                if (req.html == null)
                    throw new FailedException("Dữ liệu bệnh án không hợp lệ.");
                var rel = RequireRelation(orgId, req.blid, req.zyh);
                var bllx = rel.bllx;
                var mr = _medicalRecordDmnService.GetMedicalRecord(req.blid, bllx);
                if (string.IsNullOrWhiteSpace(mr.blxtml) || string.IsNullOrWhiteSpace(mr.blxtmc_yj))
                    throw new FailedException("Không tìm thấy tệp bệnh án.");
                var dir = ResolveWithinRoot(mr.blxtml);
                var full = Path.GetFullPath(Path.Combine(dir, SafeFileName(mr.blxtmc_yj) + ".html"));
                if (!full.StartsWith(dir.TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar,
                        StringComparison.Ordinal))
                    throw new FailedException("Đường dẫn lưu trữ không hợp lệ.");
                Directory.CreateDirectory(dir);
                BackupFile(full);
                System.IO.File.WriteAllText(full, req.html);

                var record = new medicalRecordVO
                {
                    ID = req.blid,
                    bllx = bllx,
                    blxtmc_hj = mr.blxtmc_yj.Trim(),
                    blxtmc_yj = mr.blxtmc_yj.Trim(),
                    LastModifierCode = UserCode(req),
                };
                _medicalRecordDmnService.MedicalRecordSave(record, null);

                rel.LastModifyTime = DateTime.Now;
                rel.LastModifierCode = Rygh(req);
                rel.OldXmlConten = rel.XmlConten;
                rel.XmlConten = req.html;
                SaveDocData(orgId, req.blid, req.zyh, bllx, req.docData);
                _zymeddocsrelationRepo.Update(rel);
                resp.data = new { blid = req.blid, bllx = bllx };
                resp.msg = "Lưu bệnh án thành công";
            });
        }

        /// <summary>Soạn mới V2 đơn giản như SavePatientBl web gốc:
        /// ghi file HTML vào BlFilePath/yyyy/MM/dd/zyh/, tạo bản ghi qua
        /// MedicalRecordSave + Zymeddocsrelation + BLJG_Save(docData).
        /// html nhận dạng text thuần (web gốc nhận base64 submitData).</summary>
        [HttpPost]
        [Route("CreateRecord")]
        public ContentResult CreateRecord([FromBody] CreateRecordRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var orgId = Org(req);
                Require(req.zyh, "Số nhập viện không được để trống.");
                Require(req.mbbh, "Mã mẫu bệnh án không được để trống.");
                if (req.html == null)
                    throw new FailedException("Dữ liệu bệnh án không hợp lệ.");
                var ywid = req.zyh.Trim();
                if (ywid.IndexOfAny(new[] { '/', '\\' }) >= 0)
                    throw new FailedException("Đường dẫn lưu trữ không hợp lệ.");
                var mb = _blmblbRepo.FindEntity(p => p.Id == req.mbbh
                    && (p.OrganizeId == orgId || p.OrganizeId == "*") && p.zt == "1");
                if (mb == null)
                    throw new FailedException("Không tìm thấy mẫu bệnh án.");
                // bllx lấy từ mẫu như SavePatientBl web gốc, không tin client.
                var bllx = mb.bllx;
                Require(bllx, "Loại bệnh án không được để trống.");
                var dataSource = mb.EnableDataLoad == "1" && !string.IsNullOrWhiteSpace(mb.DataSource)
                    ? mb.DataSource : "";
                var blmc = !string.IsNullOrWhiteSpace(req.blmc)
                    ? SafeFileName(req.blmc)
                    : DateTime.Now.ToString("ddHHmmss") + (mb.mbmc ?? "").Trim();
                var blFilePath = _config.GetValue<string>("AppSettings:BlFilePath");
                if (string.IsNullOrWhiteSpace(blFilePath)) blFilePath = "~/File/HoSoBenhAn/";
                var relPath = blFilePath.TrimEnd('/') + "/"
                    + DateTime.Now.ToString("yyyy/MM/dd/") + ywid + "/";
                var dir = ResolveWithinRoot(relPath);
                var full = Path.GetFullPath(Path.Combine(dir, SafeFileName(blmc) + ".html"));
                if (!full.StartsWith(dir.TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar,
                        StringComparison.Ordinal))
                    throw new FailedException("Đường dẫn lưu trữ không hợp lệ.");
                Directory.CreateDirectory(dir);
                // Không ghi đè file của bản ghi khác cùng tên.
                if (System.IO.File.Exists(full))
                    throw new FailedException("Tên bệnh án đã tồn tại, vui lòng đổi tên khác.");
                System.IO.File.WriteAllText(full, req.html);
                string blid;
                try
                {
                    var record = new medicalRecordVO
                    {
                        ID = Guid.NewGuid().ToString(),
                        blxtml = relPath,
                        mbbh = req.mbbh,
                        zyh = ywid,
                        blxtmc_yj = blmc,
                        CreatorCode = UserCode(req),
                        ksdm = req.deptCode,
                        ksmc = req.deptName,
                        OrganizeId = orgId,
                        bllx = bllx,
                        dzbl_id = "R" + EFDBBaseFuncHelper.Instance.GetNewFieldUniqueValue(
                            "YB_Inp_PatRegInfo.dzbl_id", orgId, "{0:D10}", false),
                    };
                    var rel = new ZymeddocsrelationEntity
                    {
                        Id = Guid.NewGuid().ToString(),
                        zyh = ywid,
                        blmc = blmc,
                        bllx = bllx,
                        blzt = 0,
                        mbId = req.mbbh,
                        IsParent = 0,
                        blId = record.ID,
                        OrganizeId = orgId,
                        blrq = DateTime.Now,
                        CreatorCode = UserCode(req),
                        ysxm = req.userName,
                        ysgh = Rygh(req),
                        CreateTime = DateTime.Now,
                        zt = "1",
                        DataSource = dataSource,
                        XmlConten = req.html,
                        doctype = ".html",
                    };
                    _medicalRecordDmnService.MedicalRecordSave(record, rel);
                    blid = record.ID;
                }
                catch
                {
                    // DB lỗi thì gỡ file vừa ghi, không để file mồ côi.
                    try { System.IO.File.Delete(full); } catch { }
                    throw;
                }
                SaveDocData(orgId, blid, ywid, bllx, req.docData);
                resp.data = new { blid = blid, bllx = bllx, blmc = blmc };
                resp.msg = "Tạo bệnh án thành công";
            });
        }

        /// <summary>Xóa mềm như web gốc (UpdtPatMedRecord: relation +
        /// bảng bệnh án zt=0) + BLJG_Delete; file được đổi tên backup
        /// (.deleted-&lt;ts&gt;) thay vì xóa cứng để còn khôi phục được.
        /// KHÔNG chạy BljghDataDealwith (hard-ban) như web gốc.</summary>
        [HttpPost]
        [Route("DeleteRecord")]
        public ContentResult DeleteRecord([FromBody] DeleteRecordRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var orgId = Org(req);
                Require(req.zyh, "Số nhập viện không được để trống.");
                var rel = RequireRelation(orgId, req.blid, req.zyh);
                string full = null;
                try
                {
                    var mr = _medicalRecordDmnService.GetMedicalRecord(req.blid, rel.bllx);
                    if (!string.IsNullOrWhiteSpace(mr.blxtml) && !string.IsNullOrWhiteSpace(mr.blxtmc_yj))
                    {
                        var dir = ResolveWithinRoot(mr.blxtml);
                        full = Path.GetFullPath(Path.Combine(dir, SafeFileName(mr.blxtmc_yj) + ".html"));
                    }
                }
                catch (FailedException)
                {
                    full = null;
                }
                _zybrjbxxDmnService.UpdtPatMedRecord(req.blid, rel.Id, orgId, Operator(req));
                _medicalRecordDmnService.BLJG_Delete(req.blid, orgId);
                if (full != null && System.IO.File.Exists(full))
                {
                    var moved = full + ".deleted-" + DateTime.Now.ToString("yyyyMMddHHmmssfff");
                    System.IO.File.Move(full, moved);
                }
                resp.msg = "Xóa bệnh án thành công";
            });
        }

        /// <summary>Gộp nội dung đọc-only: nối HTML các văn bản theo thứ
        /// tự blids (không DCSoft, không ghi file gộp như MergeView web).</summary>
        [HttpPost]
        [Route("MergeRecords")]
        public ContentResult MergeRecords([FromBody] MergeRecordsRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var orgId = Org(req);
                Require(req.zyh, "Số nhập viện không được để trống.");
                if (req.blids == null || req.blids.Count == 0)
                    throw new FailedException("Danh sách bệnh án không được để trống.");
                var parts = new List<string>();
                foreach (var blid in req.blids)
                {
                    var rel = RequireRelation(orgId, blid, req.zyh);
                    parts.Add(ReadRecordHtml(rel, rel.bllx));
                }
                resp.data = new { html = string.Join("\n", parts) };
            });
        }

        #endregion
    }
}
