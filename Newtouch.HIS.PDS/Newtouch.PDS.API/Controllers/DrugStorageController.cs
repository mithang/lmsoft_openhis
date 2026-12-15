using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Application.Interface;
using Newtouch.HIS.Domain.DTO.DrugStorage;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.Entity.V;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.HIS.Domain.ValueObjects;
using Newtouch.Infrastructure;
using Newtouch.Infrastructure.Common;
using Newtouch.PDS.API.Envelope;
using Newtouch.PDS.API.Services;

namespace Newtouch.PDS.API.Controllers
{
    /// <summary>
    /// dot-151: bọc TOÀN BỘ action nghiệp vụ (không phải view-only) của
    /// DrugStorageController PDS Web — nhập/xuất kho, điều chỉnh giá,
    /// phát thuốc nội bộ/theo đơn lĩnh, kết chuyển tồn, thống kê
    /// nhập-xuất-tồn, xuất kho trực tiếp hàng loạt. Cùng app/domain
    /// service/repo gốc, copy nguyên validation + merge của bản Web
    /// (kể cả guard G28/G39); Error(...) của Web thành FailedException
    /// (envelope FAIL), Success(msg/data) thành resp.msg/resp.data.
    /// Khác biệt so với gốc (ghi rõ, không giấu):
    /// - Constants.CurrentYfbm (Redis theo user đăng nhập Web) thay bằng
    ///   yfbmCode do UI chọn kho gửi trong body; OperatorProvider.GetCurrent()
    ///   thay bằng req.OrganizeId/req.UserCode (BFF lấy từ session thật).
    /// - ExcelGet: gốc ghi file .xls ra đĩa server rồi trả File; bản API
    ///   trả rows (tối đa 65535 dòng như gốc) + cols/filters để Next.js tự
    ///   dựng file Excel phía client. Cookie ExportExcelCols không dùng
    ///   (cols lấy thẳng từ body).
    /// - DecimalParseHelper của Web là internal trong project Web nên
    ///   không gọi được từ API; TryParseDecimal dưới đây copy nguyên logic.
    /// View-only không bọc: InStorage, OutStorage, PriceAdjustmentRequest/
    /// Approval/History, HandOutMedicine, HandOutMedicineInfo,
    /// HandOutMedicineByRequest, ApplyDelivery, PreViewInfo,
    /// ConfirmationOfReturn, HandOutMedicineToks, StockCarryDown,
    /// PSIStatistics2018, ExcelExportChooseColumns, BriefInStorage,
    /// DirectDeliveryBatch (Next.js tự dựng trang).
    /// </summary>
    [ApiController]
    [Route("api/DrugStorage")]
    public class DrugStorageController : ApiControllerBase
    {
        private readonly ISysMedicinePriceAdjustmentRepo _sysMedicinePriceAdjustmentRepo;
        private readonly IDrugStorageApp _drugStorageApp;
        private readonly IHandOutMedicineDmnService _handOutMedicineDmnService;
        private readonly IDrugStorageDmnService _drugStorageDmnService;
        private readonly IMedicineInfoDmnService _medicineInfoDmnService;
        private readonly ISysPharmacyDepartmentMedicineRepo _sysPharmacyDepartmentMedicineRepo;
        private readonly ISysMedicineStockCarryDownRepo _sysMedicineStockCarryDownRepo;
        private readonly ISysMedicineStockCarryDownDmnService _sysMedicineStockCarryDownDmnService;
        private readonly ISysMedicineCrkfsDmnService _iSysMedicineCrkfsDmnService;
        private readonly IPharmacyDrugStorageDmnService _pharmacyDrugStorageDmnService;

        public DrugStorageController(TokenStore tokenStore,
            ISysMedicinePriceAdjustmentRepo sysMedicinePriceAdjustmentRepo,
            IDrugStorageApp drugStorageApp,
            IHandOutMedicineDmnService handOutMedicineDmnService,
            IDrugStorageDmnService drugStorageDmnService,
            IMedicineInfoDmnService medicineInfoDmnService,
            ISysPharmacyDepartmentMedicineRepo sysPharmacyDepartmentMedicineRepo,
            ISysMedicineStockCarryDownRepo sysMedicineStockCarryDownRepo,
            ISysMedicineStockCarryDownDmnService sysMedicineStockCarryDownDmnService,
            ISysMedicineCrkfsDmnService sysMedicineCrkfsDmnService,
            IPharmacyDrugStorageDmnService pharmacyDrugStorageDmnService)
            : base(tokenStore)
        {
            _sysMedicinePriceAdjustmentRepo = sysMedicinePriceAdjustmentRepo;
            _drugStorageApp = drugStorageApp;
            _handOutMedicineDmnService = handOutMedicineDmnService;
            _drugStorageDmnService = drugStorageDmnService;
            _medicineInfoDmnService = medicineInfoDmnService;
            _sysPharmacyDepartmentMedicineRepo = sysPharmacyDepartmentMedicineRepo;
            _sysMedicineStockCarryDownRepo = sysMedicineStockCarryDownRepo;
            _sysMedicineStockCarryDownDmnService = sysMedicineStockCarryDownDmnService;
            _iSysMedicineCrkfsDmnService = sysMedicineCrkfsDmnService;
            _pharmacyDrugStorageDmnService = pharmacyDrugStorageDmnService;
        }

        // yfbmCode: kho hiện tại do UI chọn (thay Constants.CurrentYfbm của Web).
        public class YfbmRequest : ParityRequest
        {
            public string yfbmCode { get; set; }
        }

        public class DepartmentMedicineRequest : ParityRequest
        {
            public string yfbmCode { get; set; }
            public string fph { get; set; }
            public string gyscode { get; set; }
        }

        public class SaveInStorageRequest : ParityRequest
        {
            public SysMedicineStorageIOReceiptEntity crkdj { get; set; }
            public SysMedicineStorageIOReceiptDetailEntity[] crkdjmx { get; set; }
            public string yfbmCode { get; set; }
        }

        public class SaveOutStorageRequest : ParityRequest
        {
            public SysMedicineStorageIOReceiptEntity crkdj { get; set; }
            public SysMedicineStorageIOReceiptDetailVO[] crkdjmx { get; set; }
            public string yfbmCode { get; set; }
        }

        public class AdjustPriceGridRequest : ParityRequest
        {
            public string inputCode { get; set; }
            public string shzt { get; set; }
            public string startTime { get; set; }
            public string endTime { get; set; }
        }

        public class SubmitRequuestRequest : ParityRequest
        {
            public string ypCode { get; set; }
            public string pfj { get; set; }
            public string lsj { get; set; }
            public string ypfj { get; set; }
            public string ylsj { get; set; }
            public string tzwj { get; set; }
            public string zxsj { get; set; }
            public string yfbmCode { get; set; }
        }

        public class MedicineAdjustPriceApprovalRequest : ParityRequest
        {
            public string ypCodeStr { get; set; }
            public int operationType { get; set; }
        }

        public class GetpcInfoRequest : ParityRequest
        {
            public string ypdm { get; set; }
        }

        public class InitDjhRequest : ParityRequest
        {
            public string djmc { get; set; }
            public string yfbmCode { get; set; }
        }

        public class HandOutRequest : ParityRequest
        {
            public List<XT_YP_LS_NBFYMXK> XT_YP_LS_NBFYMXK { get; set; }
            public string lybm { get; set; }
            public string fydh { get; set; }
            public string fyfs { get; set; }
            public int type { get; set; }
        }

        public class QueryHandOutRequest : ParityRequest
        {
            public QueryMedicineInfoReqVO req { get; set; }
        }

        public class RequestInfoRequest : ParityRequest
        {
            public string sldh { get; set; }
            public string slbm { get; set; }
            public string ffzt { get; set; }
            public string txtStartDate { get; set; }
            public string txtEndDate { get; set; }
        }

        public class ExecHandOutByReqRequest : ParityRequest
        {
            public Dictionary<string, List<XT_YP_LS_NBFYMXK>> xtYpLsNbfymxk { get; set; }
            public string fyfs { get; set; }
            public int type { get; set; }
            public string yfbmCode { get; set; }
        }

        public class IdRequest : ParityRequest
        {
            public string id { get; set; }
            public string sldId { get; set; }
        }

        public class SrmRequest : ParityRequest
        {
            public string ckbm { get; set; }
            public string rkbm { get; set; }
            public string yfbmCode { get; set; }
            public string yp { get; set; }
        }

        public class CarryDownGridRequest : ParityRequest
        {
            public string jzsj { get; set; }
            public string keyWork { get; set; }
        }

        public class PsiRequest : ParityRequest
        {
            public PsiStatisticsParam searchParam { get; set; }
            public string yfbmCode { get; set; }
        }

        public class ExcelGetRequest : ParityRequest
        {
            public string ksjzsj { get; set; }
            public string jsjzsj { get; set; }
            public string ypzt { get; set; }
            public string srm { get; set; }
            public string dl { get; set; }
            public string jx { get; set; }
            public string rate { get; set; }
            public string noPSI { get; set; }
            public bool? isContainFilter { get; set; }
            public int colStanWidth { get; set; }
            public string cols { get; set; }
            public string jxtext { get; set; }
            public string lbtext { get; set; }
            public string yfbmCode { get; set; }
            // Tên kho hiện tại (thay Constants.CurrentYfbm.yfbmmc của Web,
            // chỉ dùng cho dòng điều kiện lọc khi xuất Excel).
            public string yfbmmc { get; set; }
        }

        public class GetValidMedicineRequest : ParityRequest
        {
            public string srm { get; set; }
            public string ypYfbmCode { get; set; }
        }

        public class CrkfsRequest : ParityRequest
        {
            public string crkbz { get; set; }
        }

        public class DirectDeliveryGridRequest : ParityRequest
        {
            public string rkbm { get; set; }
            public string yfbmCode { get; set; }
        }

        public class DirectDeliverySubmitRequest : ParityRequest
        {
            public string rkbm { get; set; }
            public string ypCodes { get; set; }
            public string djh { get; set; }
            public string fyfs { get; set; }
            public string yfbmCode { get; set; }
        }

        #region Nhập kho

        /// <summary>Lấy số nhập kho mới (gốc trả Content text).</summary>
        [HttpPost("initialRKDH")]
        [DefaultAuthorize]
        public IActionResult initialRKDH([FromBody] YfbmRequest par)
        {
            var response = CommonExecute<YfbmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = EFDBBaseFuncHelper.Instance.GetNewMedicineReceiptNo("Nhap kho thuoc don", req.yfbmCode, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Mã nhập thông tin thuốc (nhập kho).</summary>
        [HttpPost("SelectDepartmentMedicineList")]
        [DefaultAuthorize]
        public IActionResult SelectDepartmentMedicineList([FromBody] DepartmentMedicineRequest par)
        {
            var response = CommonExecute<DepartmentMedicineRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _drugStorageApp.SelectDepartmentMedicineList(req.keyword, req.yfbmCode, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>G28 F1: guard header chung cho nhập/xuất kho (chạy trước mọi write).</summary>
        private static void ValidateStorageIOHeader(string pdh, string bm, string bmName, string crkfsdm)
        {
            if (string.IsNullOrWhiteSpace(pdh)) throw new FailedException("Số chứng từ không được để trống.");
            if (pdh.Trim().Length > 30) throw new FailedException("Số chứng từ không được dài quá 30 ký tự.");
            if (string.IsNullOrWhiteSpace(bm)) throw new FailedException(bmName + " không được để trống.");
            if (bm.Trim().Length > 100) throw new FailedException(bmName + " không được dài quá 100 ký tự.");
            if (string.IsNullOrWhiteSpace(crkfsdm)) throw new FailedException("Phương thức xuất nhập kho không được để trống.");
            if (crkfsdm.Trim().Length > 10) throw new FailedException("Mã phương thức xuất nhập kho không được dài quá 10 ký tự.");
        }

        /// <summary>G28 F1: guard 1 dòng chi tiết nhập/xuất kho. kcId chỉ bắt buộc với xuất kho.</summary>
        private static void ValidateStorageIODetail(string ypdM, string fph, string ph, string pc, decimal pfj, decimal lsj, decimal zje, int sl, int zhyz, string kcId, bool isOut)
        {
            if (string.IsNullOrWhiteSpace(ypdM)) throw new FailedException("Mã thuốc không được để trống.");
            if (ypdM.Trim().Length > 20) throw new FailedException("Mã thuốc không được dài quá 20 ký tự.");
            if (!string.IsNullOrEmpty(fph) && fph.Length > 50) throw new FailedException("Số hóa đơn không được dài quá 50 ký tự.");
            if (!string.IsNullOrEmpty(ph) && ph.Length > 30) throw new FailedException("Số lô không được dài quá 30 ký tự.");
            if (string.IsNullOrWhiteSpace(pc)) throw new FailedException("Mã lô không được để trống.");
            if (pc.Trim().Length > 30) throw new FailedException("Mã lô không được dài quá 30 ký tự.");
            if (sl <= 0) throw new FailedException("Số lượng phải lớn hơn 0.");
            if (pfj < 0 || lsj < 0 || zje < 0) throw new FailedException("Giá và thành tiền không được âm.");
            if (zhyz <= 0) throw new FailedException("Hệ số chuyển đổi phải lớn hơn 0.");
            if (isOut && string.IsNullOrWhiteSpace(kcId)) throw new FailedException("Mã tồn kho không được để trống.");
        }

        /// <summary>Nhập kho.</summary>
        [HttpPost("SaveInStorageInfo")]
        [DefaultAuthorize]
        public IActionResult SaveInStorageInfo([FromBody] SaveInStorageRequest par)
        {
            var response = CommonExecute<SaveInStorageRequest, DefaultResponse>((req, resp) =>
            {
                var crkdj = req.crkdj;
                var crkdjmx = req.crkdjmx;
                // G28 F1: guard đầu vào (trước mọi write).
                if (crkdj == null) throw new FailedException("Chứng từ nhập kho không được để trống.");
                ValidateStorageIOHeader(crkdj.Pdh, crkdj.Ckbm, "Bộ phận xuất kho", crkdj.Crkfsdm);
                if (crkdjmx == null || crkdjmx.Length == 0) throw new FailedException("Chi tiết chứng từ không được để trống.");
                foreach (var item in crkdjmx)
                {
                    ValidateStorageIODetail(item.Ypdm, item.Fph, item.Ph, item.pc, item.Pfj, item.Lsj, item.Zje, item.Sl, item.Rkzhyz, null, false);
                }
                if (_drugStorageDmnService.ExistsReceiptByPdh(crkdj.Pdh)) throw new FailedException("Số chứng từ đã tồn tại.");
                var ioReceiptEntity = new SysMedicineStorageIOReceiptEntity
                {
                    crkId = Guid.NewGuid().ToString(),
                    OrganizeId = req.OrganizeId,
                    Pdh = crkdj.Pdh,
                    Rkbm = req.yfbmCode,
                    Ckbm = crkdj.Ckbm,
                    Rkczy = req.UserCode,
                    Ckczy = null,
                    Crkfsdm = crkdj.Crkfsdm,
                    Czsj = DateTime.Now,
                    Sqsj = DateTime.Now,
                    Shczy = null,
                    shzt = "0",
                    zt = "1",
                    djlx = 1
                };
                ioReceiptEntity.Create();

                var crkdjmxList = crkdjmx.ToList();
                var ioReceiptDetailEntityList = new List<SysMedicineStorageIOReceiptDetailEntity>();
                foreach (var item in crkdjmxList)
                {
                    var ioReceiptDetailEntity = new SysMedicineStorageIOReceiptDetailEntity
                    {
                        crkmxId = Guid.NewGuid().ToString(),
                        crkId = ioReceiptEntity.crkId,
                        Ypdm = item.Ypdm,
                        Fph = item.Fph,
                        Kprq = item.Kprq,
                        Dprq = null,
                        Ph = item.Ph,
                        Yxq = item.Yxq,
                        Pfj = item.Pfj,
                        Lsj = item.Lsj,
                        Ykpfj = item.Pfj,
                        Yklsj = item.Lsj,
                        Zje = item.Zje,
                        Sl = item.Sl,
                        Rkzhyz = item.Rkzhyz,
                        Rkbmkc = item.Rkbmkc,
                        Ckzhyz = item.Rkzhyz,
                        Ckbmkc = 0,
                        Wg = item.Wg,
                        zbbz = 0,
                        jkzcz = null,
                        hgzm = null,
                        ysjg = item.ysjg,
                        Thyy = null,
                        Cljg = null,
                        scrq = item.scrq,
                        kl = item.kl,
                        jj = item.jj,
                        cd = 0,
                        pc = item.pc,
                        zt = "1",
                        px = null
                    };
                    ioReceiptDetailEntity.Create();

                    ioReceiptDetailEntityList.Add(ioReceiptDetailEntity);
                }
                _drugStorageApp.SaveInStorageInfo(ioReceiptEntity, ioReceiptDetailEntityList);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        #region Xuất kho

        /// <summary>Lấy số xuất kho mới (gốc trả Content text).</summary>
        [HttpPost("initialCKDH")]
        [DefaultAuthorize]
        public IActionResult initialCKDH([FromBody] YfbmRequest par)
        {
            var response = CommonExecute<YfbmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = EFDBBaseFuncHelper.Instance.GetNewMedicineReceiptNo("Xuat kho ra ngoai don", req.yfbmCode, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Truy vấn hóa đơn.</summary>
        [HttpPost("SelectMedicineListByFPH")]
        [DefaultAuthorize]
        public IActionResult SelectMedicineListByFPH([FromBody] DepartmentMedicineRequest par)
        {
            var response = CommonExecute<DepartmentMedicineRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _drugStorageApp.SelectMedicineListByFPH(req.fph);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Mã nhập thông tin thuốc (xuất kho).</summary>
        [HttpPost("SelectDepartmentMedicineList2")]
        [DefaultAuthorize]
        public IActionResult SelectDepartmentMedicineList2([FromBody] DepartmentMedicineRequest par)
        {
            var response = CommonExecute<DepartmentMedicineRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _drugStorageApp.SelectDepartmentMedicineList2(req.keyword, req.fph, req.gyscode);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Xuất kho.</summary>
        [HttpPost("SaveOutStorageInfo")]
        [DefaultAuthorize]
        public IActionResult SaveOutStorageInfo([FromBody] SaveOutStorageRequest par)
        {
            var response = CommonExecute<SaveOutStorageRequest, DefaultResponse>((req, resp) =>
            {
                var crkdj = req.crkdj;
                var crkdjmx = req.crkdjmx;
                // G28 F1: guard đầu vào (trước mọi write).
                if (crkdj == null) throw new FailedException("Chứng từ xuất kho không được để trống.");
                ValidateStorageIOHeader(crkdj.Pdh, crkdj.Rkbm, "Bộ phận nhập kho", crkdj.Crkfsdm);
                if (crkdjmx == null || crkdjmx.Length == 0) throw new FailedException("Chi tiết chứng từ không được để trống.");
                foreach (var item in crkdjmx)
                {
                    ValidateStorageIODetail(item.Ypdm, item.Fph, item.Ph, item.pc, item.Pfj, item.Lsj, item.Zje, item.Sl, item.Ckzhyz, item.kcId, true);
                }
                if (_drugStorageDmnService.ExistsReceiptByPdh(crkdj.Pdh)) throw new FailedException("Số chứng từ đã tồn tại.");
                var ioReceiptEntity = new SysMedicineStorageIOReceiptEntity
                {
                    crkId = Guid.NewGuid().ToString(),
                    OrganizeId = req.OrganizeId,
                    Pdh = crkdj.Pdh,
                    Rkbm = crkdj.Rkbm ?? "",
                    Ckbm = req.yfbmCode,
                    Rkczy = null,
                    Ckczy = req.UserCode,
                    Crkfsdm = crkdj.Crkfsdm ?? "",
                    Czsj = DateTime.Now,
                    Sqsj = DateTime.Now,
                    Shczy = null,
                    shzt = ((int)EnumDjShzt.WaitingApprove).ToString(),
                    zt = "1",
                    djlx = (int)EnumDanJuLX.waibucuku
                };
                ioReceiptEntity.Create();

                var crkdjmxList = crkdjmx.ToList();
                var ioReceiptDetailList = crkdjmxList.Select(item => new SysMedicineStorageIOReceiptDetailVO
                {
                    crkmxId = Guid.NewGuid().ToString(),
                    crkId = ioReceiptEntity.crkId,
                    Ypdm = item.Ypdm,
                    Fph = item.Fph,
                    Kprq = item.Kprq,
                    Dprq = null,
                    Ph = item.Ph,
                    Yxq = item.Yxq,
                    Pfj = item.Pfj,
                    Lsj = item.Lsj,
                    Ykpfj = item.Pfj,
                    Yklsj = item.Lsj,
                    Zje = item.Zje,
                    Sl = item.Sl,
                    Rkzhyz = item.Ckzhyz,
                    Rkbmkc = 0,
                    Ckzhyz = item.Ckzhyz,
                    Ckbmkc = item.Ckbmkc,
                    Wg = null,
                    zbbz = 1,
                    jkzcz = null,
                    hgzm = null,
                    ysjg = null,
                    Thyy = item.Thyy,
                    Cljg = item.Cljg,
                    scrq = item.scrq,
                    kl = item.kl,
                    jj = item.jj,
                    cd = 0,
                    pc = item.pc ?? "",
                    zt = "1",
                    px = null,
                    kcId = item.kcId
                }).ToList();
                _drugStorageApp.SaveOutStorageInfo(ioReceiptEntity, ioReceiptDetailList);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        #region Điều chỉnh giá

        // Copy nguyên DecimalParseHelper.TryParseDecimal của PDS Web
        // (internal trong project Web, API không gọi được): thử invariant
        // dấu chấm không phân cách nghìn trước, rồi vi-VN.
        private static bool TryParseDecimal(string s, out decimal value)
        {
            value = default;
            if (string.IsNullOrWhiteSpace(s))
            {
                return false;
            }
            var text = s.Trim();
            if (decimal.TryParse(text, NumberStyles.AllowLeadingSign | NumberStyles.AllowDecimalPoint,
                    CultureInfo.InvariantCulture, out value))
            {
                return true;
            }
            return decimal.TryParse(text, NumberStyles.Number, new CultureInfo("vi-VN"), out value);
        }

        /// <summary>Đơn xin điều chỉnh giá (truy vấn).</summary>
        [HttpPost("SelectAdjustPriceMedicineInfoList")]
        [DefaultAuthorize]
        public IActionResult SelectAdjustPriceMedicineInfoList([FromBody] AdjustPriceGridRequest par)
        {
            var response = CommonExecute<AdjustPriceGridRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _drugStorageApp.SelectAdjustPriceMedicineInfoList(p, req.inputCode);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>
        /// Gửi đơn xin điều chỉnh giá (giữ nguyên typo tên action gốc).
        /// zt:0:Chưa duyệt 1:Đã duyệt 2:Đã từ chối 3.Đã thu hồi;
        /// zxzt:0:Chưa thực hiện 1:Đã thực hiện.
        /// </summary>
        [HttpPost("SubmitRequuest")]
        [DefaultAuthorize]
        public IActionResult SubmitRequuest([FromBody] SubmitRequuestRequest par)
        {
            var response = CommonExecute<SubmitRequuestRequest, DefaultResponse>((req, resp) =>
            {
                // G28 F4: guard đầu vào (trước mọi write).
                if (string.IsNullOrWhiteSpace(req.ypCode)) throw new FailedException("Mã thuốc không được để trống.");
                if (req.ypCode.Trim().Length > 20) throw new FailedException("Mã thuốc không được dài quá 20 ký tự.");
                if (!string.IsNullOrWhiteSpace(req.tzwj) && req.tzwj.Length > 30) throw new FailedException("Tên văn bản điều chỉnh không được dài quá 30 ký tự.");
                if (!TryParseDecimal(req.pfj, out var pfjVal)) throw new FailedException("Giá mua không đúng định dạng.");
                if (!TryParseDecimal(req.lsj, out var lsjVal)) throw new FailedException("Giá bán lẻ không đúng định dạng.");
                if (!TryParseDecimal(req.ypfj, out var ypfjVal)) throw new FailedException("Giá mua gốc không đúng định dạng.");
                if (!TryParseDecimal(req.ylsj, out var ylsjVal)) throw new FailedException("Giá bán lẻ gốc không đúng định dạng.");
                var notApproveEntity = _sysMedicinePriceAdjustmentRepo.GetMedicinePriceAdjustmentNotApproveEntity(req.ypCode);
                if (notApproveEntity != null)
                {
                    throw new FailedException("Thuốc đã có đơn xin điều chỉnh giá chưa duyệt, không thể gửi lại.");
                }
                if (!DateTime.TryParse(req.zxsj, out var zxsjVal))
                {
                    throw new FailedException("Thời gian thực hiện không đúng định dạng.");
                }
                var entity = new SysMedicinePriceAdjustmentEntity
                {
                    yptjId = Guid.NewGuid().ToString(),
                    OrganizeId = req.OrganizeId,
                    yfbmCode = req.yfbmCode,
                    ypCode = req.ypCode,
                    pfj = pfjVal,
                    lsj = lsjVal,
                    ypfj = ypfjVal,
                    ylsj = ylsjVal,
                    shzt = "0",
                    xglx = "tj",
                    tzsj = DateTime.Now,
                    tzwj = req.tzwj,
                    zxsj = zxsjVal,
                    tzczy = req.UserCode,
                    shczy = null,
                    zxczy = null,
                    zxbz = "0",
                    px = null
                };
                entity.Create();
                _sysMedicinePriceAdjustmentRepo.AddPriceAdjustmentRecord(entity);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Truy vấn duyệt điều chỉnh giá thuốc.</summary>
        [HttpPost("SelectMedicineAdjustPriceApprovalInfoList")]
        [DefaultAuthorize]
        public IActionResult SelectMedicineAdjustPriceApprovalInfoList([FromBody] AdjustPriceGridRequest par)
        {
            var response = CommonExecute<AdjustPriceGridRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _drugStorageApp.SelectMedicineAdjustPriceApprovalInfoList(p, req.inputCode, req.shzt);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>
        /// Duyệt thuốc. shzt:0:Chưa duyệt 1:Đã duyệt 2:Đã từ chối
        /// 3.Đã thu hồi; zxbz:0:Chưa thực hiện 1:Đã thực hiện.
        /// Gốc trả Success(result) — result vào resp.data.
        /// </summary>
        [HttpPost("MedicineAdjustPriceApproval")]
        [DefaultAuthorize]
        public IActionResult MedicineAdjustPriceApproval([FromBody] MedicineAdjustPriceApprovalRequest par)
        {
            var response = CommonExecute<MedicineAdjustPriceApprovalRequest, DefaultResponse>((req, resp) =>
            {
                if (string.IsNullOrWhiteSpace(req.ypCodeStr))
                {
                    throw new FailedException("Mã thuốc không được để trống");
                }
                var ypCodeList = new ArrayList(req.ypCodeStr.TrimEnd(',').Split(','));

                if (req.operationType == (int)EnumPriceAdjustOperationType.Execute) //Thực hiện
                {
                    resp.data = _drugStorageApp.ExecteAdjustPrice(ypCodeList);
                }
                else
                {
                    resp.data = _sysMedicinePriceAdjustmentRepo.MedicinePriceAdjustment(ypCodeList, req.operationType); //Duyệt Từ chối Thu hồi
                }
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Truy vấn lịch sử điều chỉnh giá thuốc.</summary>
        [HttpPost("SelectMedicineAdjustPriceHistoryInfoList")]
        [DefaultAuthorize]
        public IActionResult SelectMedicineAdjustPriceHistoryInfoList([FromBody] AdjustPriceGridRequest par)
        {
            var response = CommonExecute<AdjustPriceGridRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _drugStorageApp.SelectMedicineAdjustPriceHistoryInfoList(p, req.inputCode, req.startTime, req.endTime);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        #region Trả hàng phát thuốc ngoại trú

        /// <summary>Lấy bản ghi tồn kho thuốc của khoa.</summary>
        [HttpPost("GetpcInfoList")]
        [DefaultAuthorize]
        public IActionResult GetpcInfoList([FromBody] GetpcInfoRequest par)
        {
            var response = CommonExecute<GetpcInfoRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _handOutMedicineDmnService.GetpcList(req.ypdm);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        #region Phát thuốc nội bộ, xuất kho trực tiếp

        /// <summary>Khởi tạo số chứng từ (gốc HttpGet + Success(null, số)).</summary>
        [HttpPost("InitDjh")]
        [DefaultAuthorize]
        public IActionResult InitDjh([FromBody] InitDjhRequest par)
        {
            var response = CommonExecute<InitDjhRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = EFDBBaseFuncHelper.Instance.GetNewMedicineReceiptNo(req.djmc, req.yfbmCode, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Phát thuốc.</summary>
        [HttpPost("ExecHandOutMedicine")]
        [DefaultAuthorize]
        public IActionResult ExecHandOutMedicine([FromBody] HandOutRequest par)
        {
            var response = CommonExecute<HandOutRequest, DefaultResponse>((req, resp) =>
            {
                //G39-F5: guard controller (mẫu MedicineController.ExecHandOutMedicine G30); service còn guard lại + joinability.
                if (req.XT_YP_LS_NBFYMXK == null || req.XT_YP_LS_NBFYMXK.Count == 0) throw new FailedException("Thông tin thuốc phát không được để trống.");
                if (string.IsNullOrWhiteSpace(req.lybm)) throw new FailedException("Vui lòng chọn bộ phận lĩnh thuốc.");
                if (string.IsNullOrWhiteSpace(req.fydh)) throw new FailedException("Thiếu số đơn phát thuốc.");
                if (string.IsNullOrWhiteSpace(req.fyfs)) throw new FailedException("Vui lòng chọn phương thức xuất/nhập kho.");
                var data = _handOutMedicineDmnService.HandOutMedicine(req.XT_YP_LS_NBFYMXK, req.lybm, req.fydh, req.fyfs, req.type);
                if (!string.IsNullOrWhiteSpace(data)) throw new FailedException(data);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Nhà thuốc phát thuốc cho khoa.</summary>
        [HttpPost("DispensingMedicineToKs")]
        [DefaultAuthorize]
        public IActionResult DispensingMedicineToKs([FromBody] HandOutRequest par)
        {
            var response = CommonExecute<HandOutRequest, DefaultResponse>((req, resp) =>
            {
                var data = _handOutMedicineDmnService.DispensingMedicineToKs(req.XT_YP_LS_NBFYMXK, req.lybm, req.fydh, req.fyfs, req.type);
                if (!string.IsNullOrWhiteSpace(data)) throw new FailedException(data);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        #region Truy vấn phát thuốc nội bộ

        /// <summary>Truy vấn phát thuốc nội bộ (giữ nguyên typo tên action gốc).</summary>
        [HttpPost("QueryHandOutMeidicineList")]
        [DefaultAuthorize]
        public IActionResult QueryHandOutMeidicineList([FromBody] QueryHandOutRequest par)
        {
            var response = CommonExecute<QueryHandOutRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _medicineInfoDmnService.GetHandOutMedicineInfoList(p, req.req);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        #region Xuất kho theo đơn lĩnh

        /// <summary>Lấy thông tin bảng chính đơn lĩnh.</summary>
        [HttpPost("RequestInfo")]
        [DefaultAuthorize]
        public IActionResult RequestInfo([FromBody] RequestInfoRequest par)
        {
            var response = CommonExecute<RequestInfoRequest, DefaultResponse>((req, resp) =>
            {
                var ffzt = req.ffzt == "" ? "-1" : req.ffzt;
                var p = ParityPaging.ToPagination(req);
                var rows = _drugStorageDmnService.GetMedicineRequestInfo(p, req.sldh, req.slbm, ffzt, req.txtStartDate, req.txtEndDate);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Xuất kho theo đơn lĩnh.</summary>
        [HttpPost("ExecHandOutMedicineByReq")]
        [DefaultAuthorize]
        public IActionResult ExecHandOutMedicineByReq([FromBody] ExecHandOutByReqRequest par)
        {
            var response = CommonExecute<ExecHandOutByReqRequest, DefaultResponse>((req, resp) =>
            {
                //G39-F7: chặn dict rỗng TRƯỚC khi mint fydh (đỡ đốt 1 số serial cho input rỗng — C-G39-5 một phần).
                //G39-F7b: dict có key nhưng mọi list đều rỗng cũng phải chặn ở đây, trước khi mint.
                if (req.xtYpLsNbfymxk == null || req.xtYpLsNbfymxk.Count == 0 || req.xtYpLsNbfymxk.Values.All(v => v == null || v.Count == 0))
                    throw new FailedException("Thông tin đơn lĩnh không được để trống.");
                var fydh = EFDBBaseFuncHelper.Instance.GetNewMedicineReceiptNo("Linh Phat thuoc don", req.yfbmCode, req.OrganizeId);
                var res = _handOutMedicineDmnService.HandOutMedicineByRequest(req.xtYpLsNbfymxk, fydh, req.fyfs, req.type);
                if (!string.IsNullOrWhiteSpace(res)) throw new FailedException(res);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Lấy thông tin thuốc đơn lĩnh.</summary>
        [HttpPost("RequestMedicineInfo")]
        [DefaultAuthorize]
        public IActionResult RequestMedicineInfo([FromBody] IdRequest par)
        {
            var response = CommonExecute<IdRequest, DefaultResponse>((req, resp) =>
            {
                var sldId = req.sldId == "undefined" ? "" : req.sldId;
                resp.data = _drugStorageDmnService.GetMedicineDetail(sldId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>(Xuất kho theo đơn lĩnh) Kết thúc. Gốc trả Success(msg).</summary>
        [HttpPost("Abandonzt")]
        [DefaultAuthorize]
        public IActionResult Abandonzt([FromBody] IdRequest par)
        {
            var response = CommonExecute<IdRequest, DefaultResponse>((req, resp) =>
            {
                _drugStorageDmnService.UpgradeStatus(req.id);
                resp.msg = "Kết thúc thành công!";
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        #region Gọi chung

        /// <summary>
        /// Tự động gợi ý mã nhập (nhắc nhở bộ phận cấp 1, không có hệ số
        /// chuyển đổi, ví dụ khoa dược). Projection copy nguyên gốc.
        /// </summary>
        [HttpPost("HandOutMedicinesrmList")]
        [DefaultAuthorize]
        public IActionResult HandOutMedicinesrmList([FromBody] SrmRequest par)
        {
            var response = CommonExecute<SrmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _handOutMedicineDmnService.GetDrugGroupByPc(req.keyword, req.ckbm, req.OrganizeId).Select(p => new
                {
                    ypdm = p.ypcode,
                    yplb = p.dlmc,
                    ypmc = p.ypmc,
                    srm = p.py,
                    gg = p.ypgg,
                    sccj = p.ycmc,
                    bmdw = p.bmdw,
                    ph = p.ph,
                    kykc = p.klsl,
                    lsj = p.lsj,
                    pfj = p.pfj,
                    yxq = (p.yxq ?? DateTime.MinValue).ToString("yyy-MM-dd"),
                    zhyz = p.zhyz,
                    pc = p.pc,
                    zxsl = p.kcsl,
                    zxdw = p.zxdw,
                    bzs = p.bzs,
                    bmdwsl = p.bmdwsl,
                    ycmc = p.ycmc,
                    bzdwsl = p.bzdwsl,
                    bzdw = p.bzdw
                }).ToList();
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>
        /// Tự động gợi ý mã nhập (nhắc nhở bộ phận cấp 2, tính hệ số
        /// chuyển đổi, ví dụ nhà thuốc ngoại trú). Projection copy nguyên gốc.
        /// </summary>
        [HttpPost("MedicinesrmSlevelList")]
        [DefaultAuthorize]
        public IActionResult MedicinesrmSlevelList([FromBody] SrmRequest par)
        {
            var response = CommonExecute<SrmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _handOutMedicineDmnService.GetTyypBySrm(req.yfbmCode, req.rkbm, req.keyword).Select(p => new
                {
                    ypdm = p.ypcode,
                    yplb = p.dlmc,
                    ypmc = p.ypmc,
                    srm = p.py,
                    gg = p.ypgg,
                    sccj = p.ycmc,
                    pc = p.pc,
                    ph = p.ph,
                    kykc = p.bmdwsl,
                    lsj = p.yklsj,
                    pfj = p.ykpfj,
                    yxq = p.yxq,
                    zhyz = p.bzs,
                    bzdwsl = p.bzdwsl,
                    ykdw = p.bzdw,
                    deptdw = p.deptdw,
                    zxsl = p.kykcsl,
                    zxdw = p.zxdw,
                    bzdwslstr = p.bzdwslstr
                }).ToList();
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Lấy bộ phận nhà thuốc code.</summary>
        [HttpPost("GetTheLowerYfbmCodeList")]
        [DefaultAuthorize]
        public IActionResult GetTheLowerYfbmCodeList([FromBody] SrmRequest par)
        {
            var response = CommonExecute<SrmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _pharmacyDrugStorageDmnService.GetTheLowerYfbmCodeList(req.keyword, req.yfbmCode, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Lấy khoa phát thuốc nhà thuốc theo bảng cấu hình.</summary>
        [HttpPost("GetTheLowerKsCodeList")]
        [DefaultAuthorize]
        public IActionResult GetTheLowerKsCodeList([FromBody] SrmRequest par)
        {
            var response = CommonExecute<SrmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _pharmacyDrugStorageDmnService.GetTheLowerKsCodeList(req.yfbmCode, req.OrganizeId, req.keyword);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Bộ phận nhập kho có quyền dùng thuốc này không (gốc HttpGet).</summary>
        [HttpPost("CheckRkbmOwnMedicine")]
        [DefaultAuthorize]
        public IActionResult CheckRkbmOwnMedicine([FromBody] SrmRequest par)
        {
            var response = CommonExecute<SrmRequest, DefaultResponse>((req, resp) =>
            {
                var isExist = _sysPharmacyDepartmentMedicineRepo.CheckRkbmOwnMedicine(req.yp, req.rkbm, req.OrganizeId);
                if (!isExist) throw new FailedException("Xin lỗi! Bộ phận nhập kho không có quyền dùng thuốc này");
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        #region Kết chuyển tồn kho 2018-08

        /// <summary>Lấy thời gian kết chuyển lịch sử (gốc HttpGet).</summary>
        [HttpPost("GetlsjzDateTime")]
        [DefaultAuthorize]
        public IActionResult GetlsjzDateTime([FromBody] YfbmRequest par)
        {
            var response = CommonExecute<YfbmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _sysMedicineStockCarryDownRepo.GetlsjzDateTime(req.yfbmCode, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Thời gian kết thúc kết chuyển (gốc HttpGet).</summary>
        [HttpPost("GetJzJssjDateTime")]
        [DefaultAuthorize]
        public IActionResult GetJzJssjDateTime([FromBody] YfbmRequest par)
        {
            var response = CommonExecute<YfbmRequest, DefaultResponse>((req, resp) =>
            {
                var list = _sysMedicineStockCarryDownRepo.GetlsjzDateTime(req.yfbmCode, req.OrganizeId);
                list.Insert(0, new KeyValueVEntity { key = "", value = "Hiện tại" });
                resp.data = list;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Truy vấn thời gian kết chuyển lần trước (gốc HttpGet + Success(null, text)).</summary>
        [HttpPost("QueryLastCarryTime")]
        [DefaultAuthorize]
        public IActionResult QueryLastCarryTime([FromBody] YfbmRequest par)
        {
            var response = CommonExecute<YfbmRequest, DefaultResponse>((req, resp) =>
            {
                var lastCarryTime = _sysMedicineStockCarryDownRepo.GetLastJzData(req.yfbmCode, req.OrganizeId);
                resp.data = lastCarryTime == null ? "" : lastCarryTime.Jzsj.ToString(Constants.DateTimeFormat);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Kết chuyển tồn kho.</summary>
        [HttpPost("CarryOverMedicine")]
        [DefaultAuthorize]
        public IActionResult CarryOverMedicine([FromBody] YfbmRequest par)
        {
            var response = CommonExecute<YfbmRequest, DefaultResponse>((req, resp) =>
            {
                _drugStorageApp.CarryOverMedicine(req.yfbmCode, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Truy vấn thông tin thuốc đã kết chuyển.</summary>
        [HttpPost("SelectCarryDownMedicineList")]
        [DefaultAuthorize]
        public IActionResult SelectCarryDownMedicineList([FromBody] CarryDownGridRequest par)
        {
            var response = CommonExecute<CarryDownGridRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _sysMedicineStockCarryDownDmnService.SelectCarryDownMedicineList(p, req.jzsj, req.keyWork);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        #region Thống kê nhập-xuất-tồn 2018-08

        /// <summary>Thống kê nhập xuất tồn.</summary>
        [HttpPost("PSIStatisticsInfoList")]
        [DefaultAuthorize]
        public IActionResult PSIStatisticsInfoList([FromBody] PsiRequest par)
        {
            var response = CommonExecute<PsiRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _drugStorageDmnService.GetPsiStatisticsVo(p, req.searchParam, req.yfbmCode, req.OrganizeId);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>
        /// Xuất Excel thống kê nhập-xuất-tồn. Gốc ghi file .xls ra đĩa
        /// server (D:\Excel Xuất\...) rồi trả File; bản API trả rows
        /// (tối đa 65535 dòng, sidx "Ypdm desc" như gốc) + cols nguyên
        /// văn + filters để Next.js tự dựng file phía client — không ghi
        /// file trên server. Cookie ExportExcelCols của gốc không dùng:
        /// cols lấy thẳng từ body, trống thì lỗi như gốc.
        /// </summary>
        [HttpPost("ExcelGet")]
        [DefaultAuthorize]
        public IActionResult ExcelGet([FromBody] ExcelGetRequest par)
        {
            var response = CommonExecute<ExcelGetRequest, DefaultResponse>((req, resp) =>
            {
                if (string.IsNullOrEmpty(req.OrganizeId))
                {
                    throw new FailedException("SYS_GET_ORGANIZATIONAL_FAILURE");
                }
                var sticsParam = new PsiStatisticsParam
                {
                    ksjzsj = req.ksjzsj,
                    jsjzsj = req.jsjzsj,
                    ypzt = req.ypzt,
                    srm = req.srm,
                    dl = req.dl,
                    jx = req.jx,
                    rate = req.rate,
                    noPSI = req.noPSI
                };
                if (string.IsNullOrWhiteSpace(req.cols))
                {
                    throw new FailedException("Chưa chỉ định cột xuất");
                }
                var pagination = new NewtouchHIS.Lib.Base.Model.Pagination
                {
                    sidx = "Ypdm desc",
                    rows = 65536 - 1,    //Excel Số dòng tối đa
                    page = 1             //Trang đầu tiên truy vấn tất cả
                };
                var list = _drugStorageDmnService.GetPsiStatisticsVo(pagination, sticsParam, req.yfbmCode, req.OrganizeId);

                Dictionary<string, string> filterDict = null;
                if (req.isContainFilter == true)
                {
                    //Điều kiện lọc (copy nguyên gốc; yfbmmc từ body thay CurrentYfbm)
                    filterDict = new Dictionary<string, string>();
                    filterDict.Add("Bộ phận xuất", req.yfbmmc);
                    if (!string.IsNullOrWhiteSpace(sticsParam.ksjzsj))
                    {
                        filterDict.Add("Ngày bắt đầu", sticsParam.ksjzsj);
                    }
                    if (!string.IsNullOrWhiteSpace(sticsParam.jsjzsj))
                    {
                        filterDict.Add("Ngày kết thúc", sticsParam.jsjzsj);
                    }
                    if (!string.IsNullOrWhiteSpace(sticsParam.ypzt))
                    {
                        filterDict.Add("Trạng thái thuốc", sticsParam.ypzt == "1" ? "Bật" : "Ngừng dùng");
                    }
                    if (!string.IsNullOrWhiteSpace(sticsParam.rate))
                    {
                        filterDict.Add("Tỷ lệ chênh lệch bằng 0", sticsParam.rate == "0" ? "Tỷ lệ chênh lệch bằng 0" : "");
                    }
                    if (!string.IsNullOrWhiteSpace(sticsParam.srm))
                    {
                        filterDict.Add("Mã thuốc", sticsParam.srm);
                    }
                    if (!string.IsNullOrWhiteSpace(req.jxtext))
                    {
                        filterDict.Add("Dạng bào chế", req.jxtext);
                    }
                    if (!string.IsNullOrWhiteSpace(req.lbtext))
                    {
                        filterDict.Add("Loại thuốc", req.lbtext);
                    }
                    if (!string.IsNullOrWhiteSpace(sticsParam.noPSI))
                    {
                        filterDict.Add("Hiển thị thuốc chưa phát sinh nhập-xuất-tồn", sticsParam.noPSI == "0" ? "Hiển thị" : "Không hiển thị");
                    }
                }

                resp.data = new
                {
                    title = "Thống kê nhập-xuất-tồn",
                    rows = list,
                    total = pagination.total,
                    records = pagination.records,
                    cols = req.cols,
                    colStanWidth = req.colStanWidth,
                    filters = filterDict
                };
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        #region Lấy thông tin thuốc và tồn kho của bộ phận này

        /// <summary>Lấy thuốc còn hạn dùng, không phân lô (gốc HttpGet).</summary>
        [HttpPost("GetValidMedicinesrmList")]
        [DefaultAuthorize]
        public IActionResult GetValidMedicinesrmList([FromBody] GetValidMedicineRequest par)
        {
            var response = CommonExecute<GetValidMedicineRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _drugStorageDmnService.GetValidMedicinesrmList(req.srm, req.ypYfbmCode, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        #region Xuất kho hàng loạt

        /// <summary>Lấy phương thức xuất nhập kho. crkbz 0:Nhập kho 1:Xuất kho.</summary>
        [HttpPost("GetCrkfs")]
        [DefaultAuthorize]
        public IActionResult GetCrkfs([FromBody] CrkfsRequest par)
        {
            var response = CommonExecute<CrkfsRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _iSysMedicineCrkfsDmnService.GetList(req.crkbz);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Lấy thông tin thuốc xuất kho trực tiếp.</summary>
        [HttpPost("GetDirectDeliveryDrugsList")]
        [DefaultAuthorize]
        public IActionResult GetDirectDeliveryDrugsList([FromBody] DirectDeliveryGridRequest par)
        {
            var response = CommonExecute<DirectDeliveryGridRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _handOutMedicineDmnService.GetDirectDeliveryDrugsList(p, req.yfbmCode, req.rkbm, req.OrganizeId);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>
        /// Gửi xuất kho hàng loạt. Gốc bọc try/catch trả Error(e.Message);
        /// ở đây FailedException qua envelope FAIL, exception khác qua
        /// catch chung của CommonExecute. Gốc trả Success(result GUID).
        /// </summary>
        [HttpPost("DirectDeliveryBatchSubmit")]
        [DefaultAuthorize]
        public IActionResult DirectDeliveryBatchSubmit([FromBody] DirectDeliverySubmitRequest par)
        {
            var response = CommonExecute<DirectDeliverySubmitRequest, DefaultResponse>((req, resp) =>
            {
                // G28 F6: guard đầu vào (trước khi gọi proc).
                if (string.IsNullOrWhiteSpace(req.ypCodes)) throw new FailedException("Thuốc không được để trống");
                if (string.IsNullOrWhiteSpace(req.rkbm)) throw new FailedException("Bộ phận nhập kho không được để trống.");
                if (req.rkbm.Trim().Length > 100) throw new FailedException("Mã bộ phận nhập kho không được dài quá 100 ký tự.");
                if (string.IsNullOrWhiteSpace(req.djh)) throw new FailedException("Số chứng từ không được để trống.");
                if (req.djh.Trim().Length > 30) throw new FailedException("Số chứng từ không được dài quá 30 ký tự.");
                if (string.IsNullOrWhiteSpace(req.fyfs)) throw new FailedException("Phương thức phát thuốc không được để trống.");
                if (req.fyfs.Trim().Length > 10) throw new FailedException("Mã phương thức phát thuốc không được dài quá 10 ký tự.");
                var tli = req.ypCodes.Trim().Split(',');
                var li = tli.Select(i => i.FilterSql()).Where(i => !string.IsNullOrWhiteSpace(i)).ToList();
                if (li.Count == 0) throw new FailedException("Thuốc không được để trống");
                var param = new DirectDeliveryBatchDTO
                {
                    Organizeid = req.OrganizeId,
                    djh = req.djh,
                    crkId = Guid.NewGuid().ToString(),
                    djlx = (int)EnumDanJuLX.piliangchuku,
                    rkbm = req.rkbm,
                    yfbmCode = req.yfbmCode,
                    userCode = req.UserCode,
                    crkfs = req.fyfs,
                    shzt = ((int)EnumDjShzt.Approved).ToString(),
                    ypCodes = string.Join(",", li)
                };
                var result = _handOutMedicineDmnService.DirectDeliveryBatchSubmit(param);
                // G28 F6: proc trả về GUID crkId khi thành công, text lỗi khi thất bại.
                if (string.IsNullOrWhiteSpace(result)) throw new FailedException("Xuất kho trực tiếp hàng loạt thất bại.");
                if (!Guid.TryParse(result.Trim(), out _)) throw new FailedException(result);
                resp.data = result;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion
    }
}
