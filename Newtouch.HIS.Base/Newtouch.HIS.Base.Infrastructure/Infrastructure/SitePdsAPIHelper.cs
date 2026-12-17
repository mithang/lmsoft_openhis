using System;
using Newtonsoft.Json.Linq;
using NewtouchHIS.Lib.Framework.Operator;
using Newtouch.Tools;
using System.Collections.Concurrent;
using System.Net.Http;
using System.Text;

namespace Newtouch.Infrastructure
{
    /// <summary>
    /// Kho dược
    /// </summary>
    public class SitePdsApiHelper
    {
        /// <summary>
        /// Loại token API mà helper này mint/gắn (phải trùng nhau: Authorize ở
        /// đích kiểm tra identity.TokenType == request.TokenType).
        /// </summary>
        private const string ApiTokenType = "Base.web";
        /// <summary>
        /// Quyết toán API
        /// </summary>
        private static readonly string _sitePdsAPIHost;

        /// <summary>
        /// Hàm khởi tạo tĩnh
        /// </summary>
        static SitePdsApiHelper()
        {
            _sitePdsAPIHost = ConfigurationHelper.GetAppConfigValue("SitePdsAPIHost");
            if (string.IsNullOrWhiteSpace(_sitePdsAPIHost))
            {
                _sitePdsAPIHost = "localhost:20138";
            }
        }

        /// <summary>
        /// GetToken
        /// </summary>
        /// <param name="force">Có làm mới mạnh không Token</param>
        /// <returns></returns>
        public static string GetToken(bool force = false)
        {
            var opr = OperatorProvider.GetCurrent();
            if (opr == null)
            {
                return null;
            }
            var key = string.Format("Token.Access.API.Sett.{0}.{1}", opr.UserId.Replace("-", ""), opr.OrganizeId.Replace("-", ""));
            if (!force && _tokenCache.TryGetValue(key, out var cached)
                && cached.LastRequestTime >= DateTime.Now.AddMinutes(-19))
            {
                return cached.Token;
            }
            var tk = GetTokenFromApi();
            if (string.IsNullOrWhiteSpace(tk))
            {
                return null;
            }
            _tokenCache[key] = new TokenCacheEntry { Token = tk, LastRequestTime = DateTime.Now };
            return tk;
        }

        /// <summary>
        /// post json return T
        /// </summary>
        /// <typeparam name="T"></typeparam>
        /// <param name="url"></param>
        /// <param name="req"></param>
        /// <param name="tokenExpireReTryTimes">DoToken Số lần thử lại khi hết hạn</param>
        /// <returns></returns>
        private static readonly HttpClient _http = new HttpClient();
        private static readonly ConcurrentDictionary<string, TokenCacheEntry> _tokenCache =
            new ConcurrentDictionary<string, TokenCacheEntry>();

        private class TokenCacheEntry
        {
            public string Token { get; set; }
            public DateTime LastRequestTime { get; set; }
        }

        public static T Request<T>(string url, object req, int tokenExpireReTryTimes = 1,
            string forwardToken = null, string forwardTokenType = null) where T : new()
        {
            // dot-247: caller là HOSP.API (Next.js BFF gọi bằng token dịch vụ
            // svc-nextjs, TokenType "base.api", đã được CommonExecute của
            // HOSP.API xác thực) thì chuyển tiếp chính token đó sang PDS.API.
            // Hai API dùng chung Redis DB0 + cùng semantics TokenStore (GUID
            // -> JSON identity, Identity giống hệt nhau) nên PDS.API
            // [DefaultAuthorize] kiểm chứng token/TokenType/Account/UserId
            // như thường — không bypass auth, không cần bảng đăng ký ủy
            // quyền xt_accessregistor (vendor DDL vắng ở demo DB) của đường
            // mint proxy, không phân phối thêm credential dịch vụ vào
            // HOSP.API. Identity phía PDS vẫn là svc-nextjs như mọi luồng
            // BFF -> API; OrganizeId/CreatorCode nghiệp vụ đi trong DTO như
            // gốc. Caller không truyền token (web .NET gốc) giữ nguyên đường
            // mint GetTokenbyProxy F14.
            if (!string.IsNullOrWhiteSpace(forwardToken))
            {
                var forwarded = AttachToken(req, forwardToken,
                    string.IsNullOrWhiteSpace(forwardTokenType) ? ApiTokenType : forwardTokenType);
                return PostRaw<T>(url, forwarded);
            }
            // F14 (phương án (c)): gắn token API vào mọi request — đúng thứ tự
            // comment PharmacyDepartmentController prescribe ("sửa helper
            // trước, rồi mới gắn auth"). TokenType phải trùng chuỗi lúc mint.
            var body = AttachToken(req, GetToken());
            return PostRaw<T>(url, body);
        }

        /// <summary>
        /// POST thô không gắn token — CHỈ nhánh mint token (GetTokenFromApi)
        /// dùng. Request() mà gọi GetToken() ở đây sẽ đệ quy vô hạn (GetToken
        /// → GetTokenFromApi → Request → GetToken …) nên đường mint tách riêng
        /// thành PostRaw, không đi qua Request().
        /// </summary>
        private static T PostRaw<T>(string url, object req) where T : new()
        {
            // Original: HIS.API.Common HttpClientHelper (Framework binary, no source).
            // Replaced with a plain JSON POST; the PDS host does not exist in this
            // deployment, so callers get a connection error until it does.
            var json = Newtonsoft.Json.JsonConvert.SerializeObject(req);
            using var content = new StringContent(json, Encoding.UTF8, "application/json");
            var resp = _http.PostAsync(GetPdsApiUrl(url), content).GetAwaiter().GetResult();
            var str = resp.Content.ReadAsStringAsync().GetAwaiter().GetResult();
            return Newtonsoft.Json.JsonConvert.DeserializeObject<T>(str);
        }

        /// <summary>
        /// Chèn Token/TokenType vào bản sao JSON của req (req là anonymous
        /// type, không sửa trực tiếp được). Token null vẫn ghi rõ "Token":
        /// null để server thấy đúng là request chưa xác thực.
        /// </summary>
        private static JObject AttachToken(object req, string token, string tokenType = null)
        {
            var jobj = req == null ? new JObject()
                : req is JObject j ? new JObject(j) : JObject.FromObject(req);
            jobj["Token"] = new JValue(token);
            jobj["TokenType"] = new JValue(string.IsNullOrWhiteSpace(tokenType) ? ApiTokenType : tokenType);
            return jobj;
        }

        #region private methods

        /// <summary>
        /// Quyết toán API Host
        /// </summary>
        private static string SitePdsApiHost
        {
            get
            {
                return _sitePdsAPIHost;
            }
        }

        /// <summary>
        /// Miền http://sample.com/
        /// </summary>
        private static string SitePdsApiDomain
        {
            get
            {
                if (!SitePdsApiHost.Contains("http"))
                {
                    return "http://" + SitePdsApiHost + "/";
                }
                return SitePdsApiHost;
            }
        }

        /// <summary>
        /// Hệ thống quyết toán API Url
        /// </summary>
        /// <param name="url">url VD'~/Home/Index'</param>
        /// <returns></returns>
        private static string GetPdsApiUrl(string url)
        {
            // F15: cùng mẫu nối trần như SiteCisAPIHelper.GetCisApiUrl —
            // SitePdsApiDomain luôn kết thúc bằng '/' (nhánh http trả nguyên
            // host config, nhánh không-http thêm '/' cuối; config Base Web
            // SitePdsAPIHost = "http://127.0.0.1:5337/"), nên call-site có
            // slash đầu sẽ thành "//api/..." → 404. Các call-site hiện tại
            // (SysPharmacyDepartmentApp :49/:119/:176) và GetTokenFromApi đều
            // dùng "api/..." không slash đầu nên hôm nay chưa 404, nhưng join
            // chuẩn hoá này sửa gốc và giữ nguyên kết quả cho chúng.
            return SitePdsApiDomain.TrimEnd('/') + "/" + url.Replace("~/", "").TrimStart('/');
        }

        #endregion

        #region

        /// <summary>
        /// GetTokenFromApi
        /// </summary>
        /// <returns></returns>
        private static string GetTokenFromApi()
        {
            var opr = OperatorProvider.GetCurrent();
            var req = new
            {
                UserId = opr.UserId,
                Account = opr.UserCode,
                OrganizeId = opr.OrganizeId,
                TopOrganizeId = opr.TopOrganizeId,
                AppId = opr.AppId,
                Timestamp = DateTime.Now,
                TokenType = ApiTokenType
            };

            // F14: mint qua GetTokenbyProxy (không cần Password — 7 field giữ
            // nguyên, chỉ đổi URL). Đi đường POST thô PostRaw, không qua
            // Request() (tránh đệ quy mint). Quirk proxy: code vẫn SUCCESS
            // khi Authorized()=false, lúc đó data null → guard null (không
            // thì resp.data.Token ném NRE lên caller).
            var resp = PostRaw<APIRequestHelper.DefaultResponse<GetTokenResponse>>("api/Auth/GetTokenbyProxy", req);

            // dot-247/dot-249: PDS.API trả code số 10000 (enum
            // ResponseResultCode), shim khai code string nên deserialize
            // thành "10000"; const SUCCESS của shim nay cũng là "10000"
            // (trước là "success" không bao giờ khớp, mint thành công
            // cũng bị coi là thất bại).
            var ok = resp != null
                && string.Equals(resp.code, APIRequestHelper.ResponseResultCode.SUCCESS, StringComparison.OrdinalIgnoreCase);
            return ok && resp.data != null ? resp.data.Token : null;
        }

        /// <summary>
        /// GetTokenResponse
        /// </summary>
        protected class GetTokenResponse
        {
            public string Token { get; set; }
        }

        #endregion
    }
}