using System;
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;
using Newtouch.CIS.API.Envelope;
using Newtouch.CIS.API.Services;
using Pagination = NewtouchHIS.Lib.Base.Model.Pagination;
using Newtonsoft.Json.Linq;

namespace Newtouch.CIS.API.Controllers
{
    /// <summary>
    /// dot-148 CIS parity: bọc đúng domain service/repository gốc của CIS Web
    /// (đã đăng ký DI trong Program.cs, copy nguyên từ CIS Web) để cổng Next.js
    /// gọi cùng logic/từng dữ liệu như action/controller .NET gốc, thay vì BFF 503.
    /// Xác thực bằng envelope gốc (Token GUID Redis + TokenType + Timestamp) qua
    /// CommonExecute — chỉ tài khoản dịch vụ svc-nextjs (BFF server-side) giữ token.
    /// OrganizeId/UserCode/Account lấy từ identity của token khi tham số trùng tên
    /// (đúng vai trò OrganizeId/OperatorProvider trong controller gốc), không tin
    /// giá trị client gửi cho các trường này.
    /// </summary>
    [ApiController]
    [Route("api/Cis")]
    [DefaultAuthorize]
    public class CisController : ApiControllerBase
    {
        private readonly IServiceProvider _sp;

        public CisController(TokenStore tokenStore, IServiceProvider sp) : base(tokenStore)
        {
            _sp = sp;
        }

        public class CisInvokeRequest : JSONRequestBase
        {
            public string Service { get; set; }
            public string Method { get; set; }
            public JObject Args { get; set; }
        }

        /// <summary>Danh mục service/method gốc khả dụng (để FE/verify đối chiếu).</summary>
        [HttpPost("Catalog")]
        public IActionResult Catalog([FromBody] CisInvokeRequest par)
        {
            var response = CommonExecute<CisInvokeRequest, DefaultResponse>((req, resp) =>
            {
                var list = new List<object>();
                foreach (var t in CandidateInterfaces())
                {
                    object svc = null;
                    try { svc = _sp.GetService(t); } catch { }
                    if (svc == null) continue;
                    list.Add(new
                    {
                        service = t.Name,
                        fullName = t.FullName,
                        methods = t.GetMethods().Select(m => new
                        {
                            name = m.Name,
                            parameters = m.GetParameters().Select(p => new { name = p.Name, type = Friendly(p.ParameterType) }).ToArray(),
                            returns = Friendly(m.ReturnType),
                        }).ToArray(),
                    });
                }
                resp.data = list;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Gọi một method domain gốc theo tên service + method + args JSON.</summary>
        [HttpPost("Invoke")]
        public IActionResult Invoke([FromBody] CisInvokeRequest par)
        {
            var response = CommonExecute<CisInvokeRequest, DefaultResponse>((req, resp) =>
            {
                if (string.IsNullOrWhiteSpace(req.Service) || string.IsNullOrWhiteSpace(req.Method))
                    throw new FailedException("Thiếu Service/Method", "SERVICE_METHOD_REQUIRED");
                var matches = CandidateInterfaces().Where(t =>
                    string.Equals(t.Name, req.Service, StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(t.FullName, req.Service, StringComparison.OrdinalIgnoreCase)).ToList();
                if (matches.Count == 0)
                    throw new FailedException("Không có service gốc: " + req.Service, "SERVICE_NOT_FOUND");
                // Trùng tên interface giữa CIS/Base: chọn bản đã đăng ký DI + có method.
                Type iface = null; object svc = null;
                foreach (var t in matches.OrderByDescending(t => t.GetMethods().Any(m =>
                    string.Equals(m.Name, req.Method, StringComparison.OrdinalIgnoreCase))))
                {
                    var candidate = _sp.GetService(t);
                    if (candidate != null) { iface = t; svc = candidate; break; }
                }
                if (svc == null)
                    throw new FailedException("Service chưa đăng ký DI: " + matches[0].FullName, "SERVICE_NOT_REGISTERED");
                var args = req.Args ?? new JObject();
                var candidates = iface.GetMethods()
                    .Where(m => string.Equals(m.Name, req.Method, StringComparison.OrdinalIgnoreCase))
                    .OrderByDescending(m => Score(m, args))
                    .ToList();
                if (candidates.Count == 0)
                    throw new FailedException("Không có method gốc: " + req.Service + "." + req.Method, "METHOD_NOT_FOUND");
                Exception last = null;
                foreach (var m in candidates)
                {
                    try
                    {
                        Pagination pagination = null;
                        var ps = m.GetParameters();
                        var argv = new object[ps.Length];
                        for (int i = 0; i < ps.Length; i++)
                        {
                            argv[i] = Bind(ps[i], args);
                            if (argv[i] is Pagination pg) pagination = pg;
                        }
                        var result = m.Invoke(svc, argv);
                        if (result is Task task)
                        {
                            task.GetAwaiter().GetResult();
                            var rp = task.GetType().GetProperty("Result");
                            result = rp != null && m.ReturnType != typeof(Task) ? rp.GetValue(task) : null;
                        }
                        if (pagination != null)
                        {
                            resp.data = new { rows = result, total = pagination.total, page = pagination.page, records = pagination.records };
                        }
                        else
                        {
                            resp.data = result ?? new { ok = true };
                        }
                        resp.code = ResponseResultCode.SUCCESS;
                        return;
                    }
                    catch (TargetInvocationException tie)
                    {
                        // Lỗi nghiệp vụ gốc: ném thẳng, không thử overload khác che lỗi.
                        throw tie.InnerException ?? tie;
                    }
                    catch (Exception ex) { last = ex; }
                }
                throw last ?? new FailedException("Không bind được tham số", "INVOKE_FAILED");
            }, par);
            return CreateResponse(par, response);
        }

        private static IEnumerable<Type> CandidateInterfaces()
        {
            var seen = new HashSet<string>();
            foreach (var asm in AppDomain.CurrentDomain.GetAssemblies())
            {
                Type[] types;
                try { types = asm.GetTypes(); } catch { continue; }
                foreach (var t in types)
                {
                    if (!t.IsInterface || !t.IsPublic) continue;
                    var ns = t.Namespace ?? "";
                    if (!(ns.StartsWith("Newtouch.Domain") || ns.StartsWith("Newtouch.Application") ||
                          ns.StartsWith("Newtouch.CIS") || ns.StartsWith("Newtouch.HIS.Domain"))) continue;
                    if (seen.Add(t.FullName)) yield return t;
                }
            }
        }

        private static int Score(MethodInfo m, JObject args)
        {
            int s = 0;
            foreach (var p in m.GetParameters())
            {
                if (args.Property(p.Name, StringComparison.OrdinalIgnoreCase) != null) s += 2;
                else if (IsIdentityParam(p.Name) || p.ParameterType == typeof(Pagination)) s += 1;
                else if (p.HasDefaultValue || !p.ParameterType.IsValueType || Nullable.GetUnderlyingType(p.ParameterType) != null) s += 0;
                else s -= 2;
            }
            return s;
        }

        private static bool IsIdentityParam(string name)
        {
            var n = name.ToLowerInvariant();
            return n == "organizeid" || n == "orgid" || n == "toporganizeid" || n == "usercode" ||
                   n == "creatorcode" || n == "account" || n == "userid" || n == "operatorcode" || n == "ghry";
        }

        private object Bind(ParameterInfo p, JObject args)
        {
            var prop = args.Property(p.Name, StringComparison.OrdinalIgnoreCase);
            var t = p.ParameterType;
            if (t == typeof(Pagination))
            {
                var pg = new Pagination { rows = 20, page = 1 };
                var src = prop?.Value as JObject ?? args;
                if (src["rows"] != null) pg.rows = src["rows"].Value<int?>();
                if (src["page"] != null) pg.page = src["page"].Value<int?>();
                if (src["sidx"] != null) pg.sidx = src["sidx"].Value<string>();
                if (src["sord"] != null) pg.sord = src["sord"].Value<string>();
                if (pg.rows == null || pg.rows <= 0) pg.rows = 20;
                if (pg.page == null || pg.page <= 0) pg.page = 1;
                return pg;
            }
            if (IsIdentityParam(p.Name) && (t == typeof(string)))
            {
                var n = p.Name.ToLowerInvariant();
                if (n.Contains("organize") || n == "orgid") return UserIdentity.OrganizeId;
                if (n == "userid") return UserIdentity.UserId;
                return UserIdentity.Account ?? UserIdentity.UserCode;
            }
            if (prop == null || prop.Value.Type == JTokenType.Null)
            {
                if (p.HasDefaultValue) return p.DefaultValue;
                if (!t.IsValueType || Nullable.GetUnderlyingType(t) != null) return null;
                return Activator.CreateInstance(t);
            }
            var val = prop.Value;
            object bound;
            if (t == typeof(string)) bound = val.Type == JTokenType.String ? val.Value<string>() : val.ToString();
            else bound = val.ToObject(t);
            FillIdentity(bound);
            return bound;
        }

        /// <summary>DTO/entity gốc: điền OrganizeId/CreatorCode từ identity nếu đang trống.</summary>
        private void FillIdentity(object obj)
        {
            if (obj == null || obj is string || obj is IEnumerable) return;
            foreach (var prop in obj.GetType().GetProperties())
            {
                if (!prop.CanWrite || prop.PropertyType != typeof(string)) continue;
                var cur = prop.GetValue(obj) as string;
                if (!string.IsNullOrWhiteSpace(cur)) continue;
                var n = prop.Name.ToLowerInvariant();
                if (n == "organizeid") prop.SetValue(obj, UserIdentity.OrganizeId);
                else if (n == "creatorcode" || n == "usercode") prop.SetValue(obj, UserIdentity.Account ?? UserIdentity.UserCode);
                else if (n == "userid") prop.SetValue(obj, UserIdentity.UserId);
            }
        }

        private static string Friendly(Type t)
        {
            if (!t.IsGenericType) return t.Name;
            return t.Name.Split('`')[0] + "<" + string.Join(",", t.GetGenericArguments().Select(Friendly)) + ">";
        }
    }
}
