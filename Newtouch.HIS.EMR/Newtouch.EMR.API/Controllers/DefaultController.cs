using Microsoft.AspNetCore.Mvc;
using Newtouch.EMR.API.Models;
using Newtouch.EMR.API.Requests;
using Newtouch.EMR.APIRequest;
using Newtouch.EMR.Domain.IRepository;
using Newtouch.EMR.Infrastructure;
using Newtouch.HIS.API.Common;
using StackExchange.Redis;
using System;
using System.Linq;

namespace Newtouch.EMR.API.Controllers
{
    [ApiController]
    [Route("api/Default")]
    public class DefaultController : ApiControllerBase<DefaultController>
    {
        private readonly ISysConfigRepo _sysConfigRepo;

        public DefaultController(IConnectionMultiplexer redis, ISysConfigRepo sysConfigRepo) : base(redis)
        {
            _sysConfigRepo = sysConfigRepo;
        }

        [HttpPost]
        [Route("Query")]
        public ContentResult Query([FromBody] DefaultQueryRequest par)
        {
            Action<DefaultQueryRequest, DefaultResponse> ac = (req, resp) =>
            {
                var data = _sysConfigRepo.IQueryable().ToList();
                resp.data = data;
                resp.code = APIRequestHelper.ResponseResultCode.SUCCESS;
            };

            var response = CommonExecute(ac, par);
            return CreateResponse(response);
        }

        /// <summary>
        /// dot-162: danh sách Sys_Config của tổ chức (zt='1', lọc keyword
        /// Code/Name, sắp px,Code, tối đa 100) — mirror MRMS dot-160.
        /// Query gốc ở trên giữ nguyên (toàn bộ, không lọc); KHÔNG dùng
        /// GetList gốc vì nó không lọc zt. Token kiểm bởi CommonExecute
        /// như Query (EMR.API không có [DefaultAuthorize] như MRMS).
        /// </summary>
        [HttpPost]
        [Route("SysConfigList")]
        public ContentResult SysConfigList([FromBody] SysConfigRequest par)
        {
            Action<SysConfigRequest, DefaultResponse> ac = (req, resp) =>
            {
                if (req == null || string.IsNullOrWhiteSpace(req.OrganizeId))
                {
                    resp.code = APIRequestHelper.ResponseResultCode.FAIL;
                    resp.msg = "Mã tổ chức không được để trống.";
                    resp.sub_msg = resp.msg;
                    return;
                }
                var kw = (req.keyword ?? "").Trim();
                var q = _sysConfigRepo.IQueryable()
                    .Where(c => c.OrganizeId == req.OrganizeId && c.zt == "1");
                if (kw.Length > 0) q = q.Where(c => c.Code.Contains(kw) || c.Name.Contains(kw));
                resp.data = q.OrderBy(c => c.px).OrderBy(c => c.Code).Take(100).ToList();
                resp.code = APIRequestHelper.ResponseResultCode.SUCCESS;
            };
            var response = CommonExecute(ac, par);
            return CreateResponse(response);
        }

        /// <summary>
        /// dot-162: cập nhật Sys_Config.Value theo Code (mirror MRMS
        /// dot-160). Chỉ sửa dòng zt='1' của đúng OrganizeId trong
        /// envelope; không tìm thấy Code -> FAIL rõ, không tạo dòng mới.
        /// </summary>
        [HttpPost]
        [Route("SysConfigSubmit")]
        public ContentResult SysConfigSubmit([FromBody] SysConfigRequest par)
        {
            Action<SysConfigRequest, DefaultResponse> ac = (req, resp) =>
            {
                if (req == null || string.IsNullOrWhiteSpace(req.OrganizeId))
                {
                    resp.code = APIRequestHelper.ResponseResultCode.FAIL;
                    resp.msg = "Mã tổ chức không được để trống.";
                    resp.sub_msg = resp.msg;
                    return;
                }
                if (string.IsNullOrWhiteSpace(req.code) || req.value == null)
                {
                    resp.code = APIRequestHelper.ResponseResultCode.FAIL;
                    resp.msg = "Thiếu code/value cấu hình";
                    resp.sub_msg = resp.msg;
                    return;
                }
                var n = _sysConfigRepo.UpdateValue(req.code.Trim(), req.OrganizeId, req.value, req.userCode);
                if (n <= 0)
                {
                    resp.code = APIRequestHelper.ResponseResultCode.FAIL;
                    resp.msg = "Không tìm thấy cấu hình Code=" + req.code;
                    resp.sub_msg = resp.msg;
                    return;
                }
                resp.data = new { code = req.code.Trim(), updated = n };
                resp.msg = "Đã cập nhật cấu hình hệ thống";
                resp.sub_msg = resp.msg;
                resp.code = APIRequestHelper.ResponseResultCode.SUCCESS;
            };
            var response = CommonExecute(ac, par);
            return CreateResponse(response);
        }

        // GET: api/Default/5 (template stubs preserved from the original)
        [HttpGet("{id}")]
        public string Get(int id)
        {
            return "value";
        }

        // POST: api/Default
        [HttpPost]
        public void Post([FromBody] string value)
        {
        }

        // PUT: api/Default/5
        [HttpPut("{id}")]
        public void Put(int id, [FromBody] string value)
        {
        }

        // DELETE: api/Default/5
        [HttpDelete("{id}")]
        public void Delete(int id)
        {
        }
    }
}
