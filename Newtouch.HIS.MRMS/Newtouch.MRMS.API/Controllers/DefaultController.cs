using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.MRMS.API.Envelope;
using Newtouch.MRMS.API.Requests;
using Newtouch.MRMS.API.Services;
using Newtouch.MR.ManageSystem.Domain.IRepository;

namespace Newtouch.MRMS.API.Controllers
{
    /// <summary>
    /// Port của Newtouch.MR.ManageSystem.API DefaultController (api/Default).
    /// SỬA BUG GỐC: _sysConfigRepo ở bản Framework không bao giờ được gán
    /// (ctor chỉ nhận IComponentContext, không resolve field — kèm cả pragma
    /// warning CS0649 thừa nhận điều đó) — bản Core inject ISysConfigRepo
    /// qua DI nên Query chạy thật thay vì NullReference.
    /// </summary>
    [ApiController]
    [Route("api/Default")]
    public class DefaultController : ApiControllerBase
    {
        private readonly ISysConfigRepo _sysConfigRepo;

        public DefaultController(TokenStore tokenStore, ISysConfigRepo sysConfigRepo)
            : base(tokenStore)
        {
            _sysConfigRepo = sysConfigRepo;
        }

        /// <summary>Trả toàn bộ Sys_Config (đúng hành vi gốc: không lọc theo keyword).</summary>
        [HttpPost("Query")]
        [DefaultAuthorize]
        public IActionResult Query([FromBody] DefaultQueryRequest par)
        {
            var response = CommonExecute<DefaultQueryRequest, DefaultResponse>((req, resp) =>
            {
                var data = _sysConfigRepo.IQueryable().ToList();
                resp.data = data;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }


        /// <summary>
        /// dot-160: danh sách Sys_Config của tổ chức (zt='1', lọc keyword Code/Name,
        /// sắp px,Code, tối đa 100) — đúng logic Sett SystemManage_GetConfigList
        /// (dot-156/158). Query gốc ở trên giữ nguyên (trả toàn bộ, không lọc).
        /// Web MRMS gốc SysConfig/Index chỉ là trang thông báo (controller thật nằm
        /// trong nhị phân Framework) nên đây là đường đọc/ghi thật đầu tiên.
        /// </summary>
        [HttpPost("SysConfigList")]
        [DefaultAuthorize]
        public IActionResult SysConfigList([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                var kw = (req.keyword ?? "").Trim();
                var q = _sysConfigRepo.IQueryable()
                    .Where(c => c.OrganizeId == req.OrganizeId && c.zt == "1");
                if (kw.Length > 0) q = q.Where(c => c.Code.Contains(kw) || c.Name.Contains(kw));
                resp.data = q.OrderBy(c => c.px).OrderBy(c => c.Code).Take(100).ToList();
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(response);
        }

        /// <summary>
        /// dot-160: cập nhật Sys_Config.Value theo Code (Sett SystemManage_SubmitConfig).
        /// Chỉ sửa dòng zt='1' của đúng OrganizeId; đảo ngược bằng ghi lại giá trị cũ.
        /// Không tìm thấy Code -> FAIL rõ, không tạo dòng mới.
        /// </summary>
        [HttpPost("SysConfigSubmit")]
        [DefaultAuthorize]
        public IActionResult SysConfigSubmit([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                if (string.IsNullOrWhiteSpace(req.code) || req.value == null)
                    throw new FailedException("Thiếu code/value cấu hình");
                var n = _sysConfigRepo.UpdateValue(req.code.Trim(), req.OrganizeId, req.value, req.UserCode);
                if (n <= 0) throw new FailedException("Không tìm thấy cấu hình Code=" + req.code);
                resp.data = new { code = req.code.Trim(), updated = n };
                resp.sub_msg = "Đã cập nhật cấu hình hệ thống";
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(response);
        }

        // Các action scaffold mẫu của template WebAPI gốc (Get/Post/Put/Delete chỉ
        // trả "value"/rỗng, không có nghiệp vụ) — bản Core để stub lỗi tường minh
        // thay vì trả giá trị giả, đúng quy tắc "không thành công giả, không 404 khó hiểu".

        [HttpGet("{id:int}")]
        public IActionResult Get(int id)
        {
            return CreateResponse(new DefaultResponse
            {
                code = ResponseResultCode.FAIL,
                sub_code = "NOT_IMPLEMENTED",
                sub_msg = "Chức năng mẫu của template chưa được triển khai (GET api/Default/{id} gốc chỉ trả chuỗi mẫu, không có nghiệp vụ).",
            });
        }

        [HttpPost]
        public IActionResult Post([FromBody] string value)
        {
            return CreateResponse(new DefaultResponse
            {
                code = ResponseResultCode.FAIL,
                sub_code = "NOT_IMPLEMENTED",
                sub_msg = "Chức năng mẫu của template chưa được triển khai (POST api/Default gốc không có nghiệp vụ).",
            });
        }

        [HttpPut("{id:int}")]
        public IActionResult Put(int id, [FromBody] string value)
        {
            return CreateResponse(new DefaultResponse
            {
                code = ResponseResultCode.FAIL,
                sub_code = "NOT_IMPLEMENTED",
                sub_msg = "Chức năng mẫu của template chưa được triển khai (PUT api/Default/{id} gốc không có nghiệp vụ).",
            });
        }

        [HttpDelete("{id:int}")]
        public IActionResult Delete(int id)
        {
            return CreateResponse(new DefaultResponse
            {
                code = ResponseResultCode.FAIL,
                sub_code = "NOT_IMPLEMENTED",
                sub_msg = "Chức năng mẫu của template chưa được triển khai (DELETE api/Default/{id} gốc không có nghiệp vụ).",
            });
        }
    }
}
