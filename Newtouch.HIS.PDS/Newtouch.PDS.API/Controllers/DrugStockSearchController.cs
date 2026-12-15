using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.PDS.API.Envelope;
using Newtouch.PDS.API.Services;

namespace Newtouch.PDS.API.Controllers
{
    /// <summary>
    /// dot-150: bọc DrugStockSearchController (StorageManage) của PDS Web —
    /// tồn kho theo lô/hạn (kcxx ph/yxq), thuốc quá hạn/sắp hết hạn, chi tiết
    /// chứng từ nhập/xuất. yfbmCode do UI chọn kho gửi lên thay Redis
    /// CurrentYfbm (ghi rõ). UpdateKcxxZt/UpdateExpired là ghi đảo ngược được
    /// (đặt lại giá trị cũ).
    /// </summary>
    [ApiController]
    [Route("api/DrugStockSearch")]
    public class DrugStockSearchController : ApiControllerBase
    {
        private readonly IDrugStorageDmnService _drugStorageSvc;
        private readonly ISysMedicineStockInfoRepo _kcxxRepo;

        public DrugStockSearchController(TokenStore tokenStore,
            IDrugStorageDmnService drugStorageSvc,
            ISysMedicineStockInfoRepo kcxxRepo)
            : base(tokenStore)
        {
            _drugStorageSvc = drugStorageSvc;
            _kcxxRepo = kcxxRepo;
        }

        public class SearchRequest : ParityRequest
        {
            public string yfbmCode { get; set; }
            public string rkbm { get; set; }
            public string fph { get; set; }
            public string gysCode { get; set; }
            public string tybz { get; set; }
            public string kczt { get; set; }
            public string show0kc { get; set; }
            public string kcyjcode { get; set; }
            public string iskcyjz { get; set; }
            public string ypdm { get; set; }
            public string pc { get; set; }
            public int gpyf { get; set; }
            public string gqyjcode { get; set; }
            public int? gqyjz { get; set; }
            public string noShow0Kc { get; set; }
            public string crkId { get; set; }
            public int? djlx { get; set; }
        }

        public class UpdateRequest : ParityRequest
        {
            public string yfbmCode { get; set; }
            public string ypdm { get; set; }
            public string ph { get; set; }
            public string pc { get; set; }
            public string zt { get; set; }
            public string kcId { get; set; }
            public string yxq { get; set; }
        }

        [HttpPost("DrugAndStockSearchByPage")]
        [DefaultAuthorize]
        public IActionResult DrugAndStockSearchByPage([FromBody] SearchRequest par)
        {
            var response = CommonExecute<SearchRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _drugStorageSvc.GetDrugAndStock(p, req.yfbmCode, req.keyword, req.tybz,
                    req.kczt, req.show0kc, req.OrganizeId, req.kcyjcode, req.iskcyjz);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("DrugAndStockSearch")]
        [DefaultAuthorize]
        public IActionResult DrugAndStockSearch([FromBody] SearchRequest par)
        {
            var response = CommonExecute<SearchRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = string.IsNullOrWhiteSpace(req.rkbm)
                    ? _drugStorageSvc.GetDrugAndStock(req.yfbmCode, req.keyword, req.OrganizeId)
                    : _drugStorageSvc.GetDrugAndStock(req.yfbmCode, req.rkbm, req.keyword, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("DrugAndStockSearchByFph")]
        [DefaultAuthorize]
        public IActionResult DrugAndStockSearchByFph([FromBody] SearchRequest par)
        {
            var response = CommonExecute<SearchRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _drugStorageSvc.GetDrugAndStockByFph(req.yfbmCode, req.keyword, req.OrganizeId, req.fph, req.gysCode);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("StockGroupByBatchSearch")]
        [DefaultAuthorize]
        public IActionResult StockGroupByBatchSearch([FromBody] SearchRequest par)
        {
            var response = CommonExecute<SearchRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _drugStorageSvc.GetStockGroupByBatch(req.ypdm, req.yfbmCode, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("StockGroupByBatchSearchByPage")]
        [DefaultAuthorize]
        public IActionResult StockGroupByBatchSearchByPage([FromBody] SearchRequest par)
        {
            var response = CommonExecute<SearchRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _drugStorageSvc.GetStockGroupByBatch(p, req.ypdm, req.kczt, req.yfbmCode, req.OrganizeId);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("ExpiredDrugsQuery")]
        [DefaultAuthorize]
        public IActionResult ExpiredDrugsQuery([FromBody] SearchRequest par)
        {
            var response = CommonExecute<SearchRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _drugStorageSvc.SelectExpiredDrugs(p, (req.keyword ?? "").Trim(), req.gpyf,
                    req.yfbmCode, req.OrganizeId, req.gqyjcode, req.gqyjz, req.noShow0Kc);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetStockExpiredSearchByPage")]
        [DefaultAuthorize]
        public IActionResult GetStockExpiredSearchByPage([FromBody] SearchRequest par)
        {
            var response = CommonExecute<SearchRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _drugStorageSvc.GetStockExpiredSearch(p, req.keyword, req.show0kc, req.yfbmCode, req.OrganizeId);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetCrkMxAll")]
        [DefaultAuthorize]
        public IActionResult GetCrkMxAll([FromBody] SearchRequest par)
        {
            var response = CommonExecute<SearchRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _drugStorageSvc.GetCrkMxAll(req.crkId, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetCrkDjh")]
        [DefaultAuthorize]
        public IActionResult GetCrkDjh([FromBody] SearchRequest par)
        {
            var response = CommonExecute<SearchRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _drugStorageSvc.GetCrkDjh(req.crkId, req.djlx);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("UpdateKcxxZt")]
        [DefaultAuthorize]
        public IActionResult UpdateKcxxZt([FromBody] UpdateRequest par)
        {
            var response = CommonExecute<UpdateRequest, DefaultResponse>((req, resp) =>
            {
                var rows = _kcxxRepo.UpdateZt(req.ypdm, req.ph, req.pc, req.zt, req.yfbmCode, req.OrganizeId);
                if (rows <= 0) throw new FailedException("Sửa trạng thái kiểm tra tồn kho thất bại");
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("UpdateExpired")]
        [DefaultAuthorize]
        public IActionResult UpdateExpired([FromBody] UpdateRequest par)
        {
            var response = CommonExecute<UpdateRequest, DefaultResponse>((req, resp) =>
            {
                var rows = _kcxxRepo.UpdateExpired(req.kcId, req.yxq, req.OrganizeId);
                if (rows <= 0) throw new FailedException("Sửa hạn dùng thất bại");
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }
    }
}
