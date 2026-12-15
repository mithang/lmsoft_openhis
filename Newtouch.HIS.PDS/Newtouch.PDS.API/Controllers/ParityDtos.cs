using Newtouch.HIS.API.Common;

namespace Newtouch.PDS.API.Controllers
{
    /// <summary>
    /// dot-150 (ưu tiên số 1: chuyển web .NET → Next.js giống từng chức năng):
    /// DTO dùng chung cho các controller parity bọc domain service gốc của
    /// PDS Web. Mọi action đều [DefaultAuthorize] + envelope CommonExecute
    /// như StockController; BFF web-pds gọi bằng app-token đường hiện tại
    /// (AppId PDS → API.Manage, Bearer, không TokenType — #106 chưa quyết,
    /// không thêm friend row).
    /// OrganizeId/UserCode lấy từ body (BFF lấy từ session đăng nhập thật);
    /// MapIdentityToRequest của ApiControllerBase ghi đè khi identity có giá trị.
    /// </summary>
    public class ParityRequest : RequestBase
    {
        public string keyword { get; set; }
        public int? page { get; set; }
        public int? rows { get; set; }
        public string sidx { get; set; }
        public string sord { get; set; }
    }

    public static class ParityPaging
    {
        public static NewtouchHIS.Lib.Base.Model.Pagination ToPagination(ParityRequest req, string defaultSidx = null)
        {
            return new NewtouchHIS.Lib.Base.Model.Pagination
            {
                page = req.page ?? 1,
                rows = req.rows ?? 20,
                sidx = string.IsNullOrWhiteSpace(req.sidx) ? defaultSidx : req.sidx,
                sord = string.IsNullOrWhiteSpace(req.sord) ? "asc" : req.sord,
            };
        }

        public static object PageResult(object rows, NewtouchHIS.Lib.Base.Model.Pagination p)
        {
            return new { rows, total = p.total, page = p.page, records = p.records };
        }
    }
}
