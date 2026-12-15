using Microsoft.AspNetCore.Mvc;
using Newtouch.Sett.API.Models;
using Newtouch.Sett.API.Services;

namespace Newtouch.Sett.API.Controllers
{
    /// <summary>
    /// dot-154 Sett parity phần 1: POST /api/Parity/{Controller}_{Action}.
    /// Envelope HTTP 200 như các route Sett.API hiện có. Nếu env
    /// SETT_PARITY_KEY được đặt, bắt buộc header X-Parity-Key khớp (BFF
    /// web-sett gửi từ env cùng tên); chưa đặt thì giữ hành vi Sett.API cũ
    /// (không auth — F-API-01 đang chờ quyết user, ghi rõ trong report).
    /// </summary>
    [Route("api/Parity")]
    public class ParityController : ControllerBase
    {
        private readonly ParityService _svc;
        public ParityController(ParityService svc) { _svc = svc; }

        [HttpPost("{actionName}")]
        public ResponseBaseOld Invoke(string actionName, [FromBody] BookingRequest req)
        {
            var key = Environment.GetEnvironmentVariable("SETT_PARITY_KEY");
            if (!string.IsNullOrWhiteSpace(key) &&
                !string.Equals(Request.Headers["X-Parity-Key"].ToString(), key, StringComparison.Ordinal))
            {
                return ResponseBaseOld.Fail("Thiếu hoặc sai X-Parity-Key", "PARITY_KEY_REQUIRED");
            }
            if (req == null) return ResponseBaseOld.Fail("Request rỗng hoặc không hợp lệ");
            try
            {
                return _svc.Dispatch(actionName, req, new ParaData(req.paradata));
            }
            catch (Exception ex)
            {
                return ResponseBaseOld.Error(ex.Message);
            }
        }
    }
}
