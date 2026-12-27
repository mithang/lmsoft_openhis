using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.IO;
using System.Reflection;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using Newtouch.HIS.Base.HOSP.API.Converters;
using Newtouch.HIS.Base.HOSP.API.Envelope;
using Newtouch.HIS.Base.HOSP.API.Services;
using Newtouch.HIS.Base.HOSP.Request;
using NewtouchHIS.Lib.Base.Model;
using NewtouchHIS.Lib.Base.Utilities;
using NewtouchHIS.Lib.Framework.Operator;
using LibFailedException = NewtouchHIS.Lib.Base.Exceptions.FailedException;
using LibFailedCodeException = NewtouchHIS.Lib.Base.Exceptions.FailedCodeException;
using ResponseResultCode = Newtouch.HIS.Base.HOSP.API.Envelope.ResponseResultCode;

namespace Newtouch.HIS.Base.HOSP.API.Controllers
{
    /// <summary>
    /// dot-147: API bọc đúng logic controller web .NET Base HOSP (54 chức
    /// năng) + Base Web (17, tập con của HOSP) cho Next.js qua BFF.
    /// POST /api/Base/&lt;Controller&gt;_&lt;Action&gt;, token dịch vụ svc-nextjs
    /// (Auth/GetToken TokenType="base.api") kiểm bởi CommonExecute, envelope
    /// {code:10000,msg,data}: list data=[...], phân trang
    /// data={rows,total,page,records}, object data={...}, ghi
    /// data={message:"..."}; lỗi nghiệp vụ (FailedException domain / Error
    /// của web gốc) -> code FAIL (40004), sub_msg tiếng Việt như gốc.
    ///
    /// Chuẩn hoá tên action (giữ nguyên phần còn lại, kể cả lỗi chính tả gốc
    /// CheckEamil/GetStaffSelecotrTree/MianForm): submitForm->SubmitForm,
    /// submitRoleUser->SubmitRoleUser, submitUserStaff->SubmitUserStaff,
    /// submitUserYfbm->SubmitUserYfbm, submitUsage->SubmitUsage,
    /// deleteMl->DeleteMl, getmlbykmdm->GetMlByKmdm, getsjdm->GetSjdm,
    /// insertMl->InsertMl, updateMl->UpdateMl, checkEamil->CheckEamil,
    /// Getypxxlist->GetYpxxList, GetMldzxxlist->GetMldzxxList,
    /// GetYpypxxlist->GetYpypxxList, Getclxxlist->GetClxxList,
    /// GetYbclxxlist->GetYbclxxList, Getxmxxlist->GetXmxxList,
    /// GetYbxmxxlist->GetYbxmxxList, Getybbxbldata->GetYbbxblData.
    /// Action view (Index/Form/Selector/...) không có endpoint — frontend
    /// tự dựng trang; action dữ liệu của chúng đều đã bọc.
    ///
    /// AN TOÀN / GIỚI HẠN (ghi rõ, không giấu):
    /// - OrganizeId/identity lấy từ body do BFF truyền (session đã kiểm
    ///   chứng phía BFF); dot-2866 backend verify thêm identitySig HMAC v2
    /// khi BFF_SESSION_SECRET đặt phía backend (Production thiếu secret
    /// fail-closed, non-production chưa đặt là staged — IdentitySigVerifier).
    /// Entity ghi ép
    ///   OrganizeId (trừ danh mục dùng chung "*" theo đúng gốc Areas/Base
    ///   Web khi orgScope="*") + CreatorCode/LastModifierCode từ identity,
    ///   không tin entity client cho các trường đó; form gốc cho chọn tổ
    ///   chức khác qua dropdown thì API không còn — luôn tổ chức của session.
    /// - Domain gốc đọc OperatorProvider.GetCurrent() (cookie->Redis) ở
    ///   EntityBase.Create()/Modify() và nhiều DmnService. Mỗi request seed
    ///   ngữ cảnh đó TỪ ENVELOPE như HerpController dot-146: ghi operator
    ///   vào Redis dưới token GUID ngẫu nhiên + đặt cookie vào request phía
    ///   server (không set response cookie, xóa key Redis sau request).
    ///   Token seed không bao giờ rời server; đây không phải phiên đăng nhập.
    /// - User_SubmitRevisePassword mở dot-2764 A346 qua gate admin BFF
    ///   (backend không kiểm admin của caller — residual, xem
    ///   BaseController.UserStaff.cs).
    /// - KHÔNG mở (trả FAIL tường minh, không giả lập): Registor_GetAccessKey
    ///   (lộ khóa truy cập; accesskey cũng bị cắt khỏi list/form đăng ký),
    ///   SysMedicine_YibaoUploadApi + SysChargeItem_YibaoUploadApi (BHYT
    ///   ngoài), CommonLibrary_SyncYbyp (đồng bộ BHYT hàng loạt),
    ///   Combination_SaveYpYb/SaveYpcl/
    ///   SaveYpxm + GzybBaseInfo_SaveCodeConstrast (ghi đối chiếu BHYT,
    ///   vòng này chỉ đọc theo chỉ định). CommonLibrary_Sync chỉ đồng bộ
    ///   danh sách id tường minh (tối đa 500) vào tổ chức của session.
    /// - Cây (TreeView/TreeSelect/TreeGrid gốc) trả danh sách phẳng các nút
    ///   {id,text,value,parentId,checkstate,hasChildren,...} / entity kèm
    ///   {id,parentId,isLeaf,expanded} để frontend tự dựng cây; isLeaf đúng
    ///   nghĩa (!hasChildren), gốc jqGrid gán ngược hasChildren.
    /// - zt/cờ checkbox: gốc "true"->"1", còn lại "0". API nhận thêm
    ///   true/"1"/"on" -> "1" (frontend JSON), field vắng mặt khi sửa giữ
    ///   giá trị cũ (merge entity cũ), khi tạo mặc định "1" cho zt (cờ phụ
    ///   mặc định "0" trừ khi gốc khác) — thay vì vắng mặt thành "0" như
    ///   checkbox HTML không tích. Lưu ý EntityBase.Create() của domain vốn
    ///   đã ép zt="1" khi tạo mới ở nhiều repo.
    /// </summary>
    [ApiController]
    [Route("api/Base")]
    [DefaultAuthorize]
    public partial class BaseController : ApiControllerBase
    {
        private readonly Dictionary<Type, object> _svcCache = new Dictionary<Type, object>();

        public BaseController(TokenStore tokenStore) : base(tokenStore)
        {
        }

        /// <summary>Resolve repo/domain/app service qua DI (Program.cs đăng ký
        /// tự động mọi interface Newtouch.HIS.* của Infrastructure).</summary>
        protected T Svc<T>() where T : class
        {
            if (_svcCache.TryGetValue(typeof(T), out var cached)) return (T)cached;
            var svc = HttpContext?.RequestServices?.GetService(typeof(T)) as T;
            if (svc == null)
                throw new LibFailedException("Dịch vụ " + typeof(T).Name + " chưa được đăng ký trên máy chủ.");
            _svcCache[typeof(T)] = svc;
            return svc;
        }

        #region Run / seed / helpers

        private ContentResult Run(BaseRequest req, Func<BaseRequest, object> action)
        {
            // dot-2866 (review155 X-04/X-09): verify identitySig
            // HMAC v2 trên raw body TRƯỚC CommonExecute/seed
            // operator — identity giả/sig giả/replay ngoài ±5
            // phút/trùng nonce không chạm action hay Redis seed.
            // Chưa đặt BFF_SESSION_SECRET ở non-production là
            // staged legacy (xem IdentitySigVerifier); Production
            // thiếu secret hoặc secret ngắn fail-closed. sub_code
            // riêng để BFF không retry như TOKEN_IS_EXPIRED.
            if (IdentitySigVerifier.Verify(
                    ReadRawBody(),
                    ControllerContext?.ActionDescriptor?.ActionName,
                    HttpContext?.RequestServices
                        ?.GetService(typeof(IWebHostEnvironment)) is IWebHostEnvironment env
                        && env.IsProduction())
                == IdentitySigVerifier.Result.Rejected)
            {
                return CreateResponse(new DefaultResponse
                {
                    code = ResponseResultCode.FAIL,
                    sub_code = "IDENTITY_SIG_INVALID",
                    sub_msg = "Chữ ký danh tính không hợp lệ hoặc đã hết hạn",
                    data = null,
                });
            }
            Action<BaseRequest, DefaultResponse> ac = (r, resp) =>
            {
                string seedToken = null;
                try
                {
                    seedToken = SeedOperatorContext(r);
                    resp.data = action(r);
                    if (resp.code == 0) resp.code = ResponseResultCode.SUCCESS;
                }
                catch (LibFailedCodeException ex)
                {
                    resp.code = ResponseResultCode.FAIL;
                    resp.sub_code = ex.Code;
                    resp.sub_msg = ex.Code == "SYS_GET_ORGANIZATIONAL_FAILURE"
                        || ex.Code == "SYS_GET_TOPORGANIZATIONAL_FAILURE"
                        ? "Không xác định được cơ sở trong phạm vi quyền hiện tại"
                        : (!string.IsNullOrWhiteSpace(ex.Msg) ? ex.Msg : ex.Code);
                    resp.data = null;
                }
                catch (LibFailedException ex)
                {
                    resp.code = ResponseResultCode.FAIL;
                    if (!string.IsNullOrWhiteSpace(ex.Code)) resp.sub_code = ex.Code.ToUpperInvariant();
                    resp.sub_msg = !string.IsNullOrWhiteSpace(ex.Msg) ? ex.Msg : ex.Message;
                    resp.data = null;
                }
                catch (FailedException ex)
                {
                    resp.code = ResponseResultCode.FAIL;
                    if (!string.IsNullOrWhiteSpace(ex.Code)) resp.sub_code = ex.Code.ToUpperInvariant();
                    resp.sub_msg = !string.IsNullOrWhiteSpace(ex.Msg) ? ex.Msg : ex.Message;
                    resp.data = null;
                }
                finally
                {
                    if (seedToken != null)
                    {
                        try { RedisHelper.Remove(seedToken); } catch { }
                    }
                }
            };
            return CreateResponse(CommonExecute(ac, req));
        }

        /// <summary>dot-2866: raw JSON body cho IdentitySigVerifier
        /// (Program.cs EnableBuffering cho POST /api/Base/* nên đọc
        /// lại được sau model binding). Không đọc được/trả null thì
        /// verifier tự quyết theo cấu hình secret (staged cho qua,
        /// đã bật verify/Production thì từ chối).</summary>
        private string ReadRawBody()
        {
            try
            {
                var body = HttpContext?.Request?.Body;
                if (body == null || !body.CanSeek) return null;
                body.Position = 0;
                using (var reader = new StreamReader(body, leaveOpen: true))
                {
                    var raw = reader.ReadToEnd();
                    body.Position = 0;
                    return raw;
                }
            }
            catch
            {
                return null;
            }
        }

        /// <summary>Seed OperatorProvider từ envelope (xem ghi chú đầu class,
        /// mẫu HerpController dot-146). Trả token seed để xóa khỏi Redis sau
        /// request; null nếu không seed được.
        /// dot-2553 (review85 X-09): KHÔNG seed UserId/StaffId/
        /// DepartmentCode/DepartmentName từ body — BFF không bao giờ
        /// gửi các trường này trong envelope identity (chỉ userCode/
        /// userName/OrganizeId từ session), userId/staffId trong body
        /// là param nghiệp vụ đích của vài action quan hệ/đọc
        /// (Role_GetRoleList, User_SubmitUserStaff/Yfbm,
        /// Duty_GetDutyList, Staff_GetWardInfo/ConsultInfo) nên lấy
        /// chúng làm operator là giả danh tính người đích. UserId
        /// seed = userCode đã kiểm chứng phía BFF như fallback cũ.</summary>
        private string SeedOperatorContext(BaseRequest req)
        {
            var orgId = Org(req);
            var opr = new OperatorModel
            {
                UserId = FirstNonEmpty(req.userCode, req.rygh),
                UserCode = UserCode(req),
                rygh = Rygh(req),
                UserName = req.userName,
                OrganizeId = orgId == "*" ? null : orgId,
                AppId = "base.api",
            };
            try { opr.TopOrganizeId = Newtouch.Infrastructure.Constants.TopOrganizeId; } catch { }
            if (string.IsNullOrWhiteSpace(opr.OrganizeId)) opr.OrganizeId = opr.TopOrganizeId;
            try
            {
                var seedToken = Guid.NewGuid().ToString();
                RedisHelper.SetString(seedToken, JsonConvert.SerializeObject(opr), TimeSpan.FromMinutes(5));
                var cookieKey = OperatorProvider.LocalhostCookieKey;
                var existing = HttpContext.Request.Headers["Cookie"].ToString();
                HttpContext.Request.Headers["Cookie"] = string.IsNullOrWhiteSpace(existing)
                    ? cookieKey + "=" + seedToken
                    : existing + "; " + cookieKey + "=" + seedToken;
                return seedToken;
            }
            catch
            {
                return null;
            }
        }

        protected static string Org(BaseRequest req)
        {
            if (string.IsNullOrWhiteSpace(req.OrganizeId))
                throw new LibFailedException("Mã tổ chức không được để trống.");
            return req.OrganizeId.Trim();
        }

        /// <summary>Tổ chức hiệu lực cho danh mục có bản dùng chung "*":
        /// orgScope="*" (hoặc OrganizeId="*") -> "*", còn lại tổ chức session.</summary>
        protected static string ScopeOrg(BaseRequest req)
        {
            var org = Org(req);
            if (org == "*" || string.Equals((req.orgScope ?? "").Trim(), "*", StringComparison.Ordinal))
                return "*";
            return org;
        }

        protected static string UserCode(BaseRequest req)
        {
            return !string.IsNullOrWhiteSpace(req.userCode) ? req.userCode.Trim()
                : (req.rygh ?? "").Trim();
        }

        protected static string Rygh(BaseRequest req)
        {
            return !string.IsNullOrWhiteSpace(req.rygh) ? req.rygh.Trim()
                : (req.userCode ?? "").Trim();
        }

        protected static string FirstNonEmpty(params string[] values)
        {
            foreach (var v in values)
            {
                if (!string.IsNullOrWhiteSpace(v)) return v.Trim();
            }
            return null;
        }

        protected static LibFailedException Fail(string message)
        {
            return new LibFailedException(message);
        }

        /// <summary>Action cố ý không mở qua API (xem ghi chú đầu class).</summary>
        protected static object Blocked(string message)
        {
            throw new LibFailedException(message);
        }

        protected static void Require(string value, string message)
        {
            if (string.IsNullOrWhiteSpace(value)) throw Fail(message);
        }

        /// <summary>Success(message) của web gốc -> data={message}.</summary>
        protected static object Ok(string message)
        {
            return new { message = message };
        }

        protected static object Ok(string message, object extra)
        {
            var jo = extra == null ? new JObject() : JObject.FromObject(extra);
            jo["message"] = message;
            return jo;
        }

        /// <summary>dot-478: domain trả chuỗi rỗng = thành công, chuỗi khác
        /// rỗng = thông điệp lỗi (vd SysReportDmnService). Không bọc lỗi
        /// thành envelope SUCCESS nữa: fail rõ, giữ nguyên văn sub_msg;
        /// thành công giữ nguyên data={message:""} như trước.</summary>
        protected static object OkOrFail(string result)
        {
            if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
            return Ok(result ?? "");
        }

        /// <summary>dot-478: danh sách gán (chức vụ/ủy quyền) mà domain coi
        /// mảng rỗng là "không làm gì" (guard Count()==0) trong khi web gốc
        /// gửi (list ?? "").Split(',') = [""] để xóa hết gán cũ. Phân biệt:
        /// field vắng mặt -> mảng rỗng (giữ nguyên gán cũ, vd form nhân
        /// viên không gửi dutyList); field có mặt nhưng rỗng -> [""] để
        /// domain xóa hết đúng nghĩa gốc; có phần tử -> như PList.</summary>
        protected static string[] PListOrClear(BaseRequest req, params string[] names)
        {
            var list = PList(req, names);
            if (list.Count > 0) return list.ToArray();
            var present = names.Any(name =>
            {
                var token = ExtraToken(req, name);
                return token != null && token.Type != JTokenType.Null;
            });
            return present ? new[] { "" } : new string[0];
        }

        #endregion

        #region Params

        /// <summary>Đọc param phẳng theo tên (Extra trước, rồi property khai
        /// rõ), không phân biệt hoa thường; mảng -> csv, bool -> true/false.</summary>
        protected static string P(BaseRequest req, params string[] names)
        {
            foreach (var name in names)
            {
                var token = ExtraToken(req, name);
                if (token != null && token.Type != JTokenType.Null)
                {
                    if (token.Type == JTokenType.Array)
                        return string.Join(",", ((JArray)token).Select(t => t?.ToString() ?? ""));
                    if (token.Type == JTokenType.Boolean)
                        return token.Value<bool>() ? "true" : "false";
                    var s = token.ToString();
                    if (!string.IsNullOrWhiteSpace(s)) return s.Trim();
                    continue;
                }
                var prop = typeof(BaseRequest).GetProperties()
                    .FirstOrDefault(p => string.Equals(p.Name, name, StringComparison.OrdinalIgnoreCase)
                        && p.PropertyType == typeof(string));
                var val = prop?.GetValue(req) as string;
                if (!string.IsNullOrWhiteSpace(val)) return val.Trim();
            }
            return null;
        }

        protected static JToken ExtraToken(BaseRequest req, string name)
        {
            if (req.Extra == null) return null;
            foreach (var kv in req.Extra)
            {
                if (string.Equals(kv.Key, name, StringComparison.OrdinalIgnoreCase))
                    return kv.Value;
            }
            return null;
        }

        protected static int? PInt(BaseRequest req, params string[] names)
        {
            var s = P(req, names);
            if (string.IsNullOrWhiteSpace(s)) return null;
            if (int.TryParse(s, NumberStyles.Integer, CultureInfo.InvariantCulture, out var v)) return v;
            throw Fail("Tham số " + names[0] + " không đúng định dạng số.");
        }

        protected static decimal? PDecimal(BaseRequest req, params string[] names)
        {
            var s = P(req, names);
            if (string.IsNullOrWhiteSpace(s)) return null;
            if (decimal.TryParse(s.Replace(",", "."), NumberStyles.Number, CultureInfo.InvariantCulture, out var v))
                return v;
            throw Fail("Tham số " + names[0] + " không đúng định dạng số.");
        }

        protected static bool PBool(BaseRequest req, bool defaultValue, params string[] names)
        {
            var s = P(req, names);
            if (string.IsNullOrWhiteSpace(s)) return defaultValue;
            return s == "1" || string.Equals(s, "true", StringComparison.OrdinalIgnoreCase)
                || string.Equals(s, "on", StringComparison.OrdinalIgnoreCase);
        }

        /// <summary>Param danh sách: mảng JSON hoặc chuỗi csv -> List string
        /// (bỏ rỗng). Gốc Split(',') giữ phần tử rỗng khi chuỗi trống; repo
        /// nhận mảng rỗng tương đương ở các action đã kiểm.</summary>
        protected static List<string> PList(BaseRequest req, params string[] names)
        {
            var result = new List<string>();
            foreach (var name in names)
            {
                var token = ExtraToken(req, name);
                if (token != null && token.Type == JTokenType.Array)
                {
                    foreach (var item in (JArray)token)
                    {
                        var s = item?.ToString();
                        if (!string.IsNullOrWhiteSpace(s)) result.Add(s.Trim());
                    }
                    return result;
                }
            }
            var csv = P(req, names);
            if (string.IsNullOrWhiteSpace(csv)) return result;
            foreach (var part in csv.Split(','))
            {
                if (!string.IsNullOrWhiteSpace(part)) result.Add(part.Trim());
            }
            return result;
        }

        protected static List<int> PIntList(BaseRequest req, params string[] names)
        {
            var result = new List<int>();
            foreach (var s in PList(req, names))
            {
                if (int.TryParse(s, out var v)) result.Add(v);
            }
            return result;
        }

        protected static string Keyword(BaseRequest req)
        {
            return FirstNonEmpty(req.keyword, req.keyWord, P(req, "key"));
        }

        protected static string Key(BaseRequest req, params string[] names)
        {
            if (names == null || names.Length == 0) names = new[] { "keyValue", "id" };
            return P(req, names);
        }

        protected static int? KeyInt(BaseRequest req, params string[] names)
        {
            if (names == null || names.Length == 0) names = new[] { "keyValue", "id" };
            return PInt(req, names);
        }

        protected static Pagination Page(BaseRequest req, string sidx, string sord = "asc")
        {
            int? page = req.page;
            int? rows = req.rows;
            if (req.pagination != null)
            {
                page = page ?? req.pagination.Value<int?>("page");
                rows = rows ?? req.pagination.Value<int?>("rows");
            }
            return new Pagination
            {
                page = page.HasValue && page.Value > 0 ? page.Value : 1,
                rows = rows.HasValue && rows.Value > 0 ? Math.Min(rows.Value, 500) : 15,
                sidx = sidx,
                sord = sord,
            };
        }

        protected static object Paged(object rows, Pagination pagination)
        {
            return new
            {
                rows = rows ?? new List<object>(),
                total = pagination.total,
                page = pagination.page,
                records = pagination.records,
            };
        }

        protected static object EmptyPaged(Pagination pagination)
        {
            return new { rows = new List<object>(), total = 0, page = pagination.page, records = 0 };
        }

        #endregion

        #region Entity

        private static readonly JsonSerializer EntitySerializer = JsonSerializer.Create(new JsonSerializerSettings
        {
            Converters = new JsonConverter[]
            {
                new ViDateTimeJsonConverter(),
                new ViNullableDateTimeJsonConverter(),
            },
        });

        /// <summary>entity JSON -> entity/VO gốc. Khi sửa và có oldEntity:
        /// overlay field client gửi lên entity cũ (field vắng mặt giữ giá trị
        /// cũ, field null tường minh thì xóa) thay vì ghi null toàn bộ như
        /// form HTML post thiếu field.</summary>
        protected static T Ent<T>(BaseRequest req, object oldEntity = null) where T : class, new()
        {
            if (req.entity == null) throw Fail("Dữ liệu gửi lên không được để trống");
            JObject jo;
            if (oldEntity != null)
            {
                jo = JObject.FromObject(oldEntity, EntitySerializer);
                foreach (var prop in req.entity.Properties())
                {
                    var existing = jo.Properties().FirstOrDefault(p =>
                        string.Equals(p.Name, prop.Name, StringComparison.OrdinalIgnoreCase));
                    if (existing != null) existing.Value = prop.Value.DeepClone();
                    else jo[prop.Name] = prop.Value.DeepClone();
                }
            }
            else
            {
                jo = req.entity;
            }
            return jo.ToObject<T>(EntitySerializer);
        }

        protected static JToken EntityToken(BaseRequest req, string field)
        {
            if (req.entity == null) return null;
            foreach (var prop in req.entity.Properties())
            {
                if (string.Equals(prop.Name, field, StringComparison.OrdinalIgnoreCase))
                    return prop.Value;
            }
            return null;
        }

        private static PropertyInfo PropOf(object entity, string name)
        {
            return entity.GetType().GetProperties()
                .FirstOrDefault(p => string.Equals(p.Name, name, StringComparison.OrdinalIgnoreCase) && p.CanWrite);
        }

        protected static void SetProp(object entity, string name, object value)
        {
            var prop = PropOf(entity, name);
            if (prop == null) return;
            try
            {
                var target = Nullable.GetUnderlyingType(prop.PropertyType) ?? prop.PropertyType;
                // dot-1617: Convert.ChangeType("1", typeof(bool)) throw
                // (bi catch nuot, giu gia tri cu) — field bool goc (yjbz)
                // nhan "1"/"true"/"on" cua checkbox nhu ApplyFlag.
                if (target == typeof(bool) && value is string flag)
                {
                    var on = flag.Trim() == "1"
                        || string.Equals(flag.Trim(), "true", StringComparison.OrdinalIgnoreCase)
                        || string.Equals(flag.Trim(), "on", StringComparison.OrdinalIgnoreCase);
                    prop.SetValue(entity, on);
                    return;
                }
                prop.SetValue(entity, value == null ? null : Convert.ChangeType(value, target, CultureInfo.InvariantCulture));
            }
            catch { }
        }

        protected static string GetPropString(object entity, string name)
        {
            var prop = entity?.GetType().GetProperties()
                .FirstOrDefault(p => string.Equals(p.Name, name, StringComparison.OrdinalIgnoreCase) && p.CanRead);
            return prop?.GetValue(entity)?.ToString();
        }

        /// <summary>Chuẩn hoá cờ zt/checkbox như gốc ("true"->"1", còn lại
        /// "0") + nhận true/"1"/"on" của JSON; vắng mặt: sửa giữ cũ, tạo
        /// dùng createDefault.</summary>
        protected static void ApplyFlag(object entity, BaseRequest req, string field, bool isEdit, string createDefault = "1")
        {
            var token = EntityToken(req, field);
            if (token == null || token.Type == JTokenType.Null
                || (token.Type == JTokenType.String && string.IsNullOrWhiteSpace(token.ToString())))
            {
                if (!isEdit) SetProp(entity, field, createDefault);
                return;
            }
            var v = token.Type == JTokenType.Boolean
                ? (token.Value<bool>() ? "true" : "false")
                : token.ToString().Trim();
            var on = v == "1" || string.Equals(v, "true", StringComparison.OrdinalIgnoreCase)
                || string.Equals(v, "on", StringComparison.OrdinalIgnoreCase);
            SetProp(entity, field, on ? "1" : "0");
        }

        /// <summary>dot-1617: field bool gốc (yjbz Department) — checkbox
        /// Next gửi "1"/"0", preload bool gửi "true"/"false"; Ent
        /// (Newtonsoft ToObject) chưa chắc bind chuỗi "1" sang bool nên
        /// chuẩn hoá token entity thành boolean JSON TRƯỚC Ent. Vắng
        /// mặt giữ nguyên (sửa overlay giá trị cũ, tạo mới bool mặc
        /// định false = checkbox gốc không checked); rỗng/null thì bỏ
        /// hẳn property để cùng semantics vắng mặt, không ghi đè cũ.</summary>
        protected static void NormalizeBoolFlag(BaseRequest req, string field)
        {
            if (req.entity == null) return;
            var prop = req.entity.Properties().FirstOrDefault(p =>
                string.Equals(p.Name, field, StringComparison.OrdinalIgnoreCase));
            if (prop == null) return;
            var token = prop.Value;
            if (token == null || token.Type == JTokenType.Null
                || (token.Type == JTokenType.String && string.IsNullOrWhiteSpace(token.ToString())))
            {
                prop.Remove();
                return;
            }
            var v = token.Type == JTokenType.Boolean
                ? (token.Value<bool>() ? "true" : "false")
                : token.ToString().Trim();
            var on = v == "1" || string.Equals(v, "true", StringComparison.OrdinalIgnoreCase)
                || string.Equals(v, "on", StringComparison.OrdinalIgnoreCase);
            prop.Value = new JValue(on);
        }

        /// <summary>Ép OrganizeId + CreatorCode (tạo mới)/LastModifierCode từ
        /// envelope vào entity ghi, không tin client (contract dot-147).</summary>
        protected static void ForceIdentity(object entity, BaseRequest req, string organizeId, bool isEdit)
        {
            if (organizeId != null) SetProp(entity, "OrganizeId", organizeId);
            if (!isEdit) SetProp(entity, "CreatorCode", UserCode(req));
            SetProp(entity, "LastModifierCode", UserCode(req));
        }

        /// <summary>Cắt field bí mật (accesskey/mật khẩu) khỏi dữ liệu trả về.</summary>
        protected static object Safe(object data)
        {
            if (data == null) return null;
            var token = JToken.FromObject(data, EntitySerializer);
            StripSecrets(token);
            return token;
        }

        private static void StripSecrets(JToken token)
        {
            if (token is JObject jo)
            {
                var remove = jo.Properties()
                    .Where(p => p.Name.IndexOf("password", StringComparison.OrdinalIgnoreCase) >= 0
                        || p.Name.IndexOf("secretkey", StringComparison.OrdinalIgnoreCase) >= 0
                        || string.Equals(p.Name, "accesskey", StringComparison.OrdinalIgnoreCase))
                    .Select(p => p.Name).ToList();
                foreach (var name in remove) jo.Remove(name);
                foreach (var prop in jo.Properties()) StripSecrets(prop.Value);
            }
            else if (token is JArray ja)
            {
                foreach (var item in ja) StripSecrets(item);
            }
        }

        #endregion

        #region Tree

        /// <summary>Nút cây phẳng (TreeViewModel/TreeSelectModel gốc).</summary>
        protected static object Node(string id, string text, string value, string parentId,
            int checkstate = 0, bool hasChildren = false, bool showcheck = true,
            bool isexpand = true, string img = null, string ex1 = null, string code = null, string ex3 = null)
        {
            return new
            {
                id = id,
                text = text,
                value = value,
                parentId = parentId,
                isexpand = isexpand,
                complete = true,
                showcheck = showcheck,
                checkstate = checkstate,
                hasChildren = hasChildren,
                img = img,
                Ex1 = ex1,
                Code = code,
                Ex3 = ex3,
            };
        }

        /// <summary>Dòng tree-grid phẳng: entity gốc + id/parentId/isLeaf/expanded.</summary>
        protected static object TreeRow(object entity, string id, string parentId, bool hasChildren)
        {
            var jo = entity == null ? new JObject() : JObject.FromObject(entity, EntitySerializer);
            jo["id"] = id;
            jo["parentId"] = parentId;
            jo["isLeaf"] = !hasChildren;
            jo["expanded"] = hasChildren;
            jo["hasChildren"] = hasChildren;
            return jo;
        }

        /// <summary>Lọc cây theo từ khóa giữ nút cha (TreeWhere gốc): nút khớp
        /// + mọi tổ tiên của nó.</summary>
        protected static List<T> TreeFilter<T>(IList<T> data, Func<T, bool> match,
            Func<T, string> idOf, Func<T, string> parentOf) where T : class
        {
            var all = data.ToList();
            var keep = new HashSet<string>();
            var byId = new Dictionary<string, T>();
            foreach (var item in all)
            {
                var id = idOf(item);
                if (!string.IsNullOrWhiteSpace(id) && !byId.ContainsKey(id)) byId[id] = item;
            }
            foreach (var item in all.Where(match))
            {
                var cur = item;
                var guard = 0;
                while (cur != null && guard++ < 100)
                {
                    var id = idOf(cur);
                    if (string.IsNullOrWhiteSpace(id) || !keep.Add(id)) break;
                    var parentId = parentOf(cur);
                    cur = !string.IsNullOrWhiteSpace(parentId) && byId.TryGetValue(parentId, out var parent)
                        ? parent : null;
                }
            }
            return all.Where(item => keep.Contains(idOf(item) ?? "")).ToList();
        }

        #endregion
    }
}
