using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json.Linq;
using Newtouch.Sett.API.Models;
using Newtouch.Sett.API.Services;

namespace Newtouch.Sett.API.Controllers
{
    /// <summary>
    /// dot-163: POST /api/OutpatientPharmacy/{action} — route gốc PDS Web
    /// gọi qua SiteSettAPIHelper (body phẳng {yfbmCode,yxq,TimeStamp} /
    /// {cfnm} / {keyword}, không token, không OrganizeId). Chấp nhận cả
    /// hai shape: body phẳng gốc và envelope BFF {OrganizeId,user,paradata}
    /// như Parity (BFF inject org từ session). Thiếu org thì fallback
    /// Top_OrganizeId cấu hình (bệnh viện đơn tổ chức, caller gốc không gửi
    /// org). Envelope HTTP 200 như mọi route Sett.API.
    /// Nếu env SETT_PARITY_KEY được đặt, bắt buộc header X-Parity-Key khớp
    /// (cùng mẫu ParityController dot-154); chưa đặt thì giữ hành vi gốc
    /// không auth — F-API-01 đang chờ quyết user, ghi rõ trong report.
    /// Action ghi Updatefyzt/UpdatefyztByFY trả FAIL rõ, không ghi DB.
    /// </summary>
    [Route("api/OutpatientPharmacy")]
    public class OutpatientPharmacyController : ControllerBase
    {
        private readonly OutpatientPharmacyService _svc;
        private readonly SettDb _db;

        public OutpatientPharmacyController(OutpatientPharmacyService svc, SettDb db)
        {
            _svc = svc;
            _db = db;
        }

        [HttpPost("{actionName}")]
        public ResponseBaseOld Invoke(string actionName, [FromBody] JObject body)
        {
            var key = Environment.GetEnvironmentVariable("SETT_PARITY_KEY");
            if (!string.IsNullOrWhiteSpace(key) &&
                !string.Equals(Request.Headers["X-Parity-Key"].ToString(), key, StringComparison.Ordinal))
            {
                return ResponseBaseOld.Fail("Thiếu hoặc sai X-Parity-Key", "PARITY_KEY_REQUIRED");
            }
            if (body == null) return ResponseBaseOld.Fail("Request rỗng hoặc không hợp lệ");
            try
            {
                var paraObj = body["paradata"] as JObject ?? body;
                var para = new ParaData(paraObj);
                var org = para.Get("OrganizeId") ?? para.Get("organizeId")
                    ?? body["OrganizeId"]?.ToString() ?? _db.TopOrganizeId;
                return _svc.Dispatch(actionName, org?.Trim(), para);
            }
            catch (Exception ex)
            {
                return ResponseBaseOld.Error(ex.Message);
            }
        }
    }
}
