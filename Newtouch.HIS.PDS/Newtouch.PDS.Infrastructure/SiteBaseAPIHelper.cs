using NewtouchHIS.Lib.Framework.Operator;
using Newtouch.Core.Common.Utils;
using System;
using Newtouch.Tools;
using static Newtouch.Common.Web.APIRequestHelper;

namespace Newtouch.Infrastructure
{
    /// <summary>
    /// Base API Lớp trợ giúp yêu cầu
    /// </summary>
    public class SiteBaseApiHelper
    {
        /// <summary>
        /// Base Hệ thống API
        /// </summary>
        private static readonly string _SiteBaseAPIHost;

        /// <summary>
        /// Hàm tạo tĩnh
        /// </summary>
        static SiteBaseApiHelper()
        {
            _SiteBaseAPIHost = ConfigurationHelper.GetAppConfigValue("SiteBaseAPIHost");
            if (string.IsNullOrWhiteSpace(_SiteBaseAPIHost))
            {
                _SiteBaseAPIHost = "localhost:20951";
            }
        }

        /// <summary>
        /// 
        /// </summary>
        /// <param name="force">Có làm mới mạnh không Token</param>
        /// <returns></returns>
        public static string GetToken(bool force = false)
        {
            var opr = OperatorProvider.GetCurrent();
            if (opr == null) return null;
            var key = string.Format("Token.Access.API.Base.{0}.{1}", opr.UserId.Replace("-", ""), opr.OrganizeId.Replace("-", ""));
            TokenClass tokenClass;
            if (!force)
            {
                tokenClass = RedisHelper.Get<TokenClass>(key);
                if (tokenClass != null && tokenClass.LastRequestTime >= DateTime.Now.AddMinutes(-19))
                {
                    return tokenClass.Token;
                }
            }
            var tk = GetTokenFromAPI();
            if (string.IsNullOrWhiteSpace(tk))
            {
                return null;
            }
            tokenClass = new TokenClass()
            {
                Token = tk,
                LastRequestTime = DateTime.Now,
            };
            RedisHelper.Set(key, tokenClass);
            return tokenClass.Token;
        }

        /// <summary>
        /// post json return T
        /// </summary>
        /// <typeparam name="T"></typeparam>
        /// <param name="url"></param>
        /// <param name="req"></param>
        /// <param name="tokenExpireReTryTimes">doToken Số lần thử lại khi hết hạn</param>
        /// <returns></returns>
        public static T Request<TV, T>(string url, TV req, int tokenExpireReTryTimes = 1)
            where T : new()
            where TV : class
        {
            return HIS.API.Common.Helper.HttpClientHelper.HttpPostStringAndRead<TV, T>(GetBaseAPIUrl(url), req);
        }

        #region private methods

        /// <summary>
        /// BaseAPIHost
        /// config Cấu hình_SiteBaseAPIHost
        /// </summary>
        private static string SiteBaseApiHost
        {
            get
            {
                return _SiteBaseAPIHost;
            }
        }

        /// <summary>
        /// 
        /// </summary>
        private static string SiteBaseApiDomain
        {
            get
            {
                if (!SiteBaseApiHost.Contains("http"))
                {
                    return "http://" + SiteBaseApiHost + "/";
                }
                return SiteBaseApiHost;
            }
        }

        /// <summary>
        /// 
        /// </summary>
        /// <param name="url"></param>
        /// <returns></returns>
        private static string GetBaseAPIUrl(string url)
        {
            return SiteBaseApiDomain + url.Replace("~/", "");
        }

        #endregion

        #region

        /// <summary>
        /// 
        /// </summary>
        /// <returns></returns>
        private static string GetTokenFromAPI()
        {
            var url = "api/Auth/GetToken";
            var opr = OperatorProvider.GetCurrent();
            {
                var req = new
                {
                    UserId = opr.UserId,
                    Account = opr.UserCode,
                    OrganizeId = opr.OrganizeId,
                    TopOrganizeId = opr.TopOrganizeId,
                    AppId = opr.AppId,
                    Timestamp = DateTime.Now,
                    TokenType = "PDS"
                };

                var resp = Request<object, DefaultResponse<GetTokenResponse>>(url, req);

                // dot-248: guard resp/data null (quirk proxy code SUCCESS
                // nhưng data null) thay vì NRE lên caller.
                if (resp != null && resp.code == ResponseResultCode.SUCCESS && resp.data != null)
                {
                    return resp.data.token;
                }
            }
            return null;
        }

        /// <summary>
        /// 
        /// </summary>
        protected class GetTokenResponse
        {
            public string token { get; set; }
        }

        #endregion

    }
}
