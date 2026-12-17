using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.Herp.API.Common;
using Newtouch.Herp.API.Requests;
using Newtouch.Herp.Domain.IRepository;
using Newtouch.Herp.Infrastructure;
using SqlSugar;

namespace Newtouch.Herp.API.Controllers
{
    /// <summary>
    /// Port of Newtouch.Herp.API.Controllers.DefaultController (route api/Default).
    /// Query: the original returns _sysConfigRepo.IQueryable().ToList() — every
    /// system-config row. The repository is now resolved: the Herp API's only
    /// context in the original was DefaultDbContext = NewtouchHIS_herp, and
    /// CSDL Base has no Sys_Config table at all, so the thin Herp-local
    /// ISysConfigRepo (Sys_Config in NewtouchHIS_herp) is the faithful source
    /// — not a Base-module integration. The legacy scaffold actions
    /// (Get/Post/Put/Delete from the conventional api/{controller}/{id} route)
    /// are reproduced with their original behaviour.
    /// </summary>
    [Route("api/Default")]
    public class DefaultController : ApiControllerBase<DefaultController>
    {
        private readonly ISysConfigRepo _sysConfigRepo;

        public DefaultController(IUserIdentityResolver<Identity> userIdentityResolver,
            ISysConfigRepo sysConfigRepo)
            : base(userIdentityResolver)
        {
            _sysConfigRepo = sysConfigRepo;
        }

        [HttpPost]
        [Route("Query")]
        [DefaultAuthorize]
        public IActionResult Query([FromBody] DefaultQueryRequest request)
        {
            Action<DefaultQueryRequest, DefaultResponse> action = (req, resp) =>
            {
                var data = _sysConfigRepo.IQueryable().ToList();
                resp.data = data;

                resp.code = ResponseResultCode.SUCCESS;
            };

            var response = CommonExecute(action, request, nameof(Query));
            return CreateResponse(request, response);
        }

        /// <summary>
        /// dot-163: danh sách Sys_Config của tổ chức (zt='1', lọc keyword
        /// Code/Name, sắp px,Code, tối đa 100) — mirror EMR dot-162.
        /// Query gốc ở trên giữ nguyên (toàn bộ, không lọc).
        /// </summary>
        [HttpPost]
        [Route("SysConfigList")]
        [DefaultAuthorize]
        public IActionResult SysConfigList([FromBody] SysConfigRequest request)
        {
            Action<SysConfigRequest, DefaultResponse> action = (req, resp) =>
            {
                var kw = (req.keyword ?? "").Trim();
                var q = _sysConfigRepo.IQueryable()
                    .Where(c => c.OrganizeId == req.OrganizeId && c.zt == "1");
                if (kw.Length > 0) q = q.Where(c => c.Code.Contains(kw) || c.Name.Contains(kw));
                resp.data = q.OrderBy(c => c.px).OrderBy(c => c.Code).Take(100).ToList();
                resp.code = ResponseResultCode.SUCCESS;
            };
            var response = CommonExecute(action, request, nameof(SysConfigList));
            return CreateResponse(request, response);
        }

        /// <summary>
        /// dot-163: cập nhật Sys_Config.Value theo Code (mirror EMR
        /// dot-162). Chỉ sửa dòng zt='1' của đúng OrganizeId trong
        /// envelope; không tìm thấy Code -> FAIL rõ, không tạo dòng mới.
        /// </summary>
        [HttpPost]
        [Route("SysConfigSubmit")]
        [DefaultAuthorize]
        public IActionResult SysConfigSubmit([FromBody] SysConfigRequest request)
        {
            Action<SysConfigRequest, DefaultResponse> action = (req, resp) =>
            {
                if (string.IsNullOrWhiteSpace(req.code) || req.value == null)
                {
                    resp.code = ResponseResultCode.FAIL;
                    resp.msg = "Thiếu code/value cấu hình";
                    resp.sub_msg = resp.msg;
                    return;
                }
                var n = _sysConfigRepo.UpdateValue(req.code.Trim(), req.OrganizeId, req.value, req.userCode);
                if (n <= 0)
                {
                    resp.code = ResponseResultCode.FAIL;
                    resp.msg = "Không tìm thấy cấu hình Code=" + req.code;
                    resp.sub_msg = resp.msg;
                    return;
                }
                resp.data = new { code = req.code.Trim(), updated = n };
                resp.msg = "Đã cập nhật cấu hình hệ thống";
                resp.sub_msg = resp.msg;
                resp.code = ResponseResultCode.SUCCESS;
            };
            var response = CommonExecute(action, request, nameof(SysConfigSubmit));
            return CreateResponse(request, response);
        }

        /// <summary>
        /// dot-163: lưới nhật ký Sys_Log của HerpDb (schema verify live:
        /// Id,TopOrganizeId,OrganizeId,Date,Account,NickName,Type,
        /// IPAddress,IPAddressName,ModuleId,ModuleName,Result,Description,
        /// CreateTime,px) — mẫu BaseAPI GetSysLogGridJson dot-162, khác ở
        /// chỗ Herp Sys_Log CÓ cột OrganizeId nên lọc
        /// (OrganizeId=@org OR TopOrganizeId=@topOrg), keyword lọc Account,
        /// phân trang {rows,total,page,records}, sort Date desc.
        /// </summary>
        [HttpPost]
        [Route("GetSysLogGridJson")]
        [DefaultAuthorize]
        public IActionResult GetSysLogGridJson([FromBody] SysConfigRequest request)
        {
            Action<SysConfigRequest, DefaultResponse> action = (req, resp) =>
            {
                var page = req.page.HasValue && req.page.Value > 0 ? req.page.Value : 1;
                var rows = req.rows.HasValue && req.rows.Value > 0 ? Math.Min(req.rows.Value, 100) : 20;
                var kw = (req.keyword ?? "").Trim();
                var like = "%" + kw.Replace("[", "[[]").Replace("%", "[%]").Replace("_", "[_]") + "%";
                var topOrg = string.IsNullOrWhiteSpace(req.topOrganizeId) ? req.OrganizeId : req.topOrganizeId.Trim();
                const string where = "where (OrganizeId=@org or TopOrganizeId=@topOrg) and (@kw='' or Account like @like)";
                var db = HerpDb.GetConnection();
                var records = db.Ado.GetInt(
                    "select count(1) from Sys_Log with(nolock) " + where,
                    new SugarParameter("@org", req.OrganizeId),
                    new SugarParameter("@topOrg", topOrg),
                    new SugarParameter("@kw", kw),
                    new SugarParameter("@like", like));
                var list = db.Ado.SqlQuery<SysLogRow>(
                    @"select Id,TopOrganizeId,OrganizeId,Date,Account,NickName,Type,IPAddress,ModuleName,Result,Description,CreateTime
from Sys_Log with(nolock) " + where + @"
order by Date desc, CreateTime desc
offset @offset rows fetch next @rows rows only",
                    new SugarParameter("@org", req.OrganizeId),
                    new SugarParameter("@topOrg", topOrg),
                    new SugarParameter("@kw", kw),
                    new SugarParameter("@like", like),
                    new SugarParameter("@offset", (page - 1) * rows),
                    new SugarParameter("@rows", rows));
                resp.data = new
                {
                    rows = list ?? new List<SysLogRow>(),
                    records = records,
                    page = page,
                    total = (int)Math.Ceiling(records / (double)rows),
                };
                resp.code = ResponseResultCode.SUCCESS;
            };
            var response = CommonExecute(action, request, nameof(GetSysLogGridJson));
            return CreateResponse(request, response);
        }

        /// <summary>
        /// dot-163: lưới vai trò Sys_Role của HerpDb (schema verify live:
        /// Id,OrganizeId,Name,Code,Description,px,zt,...) đọc-only, lọc
        /// OrganizeId envelope + zt='1' + keyword Name/Code, phân trang
        /// {rows,total,page,records} như BaseAPI GetRoleGridJson.
        /// </summary>
        [HttpPost]
        [Route("GetSysRoleGridJson")]
        [DefaultAuthorize]
        public IActionResult GetSysRoleGridJson([FromBody] SysConfigRequest request)
        {
            Action<SysConfigRequest, DefaultResponse> action = (req, resp) =>
            {
                var page = req.page.HasValue && req.page.Value > 0 ? req.page.Value : 1;
                var rows = req.rows.HasValue && req.rows.Value > 0 ? Math.Min(req.rows.Value, 100) : 20;
                var kw = (req.keyword ?? "").Trim();
                var like = "%" + kw.Replace("[", "[[]").Replace("%", "[%]").Replace("_", "[_]") + "%";
                const string where = "where OrganizeId=@org and zt='1' and (@kw='' or Name like @like or Code like @like)";
                var db = HerpDb.GetConnection();
                var records = db.Ado.GetInt(
                    "select count(1) from Sys_Role with(nolock) " + where,
                    new SugarParameter("@org", req.OrganizeId),
                    new SugarParameter("@kw", kw),
                    new SugarParameter("@like", like));
                var list = db.Ado.SqlQuery<SysRoleRow>(
                    @"select Id,OrganizeId,Name,Code,Description,px,zt,CreateTime,CreatorCode
from Sys_Role with(nolock) " + where + @"
order by px, Code
offset @offset rows fetch next @rows rows only",
                    new SugarParameter("@org", req.OrganizeId),
                    new SugarParameter("@kw", kw),
                    new SugarParameter("@like", like),
                    new SugarParameter("@offset", (page - 1) * rows),
                    new SugarParameter("@rows", rows));
                resp.data = new
                {
                    rows = list ?? new List<SysRoleRow>(),
                    records = records,
                    page = page,
                    total = (int)Math.Ceiling(records / (double)rows),
                };
                resp.code = ResponseResultCode.SUCCESS;
            };
            var response = CommonExecute(action, request, nameof(GetSysRoleGridJson));
            return CreateResponse(request, response);
        }

        /// <summary>dot-163: dòng Sys_Log HerpDb (cột tường minh).</summary>
        public class SysLogRow
        {
            public string Id { get; set; }
            public string TopOrganizeId { get; set; }
            public string OrganizeId { get; set; }
            public DateTime? Date { get; set; }
            public string Account { get; set; }
            public string NickName { get; set; }
            public string Type { get; set; }
            public string IPAddress { get; set; }
            public string ModuleName { get; set; }
            public string Result { get; set; }
            public string Description { get; set; }
            public DateTime? CreateTime { get; set; }
        }

        /// <summary>dot-163: dòng Sys_Role HerpDb (cột tường minh).</summary>
        public class SysRoleRow
        {
            public string Id { get; set; }
            public string OrganizeId { get; set; }
            public string Name { get; set; }
            public string Code { get; set; }
            public string Description { get; set; }
            public int? px { get; set; }
            public string zt { get; set; }
            public DateTime? CreateTime { get; set; }
            public string CreatorCode { get; set; }
        }

        // dot-286: scaffold mẫu của template gốc, không có nghiệp vụ — trả lỗi
        // tường minh NOT_IMPLEMENTED thay vì thành công giả "value"/204 không
        // xác thực (quy ước MRMS/OR/MRQC/PDS/CIS Default).
        private IActionResult NotImplemented(string action)
        {
            return CreateResponse(new DefaultResponse
            {
                code = ResponseResultCode.FAIL,
                sub_code = "NOT_IMPLEMENTED",
                sub_msg = $"Chức năng mẫu của template chưa được triển khai ({action} gốc chỉ trả chuỗi mẫu, không có nghiệp vụ).",
            });
        }

        [HttpGet("{id:int}")]
        public IActionResult Get(int id) => NotImplemented("GET api/Default/{id}");

        [HttpPost]
        public IActionResult Post() => NotImplemented("POST api/Default");

        [HttpPut("{id:int}")]
        public IActionResult Put(int id) => NotImplemented("PUT api/Default/{id}");

        [HttpDelete("{id:int}")]
        public IActionResult Delete(int id) => NotImplemented("DELETE api/Default/{id}");
    }
}
