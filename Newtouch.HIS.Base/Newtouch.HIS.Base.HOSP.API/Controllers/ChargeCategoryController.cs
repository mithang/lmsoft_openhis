using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Base.HOSP.API.Envelope;

namespace Newtouch.HIS.Base.HOSP.API.Controllers
{
    /// <summary>
    /// Danh mục thu phí hệ thống lớn — scaffold mẫu của template WebAPI gốc, không có nghiệp vụ.
    /// dot-286: trả lỗi tường minh NOT_IMPLEMENTED thay vì thành công giả
    /// "value1"/"value2" không xác thực (quy ước MRMS/OR/MRQC/PDS/CIS Default).
    /// </summary>
    [Route("api/ChargeCategory")]
    [ApiController]
    public class ChargeCategoryController : ControllerBase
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
        public IActionResult Get() => NotImplemented("GET api/ChargeCategory");

        [HttpGet("{id:int}")]
        public IActionResult Get(int id) => NotImplemented("GET api/ChargeCategory/{id}");

        [HttpPost]
        public IActionResult Post([FromBody] string value) => NotImplemented("POST api/ChargeCategory");

        [HttpPut("{id:int}")]
        public IActionResult Put(int id, [FromBody] string value) => NotImplemented("PUT api/ChargeCategory/{id}");

        [HttpDelete("{id:int}")]
        public IActionResult Delete(int id) => NotImplemented("DELETE api/ChargeCategory/{id}");
    }
}
