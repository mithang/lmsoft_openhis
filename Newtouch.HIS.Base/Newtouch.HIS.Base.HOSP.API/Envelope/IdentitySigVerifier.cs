using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using StackExchange.Redis;

namespace Newtouch.HIS.Base.HOSP.API.Envelope
{
    /// <summary>
    /// dot-2866 (review155 slice3, X-04/X-09): backend verify
    /// identitySig HMAC v2 do BFF web-base-hosp ký trong envelope
    /// POST /api/Base/&lt;Action&gt; (lib/base-api.ts buildBaseEnvelope,
    /// hợp đồng lib/session-identity-guard.ts verifyIdentityEnvelope).
    /// Trước đây backend chỉ xác thực svc token rồi tin identity
    /// body trần (userCode/userName/OrganizeId) — rò svc token là
    /// giả được mọi identity. Nay:
    /// - Secret env BFF_SESSION_SECRET phía backend (cùng giá trị
    ///   BFF ký, Trim như phía ký dot-2801, bắt buộc &gt;= 32 ký tự;
    ///   đặt mà ngắn là lỗi cấu hình, từ chối hết như NoticeHub
    ///   dot-2833). Secret không bao giờ ghi log/echo ra response.
    /// - Chưa đặt secret: non-production là staged legacy (staging
    ///   tương thích, BFF ký sẵn từ dot-2792/2822 nên đặt env là
    ///   bật verify không cần đổi portal); Production
    ///   (ASPNETCORE_ENVIRONMENT/DOTNET_ENVIRONMENT=Production hoặc
    ///   IWebHostEnvironment.IsProduction) thiếu secret thì
    ///   fail-closed từ chối mọi request Base.
    /// - Verify trên raw JSON body (Program.cs EnableBuffering):
    ///   đúng 1 khóa cho mỗi trường envelope đúng hoa-thường
    ///   (bind .NET không phân biệt hoa-thường nên khóa trùng biến
    ///   thể là mơ hồ), TokenType="base.api", identity/org sạch
    ///   như identityFromOperator (không đệm trắng/ký tự ẩn),
    ///   Timestamp giờ tường Asia/Ho_Chi_Minh trong ±5 phút,
    ///   HMAC-SHA256 domain v2 ràng action + identity + org +
    ///   Timestamp + nonce + SHA-256 payload hiệu lực (bỏ khóa
    ///   envelope cấp ngoài, JSON ổn định đúng ngữ nghĩa
    ///   JSON.stringify phía ký), so sánh FixedTimeEquals.
    /// - Replay: nonce 128-bit dedupe trong cửa sổ (hết hạn cuối
    ///   cửa sổ ±5 phút; chỉ envelope chữ ký đúng mới tiêu nonce).
    ///   Retry token-hết-hạn/transport của BFF dựng envelope/nonce
    ///   mới nên không bị chặn.
    /// - dot-2890 (review158 slice4, X-04/X-09): dual-secret
    ///   window + nonce store Redis multi-instance. Signer BFF chỉ
    ///   ký secret hiện tại; verifier chấp nhận hiện tại +
    ///   BFF_SESSION_SECRET_PREVIOUS hợp lệ (>=32, khác hiện tại)
    ///   trong cửa sổ rotation — PREVIOUS đặt mà hỏng/trùng/thiếu
    ///   hiện tại là lỗi cấu hình từ chối hết, không âm thầm bỏ
    ///   qua. Nonce: Redis atomic SET NX + TTL tới cuối cửa sổ
    ///   (env IDENTITY_NONCE_REDIS_CONNECTION, fallback
    ///   RedisConfig__Connection launcher 5333 đã đặt; sentinel
    ///   "off" tắt tường minh) — Redis đã cấu hình mà lỗi thì từ
    ///   chối, không lùi in-process (replay chéo instance không
    ///   mở lại khi Redis chết); Production có secret mà không có
    ///   Redis nonce store thì từ chối; ngoài production không
    ///   Redis giữ dedupe in-process staged/dev. Connection
    ///   string/secret không bao giờ ghi log/echo.
    /// - dot-2875 (review156): cùng verifier áp cho hai đường
    ///   ngoài /api/Base của web-base-hosp — MedicineSupplier/Query
    ///   (action ràng "MedicineSupplier.Query") và
    ///   notice/sendNoticeToUser (action "notice.sendNoticeToUser",
    ///   orgid payload phải khớp OrganizeId envelope đã ký).
    /// - LƯU Ý caller khác của BaseController: web-base-web và
    ///   web-sett (User_SubmitPersonalPassword) hiện chưa ký
    ///   identitySig — đặt secret env trên 5333 trước khi các
    ///   portal đó ký sẽ làm chúng nhận IDENTITY_SIG_INVALID.
    ///   Chỉ bật env khi mọi caller đang chạy đã ký (hiện tập trung
    ///   web-base-hosp, các portal khác đang dừng theo lệnh
    ///   2026-12-22) hoặc chấp nhận chúng dừng.
    /// </summary>
    public static class IdentitySigVerifier
    {
        public enum Result
        {
            AllowedStaged,
            AllowedVerified,
            Rejected,
        }

        private const string SigDomain = "ohis-next-identity:base-hosp:v2";
        private const string TokenType = "base.api";
        private const int SecretMinLength = 32;
        private const int MaxNonceCache = 100000;
        private static readonly TimeSpan MaxSkew = TimeSpan.FromMinutes(5);
        private static readonly TimeSpan IctOffset = TimeSpan.FromHours(7);

        private static readonly string[] CanonicalKeys =
        {
            "Token", "TokenType", "Timestamp", "OrganizeId",
            "userCode", "userName", "identitySig", "identityNonce",
        };

        private static readonly HashSet<string> EnvelopeKeys =
            new HashSet<string>(CanonicalKeys.Select(k => k.ToLowerInvariant()));

        private static readonly ConcurrentDictionary<string, DateTimeOffset> SeenNonces =
            new ConcurrentDictionary<string, DateTimeOffset>();

        // dot-2890: multiplexer Redis nonce dùng chung, cache theo
        // connection string (đổi env cần restart tiến trình như
        // mọi env secret — quy trình rotation ở registry).
        private static readonly object RedisLock = new object();
        private static string _redisConnection;
        private static ConnectionMultiplexer _redisMux;

        public static Result Verify(string rawJson, string action, bool isProduction)
            => Verify(rawJson, action, isProduction, DateTimeOffset.UtcNow, out _, out _);

        public static Result Verify(
            string rawJson, string action, bool isProduction,
            out string organizeId, out string userCode)
            => Verify(rawJson, action, isProduction, DateTimeOffset.UtcNow,
                out organizeId, out userCode);

        public static Result Verify(
            string rawJson, string action, bool isProduction, DateTimeOffset utcNow)
            => Verify(rawJson, action, isProduction, utcNow, out _, out _);

        /// <summary>dot-2875: organizeId/userCode chỉ có giá trị
        /// khi AllowedVerified (identity đã chứng minh bằng chữ
        /// ký) — caller đối chiếu thêm trường đích trong payload
        /// (vd notice.orgid) với OrganizeId đã ký.</summary>
        public static Result Verify(
            string rawJson, string action, bool isProduction, DateTimeOffset utcNow,
            out string verifiedOrganizeId, out string verifiedUserCode)
        {
            verifiedOrganizeId = null;
            verifiedUserCode = null;
            var production = isProduction || EnvIsProduction();
            var gate = ResolveSecrets(production, out var secrets);
            if (gate.HasValue) return gate.Value;
            if (string.IsNullOrEmpty(rawJson) || action == null) return Result.Rejected;

            List<KeyValuePair<string, JToken>> fields;
            try
            {
                fields = ParseTopLevel(rawJson);
            }
            catch
            {
                return Result.Rejected;
            }
            if (fields == null) return Result.Rejected;

            // Trùng khóa cấp ngoài (kể cả biến thể hoa-thường của
            // khóa envelope) là mơ hồ với bind .NET — từ chối.
            var seenExact = new HashSet<string>(StringComparer.Ordinal);
            foreach (var f in fields)
            {
                if (!seenExact.Add(f.Key)) return Result.Rejected;
            }
            var byKey = new Dictionary<string, JToken>(StringComparer.Ordinal);
            foreach (var canonical in CanonicalKeys)
            {
                var matches = fields
                    .Where(f => string.Equals(f.Key, canonical, StringComparison.OrdinalIgnoreCase))
                    .ToList();
                if (matches.Count != 1 || matches[0].Key != canonical)
                    return Result.Rejected;
                byKey[canonical] = matches[0].Value;
            }

            string Str(string key) =>
                byKey[key].Type == JTokenType.String ? (string)byKey[key] : null;

            var token = Str("Token");
            var timestamp = Str("Timestamp");
            var organizeId = Str("OrganizeId");
            var userCode = Str("userCode");
            var userName = Str("userName");
            var sig = Str("identitySig");
            var nonce = Str("identityNonce");
            if (string.IsNullOrWhiteSpace(token)
                || Str("TokenType") != TokenType
                || timestamp == null
                || !IsCleanIdentity(userCode, 128, required: true)
                || !IsCleanIdentity(userName, 256, required: false)
                || !IsCleanIdentity(organizeId, 128, required: true)
                || !IsBase64Url(nonce, 22)
                || !IsBase64Url(sig, 43))
            {
                return Result.Rejected;
            }

            if (!TryParseIctTimestamp(timestamp, out var tsInstant)) return Result.Rejected;
            if ((utcNow - tsInstant).Duration() > MaxSkew) return Result.Rejected;

            var effective = new JObject();
            foreach (var f in fields)
            {
                if (EnvelopeKeys.Contains(f.Key.ToLowerInvariant())) continue;
                effective[f.Key] = f.Value;
            }
            var payloadHash = Sha256Hex(StableJson(effective));
            if (payloadHash == null) return Result.Rejected;

            var parts = new[]
            {
                SigDomain, TokenType, action, userCode, userName,
                organizeId, timestamp, nonce, payloadHash,
            };
            // Độ dài tiền tố là số đơn vị UTF-16 cả hai phía
            // (JS string.length == C# string.Length).
            var canonicalText = string.Join("|", parts.Select(p => p.Length + ":" + p));
            // dot-2890: so hằng thời gian với từng secret ứng viên
            // (hiện tại + PREVIOUS), không dừng sớm theo vị trí
            // khớp để không lộ secret nào đã ký qua timing.
            var a = Encoding.UTF8.GetBytes(sig);
            var matched = false;
            foreach (var candidate in secrets)
            {
                string expected;
                using (var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(candidate)))
                {
                    expected = Base64Url(
                        hmac.ComputeHash(Encoding.UTF8.GetBytes(canonicalText)));
                }
                var b = Encoding.UTF8.GetBytes(expected);
                if (a.Length == b.Length
                    && CryptographicOperations.FixedTimeEquals(a, b))
                {
                    matched = true;
                }
            }
            if (!matched) return Result.Rejected;

            // Chỉ chữ ký đúng mới tiêu nonce (chống đốt nonce giả).
            if (!TryConsumeNonce(nonce, tsInstant + MaxSkew, utcNow, production))
                return Result.Rejected;
            verifiedOrganizeId = organizeId;
            verifiedUserCode = userCode;
            return Result.AllowedVerified;
        }

        /// <summary>Cổng secret dùng chung Verify/VerifyGetToken:
        /// chưa đặt env nào = staged non-production / Rejected
        /// production; đặt mà hỏng (hiện tại thiếu/ngắn, PREVIOUS
        /// hỏng/trùng — dot-2890) = Rejected mọi môi trường.
        /// Trả null + secrets (hiện tại + PREVIOUS hợp lệ) khi
        /// phải verify chữ ký thật.</summary>
        private static Result? ResolveSecrets(bool production, out List<string> secrets)
        {
            secrets = null;
            var secret = Environment.GetEnvironmentVariable("BFF_SESSION_SECRET")?.Trim();
            var previous = Environment
                .GetEnvironmentVariable("BFF_SESSION_SECRET_PREVIOUS")?.Trim();
            if (string.IsNullOrEmpty(secret) && string.IsNullOrEmpty(previous))
            {
                return production ? Result.Rejected : Result.AllowedStaged;
            }
            if (string.IsNullOrEmpty(secret)
                || secret.Length < SecretMinLength)
            {
                return Result.Rejected;
            }
            secrets = new List<string> { secret };
            if (!string.IsNullOrEmpty(previous))
            {
                if (previous.Length < SecretMinLength || previous == secret)
                {
                    secrets = null;
                    return Result.Rejected;
                }
                secrets.Add(previous);
            }
            return null;
        }

        private const string GetTokenSigDomain = "ohis-next-gettoken:base-hosp:v1";

        private static readonly string[] GetTokenKeys =
        {
            "Account", "Password", "TokenType", "Timestamp",
            "bffNonce", "bffSig",
        };

        public static Result VerifyGetToken(string rawJson, bool isProduction)
            => VerifyGetToken(rawJson, isProduction, DateTimeOffset.UtcNow);

        /// <summary>
        /// dot-2897 (review159 X-04/X-09): verify bffSig của
        /// Auth/GetToken (lib/base-api.ts buildGetTokenBody).
        /// Trước đây credential dịch vụ một mình đủ xin svc
        /// token; nay khi BFF_SESSION_SECRET đặt phía backend,
        /// body phải mang HMAC domain riêng ràng TokenType +
        /// Account + Timestamp ICT ±5 phút + bffNonce (dedupe
        /// cùng nonce store Redis, namespace riêng) + SHA-256
        /// của Password md5 — rò credential không xin được
        /// token, rò secret không có credential, sig không
        /// transplant sang account/password khác. Đúng 6 khóa
        /// canonical hoa-thường, không khóa thừa/trùng biến thể
        /// (bind .NET không phân biệt hoa-thường). Caller gọi
        /// trước CheckPwd nên sig sai không thành oracle
        /// credential/DB. Cổng rollout cùng identitySig Base:
        /// web-base-web/web-sett chưa ký sẽ nhận
        /// IDENTITY_SIG_INVALID ngay ở GetToken khi bật env.
        /// </summary>
        public static Result VerifyGetToken(
            string rawJson, bool isProduction, DateTimeOffset utcNow)
        {
            var production = isProduction || EnvIsProduction();
            var gate = ResolveSecrets(production, out var secrets);
            if (gate.HasValue) return gate.Value;
            if (string.IsNullOrEmpty(rawJson)) return Result.Rejected;

            List<KeyValuePair<string, JToken>> fields;
            try
            {
                fields = ParseTopLevel(rawJson);
            }
            catch
            {
                return Result.Rejected;
            }
            if (fields == null || fields.Count != GetTokenKeys.Length)
                return Result.Rejected;
            var byKey = new Dictionary<string, JToken>(StringComparer.Ordinal);
            foreach (var canonical in GetTokenKeys)
            {
                var matches = fields
                    .Where(f => string.Equals(f.Key, canonical, StringComparison.OrdinalIgnoreCase))
                    .ToList();
                if (matches.Count != 1 || matches[0].Key != canonical)
                    return Result.Rejected;
                byKey[canonical] = matches[0].Value;
            }

            string Str(string key) =>
                byKey[key].Type == JTokenType.String ? (string)byKey[key] : null;

            var account = Str("Account");
            var password = Str("Password");
            var timestamp = Str("Timestamp");
            var nonce = Str("bffNonce");
            var sig = Str("bffSig");
            if (!IsCleanIdentity(account, 128, required: true)
                || string.IsNullOrEmpty(password)
                || password.Length > 128
                || Str("TokenType") != TokenType
                || timestamp == null
                || !IsBase64Url(nonce, 22)
                || !IsBase64Url(sig, 43))
            {
                return Result.Rejected;
            }
            if (!TryParseIctTimestamp(timestamp, out var tsInstant)) return Result.Rejected;
            if ((utcNow - tsInstant).Duration() > MaxSkew) return Result.Rejected;

            var parts = new[]
            {
                GetTokenSigDomain, TokenType, account, timestamp,
                nonce, Sha256Hex(password),
            };
            var canonicalText = string.Join("|", parts.Select(p => p.Length + ":" + p));
            var a = Encoding.UTF8.GetBytes(sig);
            var matched = false;
            foreach (var candidate in secrets)
            {
                string expected;
                using (var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(candidate)))
                {
                    expected = Base64Url(
                        hmac.ComputeHash(Encoding.UTF8.GetBytes(canonicalText)));
                }
                var b = Encoding.UTF8.GetBytes(expected);
                if (a.Length == b.Length
                    && CryptographicOperations.FixedTimeEquals(a, b))
                {
                    matched = true;
                }
            }
            if (!matched) return Result.Rejected;
            if (!TryConsumeNonce(
                    nonce, tsInstant + MaxSkew, utcNow, production,
                    "ohis:gettoken-nonce:base-hosp:v1:"))
            {
                return Result.Rejected;
            }
            return Result.AllowedVerified;
        }

        private static bool EnvIsProduction()
        {
            foreach (var name in new[] { "ASPNETCORE_ENVIRONMENT", "DOTNET_ENVIRONMENT" })
            {
                if (string.Equals(
                        Environment.GetEnvironmentVariable(name)?.Trim(),
                        "Production",
                        StringComparison.OrdinalIgnoreCase))
                {
                    return true;
                }
            }
            return false;
        }

        /// <summary>dot-2890: tiêu nonce đúng một lần trên mọi
        /// instance. Có Redis (env riêng hoặc RedisConfig__Connection
        /// của launcher) thì SET NX + TTL là nguồn sự thật duy nhất;
        /// lỗi Redis = từ chối, không lùi in-process. Production
        /// không Redis = từ chối (multi-instance không chứng minh
        /// được dedupe); ngoài production không Redis = in-process
        /// staged/dev như dot-2866. Sentinel "off"/"none" ở env
        /// riêng tắt Redis tường minh (dev/test).</summary>
        private static bool TryConsumeNonce(
            string nonce, DateTimeOffset expiry, DateTimeOffset utcNow,
            bool production,
            string keyPrefix = "ohis:identity-nonce:base-hosp:v2:")
        {
            var ttl = expiry - utcNow;
            if (ttl <= TimeSpan.Zero) return false;
            var connection = Environment
                .GetEnvironmentVariable("IDENTITY_NONCE_REDIS_CONNECTION")
                ?.Trim();
            if (string.Equals(connection, "off", StringComparison.OrdinalIgnoreCase)
                || string.Equals(connection, "none", StringComparison.OrdinalIgnoreCase))
            {
                connection = null;
            }
            else if (string.IsNullOrEmpty(connection))
            {
                connection = Environment
                    .GetEnvironmentVariable("RedisConfig__Connection")?.Trim();
            }
            if (string.IsNullOrEmpty(connection))
            {
                if (production) return false;
                // dot-2897: namespace theo họ ký (identity/
                // gettoken) để nonce hai họ không đụng nhau.
                return TryConsumeNonceInProcess(keyPrefix + nonce, expiry, utcNow);
            }
            try
            {
                var db = RedisDb(connection);
                if (db == null) return false;
                // Hash nonce làm khóa: Redis không giữ nonce thô,
                // prefix tách namespace khỏi token/session key.
                var key = keyPrefix + Sha256Hex(nonce);
                return db.StringSet(key, "1", ttl, When.NotExists);
            }
            catch
            {
                // Redis đã cấu hình mà không tới được/lỗi auth/parse:
                // fail-closed, không echo connection string ra đâu.
                return false;
            }
        }

        private static IDatabase RedisDb(string connection)
        {
            lock (RedisLock)
            {
                if (_redisMux == null || _redisConnection != connection)
                {
                    var options = ConfigurationOptions.Parse(connection);
                    // Không treo request theo timeout mặc định 5s của
                    // StackExchange khi Redis chết; lỗi nhanh để
                    // fail-closed. AbortOnConnectFail=false để mux
                    // tự nối lại khi Redis hồi, lệnh lúc mất nối ném
                    // exception và bị từ chối ở caller.
                    options.AbortOnConnectFail = false;
                    options.ConnectTimeout = Math.Min(options.ConnectTimeout, 2000);
                    options.SyncTimeout = Math.Min(options.SyncTimeout, 2000);
                    options.AsyncTimeout = Math.Min(options.AsyncTimeout, 2000);
                    var mux = ConnectionMultiplexer.Connect(options);
                    var old = _redisMux;
                    _redisMux = mux;
                    _redisConnection = connection;
                    old?.Dispose();
                }
                return _redisMux.GetDatabase();
            }
        }

        private static bool TryConsumeNonceInProcess(
            string nonce, DateTimeOffset expiry, DateTimeOffset utcNow)
        {
            if (SeenNonces.Count >= MaxNonceCache)
            {
                foreach (var kv in SeenNonces)
                {
                    if (kv.Value <= utcNow) SeenNonces.TryRemove(kv.Key, out _);
                }
                if (SeenNonces.Count >= MaxNonceCache) return false;
            }
            if (SeenNonces.TryAdd(nonce, expiry)) return true;
            // Mục cũ đã hết hạn (nonce tái dùng sau cửa sổ — thực tế
            // timestamp cũng hết hạn nên không tới đây) thì thay thế
            // nguyên tử thay vì khóa nonce vĩnh viễn trong process.
            return SeenNonces.TryGetValue(nonce, out var oldExpiry)
                && oldExpiry <= utcNow
                && SeenNonces.TryUpdate(nonce, expiry, oldExpiry);
        }

        /// <summary>Parse cấp ngoài giữ nguyên thứ tự/trùng khóa;
        /// DateParseHandling.None để chuỗi ngày giữ nguyên chuỗi
        /// như JSON.parse phía ký.</summary>
        private static List<KeyValuePair<string, JToken>> ParseTopLevel(string rawJson)
        {
            using (var sr = new StringReader(rawJson))
            using (var reader = new JsonTextReader(sr)
            {
                DateParseHandling = DateParseHandling.None,
                FloatParseHandling = FloatParseHandling.Double,
            })
            {
                if (!reader.Read() || reader.TokenType != JsonToken.StartObject)
                    return null;
                var fields = new List<KeyValuePair<string, JToken>>();
                while (reader.Read())
                {
                    if (reader.TokenType == JsonToken.EndObject)
                    {
                        // Nội dung thừa sau object là JSON hỏng.
                        return reader.Read() ? null : fields;
                    }
                    if (reader.TokenType != JsonToken.PropertyName) return null;
                    var key = (string)reader.Value;
                    // ReadFrom phải đứng ở token đầu của value;
                    // đứng ở PropertyName nó trả JProperty và để
                    // reader lệch một token (mất khóa kế tiếp).
                    if (!reader.Read()) return null;
                    var value = JToken.ReadFrom(reader);
                    fields.Add(new KeyValuePair<string, JToken>(key, value));
                }
                return null;
            }
        }

        private static bool TryParseIctTimestamp(string timestamp, out DateTimeOffset instant)
        {
            instant = default;
            if (timestamp.Length != 19
                || timestamp[4] != '-' || timestamp[7] != '-'
                || timestamp[10] != 'T'
                || timestamp[13] != ':' || timestamp[16] != ':')
            {
                return false;
            }
            if (!DateTime.TryParseExact(
                    timestamp,
                    "yyyy-MM-dd'T'HH:mm:ss",
                    CultureInfo.InvariantCulture,
                    DateTimeStyles.None,
                    out var wall))
            {
                return false;
            }
            instant = new DateTimeOffset(wall, IctOffset);
            return true;
        }

        private static bool IsBase64Url(string value, int length)
        {
            if (value == null || value.Length != length) return false;
            foreach (var c in value)
            {
                if (!(char.IsLetterOrDigit(c) || c == '-' || c == '_')) return false;
            }
            return true;
        }

        /// <summary>Khớp cleanIdentityField phía BFF: không đệm
        /// trắng, trần code point, không ký tự ẩn/điều khiển
        /// (tập isHiddenIdentityCodePoint dot-2842).</summary>
        private static bool IsCleanIdentity(string value, int maxCodePoints, bool required)
        {
            if (value == null) return false;
            if (required && value.Length == 0) return false;
            if (value != value.Trim()) return false;
            var count = 0;
            for (var i = 0; i < value.Length; i++)
            {
                int cp;
                if (char.IsHighSurrogate(value[i]))
                {
                    if (i + 1 >= value.Length || !char.IsLowSurrogate(value[i + 1]))
                        return false;
                    cp = char.ConvertToUtf32(value[i], value[i + 1]);
                    i++;
                }
                else if (char.IsLowSurrogate(value[i]))
                {
                    return false;
                }
                else
                {
                    cp = value[i];
                }
                if (IsHiddenCodePoint(cp)) return false;
                if (++count > maxCodePoints) return false;
            }
            return true;
        }

        private static bool IsHiddenCodePoint(int code)
        {
            return code <= 0x1f
                || (code >= 0x7f && code <= 0x9f)
                || code == 0x00ad
                || code == 0x034f
                || code == 0x061c
                || code == 0x115f
                || code == 0x1160
                || code == 0x17b4
                || code == 0x17b5
                || code == 0x180e
                || (code >= 0x200b && code <= 0x200f)
                || (code >= 0x202a && code <= 0x202e)
                || (code >= 0x2060 && code <= 0x206f)
                || code == 0x3164
                || (code >= 0xfe00 && code <= 0xfe0f)
                || code == 0xfeff
                || code == 0xffa0
                || (code >= 0xfff9 && code <= 0xfffb)
                || (code >= 0xd800 && code <= 0xdfff)
                || (code >= 0xfdd0 && code <= 0xfdef)
                || code == 0xfffe
                || code == 0xffff
                || (code >= 0xe0000 && code <= 0xe007f)
                || (code >= 0xe0100 && code <= 0xe01ef)
                || (code > 0xffff && (code & 0xfffe) == 0xfffe);
        }

        private static string Sha256Hex(string text)
        {
            if (text == null) return null;
            using (var sha = SHA256.Create())
            {
                var hash = sha.ComputeHash(Encoding.UTF8.GetBytes(text));
                return string.Concat(hash.Select(x => x.ToString("x2")));
            }
        }

        private static string Base64Url(byte[] bytes)
            => Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

        /// <summary>JSON ổn định đúng stableJson phía ký: khóa
        /// object sắp xếp ordinal UTF-16 (JS sort mặc định), chuỗi
        /// thoát như JSON.stringify, số định dạng như
        /// Number::toString. Kiểu lạ (Date/Guid/Bytes...) trả null
        /// để từ chối thay vì hash khác phía ký.</summary>
        private static string StableJson(JToken token)
        {
            switch (token.Type)
            {
                case JTokenType.Null:
                case JTokenType.Undefined:
                    return "null";
                case JTokenType.Boolean:
                    return (bool)token ? "true" : "false";
                case JTokenType.String:
                    return JsString((string)token);
                case JTokenType.Integer:
                    // Convert.ToDouble(BigInteger) lệch 1 ulp với
                    // số nguyên >2^53 (vector dot-2866:
                    // 123456789012345680000) — parse chuỗi như
                    // JSON.parse phía ký.
                    return JsNumber(double.Parse(
                        token.ToString(Formatting.None),
                        NumberStyles.Float,
                        CultureInfo.InvariantCulture));
                case JTokenType.Float:
                    return JsNumber((double)((JValue)token).Value);
                case JTokenType.Array:
                {
                    var items = ((JArray)token).Select(StableJson).ToList();
                    return items.Any(i => i == null)
                        ? null
                        : "[" + string.Join(",", items) + "]";
                }
                case JTokenType.Object:
                {
                    var props = ((JObject)token).Properties()
                        .OrderBy(p => p.Name, StringComparer.Ordinal)
                        .ToList();
                    var parts = new List<string>();
                    foreach (var p in props)
                    {
                        var v = StableJson(p.Value);
                        if (v == null) return null;
                        parts.Add(JsString(p.Name) + ":" + v);
                    }
                    return "{" + string.Join(",", parts) + "}";
                }
                default:
                    return null;
            }
        }

        private static string JsString(string value)
        {
            var sb = new StringBuilder(value.Length + 2);
            sb.Append('"');
            for (var i = 0; i < value.Length; i++)
            {
                var c = value[i];
                switch (c)
                {
                    case '"': sb.Append("\\\""); break;
                    case '\\': sb.Append("\\\\"); break;
                    case '\b': sb.Append("\\b"); break;
                    case '\f': sb.Append("\\f"); break;
                    case '\n': sb.Append("\\n"); break;
                    case '\r': sb.Append("\\r"); break;
                    case '\t': sb.Append("\\t"); break;
                    default:
                        if (c < 0x20
                            || (char.IsHighSurrogate(c)
                                && (i + 1 >= value.Length
                                    || !char.IsLowSurrogate(value[i + 1])))
                            || (char.IsLowSurrogate(c)
                                && (i == 0 || !char.IsHighSurrogate(value[i - 1]))))
                        {
                            // JSON.stringify thoát control + lone
                            // surrogate dạng \uXXXX chữ thường.
                            sb.Append("\\u").Append(((int)c).ToString("x4"));
                        }
                        else
                        {
                            sb.Append(c);
                        }
                        break;
                }
            }
            sb.Append('"');
            return sb.ToString();
        }

        /// <summary>ECMAScript Number::toString từ biểu diễn
        /// round-trip ngắn nhất của .NET ("R").</summary>
        private static string JsNumber(double value)
        {
            if (double.IsNaN(value) || double.IsInfinity(value)) return null;
            if (value == 0) return "0";
            var sign = value < 0 ? "-" : "";
            var r = Math.Abs(value).ToString("R", CultureInfo.InvariantCulture);
            var exp = 0;
            var mantissa = r;
            var eAt = r.IndexOf('E');
            if (eAt >= 0)
            {
                exp = int.Parse(r.Substring(eAt + 1), CultureInfo.InvariantCulture);
                mantissa = r.Substring(0, eAt);
            }
            var dotAt = mantissa.IndexOf('.');
            var intPart = dotAt >= 0 ? mantissa.Substring(0, dotAt) : mantissa;
            var fracPart = dotAt >= 0 ? mantissa.Substring(dotAt + 1) : "";
            // value = digits * 10^(n-k), k = độ dài digits.
            var digits = (intPart + fracPart).TrimStart('0');
            var n = intPart.Length + exp
                - ((intPart + fracPart).Length - (intPart + fracPart).TrimStart('0').Length);
            digits = digits.TrimEnd('0');
            var k = digits.Length;
            if (k == 0) return "0";
            string body;
            if (k <= n && n <= 21)
            {
                body = digits + new string('0', n - k);
            }
            else if (0 < n && n <= 21)
            {
                body = digits.Substring(0, n) + "." + digits.Substring(n);
            }
            else if (-6 < n && n <= 0)
            {
                body = "0." + new string('0', -n) + digits;
            }
            else
            {
                var e = n - 1;
                body = digits[0]
                    + (k > 1 ? "." + digits.Substring(1) : "")
                    + "e" + (e >= 0 ? "+" : "-")
                    + Math.Abs(e).ToString(CultureInfo.InvariantCulture);
            }
            return sign + body;
        }
    }
}
