using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Application.Interface;
using Newtouch.HIS.Domain.DO;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.HIS.Domain.ValueObjects;
using Newtouch.HIS.Domain.ValueObjects.HospitalizationPharmacy;
using Newtouch.HIS.Domain.ValueObjects.OutPatientPharmacy;
using Newtouch.Infrastructure;
using Newtouch.PDS.API.Envelope;
using Newtouch.PDS.API.Services;

namespace Newtouch.PDS.API.Controllers
{
    /// <summary>
    /// dot-150: bọc phần ĐỌC của HospitalizationPharmacyController PDS Web
    /// (phát thuốc nội trú) — cùng IDispenseIndexInfoDmnService. Bản Web lấy
    /// yfbmCode từ Redis CurrentYfbm theo user đăng nhập; BFF Next.js không có
    /// phiên user .NET nên yfbmCode do UI chọn kho gửi lên (ghi rõ khác biệt),
    /// OrganizeId vẫn ghi đè từ session BFF.
    /// dot-151 bổ sung các action ghi còn thiếu (DeleteYzxx,
    /// CancelArrangement, DispensingDrugs, ApplyNoSendDrugs,
    /// ApplyNoReturnDrugs, KcApplyNoReturnDrugsConfirm, KcApplyNoReturnDrugs,
    /// ExecuteReturnDrug/V2) + GetZYTYBRGridJson: OperatorProvider →
    /// req.UserCode (riêng ApplyNoReturnDrugs/KcApplyNoReturnDrugs gốc gửi
    /// UserId nên DTO có userId, trống thì lấy Identity.UserId của token),
    /// CurrentYfbm → yfbmCode trong body. Error(msg) → throw
    /// FailedException cùng message; Success(msg, data) → resp.msg/data.
    /// LƯU Ý: ApplyNoReturnDrugs/KcApplyNoReturnDrugs gọi CIS API qua
    /// SiteCisAPIHelper — dot-248 helper chuyển tiếp token GUID đã xác
    /// thực của request sang CIS.API; qua BFF web-pds (JWT AuthCenter,
    /// CIS.API không kiểm chứng JWT) vẫn không có token GUID nên CIS trả
    /// TOKEN_IS_REQUIRED như cũ, chờ quyết đường token (#106/F-API-01).
    /// Tầng
    /// DispenseIndexInfoDmnService bên trong cũng tự đọc operator ở một số
    /// method — controller chỉ thay phần controller gốc đọc.
    /// </summary>
    [ApiController]
    [Route("api/HospitalizationPharmacy")]
    public class HospitalizationPharmacyController : ApiControllerBase
    {
        private readonly IDispenseIndexInfoDmnService _disp;
        private readonly ISysMedicineRepo _medicineRepo;
        private readonly ISysWardRepo _wardRepo;
        private readonly IDispensingDmnService _dispensing;
        private readonly IHospitalizationPharmacyApp _hospitalizationPharmacyApp;
        private readonly IResourcesOperateApp _resourcesOperateApp;

        public HospitalizationPharmacyController(TokenStore tokenStore,
            IDispenseIndexInfoDmnService disp,
            ISysMedicineRepo medicineRepo,
            ISysWardRepo wardRepo,
            IDispensingDmnService dispensing,
            IHospitalizationPharmacyApp hospitalizationPharmacyApp,
            IResourcesOperateApp resourcesOperateApp)
            : base(tokenStore)
        {
            _disp = disp;
            _medicineRepo = medicineRepo;
            _wardRepo = wardRepo;
            _dispensing = dispensing;
            _hospitalizationPharmacyApp = hospitalizationPharmacyApp;
            _resourcesOperateApp = resourcesOperateApp;
        }

        public class YfbmRequest : ParityRequest
        {
            public string yfbmCode { get; set; }
            public string bylx { get; set; }
            public string SqdArr { get; set; }
        }

        public class DetailRequest : ParityRequest
        {
            public HospitalizationDispenseDrugParam queryParam { get; set; }
        }

        public class ReturnDetailRequest : ParityRequest
        {
            public HospitalizationReturnDrugParam queryParam { get; set; }
        }

        public class GridRequest : ParityRequest
        {
            public QueryZYFYInfoReqVO queryParam { get; set; }
            public string operatetime { get; set; }
        }

        public class ZycfRequest : ParityRequest
        {
            public ZycfcxVo queryParam { get; set; }
        }

        // dot-151: DTO cho các action ghi (tham số đúng tên gốc).
        public class WriteRequest : ParityRequest
        {
            public string yfbmCode { get; set; }
            public string yzId { get; set; }
            public string zxId { get; set; }
            public string pc { get; set; }
            public string ph { get; set; }
            public string ypCode { get; set; }
            public string SqdArr { get; set; }
            public string Sqd { get; set; }
            // ApplyNoReturnDrugs/KcApplyNoReturnDrugs gốc gửi UserId
            // (không phải UserCode) sang CIS; trống thì lấy Identity.UserId.
            public string userId { get; set; }
            public string zybrbq { get; set; }
        }

        public class DispensingRequest : ParityRequest
        {
            public List<DispensingDrugsParam> fyls { get; set; }
            public string yfbmCode { get; set; }
        }

        public class ReturnDrugRequest : ParityRequest
        {
            public tyParam[] tyParams { get; set; }
            public string yfbmCode { get; set; }
        }

        private static void ThrowIfError(string result)
        {
            if (!string.IsNullOrWhiteSpace(result))
                throw new NewtouchHIS.Lib.Base.Exceptions.FailedException(result);
        }

        // dot-593 (làm mới dot-475 sau dot-486): silent-success của
        // ApplyNoSendDrugs/KcApplyNoReturnDrugsConfirm đã fail rõ trong
        // TSqlStock.KsbyStock/KsbyTslStock (dot-486), nên API không
        // pre-check SelectDeptApply*List nữa (thừa, race, và list trả
        // join V_S_xt_yp có thể chặn đơn SQL ghi được). API chỉ guard
        // đầu vào: số đơn trống -> FAIL rõ không gọi service/CIS,
        // trim + bỏ phần tử rỗng + dedup Ordinal (không đổi ngữ nghĩa
        // djh), đường đơn (Kc*) chặn gửi nhiều số đơn một lần.
        private static List<string> RequireApplyNos(string sqdArr, string message)
        {
            var sqds = (sqdArr ?? "")
                .Split(new[] { ',' }, StringSplitOptions.RemoveEmptyEntries)
                .Select(p => p.Trim())
                .Where(p => p.Length > 0)
                .Distinct(StringComparer.Ordinal)
                .ToList();
            if (sqds.Count == 0)
                throw new NewtouchHIS.Lib.Base.Exceptions.FailedException(message);
            return sqds;
        }

        // fyid hợp lệ là Guid (sentinel "0" = chưa phát ở tầng App),
        // số phiếu trả hợp lệ là timestamp+3 số; rỗng/"0" kèm result=""
        // là success không chứng từ -> FAIL rõ thay vì báo thành công.
        private static void EnsureBillNo(string billNo, string message)
        {
            if (string.IsNullOrWhiteSpace(billNo) || billNo.Trim() == "0")
                throw new NewtouchHIS.Lib.Base.Exceptions.FailedException(message);
        }

        private static void NormalizeDates(HospitalizationReturnDrugParam q)
        {
            if (q.Kssj.Year <= 1970) q.Kssj = new DateTime(1970, 1, 1);
            if (q.Jssj.Year <= 1970) q.Jssj = DateTime.Now.AddHours(2);
        }

        [HttpPost("DispensePatientInfoQuery")]
        [DefaultAuthorize]
        public IActionResult DispensePatientInfoQuery([FromBody] YfbmRequest par)
        {
            var response = CommonExecute<YfbmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _disp.GetDispensePatientInfo(req.yfbmCode, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetDispenseDrugDetail")]
        [DefaultAuthorize]
        public IActionResult GetDispenseDrugDetail([FromBody] DetailRequest par)
        {
            var response = CommonExecute<DetailRequest, DefaultResponse>((req, resp) =>
            {
                var q = req.queryParam ?? new HospitalizationDispenseDrugParam();
                q.OrganizeId = req.OrganizeId;
                NormalizeDates(q);
                resp.data = string.IsNullOrWhiteSpace(q.Zyh)
                    ? new System.Collections.Generic.List<YPFYPatientInfoVO>()
                    : _disp.SelectDispenseDrugDetail(q);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("DispenseApplySendInfoQuery")]
        [DefaultAuthorize]
        public IActionResult DispenseApplySendInfoQuery([FromBody] YfbmRequest par)
        {
            var response = CommonExecute<YfbmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _disp.GetDeptApplySendInfo(req.yfbmCode, req.OrganizeId, req.bylx);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetDeptApplySendList")]
        [DefaultAuthorize]
        public IActionResult GetDeptApplySendList([FromBody] YfbmRequest par)
        {
            var response = CommonExecute<YfbmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _disp.SelectDeptApplySendList(req.SqdArr, req.OrganizeId, req.yfbmCode);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetDeptApplyReturnList")]
        [DefaultAuthorize]
        public IActionResult GetDeptApplyReturnList([FromBody] YfbmRequest par)
        {
            var response = CommonExecute<YfbmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _disp.SelectDeptApplyReturnList(req.SqdArr, req.OrganizeId, req.yfbmCode);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetYPSelectJson")]
        [DefaultAuthorize]
        public IActionResult GetYPSelectJson([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                // Gốc dùng TopOrganizeId (config) — BFF gửi TopOrganizeId từ session.
                resp.data = _medicineRepo.GetMedicineListByOrg(
                    string.IsNullOrWhiteSpace(req.TopOrganizeId) ? req.OrganizeId : req.TopOrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetBQSelectJson")]
        [DefaultAuthorize]
        public IActionResult GetBQSelectJson([FromBody] ParityRequest par)
        {
            var response = CommonExecute<ParityRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _wardRepo.GetListByOrgId(req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetZYFYCXDBGridJson")]
        [DefaultAuthorize]
        public IActionResult GetZYFYCXDBGridJson([FromBody] GridRequest par)
        {
            var response = CommonExecute<GridRequest, DefaultResponse>((req, resp) =>
            {
                var q = req.queryParam ?? new QueryZYFYInfoReqVO();
                q.organizeId = req.OrganizeId;
                var p = ParityPaging.ToPagination(req);
                resp.data = ParityPaging.PageResult(_disp.GetYzCzjlList(p, q), p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetZYFYCXDBGridJsonV2")]
        [DefaultAuthorize]
        public IActionResult GetZYFYCXDBGridJsonV2([FromBody] GridRequest par)
        {
            var response = CommonExecute<GridRequest, DefaultResponse>((req, resp) =>
            {
                var q = req.queryParam ?? new QueryZYFYInfoReqVO();
                q.organizeId = req.OrganizeId;
                var p = ParityPaging.ToPagination(req);
                resp.data = ParityPaging.PageResult(_disp.GetYzCzjlListV2(p, q), p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetZytybrGridJsonV2")]
        [DefaultAuthorize]
        public IActionResult GetZytybrGridJsonV2([FromBody] YfbmRequest par)
        {
            var response = CommonExecute<YfbmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _disp.GetReturnDispensePatientInfo(req.yfbmCode, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetReturnDrugDetail")]
        [DefaultAuthorize]
        public IActionResult GetReturnDrugDetail([FromBody] ReturnDetailRequest par)
        {
            return ReturnDetail(par, q => _disp.SelectReturnDrugDetail(q));
        }

        [HttpPost("GetReturnDrugDetailNoBatch")]
        [DefaultAuthorize]
        public IActionResult GetReturnDrugDetailNoBatch([FromBody] ReturnDetailRequest par)
        {
            return ReturnDetail(par, q => _disp.SelectReturnDrugDetailNoBatch(q));
        }

        [HttpPost("GetReturnDrugDetailV2")]
        [DefaultAuthorize]
        public IActionResult GetReturnDrugDetailV2([FromBody] ReturnDetailRequest par)
        {
            return ReturnDetail(par, q => _disp.SelectReturnDrugDetailV2(q));
        }

        [HttpPost("GetReturnDrugDetailNoBatchV2")]
        [DefaultAuthorize]
        public IActionResult GetReturnDrugDetailNoBatchV2([FromBody] ReturnDetailRequest par)
        {
            return ReturnDetail(par, q => _disp.SelectReturnDrugDetailNoBatchV2(q));
        }

        private IActionResult ReturnDetail(ReturnDetailRequest par,
            Func<HospitalizationReturnDrugParam, object> query)
        {
            var response = CommonExecute<ReturnDetailRequest, DefaultResponse>((req, resp) =>
            {
                var q = req.queryParam ?? new HospitalizationReturnDrugParam();
                q.OrganizeId = req.OrganizeId;
                NormalizeDates(q);
                resp.data = query(q);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetZyTyApplyNo")]
        [DefaultAuthorize]
        public IActionResult GetZyTyApplyNo([FromBody] ReturnDetailRequest par)
        {
            var response = CommonExecute<ReturnDetailRequest, DefaultResponse>((req, resp) =>
            {
                var q = req.queryParam ?? new HospitalizationReturnDrugParam();
                q.OrganizeId = req.OrganizeId;
                NormalizeDates(q);
                resp.data = _disp.GetZyTyApplyNo(q);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetFybdBrxxTree")]
        [DefaultAuthorize]
        public IActionResult GetFybdBrxxTree([FromBody] YfbmRequest par)
        {
            var response = CommonExecute<YfbmRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _disp.GetFybdBrxxTree(req.yfbmCode, req.OrganizeId);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetFybdList")]
        [DefaultAuthorize]
        public IActionResult GetFybdList([FromBody] GridRequest par)
        {
            var response = CommonExecute<GridRequest, DefaultResponse>((req, resp) =>
            {
                var src = req.queryParam ?? new QueryZYFYInfoReqVO();
                var q = new QueryZYFYInfoReqVOV2
                {
                    organizeId = req.OrganizeId,
                    yfbmCode = src.yfbmCode,
                    Zyh = src.Zyh,
                    bqCode = src.bqCode,
                    Kssj = src.Kssj,
                    Jssj = src.Jssj,
                    operateType = "1",
                    operatetime = req.operatetime,
                };
                var p = ParityPaging.ToPagination(req);
                resp.data = ParityPaging.PageResult(_disp.GetFybdList(p, q), p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetFybdComboboxList")]
        [DefaultAuthorize]
        public IActionResult GetFybdComboboxList([FromBody] GridRequest par)
        {
            var response = CommonExecute<GridRequest, DefaultResponse>((req, resp) =>
            {
                var q = req.queryParam ?? new QueryZYFYInfoReqVO();
                q.organizeId = req.OrganizeId;
                resp.data = _disp.GetFybdComboboxList(q);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetZycfGridJson")]
        [DefaultAuthorize]
        public IActionResult GetZycfGridJson([FromBody] ZycfRequest par)
        {
            var response = CommonExecute<ZycfRequest, DefaultResponse>((req, resp) =>
            {
                var q = req.queryParam ?? new ZycfcxVo();
                q.organizeId = req.OrganizeId;
                var p = ParityPaging.ToPagination(req);
                resp.data = ParityPaging.PageResult(_disp.GetZycfList(p, q), p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        [HttpPost("GetZycfGridDetailJson")]
        [DefaultAuthorize]
        public IActionResult GetZycfGridDetailJson([FromBody] ZycfRequest par)
        {
            var response = CommonExecute<ZycfRequest, DefaultResponse>((req, resp) =>
            {
                var q = req.queryParam ?? new ZycfcxVo();
                q.organizeId = req.OrganizeId;
                var p = ParityPaging.ToPagination(req);
                resp.data = ParityPaging.PageResult(_disp.GetZycfDetailList(p, q), p);
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #region dot-151: action ghi còn thiếu + GetZYTYBRGridJson

        /// <summary>Xóa y lệnh chỉ định.</summary>
        [HttpPost("DeleteYzxx")]
        [DefaultAuthorize]
        public IActionResult DeleteYzxx([FromBody] WriteRequest par)
        {
            var response = CommonExecute<WriteRequest, DefaultResponse>((req, resp) =>
            {
                ThrowIfError(_disp.DeleteYzxx(req.yzId, req.zxId, req.OrganizeId, req.UserCode));
                resp.data = true;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Hủy xếp thuốc.</summary>
        [HttpPost("CancelArrangement")]
        [DefaultAuthorize]
        public IActionResult CancelArrangement([FromBody] WriteRequest par)
        {
            var response = CommonExecute<WriteRequest, DefaultResponse>((req, resp) =>
            {
                var param = new CancelArrangement
                {
                    yzId = req.yzId,
                    zxId = req.zxId,
                    OrganizeId = req.OrganizeId,
                    pc = req.pc,
                    ph = req.ph,
                    userCode = req.UserCode,
                    yfbmCode = req.yfbmCode,
                    ypCode = req.ypCode,
                };
                ThrowIfError(_dispensing.HospitalizationCancelArrangementWithTrans(param));
                resp.data = true;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Thực hiện phát thuốc nội trú; data = fyid như gốc.</summary>
        [HttpPost("DispensingDrugs")]
        [DefaultAuthorize]
        public IActionResult DispensingDrugs([FromBody] DispensingRequest par)
        {
            var response = CommonExecute<DispensingRequest, DefaultResponse>((req, resp) =>
            {
                var result = _hospitalizationPharmacyApp.HospitalizationDispensing(
                    req.fyls, req.UserCode, req.yfbmCode, req.OrganizeId, out var fyid);
                ThrowIfError(result);
                EnsureBillNo(fyid,
                    "Phát thuốc không tạo được mã phiếu phát, vui lòng tải lại dữ liệu và thử lại");
                resp.data = fyid;
                resp.msg = "Phát thuốc thành công";
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Phát thuốc chuẩn bị cho khoa theo đơn xin.</summary>
        [HttpPost("ApplyNoSendDrugs")]
        [DefaultAuthorize]
        public IActionResult ApplyNoSendDrugs([FromBody] WriteRequest par)
        {
            var response = CommonExecute<WriteRequest, DefaultResponse>((req, resp) =>
            {
                var sqds = RequireApplyNos(req.SqdArr,
                    "Vui lòng truyền số đơn xin chuẩn bị thuốc cần phát");
                ThrowIfError(_disp.ApplyNoSendDrugs(string.Join(",", sqds),
                    req.UserCode, req.yfbmCode, req.OrganizeId));
                resp.data = true;
                resp.msg = "Phát thuốc thành công";
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>
        /// Trả lại đơn xin chuẩn bị thuốc — gốc gọi CIS API
        /// /api/Hospitalized/UpdateApplyNoStatus qua SiteCisAPIHelper
        /// (xem giới hạn token operator ở ghi chú đầu file).
        /// </summary>
        [HttpPost("ApplyNoReturnDrugs")]
        [DefaultAuthorize]
        public IActionResult ApplyNoReturnDrugs([FromBody] WriteRequest par)
        {
            var response = CommonExecute<WriteRequest, DefaultResponse>((req, resp) =>
            {
                var sqds = RequireApplyNos(req.SqdArr,
                    "Vui lòng truyền số đơn xin chuẩn bị thuốc cần trả lại");
                UpdateApplyNoStatus(req, string.Join(",", sqds),
                    "/api/Hospitalized/UpdateApplyNoStatus");
                resp.data = true;
                resp.msg = "Trả lại đơn xin chuẩn bị thuốc thành công";
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Xác nhận trả thuốc tồn kho khoa.</summary>
        [HttpPost("KcApplyNoReturnDrugsConfirm")]
        [DefaultAuthorize]
        public IActionResult KcApplyNoReturnDrugsConfirm([FromBody] WriteRequest par)
        {
            var response = CommonExecute<WriteRequest, DefaultResponse>((req, resp) =>
            {
                var sqds = RequireApplyNos(req.Sqd,
                    "Vui lòng truyền số đơn xin trả thuốc tồn kho khoa");
                if (sqds.Count > 1)
                    throw new NewtouchHIS.Lib.Base.Exceptions.FailedException(
                        "Chỉ xác nhận trả một đơn xin thuốc tồn kho khoa mỗi lần, vui lòng gửi từng số đơn");
                ThrowIfError(_disp.KcApplyNoReturnDrugs(sqds[0], req.UserCode,
                    req.yfbmCode, req.OrganizeId));
                resp.data = true;
                resp.msg = "Trả thuốc thành công";
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>
        /// Trả lại đơn xin tồn kho khoa — gốc gọi CIS API
        /// /api/Hospitalized/UpdateReturnApplyNoStatus qua SiteCisAPIHelper
        /// (xem giới hạn token operator ở ghi chú đầu file).
        /// </summary>
        [HttpPost("KcApplyNoReturnDrugs")]
        [DefaultAuthorize]
        public IActionResult KcApplyNoReturnDrugs([FromBody] WriteRequest par)
        {
            var response = CommonExecute<WriteRequest, DefaultResponse>((req, resp) =>
            {
                var sqds = RequireApplyNos(req.Sqd,
                    "Vui lòng truyền số đơn xin trả thuốc tồn kho khoa cần trả lại");
                if (sqds.Count > 1)
                    throw new NewtouchHIS.Lib.Base.Exceptions.FailedException(
                        "Chỉ trả lại một đơn xin thuốc tồn kho khoa mỗi lần, vui lòng gửi từng số đơn");
                UpdateApplyNoStatus(req, sqds[0],
                    "/api/Hospitalized/UpdateReturnApplyNoStatus");
                resp.data = true;
                resp.msg = "Trả lại đơn xin chuẩn bị thuốc thành công";
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        private void UpdateApplyNoStatus(WriteRequest req, string sqdArray, string url)
        {
            var sqdObj = new
            {
                OrganizeId = req.OrganizeId,
                SqdArray = sqdArray,
                // Gốc: UserCode = OperatorProvider.GetCurrent().UserId.
                UserCode = string.IsNullOrWhiteSpace(req.userId) ? Identity?.UserId : req.userId,
            };
            Newtouch.Common.Web.APIRequestHelper.DefaultResponse apiResp;
            try
            {
                // dot-248: chuyển tiếp token GUID đã được CommonExecute của
                // PDS.API xác thực sang CIS.API (helper tự bỏ qua JWT BFF,
                // giữ đường mint proxy cho caller không có token GUID).
                apiResp = SiteCisAPIHelper.Request<object,
                    Newtouch.Common.Web.APIRequestHelper.DefaultResponse>(url, sqdObj,
                    forwardToken: req.Token, forwardTokenType: req.TokenType);
            }
            catch (Exception e)
            {
                throw new NewtouchHIS.Lib.Base.Exceptions.FailedException(e.Message);
            }
            if (apiResp == null
                || apiResp.code != Newtouch.Common.Web.APIRequestHelper.ResponseResultCode.SUCCESS
                || apiResp.data == null)
                throw new NewtouchHIS.Lib.Base.Exceptions.FailedException(
                    !string.IsNullOrWhiteSpace(apiResp?.sub_msg) ? apiResp.sub_msg
                    : !string.IsNullOrWhiteSpace(apiResp?.msg) ? apiResp.msg
                    : "CIS API không trả dữ liệu");
        }

        /// <summary>
        /// Cây bệnh nhân trả thuốc nội trú theo bệnh khu (bản V1; tham số
        /// zybrbq gốc nhận nhưng không dùng). Gốc trả TreeViewJson — ở đây
        /// trả mảng node cùng field để BFF dựng cây.
        /// </summary>
        [HttpPost("GetZYTYBRGridJson")]
        [DefaultAuthorize]
        public IActionResult GetZYTYBRGridJson([FromBody] WriteRequest par)
        {
            var response = CommonExecute<WriteRequest, DefaultResponse>((req, resp) =>
            {
                var rows = _disp.GetFyBq(req.OrganizeId);
                var treeList = new List<TreeViewModel>();
                if (rows != null && rows.Count > 0)
                {
                    foreach (var item in rows)
                    {
                        var patInfo = _disp.GetTyPatient(item.bqCode, req.OrganizeId);
                        treeList.AddRange(patInfo.Select(itempat => new TreeViewModel
                        {
                            id = itempat.zyh,
                            text = itempat.patientName + "-" + itempat.cw,
                            value = itempat.zyh,
                            parentId = item.bqCode,
                            isexpand = false,
                            complete = true,
                            showcheck = true,
                            checkstate = 0,
                            hasChildren = false,
                            Ex1 = "c",
                        }));
                        treeList.Add(new TreeViewModel
                        {
                            id = item.bqCode,
                            text = item.bqmc,
                            value = item.bqCode,
                            parentId = null,
                            isexpand = true,
                            complete = true,
                            showcheck = true,
                            checkstate = 0,
                            hasChildren = patInfo.Count != 0,
                            Ex1 = "p",
                        });
                    }
                }
                resp.data = treeList;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>
        /// Thực hiện trả thuốc nội trú; data = số phiếu trả như gốc.
        /// Gốc đồng bộ phí + cập nhật mở rộng bệnh nhân sau khi trả, kể cả
        /// khi kết quả trả thuốc có lỗi — giữ nguyên thứ tự đó.
        /// </summary>
        [HttpPost("ExecuteReturnDrug")]
        [DefaultAuthorize]
        public IActionResult ExecuteReturnDrug([FromBody] ReturnDrugRequest par)
        {
            var response = CommonExecute<ReturnDrugRequest, DefaultResponse>((req, resp) =>
            {
                if (req.tyParams == null || req.tyParams.Length == 0)
                    throw new NewtouchHIS.Lib.Base.Exceptions.FailedException(
                        "Vui lòng truyền thông tin thuốc cần trả");
                var result = _resourcesOperateApp.HospitalizatiionReturnMedicine(
                    req.tyParams.ToList(), req.yfbmCode, req.OrganizeId, req.UserCode,
                    out var returnDrugBillNo);
                var zyhs = string.Join(",", req.tyParams.Select(p => p.zyh).Distinct().ToArray());
                _dispensing.SyncPatFee(req.OrganizeId, zyhs, 1);
                _dispensing.Updatezy_brxxexpand(req.OrganizeId, zyhs);
                ThrowIfError(result);
                EnsureBillNo(returnDrugBillNo,
                    "Trả thuốc không tạo được số phiếu trả, vui lòng tải lại dữ liệu và thử lại");
                resp.data = returnDrugBillNo;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        /// <summary>Thực hiện trả thuốc nội trú V2 (không đồng bộ phí như V1).</summary>
        [HttpPost("ExecuteReturnDrugV2")]
        [DefaultAuthorize]
        public IActionResult ExecuteReturnDrugV2([FromBody] ReturnDrugRequest par)
        {
            var response = CommonExecute<ReturnDrugRequest, DefaultResponse>((req, resp) =>
            {
                if (req.tyParams == null || req.tyParams.Length == 0)
                    throw new NewtouchHIS.Lib.Base.Exceptions.FailedException(
                        "Vui lòng truyền thông tin thuốc cần trả");
                var result = _resourcesOperateApp.HospitalizatiionReturnMedicineV2(
                    req.tyParams.ToList(), req.yfbmCode, req.OrganizeId, req.UserCode,
                    out var returnDrugBillNo);
                ThrowIfError(result);
                EnsureBillNo(returnDrugBillNo,
                    "Trả thuốc không tạo được số phiếu trả, vui lòng tải lại dữ liệu và thử lại");
                resp.data = returnDrugBillNo;
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }

        #endregion
    }
}
