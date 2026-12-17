using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Base.HOSP.API.Envelope;

namespace Newtouch.HIS.Base.HOSP.API.Controllers
{
    /// <summary>
    /// Thuốc — scaffold mẫu của template WebAPI gốc, không có nghiệp vụ.
    /// dot-286: trả lỗi tường minh NOT_IMPLEMENTED thay vì thành công giả
    /// "value1"/"value2" không xác thực (quy ước MRMS/OR/MRQC/PDS/CIS Default).
    /// </summary>
    [Route("api/Medicine")]
    [ApiController]
    public class MedicineController : ControllerBase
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
        public IActionResult Get() => NotImplemented("GET api/Medicine");

        [HttpGet("{id:int}")]
        public IActionResult Get(int id) => NotImplemented("GET api/Medicine/{id}");

        [HttpPost]
        public IActionResult Post([FromBody] string value) => NotImplemented("POST api/Medicine");

        [HttpPut("{id:int}")]
        public IActionResult Put(int id, [FromBody] string value) => NotImplemented("PUT api/Medicine/{id}");

        [HttpDelete("{id:int}")]
        public IActionResult Delete(int id) => NotImplemented("DELETE api/Medicine/{id}");
    }
}
