using System;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.PDS.API.Envelope;
using Newtouch.PDS.API.Services;

namespace Newtouch.PDS.API.Controllers
{
    /// <summary>
    /// dot-151: bọc action DỮ LIỆU của Areas/ReportManage (PDS Web).
    /// OperatorProvider/CurrentYfbm của gốc → req.OrganizeId + yfbmCode
    /// trong body (UI chọn kho), như các controller parity dot-150/151.
    ///
    /// Các action còn lại của ReportManage là view-only / ReportServer
    /// (chỉ set ViewBag OrganizeId/yfbmCode/ReportServer.HOST rồi trả
    /// View; dữ liệu báo cáo do ReportServer render, không có endpoint
    /// dữ liệu trong .NET để bọc — không bịa endpoint):
    /// - GqYpcx: GqYpcx, IteamSumQuery (IteamSumQuery chỉ return View,
    ///   không truy vấn dữ liệu — khác phân loại ban đầu).
    /// - JsYpcx: QxIndex, YPCKMXIndex.
    /// - KsYpckQuery: KsYpckQuery.
    /// - Outpatient: DrugDeliveryStatistics.
    /// - Purchase: Index, PurchaseBillDetailQuery.
    /// - YpckQuery: YpckQuery, AntibioticQuery, OutpatientPrescription,
    ///   HospitalPrescription, DrugSubtotal, AntibioticCFQuery, CFQuantity,
    ///   YPDrugUsage, YPInOutBound, YPDrugComparisonTable, YprkQuery,
    ///   YpckQueryNew (ReportingServiceCom set ReportServer.HOST...).
    /// - Ypfy: Index (redirect), ypfyQuery.
    /// - Zyfytj: QxIndex.
    /// - yf: Index (redirect), PharmacyMonthlyQuery.
    /// Next.js muốn hiển thị các báo cáo này cần tích hợp ReportServer
    /// riêng (việc ngoài phạm vi file này).
    /// GetMedicineClassification của Ypfy là action dữ liệu thật (không có
    /// trong danh sách giao ban đầu) nên bọc luôn tại đây cho đủ ReportManage.
    /// </summary>
    [ApiController]
    [Route("api/ReportManage")]
    public class ReportManageController : ApiControllerBase
    {
        private readonly IfyDmnService _fyDmnService;
        private readonly ISysDepartmentRepo _sysDepartmentRepo;
        private readonly ISysStaffRepo _sysStaffRepo;
        private readonly IMedicineDmnService _medicineDmnService;

        public ReportManageController(TokenStore tokenStore,
            IfyDmnService fyDmnService,
            ISysDepartmentRepo sysDepartmentRepo,
            ISysStaffRepo sysStaffRepo,
            IMedicineDmnService medicineDmnService)
            : base(tokenStore)
        {
            _fyDmnService = fyDmnService;
            _sysDepartmentRepo = sysDepartmentRepo;
            _sysStaffRepo = sysStaffRepo;
            _medicineDmnService = medicineDmnService;
        }

        public class DrugDeliveryRequest : ParityRequest
        {
            public DateTime startTime { get; set; }
            public DateTime endTime { get; set; }
            // Tên tham số gốc là keyWork (typo giữ nguyên).
            public string keyWork { get; set; }
            public string yfbmCode { get; set; }
        }

        public class MaterialRequest : ParityRequest
        {
            public string ks { get; set; }
            public string ry { get; set; }
            public string slly { get; set; }
            public DateTime kssj { get; set; }
            public DateTime jssj { get; set; }
        }

        /// <summary>JsYpcx.GetDlList — danh sách đại loại thuốc.</summary>
        [HttpPost("GetDlList")]
        [DefaultAuthorize]
        public IActionResult GetDlList([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _fyDmnService.getYpdl(req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Outpatient.GetDrugDeliveryList — thống kê phát thuốc.</summary>
        [HttpPost("GetDrugDeliveryList")]
        [DefaultAuthorize]
        public IActionResult GetDrugDeliveryList([FromBody] DrugDeliveryRequest par)
        {
            var response = CommonExecute<DrugDeliveryRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _fyDmnService.GetDrugDeliveryList(req.startTime, req.endTime,
                    req.keyWork, req.yfbmCode, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>
        /// Outpatient.GetMaterialList — tình hình sử dụng thuốc/vật tư.
        /// Gốc nhận Pagination nhưng trả thẳng danh sách (không bọc
        /// rows/total) nên giữ nguyên hình dạng đó; page/rows/sidx/sord
        /// trong body vẫn truyền vào Pagination như gốc.
        /// </summary>
        [HttpPost("GetMaterialList")]
        [DefaultAuthorize]
        public IActionResult GetMaterialList([FromBody] MaterialRequest par)
        {
            var response = CommonExecute<MaterialRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                resp.data = _fyDmnService.GetMaterialList(p, req.OrganizeId,
                    req.ks, req.ry, req.slly, req.kssj, req.jssj, req.keyword);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>YpckQuery.GetSysDepartmentList — danh sách khoa.</summary>
        [HttpPost("GetSysDepartmentList")]
        [DefaultAuthorize]
        public IActionResult GetSysDepartmentList([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _sysDepartmentRepo.GetList(req.OrganizeId, "1", req.keyword);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>YpckQuery.GetSysStaffList — nhân viên còn hiệu lực,
        /// lọc đúng mã nhân viên (gh) hoặc tên như gốc.</summary>
        [HttpPost("GetSysStaffList")]
        [DefaultAuthorize]
        public IActionResult GetSysStaffList([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                // Gốc cast thẳng sang List; ToList() cho cùng kết quả mà
                // không phụ thuộc kiểu runtime của FindList.
                var list = _sysStaffRepo.GetValidStaffListByOrganizeId(req.OrganizeId).ToList();
                if (!string.IsNullOrWhiteSpace(req.keyword))
                    list = list.FindAll(p => p.gh == req.keyword || p.Name == req.keyword);
                resp.data = list;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Ypfy.GetMedicineClassification — phân loại thuốc theo từ khóa.</summary>
        [HttpPost("GetMedicineClassification")]
        [DefaultAuthorize]
        public IActionResult GetMedicineClassification([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _medicineDmnService.GetMedicineClassificationList(req.keyword);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }
    }
}
