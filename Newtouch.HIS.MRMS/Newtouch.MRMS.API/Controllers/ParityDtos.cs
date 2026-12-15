using Newtouch.MRMS.API.Envelope;
using NewtouchHIS.Lib.Base.Model;

namespace Newtouch.MRMS.API.Controllers
{
    /// <summary>
    /// dot-153: request parity dung chung cho controller boc tu MRMS Web.
    /// OrganizeId/UserCode/rygh do BFF web-mrms lay tu session dang nhap that;
    /// Token GUID svc-nextjs qua Auth/GetToken, [DefaultAuthorize] bat identity.
    /// Truong con lai giu dung ten tham so action goc.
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
        // MainRecord / Record
        public string ksrq { get; set; }
        public string jsrq { get; set; }
        public string kssj { get; set; }
        public string jssj { get; set; }
        public string bazt { get; set; }
        public string sfzh { get; set; }
        public string cykb { get; set; }
        public string cyts { get; set; }
        public string blzt { get; set; }
        public string zyh { get; set; }
        public string bah { get; set; }
        public string diagCode { get; set; }
        public string dataId { get; set; }
        public string zyhArchive { get; set; }
        public string XM { get; set; }
        public string type { get; set; }
        public string blid { get; set; }
        public string bllx { get; set; }
        public int? isToLock { get; set; }
        public string recordId { get; set; }
        // Catalog / Common / History
        public string hisdept { get; set; }
        public string hisdeptname { get; set; }
        public string baksId { get; set; }
        public string orgId { get; set; }
        public string parentCode { get; set; }
        public int? index { get; set; }
        public string id { get; set; }
        public string code { get; set; }
        // dot-160 SysConfigSubmit: giá trị mới của Sys_Config.Value
        public string value { get; set; }
        public string hissfdl { get; set; }
        public string ids { get; set; }
        public string jkkh { get; set; }
        public string zdlx { get; set; }
        public string ybnhlx { get; set; }
        public bool? boolType { get; set; }
        public string dutyCode { get; set; }
        // Report stats
        public string report { get; set; }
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
        public static object Grid1(object rows)
        {
            return new { rows, page = 1, records = 1, total = 1 };
        }
    }
}
