using Microsoft.AspNetCore.Mvc;
using Newtouch.CIS.API.Envelope;

namespace Newtouch.CIS.API.Controllers
{
    /// <summary>
    /// Scaffold mẫu của template WebAPI gốc (api/Tests), không có nghiệp vụ.
    /// dot-286: trả lỗi tường minh NOT_IMPLEMENTED thay vì thành công giả
    /// "value1"/"value2" không xác thực (quy ước MRMS/OR/MRQC/PDS/CIS Default).
    /// </summary>
    [ApiController]
    [Route("api/Tests")]
    public class TestsController : ControllerBase
    {
        private IActionResult NotImplemented(string action)
        {
            return Ok(new DefaultResponse
            {
                code = ResponseResultCode.FAIL,
                sub_code = "NOT_IMPLEMENTED",
                sub_msg = $"Chức năng mẫu của template chưa được triển khai ({action} gốc chỉ trả chuỗi mẫu, không có nghiệp vụ).",
            });
        }

        [HttpGet]
        public IActionResult Get() => NotImplemented("GET api/Tests");

        [HttpGet("{id:int}")]
        public IActionResult Get(int id) => NotImplemented("GET api/Tests/{id}");

        [HttpPost]
        public IActionResult Post([FromBody] string value) => NotImplemented("POST api/Tests");

        [HttpPut("{id:int}")]
        public IActionResult Put(int id, [FromBody] string value) => NotImplemented("PUT api/Tests/{id}");

        [HttpDelete("{id:int}")]
        public IActionResult Delete(int id) => NotImplemented("DELETE api/Tests/{id}");
    }
}
