using System;
using System.Linq;
using System.Security.Cryptography;
using System.Text;

namespace Newtouch.HIS.Base.HOSP.API.Hubs
{
    /// <summary>
    /// dot-2897 (review159 X-04/X-09): verifier hubTicket dùng
    /// chung cho NoticeHub.OnConnected (dot-2833) và middleware
    /// negotiate trong Program.cs. Trước đây negotiate unsigned:
    /// ai biết user/orgid/appid cũng xin được connectionToken
    /// (dù không nối hub được khi ticket bật) — nay BFF mint
    /// ticket trước negotiate, gửi kèm query hubticket, backend
    /// verify trước khi SignalR cấp token. Cùng hợp đồng:
    /// identity canonical (NFC, không rỗng/trắng/điều khiển/
    /// ":"/"," , &lt;=256) luôn fail-closed; env
    /// NOTICE_HUB_TICKET_SECRET đặt (cùng BFF_SESSION_SECRET
    /// phía Next, &gt;=32) thì bắt buộc ticket HMAC-SHA256 ràng
    /// orgId+user+appId+exp+nonce (TTL 120s + lệch đồng hồ 30s);
    /// dual-secret PREVIOUS dot-2890 trong cửa sổ rotation,
    /// PREVIOUS hỏng/trùng/thiếu hiện tại là Misconfigured từ
    /// chối hết; chưa đặt env nào là AllowedStaged legacy.
    /// Secret/ticket không bao giờ ghi log/echo.
    /// </summary>
    public static class NoticeHubTicketVerifier
    {
        public enum Result
        {
            AllowedStaged,
            AllowedVerified,
            Rejected,
            Misconfigured,
        }

        private const string TicketDomain = "ohis-next-notice-hub:base-hosp:v1";

        public static string Normalize(string value)
            => value == null ? null : value.Normalize(NormalizationForm.FormC);

        public static bool IsCanonicalIdentityPart(string value)
        {
            if (string.IsNullOrEmpty(value) || value.Length > 256) return false;
            foreach (var c in value)
            {
                if (char.IsWhiteSpace(c) || char.IsControl(c) || c == ':' || c == ',')
                    return false;
            }
            return true;
        }

        private static string Base64Url(byte[] bytes)
            => Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

        private static bool IsBase64Url(string value, int length)
        {
            if (value == null || value.Length != length) return false;
            foreach (var c in value)
            {
                if (!(char.IsLetterOrDigit(c) || c == '-' || c == '_')) return false;
            }
            return true;
        }

        /// <summary>Identity trả ra đã NFC hóa (kể cả staged) để
        /// khóa hub khớp FindUser; Rejected/Misconfigured thì
        /// caller từ chối, không dùng identity.</summary>
        public static Result Validate(
            string orgIdRaw, string userRaw, string appIdRaw, string ticket,
            out string orgId, out string usercode, out string appId)
        {
            orgId = Normalize(orgIdRaw);
            usercode = Normalize(userRaw);
            appId = Normalize(appIdRaw);
            if (!IsCanonicalIdentityPart(orgId)
                || !IsCanonicalIdentityPart(usercode)
                || !IsCanonicalIdentityPart(appId))
            {
                return Result.Rejected;
            }

            var secret = Environment.GetEnvironmentVariable("NOTICE_HUB_TICKET_SECRET")?.Trim();
            var previous = Environment
                .GetEnvironmentVariable("NOTICE_HUB_TICKET_SECRET_PREVIOUS")?.Trim();
            if (string.IsNullOrEmpty(secret) && string.IsNullOrEmpty(previous))
            {
                return Result.AllowedStaged;
            }
            if (string.IsNullOrEmpty(secret) || secret.Length < 32
                || (!string.IsNullOrEmpty(previous)
                    && (previous.Length < 32 || previous == secret)))
            {
                return Result.Misconfigured;
            }
            var secrets = string.IsNullOrEmpty(previous)
                ? new[] { secret }
                : new[] { secret, previous };

            var parts = ticket?.Split('.');
            if (parts == null || parts.Length != 4 || parts[0] != "v1"
                || !long.TryParse(parts[1], out var expSec)
                || !IsBase64Url(parts[2], 22)
                || !IsBase64Url(parts[3], 43))
            {
                return Result.Rejected;
            }
            var nowSec = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            if (expSec < nowSec || expSec > nowSec + 150)
            {
                return Result.Rejected;
            }
            var payloadParts = new[] { TicketDomain, orgId, usercode, appId, parts[1], parts[2] };
            var canonical = string.Join("|", payloadParts.Select(p => p.Length + ":" + p));
            var a = Encoding.UTF8.GetBytes(parts[3]);
            var matched = false;
            foreach (var candidate in secrets)
            {
                using (var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(candidate)))
                {
                    var expected = Base64Url(hmac.ComputeHash(Encoding.UTF8.GetBytes(canonical)));
                    var b = Encoding.UTF8.GetBytes(expected);
                    if (a.Length == b.Length
                        && CryptographicOperations.FixedTimeEquals(a, b))
                    {
                        matched = true;
                    }
                }
            }
            return matched ? Result.AllowedVerified : Result.Rejected;
        }
    }
}
