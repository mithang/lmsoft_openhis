using Newtouch.OR.API.Envelope;
using NewtouchHIS.Lib.Base.Model;

namespace Newtouch.OR.API.Controllers
{
    /// <summary>
    /// dot-152: request parity dùng chung cho các controller bọc từ OR Web.
    /// OrganizeId/UserCode/rygh do BFF web-or lấy từ session đăng nhập thật
    /// (client browser không lái được); Token là GUID svc-nextjs qua
    /// Auth/GetToken (mẫu CIS dot-76), [DefaultAuthorize] bắt buộc identity.
    /// </summary>
    public class ParityRequest : Envelope.RequestBase
    {
        public string OrganizeId { get; set; }
        public string TopOrganizeId { get; set; }
        public string UserCode { get; set; }
        public string rygh { get; set; }
        public string keyword { get; set; }
        public string keyValue { get; set; }
        public int? page { get; set; }
        public int? rows { get; set; }
        public string sidx { get; set; }
        public string sord { get; set; }
    }

    public static class ParityPaging
    {
        public static Pagination ToPagination(ParityRequest req, string defaultSidx = null)
        {
            return new Pagination
            {
                page = req.page ?? 1,
                rows = req.rows ?? 20,
                sidx = string.IsNullOrWhiteSpace(req.sidx) ? defaultSidx : req.sidx,
                sord = string.IsNullOrWhiteSpace(req.sord) ? "asc" : req.sord,
            };
        }

        public static object PageResult(object rows, Pagination p)
        {
            return new { rows, total = p.total, page = p.page, records = p.records };
        }
    }
}
