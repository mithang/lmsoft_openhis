using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.MRMS.API.Envelope;
using Newtouch.MRMS.API.Services;
using Newtouch.MR.ManageSystem.Domain.IRepository;

namespace Newtouch.MRMS.API.Controllers
{
    /// <summary>
    /// dot-153: thay iframe ReportServer (chua cau hinh ReportServer.HOST/tempCode)
    /// bang thong ke truc tiep tren du lieu goc mr_basy/mr_basy_zd/mr_basy_ss
    /// cua chinh MRMS (repo goc). Day KHONG phai mau in report server; ghi ro
    /// o truong note. Loc theo OrganizeId + zt=1 + khoang ngay ra vien (CYSJ)
    /// neu co ksrq/jsrq (yyyy-MM-dd).
    /// report: summary|death|disease|inpatient|ward|operation|opregister|homepage|hospital
    /// </summary>
    [ApiController][Route("api/ReportStats")][DefaultAuthorize]
    public class ReportStatsController : ParityBase
    {
        private readonly IMrbasyRepo _basy; private readonly IMrbasyzdRepo _zd; private readonly IMrbasyssRepo _ss;
        public ReportStatsController(TokenStore t, IMrbasyRepo basy, IMrbasyzdRepo zd, IMrbasyssRepo ss) : base(t)
        { _basy = basy; _zd = zd; _ss = ss; }

        [HttpPost("Query")]
        public IActionResult Query([FromBody] ParityRequest req) => Run(req, r =>
        {
            DateTime? from = DateTime.TryParse(r.ksrq, out var f) ? f.Date : (DateTime?)null;
            DateTime? to = DateTime.TryParse(r.jsrq, out var tt) ? tt.Date.AddDays(1) : (DateTime?)null;
            var q = _basy.IQueryable(p => p.OrganizeId == r.OrganizeId && p.zt == "1");
            var all = q.ToList();
            var rows = all.Where(p => (!from.HasValue || p.CYSJ >= from.Value) && (!to.HasValue || p.CYSJ < to.Value)).ToList();
            var report = (r.report ?? "summary").ToLowerInvariant();
            object groups;
            switch (report)
            {
                case "death":
                    groups = rows.Where(p => !string.IsNullOrWhiteSpace(p.SWHZSJ) || (p.LYFS ?? "").Contains("5") || !string.IsNullOrWhiteSpace(p.WBYY))
                        .GroupBy(p => string.IsNullOrWhiteSpace(p.WBYY) ? "(chưa ghi nguyên nhân)" : p.WBYY)
                        .Select(g => new { name = g.Key, count = g.Count() }).OrderByDescending(g => g.count).ToList();
                    break;
                case "disease":
                    groups = rows.GroupBy(p => string.IsNullOrWhiteSpace(p.MZZD) ? "(chưa ghi chẩn đoán)" : p.MZZD)
                        .Select(g => new { name = g.Key, code = g.First().MZZDDM, count = g.Count() })
                        .OrderByDescending(g => g.count).Take(100).ToList();
                    break;
                case "ward":
                case "inpatient":
                case "hospital":
                    groups = rows.GroupBy(p => string.IsNullOrWhiteSpace(p.CYKB) ? "(chưa ghi khoa ra)" : p.CYKB)
                        .Select(g => new { name = g.Key, count = g.Count(),
                            avgDays = g.Average(p => decimal.TryParse(p.SJZYTS, out var d) ? (double)d : 0) })
                        .OrderByDescending(g => g.count).ToList();
                    break;
                case "operation":
                case "opregister":
                    var ssAll = _ss.IQueryable(p => p.OrganizeId == r.OrganizeId && p.zt == "1").ToList();
                    groups = ssAll.GroupBy(p => string.IsNullOrWhiteSpace(p.SSJCZMC) ? "(chưa ghi tên phẫu thuật)" : p.SSJCZMC)
                        .Select(g => new { name = g.Key, count = g.Count() }).OrderByDescending(g => g.count).Take(100).ToList();
                    break;
                default:
                    groups = rows.GroupBy(p => string.IsNullOrWhiteSpace(p.BAZL) ? "(chưa ghi chất lượng bệnh án)" : p.BAZL)
                        .Select(g => new { name = g.Key, count = g.Count() }).OrderByDescending(g => g.count).ToList();
                    break;
            }
            return new
            {
                report,
                total = rows.Count,
                totalAll = all.Count,
                archived = rows.Count(p => !string.IsNullOrWhiteSpace(p.BAH)),
                deaths = rows.Count(p => !string.IsNullOrWhiteSpace(p.SWHZSJ)),
                groups,
                note = "Thống kê từ dữ liệu gốc mr_basy của MRMS, thay iframe report server chưa cấu hình; không phải mẫu in của report server.",
            };
        });

        [HttpPost("getOrgId")]
        public IActionResult getOrgId([FromBody] ParityRequest req) => Run(req, r => new { orgId = r.OrganizeId });
    }
}
