using System.Linq;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Newtouch.HIS.Base.HOSP.API.Hubs;
using Newtouch.HIS.Base.HOSP.API.Services;
using NewtouchHIS.Framework.Web.Implementation;
using NewtouchHIS.Lib.Base.Extension;
using NewtouchHIS.Lib.Base.Filter;
using NewtouchHIS.Lib.Base.Middleware;
using NewtouchHIS.Lib.Framework.Filter;
using NewtouchHIS.Lib.Services.HttpService;

var builder = WebApplication.CreateBuilder(args);
// dot-246: helper tĩnh (SitePdsAPIHelper) đọc SitePdsAPIHost qua
// ConfigurationHelper như Base Web; thiếu dòng này helper rơi về
// localhost:20138 và luồng ủy quyền khoa dược Connection refused.
Newtouch.Tools.ConfigurationHelper.Configuration = builder.Configuration;

// --- Việt Nam hóa: culture mặc định vi-VN -------------------------------------
// Đặt DefaultThreadCurrentCulture/UICulture = vi-VN để:
//   * model binding parse ngày theo dd/MM/yyyy (thay vì en-US MM/dd/yyyy),
//   * decimal dùng dấu '.' phân cách hàng nghìn / ',' thập phân,
//   * ToString("d") và {0:d} render đúng định dạng Việt Nam.
// Không đổi AddControllers/AddControllersWithViews hiện có; nếu muốn thông báo
// lỗi model binding tiếng Việt thì bổ sung options.ModelBindingMessageProvider.
var vi = new System.Globalization.CultureInfo("vi-VN");
System.Globalization.CultureInfo.DefaultThreadCurrentCulture = vi;
System.Globalization.CultureInfo.DefaultThreadCurrentUICulture = vi;
// ---------------------------------------------------------------------------


// dot-161: tôn trọng ASPNETCORE_URLS (temp/staging cổng riêng), mặc định prod 5333.
builder.WebHost.UseUrls(System.Environment.GetEnvironmentVariable("ASPNETCORE_URLS") ?? "http://127.0.0.1:5333");

builder.Services.AddLibLogging();

builder.Services.AddSingleton<NewtouchHIS.Lib.Services.HttpService.IHttpClientHelper, NewtouchHIS.Lib.Services.HttpService.HttpClientHelper>();
builder.Services.AddSingleton<NewtouchHIS.Framework.Web.Implementation.IAuthCenterAppService, NewtouchHIS.Framework.Web.Implementation.AuthCenterAppService>();
// Khởi tạo ConfigInitHelper (BusinessConfig/BusinessDB) như các web app:
// nếu không, static ctor của HandlerAuthorizeAttribute (Lib.Framework) NRE
// vì SysConfig null khi MVC build action descriptors.
builder.Services.AddWebServiceBase(builder.Configuration);

builder.Services.AddSingleton<TokenStore>();

// Base Infra services (same two-pass scan as the web apps): every concrete
// Infra class is registered as its Newtouch.HIS.* interfaces.
var infraAsm = typeof(Newtouch.HIS.Domain.FirstSecond).Assembly;
var claimed = new System.Collections.Generic.HashSet<System.Type>();
foreach (var type in infraAsm.GetTypes())
{
    if (!type.IsClass || type.IsAbstract || type.IsGenericTypeDefinition)
    {
        continue;
    }
    foreach (var iface in type.GetInterfaces())
    {
        if (iface.Namespace != null && iface.Namespace.StartsWith("Newtouch.HIS.")
            && iface.Name == "I" + type.Name)
        {
            builder.Services.AddScoped(iface, type);
            claimed.Add(iface);
        }
    }
}
foreach (var type in infraAsm.GetTypes())
{
    if (!type.IsClass || type.IsAbstract || type.IsGenericTypeDefinition)
    {
        continue;
    }
    foreach (var iface in type.GetInterfaces())
    {
        if (iface.Namespace != null && iface.Namespace.StartsWith("Newtouch.HIS.")
            && !claimed.Contains(iface))
        {
            builder.Services.AddScoped(iface, type);
            claimed.Add(iface);
        }
    }
}
builder.Services.AddSingleton<Newtouch.HIS.Repository.ICache, Newtouch.HIS.Repository.MemoryICache>();
// F-API-02 (cycle 167, mẫu CIS.API/PDS.API): [ApiController] mặc định chặn request bằng
// HTTP 400 problem-details trước khi vào action, và System.Text.Json chỉ parse
// Timestamp dạng ISO 8601. Formatter gốc của Web API Framework là Newtonsoft:
// chấp nhận cả "yyyy-MM-dd HH:mm:ss" (định dạng RequestBase mô tả) lẫn ISO 8601.
// SuppressModelStateInvalidFilter để lỗi deserialize (Timestamp thật sự không
// hợp lệ) rơi vào CommonExecute và trả envelope SOMEARGUMENTS_IS_REQUIRED thay
// vì 400 trần; Timestamp thiếu/null vẫn trả TIMESTAMP_IS_REQUIRED như cũ.
builder.Services.AddControllers().AddNewtonsoftJson(options =>
{
    // Converter ngày JSON (cycle 167, mirror CIS.API vòng 45) — JSON dd/MM/yyyy
    // bind đúng; KHÔNG đổi Culture toàn cục (CreateResponse serialize bằng
    // settings riêng, nhưng tránh mọi tác dụng phụ lên response).
    options.SerializerSettings.Converters.Add(new Newtouch.HIS.Base.HOSP.API.Converters.ViDateTimeJsonConverter());
    options.SerializerSettings.Converters.Add(new Newtouch.HIS.Base.HOSP.API.Converters.ViNullableDateTimeJsonConverter());
}).ConfigureApiBehaviorOptions(o => o.SuppressModelStateInvalidFilter = true);
builder.Services.AddSignalR();

var app = builder.Build();

// dot-2866 (review155 X-04/X-09): IdentitySigVerifier đọc raw
// JSON body sau model binding nên POST đường envelope identity
// BFF ký phải EnableBuffering trước khi vào controller.
// dot-2875: thêm MedicineSupplier/Query + notice/sendNoticeToUser
// (hai đường ngoài /api/Base nay cũng ký identitySig v2).
// dot-2897: thêm /api/Auth (GetToken ký bffSig, verify trên
// raw body trước CheckPwd; GetTokenbyProxy không đọc raw).
app.Use(async (context, next) =>
{
    if (HttpMethods.IsPost(context.Request.Method)
        && (context.Request.Path.StartsWithSegments(
                "/api/Base", System.StringComparison.OrdinalIgnoreCase)
            || context.Request.Path.StartsWithSegments(
                "/api/MedicineSupplier", System.StringComparison.OrdinalIgnoreCase)
            || context.Request.Path.StartsWithSegments(
                "/api/notice", System.StringComparison.OrdinalIgnoreCase)
            || context.Request.Path.StartsWithSegments(
                "/api/Auth", System.StringComparison.OrdinalIgnoreCase)))
    {
        context.Request.EnableBuffering();
    }
    await next();
});

// dot-2897 (review159 X-04/X-09): ràng hubTicket ngay ở
// negotiate — trước đây POST /signalr/negotiate unsigned, ai
// biết user/orgid/appid cũng xin được connectionToken (chỉ
// nối hub mới bị ticket chặn). BFF mint ticket trước
// negotiate, gửi kèm query hubticket; middleware verify cùng
// NoticeHubTicketVerifier với OnConnected trước khi SignalR
// cấp token. Secret đặt: thiếu/sai/hết hạn ticket hoặc
// identity không canonical = 401 generic, không token;
// cấu hình secret hỏng = 503 generic; chưa đặt env = staged
// legacy như hub (identity canonical vẫn fail-closed).
// Query trùng khóa identity/ticket là mơ hồ — từ chối khi
// secret bật (verifier chỉ nhận một giá trị).
app.Use(async (context, next) =>
{
    if (HttpMethods.IsPost(context.Request.Method)
        && context.Request.Path.Equals(
            "/signalr/negotiate", System.StringComparison.OrdinalIgnoreCase))
    {
        var query = context.Request.Query;
        string Single(string name)
            => query.TryGetValue(name, out var values) && values.Count == 1
                ? values[0]
                : null;
        var duplicated = new[] { "user", "orgid", "appid", "hubticket" }
            .Any(name => query.TryGetValue(name, out var values) && values.Count > 1);
        var result = NoticeHubTicketVerifier.Validate(
            Single("orgid"), Single("user"), Single("appid"), Single("hubticket"),
            out _, out _, out _);
        if (duplicated
            && result != NoticeHubTicketVerifier.Result.AllowedStaged)
        {
            result = NoticeHubTicketVerifier.Result.Rejected;
        }
        if (result == NoticeHubTicketVerifier.Result.Rejected
            || result == NoticeHubTicketVerifier.Result.Misconfigured)
        {
            context.Response.StatusCode =
                result == NoticeHubTicketVerifier.Result.Misconfigured ? 503 : 401;
            context.Response.Headers["Cache-Control"] = "no-store";
            context.Response.ContentType = "text/plain; charset=utf-8";
            await context.Response.WriteAsync(
                result == NoticeHubTicketVerifier.Result.Misconfigured
                    ? "Hub thông báo chưa cấu hình đúng"
                    : "Thiếu thông tin kết nối hub thông báo");
            return;
        }
    }
    await next();
});

app.UseRouting();
app.UseAuthorization();

app.MapHub<NoticeHub>("/signalr");
app.MapControllers();

app.Run();
