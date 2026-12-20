using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Domain.DTO.OutOrInStoredOperate;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.Infrastructure;
using Newtouch.PDS.API.Envelope;
using Newtouch.PDS.API.Services;

namespace Newtouch.PDS.API.Controllers
{
    /// <summary>
    /// dot-151: bọc Areas/OutOrInStoredManage của PDS Web — điều chuyển,
    /// xuất trực tiếp, xuất tới khoa, nhập từ ngoài, trả nội bộ, trả nhà
    /// cung cấp, đơn lĩnh nội bộ. DjInfoDTO giữ nguyên type gốc
    /// (Newtouch.HIS.Domain.DTO.OutOrInStoredOperate).
    ///
    /// VÌ SAO KHÔNG GỌI THẲNG *Process GỐC: các Process (ApplyProcess,
    /// DeliveryDirectProcess...) kế thừa ProcessorFun/AppBase, lấy
    /// OrganizeId/UserIdentity từ OperatorProvider.GetCurrent() — phiên
    /// cookie SSO của Web. Trong API host, BFF Next.js gọi bằng app-token
    /// Bearer, không có cookie đó nên GetCurrent() = null: OrganizeId null,
    /// UserIdentity.UserCode ném NullReferenceException (ProcessorFun nuốt
    /// thành "Xử lý nội bộ thất bại"). ServiceLocator thì chạy được
    /// (Program.cs gán Provider, các service đã đăng ký Singleton) nhưng
    /// operator thì không. Vì vậy controller này tái tạo đúng 3 bước
    /// Validata/BeforeAction/Action của từng Process (kể cả validate G26/
    /// G36 và mapping từng field chứng từ), thay OperatorProvider bằng
    /// req.OrganizeId/req.UserCode và Constants.CurrentYfbm bằng yfbmCode
    /// do UI chọn kho gửi lên trong body. Entity.Create() vẫn gọi như gốc
    /// (operator null thì nó không ghi đè CreatorCode đã gán từ req).
    /// Tầng domain service của 5 submit dưới đây không tự đọc operator
    /// (đã rà: DeliveryDirect/DeliveryToDepartment/InStorage/ReturnInward/
    /// ReturnInwardToGys/Apply SubmitApply đều nhận entity/tham số), trừ
    /// GetRkFphData/GetRkFphMxData — xem ghi chú tại action.
    ///
    /// KHÔNG BỌC 2 action của TransferController gốc:
    /// - SubmitApply (xin điều chuyển): dùng EnumDanJuLX.shenqingdiaobo —
    ///   enum này không tồn tại trong codebase; TransferController đang bị
    ///   Compile Remove khỏi PDS Web (quyết định D-TRANSFER: giữ Remove tới
    ///   khi vendor cấp enum + TransferWarehousing). Không bịa giá trị djlx.
    /// - ExecHandOutMedicineByReq (nhập kho điều chuyển): gọi
    ///   IHandOutMedicineDmnService.TransferWarehousing — method không tồn
    ///   tại trên interface/impl. Cùng lý do D-TRANSFER.
    /// ApplyController.SubmitApply (đơn lĩnh nội bộ) đặt tên SubmitApplyBill
    /// để không trùng tên với Transfer.SubmitApply khi vendor bổ sung sau.
    /// Error(msg) của gốc → throw FailedException cùng message (envelope
    /// FAIL); Success() → resp.data = true.
    /// </summary>
    [ApiController]
    [Route("api/OutOrInStored")]
    public class OutOrInStoredController : ApiControllerBase
    {
        private readonly IPharmacyDrugStorageDmnService _pharmacyDrugStorageDmnService;
        private readonly IDrugStorageDmnService _drugStorageDmnService;
        private readonly IApplyDmnService _applyDmnService;
        private readonly IDeliveryDirectDmnService _deliveryDirectDmnService;
        private readonly IDeliveryToDepartmentDmnService _deliveryToDepartmentDmnService;
        private readonly IInStorageDmnService _inStorageDmnService;
        private readonly IReturnInwardDmnService _returnInwardDmnService;
        private readonly IReturnInwardToGysDmnService _returnInwardToGysDmnService;

        public OutOrInStoredController(TokenStore tokenStore,
            IPharmacyDrugStorageDmnService pharmacyDrugStorageDmnService,
            IDrugStorageDmnService drugStorageDmnService,
            IApplyDmnService applyDmnService,
            IDeliveryDirectDmnService deliveryDirectDmnService,
            IDeliveryToDepartmentDmnService deliveryToDepartmentDmnService,
            IInStorageDmnService inStorageDmnService,
            IReturnInwardDmnService returnInwardDmnService,
            IReturnInwardToGysDmnService returnInwardToGysDmnService)
            : base(tokenStore)
        {
            _pharmacyDrugStorageDmnService = pharmacyDrugStorageDmnService;
            _drugStorageDmnService = drugStorageDmnService;
            _applyDmnService = applyDmnService;
            _deliveryDirectDmnService = deliveryDirectDmnService;
            _deliveryToDepartmentDmnService = deliveryToDepartmentDmnService;
            _inStorageDmnService = inStorageDmnService;
            _returnInwardDmnService = returnInwardDmnService;
            _returnInwardToGysDmnService = returnInwardToGysDmnService;
        }

        public class DjRequest : ParityRequest
        {
            public DjInfoDTO djInfoDTO { get; set; }
            // Kho hiện tại do UI chọn — thay Constants.CurrentYfbm.yfbmCode.
            public string yfbmCode { get; set; }
        }

        public class TransferQueryRequest : ParityRequest
        {
            public string sldh { get; set; }
            public string fybm { get; set; }
            public string ffzt { get; set; }
            public DateTime startDate { get; set; }
            public DateTime endDate { get; set; }
            public string sldId { get; set; }
            // Kho hiện tại (thay CurrentYfbm); DrugStockSearch dùng thêm
            // yfbmCode là kho đích cần lĩnh như tham số gốc.
            public string yfbmCode { get; set; }
            public string curYfbmCode { get; set; }
        }

        public class RkFphRequest : ParityRequest
        {
            public int djlx { get; set; }
            public string fph { get; set; }
            public DateTime kssj { get; set; }
            public DateTime jssj { get; set; }
            public string pc { get; set; }
            public string yfbmCode { get; set; }
        }

        #region TransferController (phần còn sống được)

        [HttpPost("GenerateNewDjh")]
        [DefaultAuthorize]
        public IActionResult GenerateNewDjh([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                const string prefix = "DBSQD";
                var numbStr = DateTime.Now.ToString("yyyyMMddHHmmss");
                var numbInt = Convert.ToInt64(numbStr);
                var newDjh = prefix + numbStr;
                while (Newtouch.Core.Redis.RedisHelper.Exists(newDjh))
                {
                    numbInt += 1;
                    newDjh = prefix + numbInt;
                }
                Newtouch.Core.Redis.RedisHelper.StringSet(newDjh, numbInt.ToString(),
                    DateTime.Now.AddMinutes(2) - DateTime.Now);
                resp.data = newDjh;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetYfbmList")]
        [DefaultAuthorize]
        public IActionResult GetYfbmList([FromBody] TransferQueryRequest par)
        {
            var response = CommonExecute<TransferQueryRequest, DefaultResponse>((req, resp) =>
            {
                var data = _pharmacyDrugStorageDmnService.GetYfbmList(req.keyword, req.OrganizeId);
                if (data == null || data.Count == 0)
                {
                    resp.data = new List<object>();
                }
                else
                {
                    // Gốc loại kho hiện tại (CurrentYfbm) khỏi danh sách đích.
                    resp.data = data.Where(p => p.yfbmCode != req.yfbmCode)
                        .Select(p => new { p.yfbmCode, p.yfbmmc }).ToList();
                }
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("RequestInfo")]
        [DefaultAuthorize]
        public IActionResult RequestInfo([FromBody] TransferQueryRequest par)
        {
            var response = CommonExecute<TransferQueryRequest, DefaultResponse>((req, resp) =>
            {
                var ffzt = string.IsNullOrWhiteSpace(req.ffzt) ? "-1" : req.ffzt;
                // dot-1596: FE chuyen-kho khai paged:true (gửi page/rows,
                // hiện pager) nhưng action cũ trả toàn bộ list, page/rows
                // bị bỏ qua nên trang 2+ hiện lại y hệt trang 1. Gốc
                // Transfer/Warehousing trả list đầy đủ không pager; cổng
                // Next đã có pager nên cắt trang thật tại đây theo
                // page/rows, records = tổng sau lọc sldh/ffzt/fybm.
                var all = _drugStorageDmnService.GetTransferOrders(req.sldh, req.yfbmCode,
                    req.fybm, ffzt, req.startDate, req.endDate);
                var p = ParityPaging.ToPagination(req);
                var page = Math.Max(1, p.page ?? 1);
                var rows = Math.Max(1, p.rows ?? 15);
                p.page = page;
                p.rows = rows;
                p.records = all.Count;
                var skip = (long)(page - 1) * rows;
                resp.data = ParityPaging.PageResult(
                    skip >= all.Count
                        ? new List<Newtouch.HIS.Domain.ValueObjects.SysMedicineReInfoVO>()
                        : all.Skip((int)skip).Take(rows).ToList(),
                    p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("RequestMedicineInfo")]
        [DefaultAuthorize]
        public IActionResult RequestMedicineInfo([FromBody] TransferQueryRequest par)
        {
            var response = CommonExecute<TransferQueryRequest, DefaultResponse>((req, resp) =>
            {
                var sldId = req.sldId == "undefined" ? "" : req.sldId;
                resp.data = _drugStorageDmnService.GetSldInfo(sldId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("DrugStockSearch")]
        [DefaultAuthorize]
        public IActionResult DrugStockSearch([FromBody] TransferQueryRequest par)
        {
            var response = CommonExecute<TransferQueryRequest, DefaultResponse>((req, resp) =>
            {
                // Gốc: GetDrugStock(yfbmCode đích, CurrentYfbm, keyword, OrganizeId).
                resp.data = _drugStorageDmnService.GetDrugStock(req.yfbmCode, req.curYfbmCode,
                    req.keyword, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        #region Submit chứng từ (tái tạo *Process, xem ghi chú đầu file)

        /// <summary>
        /// ApplyController.SubmitApply gốc (đơn lĩnh nội bộ) — đổi tên
        /// SubmitApplyBill để tránh trùng Transfer.SubmitApply (chưa bọc,
        /// thiếu enum vendor). Gốc: djInfoDTO.rkbm = CurrentYfbm rồi
        /// ApplyProcess.Process().
        /// </summary>
        [HttpPost("SubmitApplyBill")]
        [DefaultAuthorize]
        public IActionResult SubmitApplyBill([FromBody] DjRequest par)
        {
            var response = CommonExecute<DjRequest, DefaultResponse>((req, resp) =>
            {
                var dj = RequireDj(req);
                dj.rkbm = req.yfbmCode;
                ValidateDj(dj, fyfs: false, crkId: false, ph: false, pc: false,
                    ckzhyz: false, rkzhyz: true);
                var main = new SysMedicineRequisitionEntity
                {
                    sldId = Guid.NewGuid().ToString(),
                    Ckbm = dj.ckbm,
                    OrganizeId = req.OrganizeId,
                    Sldh = dj.djh,
                    Slbm = dj.rkbm,
                    ffzt = (int)EnumSLDDeliveryStatus.None,
                    zt = "1",
                    CreatorCode = req.UserCode,
                };
                main.Create(true, Guid.NewGuid().ToString());
                var details = new List<SysMedicineRequisitionDetailEntity>();
                dj.mx.ForEach(p =>
                {
                    var item = new SysMedicineRequisitionDetailEntity
                    {
                        sldId = main.sldId,
                        ypCode = p.ypdm,
                        slsl = p.sl * (int)p.rkzhyz,
                        Zhyz = 1,
                        yfsl = 0,
                        zt = "1",
                        CreatorCode = req.UserCode,
                    };
                    item.Create(true, Guid.NewGuid().ToString());
                    details.Add(item);
                });
                ThrowIfError(_applyDmnService.SubmitApply(main, details));
                resp.data = true;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SubmitDeliveryDirect")]
        [DefaultAuthorize]
        public IActionResult SubmitDeliveryDirect([FromBody] DjRequest par)
        {
            var response = CommonExecute<DjRequest, DefaultResponse>((req, resp) =>
            {
                var dj = RequireDj(req);
                dj.djlx = (int)EnumDanJuLX.zhijiefayao;
                dj.ckbm = req.yfbmCode;
                ValidateDj(dj, fyfs: true, crkId: false, ph: true, pc: true,
                    ckzhyz: true, rkzhyz: false);
                var main = BuildMain(req, dj, EnumDjShzt.WaitingApprove, ckczy: true);
                var details = dj.mx.Select(p => BuildDetail(req, main, p, d =>
                {
                    d.Ckbmkc = p.ckbmkc ?? 0;
                    d.Ckzhyz = p.ckzhyz ?? 0;
                    d.pc = p.pc;
                    d.Fph = p.fph;
                    d.ckdw = p.ckdw;
                })).ToList();
                ThrowIfError(_deliveryDirectDmnService.SubmitDeliveryDirect(main, details));
                resp.data = true;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SubmitDeliveryToDepartment")]
        [DefaultAuthorize]
        public IActionResult SubmitDeliveryToDepartment([FromBody] DjRequest par)
        {
            var response = CommonExecute<DjRequest, DefaultResponse>((req, resp) =>
            {
                var dj = RequireDj(req);
                dj.djlx = (int)EnumDanJuLX.keshifayao;
                dj.ckbm = req.yfbmCode;
                ValidateDj(dj, fyfs: true, crkId: false, ph: true, pc: true,
                    ckzhyz: true, rkzhyz: false);
                var main = BuildMain(req, dj, EnumDjShzt.Approved, ckczy: true);
                // DeliveryToDepartmentProcess còn gán Cksj + Shczy.
                main.Cksj = DateTime.Now;
                main.Shczy = req.UserCode;
                var details = dj.mx.Select(p => BuildDetail(req, main, p, d =>
                {
                    d.Ckbmkc = p.ckbmkc ?? 0;
                    d.Ckzhyz = p.ckzhyz ?? 0;
                    d.ckdw = p.ckdw;
                    d.pc = p.pc;
                })).ToList();
                ThrowIfError(_deliveryToDepartmentDmnService.SubmitDeliveryToDepartment(main, details));
                resp.data = true;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SubmitInStorage")]
        [DefaultAuthorize]
        public IActionResult SubmitInStorage([FromBody] DjRequest par)
        {
            var response = CommonExecute<DjRequest, DefaultResponse>((req, resp) =>
            {
                var dj = RequireDj(req);
                dj.djlx = (int)EnumDanJuLX.yaopinruku;
                dj.rkbm = req.yfbmCode;
                ValidateDj(dj, fyfs: true, crkId: true, ph: true, pc: false,
                    ckzhyz: false, rkzhyz: true);
                var main = BuildMain(req, dj, EnumDjShzt.WaitingApprove, rkczy: true,
                    clientCrkId: dj.crkId);
                var details = dj.mx.Select(p => BuildDetail(req, main, p, d =>
                {
                    d.Rkbmkc = p.rkbmkc ?? 0;
                    d.Rkzhyz = p.rkzhyz ?? 0;
                    d.rkdw = p.rkdw;
                    // InStorageProcess tự sinh pc bằng timestamp, không lấy từ client.
                    d.pc = DateTime.Now.ToString("yyyyMMddHHmmss");
                    d.kl = p.kl;
                    d.Fph = p.fph;
                    d.Kprq = p.kprq;
                    d.scrq = p.scrq;
                    d.ckdw = p.ckdw;
                    d.pfjze = p.pfjze;
                    d.zsm = p.zsm;
                    d.sfcl = p.sfcl;
                })).ToList();
                ThrowIfError(_inStorageDmnService.SubmitInStorage(main, details));
                resp.data = true;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SubmitReturnInward")]
        [DefaultAuthorize]
        public IActionResult SubmitReturnInward([FromBody] DjRequest par)
        {
            var response = CommonExecute<DjRequest, DefaultResponse>((req, resp) =>
            {
                var dj = RequireDj(req);
                dj.djlx = (int)EnumDanJuLX.neibufayaotuihui;
                dj.ckbm = req.yfbmCode;
                ValidateDj(dj, fyfs: true, crkId: false, ph: true, pc: true,
                    ckzhyz: true, rkzhyz: false);
                var main = BuildMain(req, dj, EnumDjShzt.WaitingApprove, ckczy: true);
                var details = dj.mx.Select(p => BuildDetail(req, main, p, d =>
                {
                    d.Ckbmkc = p.ckbmkc ?? 0;
                    d.Ckzhyz = p.ckzhyz ?? 0;
                    d.ckdw = p.ckdw;
                    d.pc = p.pc;
                })).ToList();
                ThrowIfError(_returnInwardDmnService.SubmitReturnInward(main, details));
                resp.data = true;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("SubmitReturnInwardToGys")]
        [DefaultAuthorize]
        public IActionResult SubmitReturnInwardToGys([FromBody] DjRequest par)
        {
            var response = CommonExecute<DjRequest, DefaultResponse>((req, resp) =>
            {
                var dj = RequireDj(req);
                dj.djlx = (int)EnumDanJuLX.waibucuku;
                dj.ckbm = req.yfbmCode;
                ValidateDj(dj, fyfs: true, crkId: true, ph: true, pc: true,
                    ckzhyz: true, rkzhyz: false);
                var main = BuildMain(req, dj, EnumDjShzt.WaitingApprove, ckczy: true,
                    clientCrkId: dj.crkId);
                var details = dj.mx.Select(p => BuildDetail(req, main, p, d =>
                {
                    d.Ckbmkc = p.ckbmkc ?? 0;
                    d.Ckzhyz = p.ckzhyz ?? 0;
                    d.pc = p.pc;
                    d.Thyy = p.thyy;
                    d.Fph = p.fph;
                    d.ckdw = p.ckdw;
                    d.pfjze = p.pfjze;
                    d.zsm = p.zsm;
                    d.sfcl = p.sfcl;
                })).ToList();
                ThrowIfError(_returnInwardToGysDmnService.SubmitReturnInwardToGys(main, details));
                resp.data = true;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        #region Hóa đơn nhập kho (DeliveryDirectController)

        // LƯU Ý: 2 action này ở Web gốc đã chết sẵn — field
        // deliveryDirectDmnService không có ctor gán nên gọi là
        // NullReferenceException. Ở đây inject đúng qua ctor, nhưng tầng
        // service bên trong tự đọc Constants.CurrentYfbm +
        // OperatorProvider.GetCurrent().OrganizeId (không nhận tham số
        // yfbmCode/OrganizeId) nên qua BFF Next.js (không phiên cookie SSO)
        // vẫn sẽ ném NullReferenceException. Muốn chạy thật cần sửa
        // IDeliveryDirectDmnService nhận thêm yfbmCode/organizeId — ngoài
        // phạm vi file này, đã báo handoff. DTO giữ yfbmCode cho lúc đó.
        [HttpPost("GetRkFphData")]
        [DefaultAuthorize]
        public IActionResult GetRkFphData([FromBody] RkFphRequest par)
        {
            var response = CommonExecute<RkFphRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _deliveryDirectDmnService.GetRkFphData(req.djlx, req.fph, req.kssj, req.jssj);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetRkFphMxData")]
        [DefaultAuthorize]
        public IActionResult GetRkFphMxData([FromBody] RkFphRequest par)
        {
            var response = CommonExecute<RkFphRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _deliveryDirectDmnService.GetRkFphMxData(req.djlx, req.fph, req.pc);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion

        #region Helper tái tạo Validata/BeforeAction của *Process

        private static DjInfoDTO RequireDj(DjRequest req)
        {
            if (req.djInfoDTO == null)
                throw new NewtouchHIS.Lib.Base.Exceptions.FailedException(
                    "Thông tin chứng từ không được để trống");
            return req.djInfoDTO;
        }

        private static void ThrowIfError(string result)
        {
            if (!string.IsNullOrWhiteSpace(result))
                throw new NewtouchHIS.Lib.Base.Exceptions.FailedException(result);
        }

        /// <summary>
        /// Validata() chung của các Process (G26/G36): thứ tự kiểm tra và
        /// message giữ nguyên gốc; cờ bật/tắt theo từng Process (Apply
        /// không validate fyfs/ph/pc; InStorage không validate pc vì tự
        /// sinh; chỉ InStorage/ReturnInwardToGys validate crkId client gửi).
        /// </summary>
        private static void ValidateDj(DjInfoDTO dj, bool fyfs, bool crkId,
            bool ph, bool pc, bool ckzhyz, bool rkzhyz)
        {
            if (dj.mx == null || dj.mx.Count <= 0)
                throw Fail("Chi tiết chứng từ không được để trống");
            if (string.IsNullOrWhiteSpace(dj.djh))
                throw Fail("Số chứng từ không được để trống");
            if (dj.djh.Length > 30)
                throw Fail("Số chứng từ không được vượt quá 30 ký tự");
            if (crkId && dj.crkId != null && dj.crkId.Length > 50)
                throw Fail("ID chứng từ không được vượt quá 50 ký tự");
            if (fyfs)
            {
                if (string.IsNullOrWhiteSpace(dj.fyfs))
                    throw Fail("Phương thức phát thuốc không được để trống");
                if (dj.fyfs.Length > 10)
                    throw Fail("Phương thức phát thuốc không được vượt quá 10 ký tự");
            }
            if (string.IsNullOrWhiteSpace(dj.ckbm))
                throw Fail("Bộ phận xuất kho không được để trống");
            if (dj.ckbm.Length > 100)
                throw Fail("Bộ phận xuất kho không được vượt quá 100 ký tự");
            if (string.IsNullOrWhiteSpace(dj.rkbm))
                throw Fail("Bộ phận nhập kho không được để trống");
            if (dj.rkbm.Length > 100)
                throw Fail("Bộ phận nhập kho không được vượt quá 100 ký tự");
            foreach (var item in dj.mx)
            {
                if (string.IsNullOrWhiteSpace(item.ypdm))
                    throw Fail("Mã thuốc không được để trống");
                if (item.ypdm.Length > 20)
                    throw Fail("Mã thuốc không được vượt quá 20 ký tự");
                if (item.sl <= 0)
                    throw Fail("Số lượng phải lớn hơn 0");
                if (ph)
                {
                    if (string.IsNullOrWhiteSpace(item.ph))
                        throw Fail("Số lô không được để trống");
                    if (item.ph.Length > 30)
                        throw Fail("Số lô không được vượt quá 30 ký tự");
                }
                if (pc)
                {
                    if (string.IsNullOrWhiteSpace(item.pc))
                        throw Fail("Lô không được để trống");
                    if (item.pc.Length > 30)
                        throw Fail("Lô không được vượt quá 30 ký tự");
                }
                if (ckzhyz && (item.ckzhyz == null || item.ckzhyz <= 0))
                    throw Fail("Hệ số quy đổi xuất kho phải lớn hơn 0");
                if (rkzhyz && (item.rkzhyz == null || item.rkzhyz <= 0))
                    throw Fail("Hệ số quy đổi nhập kho phải lớn hơn 0");
            }
        }

        private static NewtouchHIS.Lib.Base.Exceptions.FailedException Fail(string msg)
        {
            return new NewtouchHIS.Lib.Base.Exceptions.FailedException(msg);
        }

        /// <summary>
        /// BeforeAction phần header chung của các Process chứng từ.
        /// clientCrkId != null (InStorage/ReturnInwardToGys): giữ crkId
        /// client gửi nhưng ép shzt = WaitingApprove như G36 F36-1 gốc.
        /// </summary>
        private static SysMedicineStorageIOReceiptEntity BuildMain(DjRequest req, DjInfoDTO dj,
            EnumDjShzt shzt, bool ckczy = false, bool rkczy = false, string clientCrkId = null)
        {
            var main = new SysMedicineStorageIOReceiptEntity
            {
                Ckbm = dj.ckbm,
                CreateTime = DateTime.Now,
                CreatorCode = req.UserCode,
                Crkfsdm = dj.fyfs,
                Czsj = DateTime.Now,
                djlx = dj.djlx,
                OrganizeId = req.OrganizeId,
                Pdh = dj.djh,
                Rkbm = dj.rkbm,
                px = null,
                shzt = ((int)shzt).ToString(),
                Sqsj = DateTime.Now,
                zt = "1",
            };
            if (ckczy) main.Ckczy = req.UserCode;
            if (rkczy) main.Rkczy = req.UserCode;
            if (clientCrkId != null)
            {
                main.Create(true, clientCrkId);
                main.shzt = ((int)EnumDjShzt.WaitingApprove).ToString();
            }
            else
            {
                main.Create(true, Guid.NewGuid().ToString());
            }
            return main;
        }

        /// <summary>BeforeAction phần chi tiết chung; phần khác nhau theo
        /// từng Process nằm ở delegate của từng action.</summary>
        private static SysMedicineStorageIOReceiptDetailEntity BuildDetail(DjRequest req,
            SysMedicineStorageIOReceiptEntity main, DjDetailDTO p,
            Action<SysMedicineStorageIOReceiptDetailEntity> extra)
        {
            var item = new SysMedicineStorageIOReceiptDetailEntity
            {
                cd = null,
                CreateTime = DateTime.Now,
                CreatorCode = req.UserCode,
                crkId = main.crkId,
                jj = p.jj,
                Lsj = p.lsj,
                Pfj = p.pfj,
                Ph = p.ph,
                Sl = p.sl,
                Thyy = "",
                Yklsj = p.yklsj,
                Ykpfj = p.ykpfj,
                Ypdm = p.ypdm,
                Yxq = p.yxq,
                Zje = p.zje,
                zt = "1",
            };
            extra(item);
            item.Create(true, Guid.NewGuid().ToString());
            return item;
        }

        #endregion
    }
}
