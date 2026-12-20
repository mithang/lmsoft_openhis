using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Reflection;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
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
        private readonly IConfiguration _config;

        public CisController(TokenStore tokenStore, IServiceProvider sp, IConfiguration config) : base(tokenStore)
        {
            _sp = sp;
            _config = config;
        }

        public class CisInvokeRequest : JSONRequestBase
        {
            public string Service { get; set; }
            public string Method { get; set; }
            public JObject Args { get; set; }
            // dot-149: identity người dùng thật từ session BFF (server-to-server,
            // chỉ holder của token svc-nextjs mới gọi được Invoke). Khi có,
            // dùng thay identity svc-nextjs đúng vai trò UserIdentity/OrganizeId
            // trong controller .NET gốc; browser không gửi trực tiếp các trường này.
            public string OperatorAccount { get; set; }
            public string OperatorUserId { get; set; }
            public string OperatorUserName { get; set; }
            public string OperatorRygh { get; set; }
            public string OperatorDepartmentCode { get; set; }
            public string OperatorOrganizeId { get; set; }
        }

        // dot-1287 (spec dot-472): contract khóa nested bắt buộc cho 8 entity mà
        // Invoke gọi thẳng domain, bypass validate của controller .NET gốc.
        // Mức A = controller gốc chặn rõ; B = khóa lookup/occupy, thiếu thì domain
        // chắc chắn fail; C = khóa bệnh nhân ngữ nghĩa (blh dị ứng: thiếu tạo dòng
        // mồ côi, form gốc luôn gửi). blObject chỉ bắt non-null object ({} hợp lệ).
        // Không bắt khóa thừa, không mutate Args; khóa string chấp nhận scalar số
        // (Newtonsoft bind được, vd cyzdtype:1); rq/rqrq phải parse được ngày.
        private sealed class NestedContract
        {
            public string Param;
            public string[] Required;
            public string[] Dates;
        }

        private static readonly Dictionary<string, NestedContract[]> NestedContracts =
            new Dictionary<string, NestedContract[]>(StringComparer.OrdinalIgnoreCase)
            {
                ["Newtouch.Domain.IDomainServices.IMedicalRecordDmnService.SaveMedicalRecord"] = new[]
                {
                    new NestedContract { Param = "jzObject", Required = new[] { "mzh" } },
                    new NestedContract { Param = "blObject", Required = new string[0] },
                },
                ["Newtouch.Domain.IRepository.IComDiagnosisRepo.SubmitDiag"] = new[]
                {
                    new NestedContract { Param = "entity", Required = new[] { "cyzdmc", "cyzdbm", "icd10", "cyzdtype" } },
                },
                ["Newtouch.Domain.IRepository.IReservationRepo.SubmitForm"] = new[]
                {
                    new NestedContract { Param = "entity", Required = new[] { "mzh" } },
                },
                ["Newtouch.Domain.IDomainServices.IEntryRegistrationDmnService.SavePatInArea"] = new[]
                {
                    new NestedContract { Param = "inareaReq", Required = new[] { "zyh", "cwCode", "bq", "rq" }, Dates = new[] { "rq" } },
                },
                ["Newtouch.Domain.IDomainServices.IEntryRegistrationDmnService.SaveChangeAreaPatInfo"] = new[]
                {
                    new NestedContract { Param = "patChangeAreaRequestDto", Required = new[] { "zyh", "cwCode", "lastcwCode", "WardCode", "rqrq" }, Dates = new[] { "rqrq" } },
                },
                ["Newtouch.Domain.IDomainServices.IEntryRegistrationDmnService.ChangeBed"] = new[]
                {
                    new NestedContract { Param = "reqDto", Required = new[] { "zyh", "bedCode" } },
                },
                ["Newtouch.Domain.IDomainServices.IAllergyManageDmnService.SaveAllergyInfo"] = new[]
                {
                    new NestedContract { Param = "entity", Required = new[] { "blh" } },
                },
            };

        private static NestedContract[] ContractFor(Type iface, string method)
        {
            NestedContract[] c;
            return iface != null && NestedContracts.TryGetValue(iface.FullName + "." + method, out c)
                ? c : new NestedContract[0];
        }

        private static FailedException NestedRequired(string detail)
        {
            return new FailedException("Thiếu dữ liệu bắt buộc: " + detail, "NESTED_REQUIRED");
        }

        /// <summary>
        /// dot-1287: pre-validate Args trước vòng candidate overload (catch trong
        /// vòng lặp sẽ nuốt lỗi validate nếu ném sau Bind). So khóa không phân
        /// biệt hoa thường như Bind hiện tại.
        /// </summary>
        private static void ValidateNested(Type iface, string method, JObject args)
        {
            foreach (var contract in ContractFor(iface, method))
            {
                var prop = args.Property(contract.Param, StringComparison.OrdinalIgnoreCase);
                var obj = prop?.Value as JObject;
                if (obj == null)
                    throw NestedRequired(contract.Param + " phải là object");
                foreach (var key in contract.Required ?? new string[0])
                {
                    var kp = obj.Property(key, StringComparison.OrdinalIgnoreCase);
                    if (kp == null || kp.Value.Type == JTokenType.Null)
                        throw NestedRequired(contract.Param + "." + key);
                    var v = kp.Value;
                    if (v.Type == JTokenType.Object || v.Type == JTokenType.Array ||
                        v.Type == JTokenType.Boolean)
                        throw NestedRequired(contract.Param + "." + key + " sai kiểu dữ liệu");
                    if (v.Type == JTokenType.String && string.IsNullOrWhiteSpace(v.Value<string>()))
                        throw NestedRequired(contract.Param + "." + key);
                }
                foreach (var key in contract.Dates ?? new string[0])
                {
                    var v = obj.Property(key, StringComparison.OrdinalIgnoreCase)?.Value;
                    var dt = DateTime.MinValue;
                    bool ok;
                    if (v != null && v.Type == JTokenType.Date)
                    {
                        dt = v.Value<DateTime>();
                        ok = dt != DateTime.MinValue;
                    }
                    else if (v != null && v.Type == JTokenType.String)
                    {
                        ok = (DateTime.TryParse(v.Value<string>(), CultureInfo.InvariantCulture,
                                  DateTimeStyles.None, out dt) ||
                              DateTime.TryParse(v.Value<string>(), new CultureInfo("vi-VN"),
                                  DateTimeStyles.None, out dt)) &&
                             dt != DateTime.MinValue;
                    }
                    else ok = false;
                    if (!ok)
                        throw NestedRequired(contract.Param + "." + key + " phải là ngày hợp lệ");
                }
            }
        }

        private CisInvokeRequest _req;
        private string EffOrgId => !string.IsNullOrWhiteSpace(_req?.OperatorOrganizeId) ? _req.OperatorOrganizeId : UserIdentity.OrganizeId;
        private string EffAccount => !string.IsNullOrWhiteSpace(_req?.OperatorAccount) ? _req.OperatorAccount : (UserIdentity.Account ?? UserIdentity.UserCode);
        private string EffUserId => !string.IsNullOrWhiteSpace(_req?.OperatorUserId) ? _req.OperatorUserId : UserIdentity.UserId;
        private string EffRygh => !string.IsNullOrWhiteSpace(_req?.OperatorRygh) ? _req.OperatorRygh : EffAccount;
        private string EffUserName => _req?.OperatorUserName;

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
                            // dot-1287: expose contract nested để BFF mirror validate.
                            nestedRequired = ContractFor(t, m.Name).Select(c => new
                            {
                                param = c.Param,
                                required = c.Required ?? new string[0],
                                dates = c.Dates ?? new string[0],
                            }).ToArray(),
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
                _req = req;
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
                // dot-1287: validate nested trước vòng candidate để catch (Exception)
                // thử overload không nuốt lỗi contract (spec dot-472).
                ValidateNested(iface, req.Method, args);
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
                        var outNames = ps.Where(x => x.IsOut).Select(x => x.Name).ToList();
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
                        else if (outNames.Count > 0)
                        {
                            // dot-149: method gốc có out param (SaveMedicalRecord
                            // addedYpCfList/updatedYpCfList) — trả kèm giá trị out.
                            var outs = new Dictionary<string, object>();
                            for (int i = 0; i < ps.Length; i++)
                                if (ps[i].IsOut) outs[ps[i].Name] = argv[i];
                            resp.data = new { result = result ?? new { ok = true }, @out = outs };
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
                // dot-1416/1421: param cấu hình server tự điền
                // (conflinktoOR/HospitalCode/HospitalName) — không thưởng
                // điểm cho giá trị client gửi kèm.
                if (IsServerConfigParam(p.Name)) s += 1;
                else if (args.Property(p.Name, StringComparison.OrdinalIgnoreCase) != null) s += 2;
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
                   n == "creatorcode" || n == "account" || n == "userid" || n == "operatorcode" || n == "ghry" ||
                   n == "opr" || n == "czr" || n == "yyys" || n == "username";
        }

        // dot-1416 + dot-1421: controller gốc tự điền một số param string
        // từ cấu hình server trước khi gọi domain, client không gửi được:
        //   conflinktoOR <- EnableLinkToOR (DoctorsAdviceController.DelForm
        //     -> AdviceDel; 'true' đúng chữ thường mới mở nhánh xóa OR)
        //   HospitalCode <- OrganizeCodeSd, HospitalName <- HospitalName
        //     (MedicineController.GetPriorReviewData -> domain
        //     GetPriorReviewData; đây là method interface duy nhất có 2
        //     param này, đã rà toàn bộ interface CIS/Base)
        // AppConfig.Get(key) ở gốc là _config[key] ?? "" (InfraCompat);
        // API Program.cs nạp đúng appsettings.json của CIS Web + env
        // (env thắng) và dot-1421 đã Init AppConfig như Web, nên đọc
        // thẳng IConfiguration cho cùng nguồn/giá trị. Thiếu key -> ""
        // như gốc, không bịa giá trị; không chuẩn hóa hoa/thường (JSON
        // bool true -> "True" cũng như gốc, không mở nhánh OR).
        private static bool IsServerConfigParam(string name)
        {
            return ServerConfigKey(name) != null;
        }

        private static string ServerConfigKey(string name)
        {
            if (string.Equals(name, "conflinktoOR", StringComparison.OrdinalIgnoreCase)) return "EnableLinkToOR";
            if (string.Equals(name, "HospitalCode", StringComparison.OrdinalIgnoreCase)) return "OrganizeCodeSd";
            if (string.Equals(name, "HospitalName", StringComparison.OrdinalIgnoreCase)) return "HospitalName";
            return null;
        }

        private object Bind(ParameterInfo p, JObject args)
        {
            var prop = args.Property(p.Name, StringComparison.OrdinalIgnoreCase);
            var t = p.ParameterType;
            if (t.IsByRef)
            {
                // dot-149: out/ref param gốc — tạo instance rỗng để method điền.
                var et = t.GetElementType();
                return et.IsValueType ? Activator.CreateInstance(et)
                    : et.IsInterface && et.IsGenericType ? Activator.CreateInstance(typeof(List<>).MakeGenericType(et.GetGenericArguments()))
                    : Activator.CreateInstance(et);
            }
            if (t.Name == "OperatorModel")
            {
                // dot-149: param user gốc (OrderAuditSubmit/OrderExecutionSubmit...)
                // = UserIdentity của controller .NET — dựng từ identity hiệu lực.
                var op = Activator.CreateInstance(t);
                void Set(string name, string val)
                {
                    var pr = t.GetProperty(name);
                    if (pr != null && pr.CanWrite && pr.PropertyType == typeof(string)) pr.SetValue(op, val);
                }
                Set("UserId", EffUserId); Set("UserCode", EffAccount); Set("rygh", EffRygh);
                Set("UserName", EffUserName); Set("DepartmentCode", _req?.OperatorDepartmentCode);
                Set("OrganizeId", EffOrgId); Set("TopOrganizeId", EffOrgId);
                return op;
            }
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
            if (IsServerConfigParam(p.Name) && t == typeof(string))
            {
                // dot-1416/1421: luôn ghi đè từ cấu hình server như
                // controller gốc, kể cả khi client/BFF gửi kèm giá trị.
                var configKey = ServerConfigKey(p.Name);
                if (configKey == "EnableLinkToOR") return _config?["EnableLinkToOR"] ?? "";
                return _config?[configKey] ?? "";
            }
            if (IsIdentityParam(p.Name) && (t == typeof(string)))
            {
                var n = p.Name.ToLowerInvariant();
                if (n.Contains("organize") || n == "orgid") return EffOrgId;
                if (n == "userid") return EffUserId;
                if (n == "czr") return EffRygh;
                if (n == "username") return EffUserName;
                return EffAccount;
            }
            if (prop == null || prop.Value.Type == JTokenType.Null)
            {
                // dot-149: controller gốc truyền DateTime.Now cho param thời gian
                // bắt đầu/kết thúc (StartInfusion/EndInfusion) khi form không gửi.
                if (t == typeof(DateTime)) return DateTime.Now;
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
                if (!prop.CanWrite) continue;
                var n = prop.Name.ToLowerInvariant();
                // dot-149: controller gốc tự điền Id/CreateTime/zt khi lưu mới
                // (vd AllergyController.SaveAllergyInfo) — chỉ điền khi trống/mặc định.
                if (prop.PropertyType == typeof(DateTime) && n == "createtime" &&
                    (DateTime)prop.GetValue(obj) == default(DateTime))
                { prop.SetValue(obj, DateTime.Now); continue; }
                if (prop.PropertyType != typeof(string)) continue;
                var cur = prop.GetValue(obj) as string;
                if (!string.IsNullOrWhiteSpace(cur)) continue;
                if (n == "organizeid") prop.SetValue(obj, EffOrgId);
                else if (n == "creatorcode" || n == "usercode" || n == "lastmodifiercode" || n == "yyys") prop.SetValue(obj, EffAccount);
                else if (n == "creatorname" || n == "lastmodifiername") prop.SetValue(obj, EffUserName);
                else if (n == "userid") prop.SetValue(obj, EffUserId);
                else if (n == "user") prop.SetValue(obj, EffRygh);
                else if (n == "ys") prop.SetValue(obj, EffAccount);
                else if (n == "kscode") prop.SetValue(obj, _req?.OperatorDepartmentCode);
                else if (n == "id") prop.SetValue(obj, Guid.NewGuid().ToString());
                else if (n == "zt") prop.SetValue(obj, "1");
            }
            // DTO lồng nhau (vd patInAreaRequestDto trong entity) cũng điền identity.
            foreach (var prop in obj.GetType().GetProperties())
            {
                if (!prop.CanRead || prop.PropertyType == typeof(string) || prop.PropertyType.IsValueType) continue;
                if (typeof(IEnumerable).IsAssignableFrom(prop.PropertyType)) continue;
                var v = prop.GetValue(obj);
                if (v != null && v.GetType().Namespace != null && v.GetType().Namespace.StartsWith("Newtouch"))
                    FillIdentity(v);
            }
        }

        private static string Friendly(Type t)
        {
            if (!t.IsGenericType) return t.Name;
            return t.Name.Split('`')[0] + "<" + string.Join(",", t.GetGenericArguments().Select(Friendly)) + ">";
        }
    }
}
