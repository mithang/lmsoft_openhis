using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Application.Interface;
using Newtouch.HIS.Domain.DTO;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.HIS.Domain.ValueObjects.PharmacyDrugStorage;
using Newtouch.Infrastructure;
using Newtouch.PDS.API.Envelope;
using Newtouch.PDS.API.Services;

namespace Newtouch.PDS.API.Controllers
{
    /// <summary>
    /// dot-151: bọc TOÀN BỘ action nghiệp vụ của PharmacyDrugStorageController
    /// (PDS Web) — tra cứu/duyệt chứng từ xuất-nhập, tồn kho, kiểm kê, kết
    /// chuyển, thống kê nhập-xuất-tồn. Cùng app/domain service/repo gốc;
    /// tên action giữ nguyên gốc (kể cả typo SelectReceipDetailInfo).
    /// Action view-only của gốc (ReceiptQueryV2, ReceiptApproval,
    /// StockInventoryV2/V3, InventoryQuery/V2, InventoryAction/V2) không bọc.
    ///
    /// KHÁC BIỆT SO VỚI GỐC (ghi rõ, không giấu):
    /// - OperatorProvider.GetCurrent().OrganizeId → req.OrganizeId (body,
    ///   ApiControllerBase điền từ identity khi trống).
    /// - Constants.CurrentYfbm (Redis theo user đăng nhập .NET) →
    ///   yfbmCode do UI chọn kho gửi lên trong body; yfbmjb (dot-1537)
    ///   backend tự suy từ V_S_xt_yfbm.yjbmjb theo yfbmCode+OrganizeId
    ///   như gốc (GetYfbmListByUserId: CONVERT(VARCHAR(4), yjbmjb) as
    ///   yfbmjb; 1 kho thuốc, 2 nhà thuốc) — yfbmjb client gửi chỉ là
    ///   fallback khi không tra được kho, không lái được nhóm djlx.
    /// - PharmacyDepartmentList: gốc dùng curUser.UserId (Sys_User.Id,
    ///   KHÔNG phải UserCode — SQL so A.Id=@userId) → field userId trong
    ///   body, trống thì lấy Identity.UserId của token.
    /// - SelectReceiptMainInfoV2: gốc bỏ qua tham số fph, đọc
    ///   Request.Query["fph"] và Request.Query["gys[]"] → body fph/gys.
    /// - SaveInventoryInfo/SaveInventoryZsmInfo: gốc nhận resultObjArr là
    ///   chuỗi JSON rồi ToObject&lt;List&lt;SaveInventoryInfoVO&gt;&gt;() →
    ///   body nhận thẳng mảng JSON typed cùng tên field.
    /// - Error("...") của gốc → throw FailedException cùng message
    ///   (envelope FAIL); Success(msg) → resp.msg.
    /// - GetMedicineCategoryList: gốc trả TreeSelectJson của
    ///   {id, text, parentId} → resp.data là mảng cùng 3 field đó.
    /// LƯU Ý: tầng app/domain service gốc bên trong vẫn tự đọc
    /// OperatorProvider.GetCurrent()/Constants.CurrentYfbm (Redis) ở nhiều
    /// method (kiểm kê, tồn kho, duyệt chứng từ...) — controller này chỉ
    /// thay phần controller gốc đọc; muốn chạy đúng qua BFF Next.js cần
    /// phiên/Redis CurrentYfbm tương ứng hoặc sửa tầng service (việc riêng,
    /// ngoài phạm vi file này).
    /// </summary>
    [ApiController]
    [Route("api/PharmacyDrugStorage")]
    public class PharmacyDrugStorageController : ApiControllerBase
    {
        private readonly IPharmacyDrugStorageApp _pharmacyDrugStorageApp;
        private readonly IPharmacyDrugStorageDmnService _pharmacyDrugStorageDmnService;
        private readonly ISysMedicineReceiptDmnService _sysMedicineReceiptDmnService;
        private readonly ISysUserExDmnService _sysUserDmnService;
        private readonly ISysMedicineStockCarryOverRepo _sysMedicineStockCarryOverRepo;
        private readonly ISysMedicineStorageIOReceiptDetailRepo _sysMedicineStorageIOReceiptDetailRepo;
        private readonly IDrugStorageApp _drugStorageApp;
        private readonly ISysPharmacyDepartmentRepo _sysPharmacyDepartmentRepo;

        public PharmacyDrugStorageController(TokenStore tokenStore,
            IPharmacyDrugStorageApp pharmacyDrugStorageApp,
            IPharmacyDrugStorageDmnService pharmacyDrugStorageDmnService,
            ISysMedicineReceiptDmnService sysMedicineReceiptDmnService,
            ISysUserExDmnService sysUserDmnService,
            ISysMedicineStockCarryOverRepo sysMedicineStockCarryOverRepo,
            ISysMedicineStorageIOReceiptDetailRepo sysMedicineStorageIOReceiptDetailRepo,
            IDrugStorageApp drugStorageApp,
            ISysPharmacyDepartmentRepo sysPharmacyDepartmentRepo)
            : base(tokenStore)
        {
            _pharmacyDrugStorageApp = pharmacyDrugStorageApp;
            _pharmacyDrugStorageDmnService = pharmacyDrugStorageDmnService;
            _sysMedicineReceiptDmnService = sysMedicineReceiptDmnService;
            _sysUserDmnService = sysUserDmnService;
            _sysMedicineStockCarryOverRepo = sysMedicineStockCarryOverRepo;
            _sysMedicineStorageIOReceiptDetailRepo = sysMedicineStorageIOReceiptDetailRepo;
            _drugStorageApp = drugStorageApp;
            _sysPharmacyDepartmentRepo = sysPharmacyDepartmentRepo;
        }

        /// <summary>
        /// dot-1537: Constants.CurrentYfbm.yfbmjb của gốc là yjbmjb của kho
        /// hiện tại (1 kho thuốc, 2 nhà thuốc — LoginUserCurrentYfbmModel).
        /// UI Next.js chỉ chọn yfbmCode (PharmacyDepartmentList không trả
        /// yjbmjb) nên trước đây yfbmjb trống: approval luôn nhóm kho thuốc
        /// djlx 1,2,5, chứng từ nhà thuốc 3,4,6 không hiện. Backend tự tra
        /// yjbmjb theo yfbmCode+OrganizeId (repo gốc GetYjbmjbByCode trên
        /// V_S_xt_yfbm, cùng nguồn GetYfbmListByUserId dựng CurrentYfbm);
        /// yfbmjb client gửi chỉ fallback khi không tra được (thiếu mã kho
        /// hoặc kho không thuộc tổ chức — danh sách khi đó cũng rỗng vì
        /// SQL lọc Rkbm/Ckbm = yfbmCode trong OrganizeId).
        /// </summary>
        private string ResolveYfbmjb(ReceiptGridRequest req)
        {
            return _sysPharmacyDepartmentRepo.GetYjbmjbByCode(req.yfbmCode, req.OrganizeId)
                ?? req.yfbmjb;
        }

        public class ReceiptGridRequest : ParityRequest
        {
            public DateTime? qsrj { get; set; }
            public DateTime? jsrj { get; set; }
            public string pdh { get; set; }
            public string fph { get; set; }
            public int? djlx { get; set; }
            public string shzt { get; set; }
            // Gốc: string from = "query". Body trống → coi như "query" (xem action).
            public string @from { get; set; }
            // Gốc V2: Request.Query["gys[]"].
            public string gys { get; set; }
            // Thay Constants.CurrentYfbm.yfbmCode của gốc; yfbmjb backend
            // tự suy theo yfbmCode (dot-1537), field này chỉ fallback.
            public string yfbmCode { get; set; }
            public string yfbmjb { get; set; }
        }

        public class ReceiptRequest : ParityRequest
        {
            public string crkId { get; set; }
            public int djlx { get; set; }
            public string byId { get; set; }
            public string shzt { get; set; }
        }

        public class StockRequest : ParityRequest
        {
            public string inputCode { get; set; }
            public string tybz { get; set; }
            public string zt { get; set; }
            public bool noShow0Kc { get; set; }
            public string ypCode { get; set; }
            public string yfbmCode { get; set; }
            public string zq { get; set; }
            public int sl { get; set; }
        }

        public class InventoryRequest : ParityRequest
        {
            public string pdId { get; set; }
            public string pdsj { get; set; }
            public string srm { get; set; }
            public string ypzt { get; set; }
            public string yplb { get; set; }
            // Gốc: int kcxs = -1. Body trống (null) → -1 như gốc.
            public int? kcxs { get; set; }
            public string autoCarryDown { get; set; }
            // Thay Constants.CurrentYfbm.yfbmCode (EndInventory tự kết chuyển).
            public string yfbmCode { get; set; }
            // Gốc: chuỗi JSON; ở đây là mảng typed (xem ghi chú đầu class).
            public List<SaveInventoryInfoVO> resultObjArr { get; set; }
        }

        public class CarryOverRequest : ParityRequest
        {
            public string zq { get; set; }
            public DateTime kssj { get; set; }
            public DateTime jssj { get; set; }
        }

        public class PsiRequest : ParityRequest
        {
            public string kszq { get; set; }
            public string jszq { get; set; }
            public DateTime ksjzsj { get; set; }
            public DateTime jsjzsj { get; set; }
            public string inputCode { get; set; }
            public string deptCode { get; set; }
            public string drugType { get; set; }
            public string dosage { get; set; }
            public string drugState { get; set; }
            public string rate { get; set; }
        }

        public class UserRequest : ParityRequest
        {
            // Sys_User.Id của user đăng nhập (gốc: OperatorProvider.GetCurrent().UserId).
            public string userId { get; set; }
        }

        public class UpdateFphRequest : ParityRequest
        {
            public string crkmxId { get; set; }
            public string fph { get; set; }
        }

        #region Tra cứu chứng từ

        [HttpPost("SelectReceiptMainInfo")]
        [DefaultAuthorize]
        public IActionResult SelectReceiptMainInfo([FromBody] ReceiptGridRequest par)
        {
            var response = CommonExecute<ReceiptGridRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                // Logic chọn allUseableDjlx copy nguyên gốc; yfbmCode từ body
                // thay Constants.CurrentYfbm, yfbmjb backend tự suy theo kho
                // đã chọn (dot-1537), OrganizeId thay OperatorProvider.
                var curYfbmjb = ResolveYfbmjb(req);
                var allUseableDjlx = "1,2,3,4,5,6";
                switch (req.@from ?? "query")
                {
                    case "query":
                        if (curYfbmjb == "2")//Nhà thuốc
                        {
                            allUseableDjlx = "3,4,5,6";
                        }
                        break;
                    case "approval":
                        if (curYfbmjb == "2")
                        {
                            allUseableDjlx = "3,4,6";
                        }
                        else
                        {
                            allUseableDjlx = "1,2,5";
                        }
                        break;
                }
                var rows = _pharmacyDrugStorageDmnService.SelectReceiptMainInfo(p, req.qsrj, req.jsrj,
                    req.pdh, req.fph, req.djlx, req.shzt, allUseableDjlx, req.OrganizeId, req.yfbmCode);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SelectReceiptMainInfoV2")]
        [DefaultAuthorize]
        public IActionResult SelectReceiptMainInfoV2([FromBody] ReceiptGridRequest par)
        {
            var response = CommonExecute<ReceiptGridRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                // Logic chọn allUseableDjlx copy nguyên gốc (EnumDanJuLX);
                // yfbmCode từ body thay Constants.CurrentYfbm, yfbmjb backend
                // tự suy theo kho đã chọn (dot-1537).
                var curYfbmjb = ResolveYfbmjb(req);
                var allUseableDjlx = new[] {
                    ((int)EnumDanJuLX.yaopinruku).ToString(),
                    ((int)EnumDanJuLX.waibucuku).ToString(),
                    ((int)EnumDanJuLX.zhijiefayao).ToString(),
                    ((int)EnumDanJuLX.shenlingfayao).ToString(),
                    ((int)EnumDanJuLX.neibufayaotuihui).ToString(),
                    ((int)EnumDanJuLX.keshifayao).ToString()
                };
                switch (req.@from ?? "query")
                {
                    case "query":
                        if (curYfbmjb != "1")//Nhà thuốc
                        {
                            allUseableDjlx = new[]
                            {
                                ((int)EnumDanJuLX.zhijiefayao).ToString(),
                                ((int)EnumDanJuLX.shenlingfayao).ToString(),
                                ((int)EnumDanJuLX.neibufayaotuihui).ToString(),
                                ((int)EnumDanJuLX.keshifayao).ToString(),
                                ((int)EnumDanJuLX.piliangchuku).ToString()
                            };
                        }
                        else
                        {
                            allUseableDjlx = new[]
                            {
                                ((int)EnumDanJuLX.yaopinruku).ToString(),
                                ((int)EnumDanJuLX.waibucuku).ToString(),
                                ((int)EnumDanJuLX.zhijiefayao).ToString(),
                                ((int)EnumDanJuLX.shenlingfayao).ToString(),
                                ((int)EnumDanJuLX.neibufayaotuihui).ToString(),
                                ((int)EnumDanJuLX.piliangchuku).ToString()
                            };
                        }
                        break;
                    case "approval":
                        if (curYfbmjb != "1")
                        {
                            allUseableDjlx = new[]
                            {
                                ((int)EnumDanJuLX.zhijiefayao).ToString(),
                                ((int)EnumDanJuLX.shenlingfayao).ToString(),
                                ((int)EnumDanJuLX.keshifayao).ToString(),
                                ((int)EnumDanJuLX.piliangchuku).ToString()
                            };
                        }
                        else
                        {
                            allUseableDjlx = new[] {
                                ((int)EnumDanJuLX.yaopinruku).ToString(),
                                ((int)EnumDanJuLX.waibucuku).ToString(),
                                ((int)EnumDanJuLX.neibufayaotuihui).ToString(),
                                ((int)EnumDanJuLX.keshifayao).ToString()
                            };
                        }
                        break;
                }

                var param = new ReceiptQueryParam
                {
                    pagination = p,
                    qsrj = req.qsrj,
                    jsrj = req.jsrj,
                    pdh = req.pdh,
                    // Gốc: Request.Query["fph"] (bỏ qua tham số fph) → body fph.
                    fph = req.fph,
                    djlx = req.djlx,
                    shzt = req.shzt,
                    alldjlx = allUseableDjlx,
                    orgId = req.OrganizeId,
                    curYfbmCode = req.yfbmCode,
                    // Gốc: Request.Query["gys[]"] → body gys.
                    gys = req.gys
                };
                var rows = _pharmacyDrugStorageDmnService.SelectReceiptMainInfo(param);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SelectDrupreparationInfo")]
        [DefaultAuthorize]
        public IActionResult SelectDrupreparationInfo([FromBody] ReceiptGridRequest par)
        {
            var response = CommonExecute<ReceiptGridRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var param = new SelectDrupreParam
                {
                    pagination = p,
                    qsrj = req.qsrj,
                    jsrj = req.jsrj,
                    shzt = req.shzt,
                    orgId = req.OrganizeId,
                    curYfbmCode = req.yfbmCode
                };
                var rows = _pharmacyDrugStorageDmnService.SelectDrupreparationInfo(param);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SelectReceipDetailInfo")]
        [DefaultAuthorize]
        public IActionResult SelectReceipDetailInfo([FromBody] ReceiptRequest par)
        {
            var response = CommonExecute<ReceiptRequest, DefaultResponse>((req, resp) =>
            {
                // dot-1518: không qua PharmacyDrugStorageApp — App đọc
                // OperatorProvider.GetCurrent().OrganizeId (cookie phiên
                // .NET, null khi BFF Next.js không kèm cookie SSO) trong
                // khi controller này đã tuyên bố thay bằng req.OrganizeId.
                // Gọi thẳng DmnService như SelectReceiptMainInfo, giữ
                // nguyên validation của App (crkId rỗng, djlx âm).
                if (string.IsNullOrEmpty(req.crkId))
                    throw new FailedException("CrkId_is_empty");
                if (req.djlx < 0)
                    throw new NewtouchHIS.Lib.Base.Exceptions.FailedCodeException("RECEIPTNO_IS_EMPTY");
                resp.data = _pharmacyDrugStorageDmnService.SelectReceipDetailInfo(req.crkId, req.djlx, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        #region Duyệt chứng từ

        [HttpPost("SubmitReceiptApproval")]
        [DefaultAuthorize]
        public IActionResult SubmitReceiptApproval([FromBody] ReceiptRequest par)
        {
            var response = CommonExecute<ReceiptRequest, DefaultResponse>((req, resp) =>
            {
                // Gốc: ? Success("Thao tác thành công") : Error("Thao tác thất bại").
                if (!_sysMedicineReceiptDmnService.ApprovalStorageIoReceipt(req.crkId, req.djlx, req.shzt))
                    throw new FailedException("Thao tác thất bại");
                resp.data = true;
                resp.msg = "Thao tác thành công";
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SubmitDrupreparation")]
        [DefaultAuthorize]
        public IActionResult SubmitDrupreparation([FromBody] ReceiptRequest par)
        {
            var response = CommonExecute<ReceiptRequest, DefaultResponse>((req, resp) =>
            {
                if (!_sysMedicineReceiptDmnService.SubmitDrupreparation(req.byId, req.shzt))
                    throw new FailedException("Thao tác thất bại");
                resp.data = true;
                resp.msg = "Thao tác thành công";
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        [HttpPost("SelectStockTotal")]
        [DefaultAuthorize]
        public IActionResult SelectStockTotal([FromBody] StockRequest par)
        {
            var response = CommonExecute<StockRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _pharmacyDrugStorageApp.SelectStockTotal(p, req.inputCode, req.tybz, req.zt, req.noShow0Kc);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SelectStockDetail")]
        [DefaultAuthorize]
        public IActionResult SelectStockDetail([FromBody] StockRequest par)
        {
            var response = CommonExecute<StockRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _pharmacyDrugStorageApp.SelectStockDetail(req.ypCode, req.yfbmCode);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #region Kiểm kê tồn kho

        [HttpPost("GetPDDateDropdownList")]
        [DefaultAuthorize]
        public IActionResult GetPDDateDropdownList([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _pharmacyDrugStorageApp.GetPdDateDropdownList();
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetMedicineCategoryList")]
        [DefaultAuthorize]
        public IActionResult GetMedicineCategoryList([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                // Gốc: TreeSelectModel {id=dlCode, text=dlmc, parentId=null}
                // rồi TreeSelectJson(null) → resp.data giữ đúng 3 field đó.
                var data = _pharmacyDrugStorageApp.GetMedicineCategoryList();
                resp.data = data.Select(item => new
                {
                    id = item.dlCode,
                    text = item.dlmc,
                    parentId = (string)null
                }).ToList();
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("StartInventory")]
        [DefaultAuthorize]
        public IActionResult StartInventory([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _pharmacyDrugStorageApp.StartInventory();
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SelectInventoryInfoList")]
        [DefaultAuthorize]
        public IActionResult SelectInventoryInfoList([FromBody] InventoryRequest par)
        {
            var response = CommonExecute<InventoryRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                // Gốc: pdId trống → rows null (không gọi service).
                object rows = string.IsNullOrWhiteSpace(req.pdId)
                    ? null
                    : _pharmacyDrugStorageApp.SelectInventoryInfoList(p, req.pdId, req.pdsj, req.srm, req.ypzt, req.yplb, req.kcxs ?? -1);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("InventoryInfoQuery")]
        [DefaultAuthorize]
        public IActionResult InventoryInfoQuery([FromBody] InventoryRequest par)
        {
            var response = CommonExecute<InventoryRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                object rows = string.IsNullOrWhiteSpace(req.pdId)
                    ? null
                    : _pharmacyDrugStorageDmnService.SelectInventoryDetailIndependentUnit(p, req.pdId, req.pdsj, req.srm, req.ypzt, req.yplb, req.kcxs ?? -1);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetYfbmYpComplexYpSlandDw")]
        [DefaultAuthorize]
        public IActionResult GetYfbmYpComplexYpSlandDw([FromBody] StockRequest par)
        {
            var response = CommonExecute<StockRequest, DefaultResponse>((req, resp) =>
            {
                // Gốc trả Content(slstr) → resp.data là chuỗi đó.
                resp.data = _pharmacyDrugStorageDmnService.GetYfbmYpComplexYpSlandDw(req.sl, req.ypCode);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SaveInventoryInfo")]
        [DefaultAuthorize]
        public IActionResult SaveInventoryInfo([FromBody] InventoryRequest par)
        {
            var response = CommonExecute<InventoryRequest, DefaultResponse>((req, resp) =>
            {
                _pharmacyDrugStorageApp.SaveInventoryInfo(req.resultObjArr, req.pdId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SaveInventoryZsmInfo")]
        [DefaultAuthorize]
        public IActionResult SaveInventoryZsmInfo([FromBody] InventoryRequest par)
        {
            var response = CommonExecute<InventoryRequest, DefaultResponse>((req, resp) =>
            {
                _pharmacyDrugStorageApp.SaveInventoryZsmInfo(req.resultObjArr, req.pdId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("EndInventory")]
        [DefaultAuthorize]
        public IActionResult EndInventory([FromBody] InventoryRequest par)
        {
            var response = CommonExecute<InventoryRequest, DefaultResponse>((req, resp) =>
            {
                _pharmacyDrugStorageApp.EndInventory(req.pdId);
                // Gốc: CarryOverMedicine(Constants.CurrentYfbm.yfbmCode, OrganizeId).
                if ("1".Equals(req.autoCarryDown)) _drugStorageApp.CarryOverMedicine(req.yfbmCode, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("CancelInventory")]
        [DefaultAuthorize]
        public IActionResult CancelInventory([FromBody] InventoryRequest par)
        {
            var response = CommonExecute<InventoryRequest, DefaultResponse>((req, resp) =>
            {
                _pharmacyDrugStorageApp.CancelInventory(req.pdId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        #region Kết chuyển tồn kho

        [HttpPost("GetAccountList")]
        [DefaultAuthorize]
        public IActionResult GetAccountList([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                // Copy nguyên gốc: kỳ sổ sách ±10 tháng quanh tháng hiện tại.
                var accountList = new List<CarryOverAccountPeriodVO>();
                for (var i = -10; i <= 10; i++)
                {
                    var entity = new CarryOverAccountPeriodVO();
                    var date = DateTime.Now;
                    entity.accountId = i;
                    entity.account = date.AddMonths(i).ToString("yyyy") + date.AddMonths(i).ToString("MM");
                    accountList.Add(entity);
                }
                resp.data = accountList;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetLastCarryTime")]
        [DefaultAuthorize]
        public IActionResult GetLastCarryTime([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                // Gốc trả Content(lastCarrayTime); ?. tránh NRE khi chưa có kỳ nào.
                resp.data = _sysMedicineStockCarryOverRepo.GetLastAccountPeriodAndCarrayTime()?.lastCarrayTime;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetLastAccountPeriod")]
        [DefaultAuthorize]
        public IActionResult GetLastAccountPeriod([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _sysMedicineStockCarryOverRepo.GetLastAccountPeriodAndCarrayTime()?.lastAccountPeriod;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("CarryOverMedicine")]
        [DefaultAuthorize]
        public IActionResult CarryOverMedicine([FromBody] CarryOverRequest par)
        {
            var response = CommonExecute<CarryOverRequest, DefaultResponse>((req, resp) =>
            {
                _pharmacyDrugStorageApp.CarryOverMedicine(req.zq, req.kssj, req.jssj);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SelectCarryOverMedicineList")]
        [DefaultAuthorize]
        public IActionResult SelectCarryOverMedicineList([FromBody] StockRequest par)
        {
            var response = CommonExecute<StockRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _pharmacyDrugStorageApp.SelectCarryOverMedicineList(p, req.zq, req.inputCode);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        #region Nhập xuất tồn

        [HttpPost("GetAccountPeriodDropDownList")]
        [DefaultAuthorize]
        public IActionResult GetAccountPeriodDropDownList([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _pharmacyDrugStorageDmnService.GetAccountPeriodDropDownList();
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetMedicineFormulationList")]
        [DefaultAuthorize]
        public IActionResult GetMedicineFormulationList([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                // Gốc: ToJson(new[] { "jxCode", "jxmc" }) — VO chỉ có đúng 2 field này.
                resp.data = _pharmacyDrugStorageApp.GetMedicineFormulationList();
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetMedicineCategoryList2")]
        [DefaultAuthorize]
        public IActionResult GetMedicineCategoryList2([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _pharmacyDrugStorageApp.GetMedicineCategoryList2();
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("PSIStatisticsInfoList")]
        [DefaultAuthorize]
        public IActionResult PSIStatisticsInfoList([FromBody] PsiRequest par)
        {
            var response = CommonExecute<PsiRequest, DefaultResponse>((req, resp) =>
            {
                var p = ParityPaging.ToPagination(req);
                var rows = _pharmacyDrugStorageDmnService.PsiStatisticsInfoList(p, req.kszq, req.jszq,
                    req.ksjzsj, req.jsjzsj, req.inputCode, req.deptCode, req.drugType, req.dosage,
                    req.drugState, req.rate);
                resp.data = ParityPaging.PageResult(rows, p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        #region Khác

        [HttpPost("PharmacyDepartmentList")]
        [DefaultAuthorize]
        public IActionResult PharmacyDepartmentList([FromBody] UserRequest par)
        {
            var response = CommonExecute<UserRequest, DefaultResponse>((req, resp) =>
            {
                // Gốc: GetUserPharmacyDepartmentList(curUser.OrganizeId, curUser.UserId).
                // UserId là Sys_User.Id (không phải UserCode) → body userId,
                // trống thì Identity.UserId của token.
                var userId = !string.IsNullOrWhiteSpace(req.userId) ? req.userId : Identity?.UserId;
                resp.data = _sysUserDmnService.GetUserPharmacyDepartmentList(req.OrganizeId, userId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        [HttpPost("UpdateFph")]
        [DefaultAuthorize]
        public IActionResult UpdateFph([FromBody] UpdateFphRequest par)
        {
            var response = CommonExecute<UpdateFphRequest, DefaultResponse>((req, resp) =>
            {
                // Validation copy nguyên gốc; Error(...) → FailedException.
                if (string.IsNullOrWhiteSpace(req.fph))
                {
                    throw new FailedException("Số hóa đơn không được để trống");
                }
                if (req.fph.Length > 50)
                {
                    throw new FailedException("Số hóa đơn tối đa 50 ký tự");
                }
                if (_sysMedicineStorageIOReceiptDetailRepo.UpdateFph(req.crkmxId, req.fph, req.OrganizeId) <= 0)
                    throw new FailedException("Sửa số hóa đơn thất bại");
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }
    }
}
