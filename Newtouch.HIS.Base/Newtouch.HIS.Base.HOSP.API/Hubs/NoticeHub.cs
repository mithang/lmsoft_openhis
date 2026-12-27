using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.SignalR;
using Newtouch.Infrastructure;

namespace Newtouch.HIS.Base.HOSP.API.Hubs
{
    public class NoticeHubUser
    {
        public string appId { get; set; }
        public string usercode { get; set; }
        public string orgId { get; set; }
        public int connStu { get; set; }
        public List<string> connectionId { get; set; } = new List<string>();
    }

    /// <summary>
    /// Port Core SignalR của Models/Notice/noticeHub (SignalR 2) bên HOSP.API.
    /// Logic OnConnected/OnDisconnected giữ nguyên (connStu qua EnumNoticeUserConnStu
    /// của Infra); OnReconnected không có trong Core nên gộp vào OnConnected.
    /// GIỚI HẠN (ghi rõ): bản gốc lưu connection qua Redis (cross-process); bản port
    /// dùng dict tĩnh cùng process (giống hub bên HOSP web). Client nối vào hub của
    /// HOSP.API sẽ nhận được message từ NoticeController của chính host này; client
    /// nối vào hub web (5233) thì không (khác process). Endpoint hub tồn tại, không 404.
    /// Client SignalR 2 (jQuery) cũ không nói được protocol Core — cần client
    /// @microsoft/signalr mới để push trực tiếp.
    ///
    /// dot-2833 (review150 X-16/A081/A114/A115): hub auth/identity
    /// binding BFF->SignalR. Truoc day hub khong auth: ai biet URL
    /// cung tu khai user/orgid mao danh nhan thong bao nguoi khac,
    /// goi SendToAll/JoinGroup broadcast gia, noi an danh tao khoa
    /// ":". Nay: (1) identity query bat buoc canonical (NFC, khong
    /// rong/trang/dieu khien/":", <=256) — sai thi HubException
    /// truoc khi dang ky; (2) env NOTICE_HUB_TICKET_SECRET dat
    /// (cung gia tri BFF_SESSION_SECRET phia Next, >=32; dat ma
    /// ngan la loi cau hinh, tu choi het) thi bat buoc hubticket
    /// HMAC-SHA256 BFF mint rang orgId+user+appId+exp+nonce
    /// (lib/notice-hub-ticket, TTL 120s) — sai/het han/tamper/
    /// ticket cua phien khac deu tu choi; chua dat env thi staged
    /// legacy (parent dat env 2 phia khi deploy de dong han);
    /// (3) method hub client-goi-duoc luon HubException: push chi
    /// tu server qua IHubContext + NoticeController
    /// .SendNoticeToUser [DefaultAuthorize]; (4) tran
    /// MaxConnectionsPerUser connection/user (nhieu tab/phien hop
    /// le van noi duoc) + tran tong user chong flood dang ky.
    /// </summary>
    public class NoticeHub : Hub
    {
        private static readonly ConcurrentDictionary<string, NoticeHubUser> _users
            = new ConcurrentDictionary<string, NoticeHubUser>();

        private const int MaxConnectionsPerUser = 10;
        private const int MaxHubUsers = 10000;
        private const string TicketDomain = "ohis-next-notice-hub:base-hosp:v1";

        private static string Key(string orgId, string usercode) => (orgId ?? "") + ":" + (usercode ?? "");

        public static NoticeHubUser FindUser(string orgId, string usercode)
        {
            // dot-2833: khoa dang ky da NFC hoa o OnConnected;
            // duong gui canonical phia BFF cung NFC, chuan hoa
            // ca o day de caller cu gui NFD van khop dung dich.
            _users.TryGetValue(Key(Normalize(orgId), Normalize(usercode)), out var u);
            return u;
        }

        private string Q(string name) => Context.GetHttpContext()?.Request.Query[name].FirstOrDefault();

        private static string Normalize(string value)
            => value == null ? null : value.Normalize(NormalizationForm.FormC);

        private static bool IsCanonicalIdentityPart(string value)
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

        /// <summary>
        /// dot-2833: xac thuc ket noi truoc khi dang ky. Nem
        /// HubException (client nhan loi handshake, khong vao
        /// _users) khi identity hong hoac ticket khong hop le.
        /// Tra identity da NFC hoa de khoa hub khop FindUser.
        /// </summary>
        private (string orgId, string usercode, string appId) ValidateConnection()
        {
            var orgId = Normalize(Q("orgid"));
            var usercode = Normalize(Q("user"));
            var appId = Normalize(Q("appid"));
            if (!IsCanonicalIdentityPart(orgId)
                || !IsCanonicalIdentityPart(usercode)
                || !IsCanonicalIdentityPart(appId))
            {
                throw new HubException("Thiếu thông tin kết nối hub thông báo");
            }

            var secret = Environment.GetEnvironmentVariable("NOTICE_HUB_TICKET_SECRET")?.Trim();
            // dot-2890 (review158 X-04/X-09): dual-secret window
            // rotation — BFF mint chi ky secret hien tai, hub chap
            // nhan hien tai + NOTICE_HUB_TICKET_SECRET_PREVIOUS hop
            // le (>=32, khac hien tai) trong cua so chuyen doi.
            // PREVIOUS dat ma hong/trung/thieu hien tai la loi cau
            // hinh tu choi het, khong staged/am tham bo qua.
            var previous = Environment
                .GetEnvironmentVariable("NOTICE_HUB_TICKET_SECRET_PREVIOUS")?.Trim();
            if (string.IsNullOrEmpty(secret) && string.IsNullOrEmpty(previous))
            {
                // Staged: chua dat secret thi legacy, identity
                // canonical o tren van fail-closed. Production
                // phai dat env nay cung BFF_SESSION_SECRET.
                return (orgId, usercode, appId);
            }
            if (string.IsNullOrEmpty(secret) || secret.Length < 32
                || (!string.IsNullOrEmpty(previous)
                    && (previous.Length < 32 || previous == secret)))
            {
                throw new HubException("Hub thông báo chưa cấu hình đúng");
            }
            var secrets = string.IsNullOrEmpty(previous)
                ? new[] { secret }
                : new[] { secret, previous };

            var ticket = Q("hubticket");
            var parts = ticket?.Split('.');
            if (parts == null || parts.Length != 4 || parts[0] != "v1"
                || !long.TryParse(parts[1], out var expSec)
                || !IsBase64Url(parts[2], 22)
                || !IsBase64Url(parts[3], 43))
            {
                throw new HubException("Thiếu thông tin kết nối hub thông báo");
            }
            var nowSec = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            // TTL BFF 120s + lech dong ho 30s; exp xa hon la gia.
            if (expSec < nowSec || expSec > nowSec + 150)
            {
                throw new HubException("Thiếu thông tin kết nối hub thông báo");
            }
            var payloadParts = new[] { TicketDomain, orgId, usercode, appId, parts[1], parts[2] };
            var canonical = string.Join("|", payloadParts.Select(p => p.Length + ":" + p));
            // dot-2890: so hang thoi gian tung secret ung vien,
            // khong dung som theo vi tri khop.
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
            if (!matched)
            {
                throw new HubException("Thiếu thông tin kết nối hub thông báo");
            }
            return (orgId, usercode, appId);
        }

        // dot-2833: method goc client-goi-duoc la be mat broadcast
        // gia mao (hub khong auth truoc day, ke ca co ticket thi
        // nguoi dung thuong cung khong duoc broadcast cho nguoi
        // khac). Giu chu ky cho tuong thich protocol, luon tu
        // choi; push hop le chi tu server (NoticeController).
        private static HubException BroadcastDenied()
            => new HubException("Kênh thông báo chỉ nhận thông báo từ hệ thống");

        public Task SendToAll(string name, string message) => throw BroadcastDenied();

        public Task SendToCaller(string name, string message) => throw BroadcastDenied();

        public Task SendToOtherUsers(string name, string message) => throw BroadcastDenied();

        public Task SendToUserbyConId(string name, string message, string connectionId) => throw BroadcastDenied();

        public Task SendToGroup(string name, string message, string groupName) => throw BroadcastDenied();

        public Task SendToUser(string name, string message, string user) => throw BroadcastDenied();

        public Task SendToRangeOfConIds(string name, string message, List<string> connectionIds) => throw BroadcastDenied();

        public Task SendToGroups(string name, string message, List<string> groupIds) => throw BroadcastDenied();

        public Task SendToUsers(string name, string message, IList<string> users) => throw BroadcastDenied();

        public Task JoinGroup(string groupName) => throw BroadcastDenied();

        public Task LeaveGroup(string groupName) => throw BroadcastDenied();

        public override async Task OnConnectedAsync()
        {
            var (orgId, usercode, appId) = ValidateConnection();
            var key = Key(orgId, usercode);
            if (!_users.ContainsKey(key) && _users.Count >= MaxHubUsers)
            {
                throw new HubException("Hub thông báo đang quá tải");
            }
            var user = _users.GetOrAdd(key, _ => new NoticeHubUser
            {
                appId = appId,
                usercode = usercode,
                orgId = orgId,
            });
            lock (user)
            {
                if (!user.connectionId.Contains(Context.ConnectionId))
                {
                    if (user.connectionId.Count >= MaxConnectionsPerUser)
                    {
                        throw new HubException("Hub thông báo đang quá tải");
                    }
                    user.connectionId.Add(Context.ConnectionId);
                }
                user.connStu = (int)EnumNoticeUserConnStu.conn;
            }
            await base.OnConnectedAsync();
        }

        public override async Task OnDisconnectedAsync(Exception exception)
        {
            var orgId = Normalize(Q("orgid"));
            var usercode = Normalize(Q("user"));
            if (_users.TryGetValue(Key(orgId, usercode), out var user))
            {
                lock (user)
                {
                    user.connectionId.Remove(Context.ConnectionId);
                    // dot-2611 (review104 A115): chi danh dau disconn khi
                    // khong con connection nao — truoc day dong 1 tab
                    // dat disconn du tab khac con noi, SendNoticeToUser
                    // kiem connStu nen bo qua nguoi nhan dang online.
                    user.connStu = user.connectionId.Count > 0
                        ? (int)EnumNoticeUserConnStu.conn
                        : (int)EnumNoticeUserConnStu.disconn;
                }
            }
            await base.OnDisconnectedAsync(exception);
        }
    }
}
