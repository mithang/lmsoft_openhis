using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using Newtouch.Herp.API.Requests;
using Newtouch.Herp.Application.Implementation;
using Newtouch.Herp.Domain.DTO.InputDto;
using Newtouch.Herp.Domain.Entity;
using Newtouch.Herp.Domain.Entity.VEntity;
using Newtouch.Herp.Domain.ValueObjects;
using Newtouch.Herp.Infrastructure;
using Newtouch.Herp.Infrastructure.Enum;
using Newtouch.Herp.Infrastructure.Model;
using NewtouchHIS.Lib.Base.Extension;
using NewtouchHIS.Lib.Framework.Operator;

namespace Newtouch.Herp.API.Controllers
{
    /// <summary>
    /// dot-146 (tiếp): Storage / ApplyBill / OutOrInStorageBill /
    /// PriceAdjustment / ProfitAndLoss / StockInventory / StockCarryOver /
    /// PSIStatistics — copy-adapt thân action web gốc, OrganizeId/UserCode/
    /// kho hiện tại lấy từ envelope (xem HerpController.cs).
    /// </summary>
    public partial class HerpController
    {
        #region Storage (StorageController)

        [HttpPost]
        [Route("DeptStockList")]
        public ContentResult DeptStockList([FromBody] DeptStockListRequest par)
        {
            return Run(par, nameof(DeptStockList), (req, resp) =>
            {
                var param = new DepartmentStockListQueryParam
                {
                    gysId = req.gysId,
                    key = FirstNonEmpty(req.key, req.keyword),
                    organizeId = Org(req),
                    warehouseId = CurrentKfId(),
                    deliveryNo = req.deliveryNo,
                    zt = "1"
                };
                resp.data = _storageDmnService.DepartmentStockListQuery(param);
            });
        }

        [HttpPost]
        [Route("StockByWarehouse")]
        public ContentResult StockByWarehouse([FromBody] StockByWarehouseRequest par)
        {
            return Run(par, nameof(StockByWarehouse), (req, resp) =>
            {
                resp.data = _storageDmnService.GetProductStorage(
                    FirstNonEmpty(req.warehouseId, CurrentKfId()), Org(req),
                    FirstNonEmpty(req.key, req.keyword));
            });
        }

        [HttpPost]
        [Route("ProductJurisdiction")]
        public ContentResult ProductJurisdiction([FromBody] ProductJurisdictionRequest par)
        {
            return Run(par, nameof(ProductJurisdiction), (req, resp) =>
            {
                var entity = _relProductWarehouseRepo.FindEntity(p =>
                    p.productId == req.productId && p.warehouseId == req.targetDepartment
                    && p.OrganizeId == Org(req) && p.zt == ((int)Enumzt.Enable).ToString());
                if (entity == null || string.IsNullOrWhiteSpace(entity.Id))
                    throw Fail("Kho đích không có quyền sử dụng vật tư này, vui lòng đảm bảo vật tư đã được đồng bộ");
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("DeptStockPage")]
        public ContentResult DeptStockPage([FromBody] DeptStockPageRequest par)
        {
            return Run(par, nameof(DeptStockPage), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _storageDmnService.DepartmentStockListQuery(pagination,
                    FirstNonEmpty(req.key, req.keyword), CurrentKfId(), Org(req));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("StockByGys")]
        public ContentResult StockByGys([FromBody] StockByGysRequest par)
        {
            return Run(par, nameof(StockByGys), (req, resp) =>
            {
                resp.data = _storageDmnService.DepartmentStockListQuery(
                    FirstNonEmpty(req.key, req.keyword), req.gysId, req.deliveryNo,
                    CurrentKfId(), Org(req));
            });
        }

        [HttpPost]
        [Route("WarehouseStorage")]
        public ContentResult WarehouseStorage([FromBody] WarehouseStorageRequest par)
        {
            return Run(par, nameof(WarehouseStorage), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _storageDmnService.GetProductStorage(pagination, CurrentKfId(), Org(req),
                    (FirstNonEmpty(req.keyWord, req.keyword) ?? "").Trim(), req.lb, req.kzbz,
                    FirstNonEmpty(req.wzzt, req.zt), req.xslkc, req.ygq, req.mxyx, req.kccg);
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("WarehouseStorageDetail")]
        public ContentResult WarehouseStorageDetail([FromBody] WarehouseStorageDetailRequest par)
        {
            return Run(par, nameof(WarehouseStorageDetail), (req, resp) =>
            {
                resp.data = _storageDmnService.GetProductStorageDetail(CurrentKfId(), Org(req),
                    FirstNonEmpty(req.proId, req.productId), req.zt);
            });
        }

        [HttpPost]
        [Route("UpdateKcxxZt")]
        public ContentResult UpdateKcxxZt([FromBody] UpdateKcxxZtRequest par)
        {
            return Run(par, nameof(UpdateKcxxZt), (req, resp) =>
            {
                if (_kfKcxxRepo.UpdateZt(FirstNonEmpty(req.proId, req.productId), req.ph, req.pc, req.zt) <= 0)
                    throw Fail("Sửa trạng thái tồn kho thất bại");
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("ProductBatch")]
        public ContentResult ProductBatch([FromBody] ProductBatchRequest par)
        {
            return Run(par, nameof(ProductBatch), (req, resp) =>
            {
                resp.data = _storageDmnService.ProductBatchQuery(
                    FirstNonEmpty(req.proId, req.productId), CurrentKfId(), Org(req),
                    req.gysId ?? "", req.deliveryNo ?? "",
                    keyword: FirstNonEmpty(req.keyword, req.keyWord) ?? "");
            });
        }

        [HttpPost]
        [Route("StorageSupplierList")]
        public ContentResult StorageSupplierList([FromBody] StorageSupplierListRequest par)
        {
            return Run(par, nameof(StorageSupplierList), (req, resp) =>
            {
                var key = FirstNonEmpty(req.key, req.keyword);
                // Gốc không lọc org; API ép thêm OrganizeId.
                resp.data = _gysSupplierRepo.IQueryable(p =>
                    p.zt == ((int)Enumzt.Enable).ToString() && p.OrganizeId == Org(req)
                    && (string.IsNullOrEmpty(key) || p.py.Contains(key) || p.name.Contains(key))
                    && (p.supplierType == null || p.supplierType == 2)).ToList();
            });
        }

        [HttpPost]
        [Route("ExpiredStorage")]
        public ContentResult ExpiredStorage([FromBody] ExpiredStorageRequest par)
        {
            return Run(par, nameof(ExpiredStorage), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _storageDmnService.SelectStorageDetail(pagination, CurrentKfId(), Org(req),
                    FirstNonEmpty(req.keyWord, req.keyword), req.lb, req.kzbz,
                    FirstNonEmpty(req.wzzt, req.zt), req.xslkc, req.mxyx, true);
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("GenerateRkdh")]
        public ContentResult GenerateRkdh([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(GenerateRkdh), (req, resp) =>
            {
                var pdh = ReceiptNo(EnumOutOrInStorageBillType.Wbrk);
                resp.data = new { pdh = pdh, message = pdh };
            });
        }

        [HttpPost]
        [Route("StorageIOMode")]
        public ContentResult StorageIOMode([FromBody] StorageIOModeRequest par)
        {
            return Run(par, nameof(StorageIOMode), (req, resp) =>
            {
                resp.data = _wzCrkfsRepo.IQueryable(p =>
                    p.zt == ((int)Enumzt.Enable).ToString() && p.crkbz == req.crkbz).ToList();
            });
        }

        [HttpPost]
        [Route("SaveInStorage")]
        public ContentResult SaveInStorage([FromBody] CrkdjSubmitRequest par)
        {
            return Run(par, nameof(SaveInStorage), (req, resp) =>
            {
                resp.data = SubmitCrkdj(req, (crkdj, mx) =>
                {
                    crkdj.auditState = ((int)EnumAuditState.Waiting).ToString();
                    return _storageApp.InStorageSubmit(crkdj, mx);
                });
            });
        }

        [HttpPost]
        [Route("TempInStorage")]
        public ContentResult TempInStorage([FromBody] CrkdjSubmitRequest par)
        {
            return Run(par, nameof(TempInStorage), (req, resp) =>
            {
                resp.data = SubmitCrkdj(req, (crkdj, mx) =>
                {
                    crkdj.auditState = ((int)EnumAuditState.Temporary).ToString();
                    return _storageApp.InStorageSubmit(crkdj, mx);
                });
            });
        }

        [HttpPost]
        [Route("NewCkdh")]
        public ContentResult NewCkdh([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(NewCkdh), (req, resp) =>
            {
                resp.data = new { pdh = ReceiptNo(EnumOutOrInStorageBillType.Wbck) };
            });
        }

        [HttpPost]
        [Route("FphAndGys")]
        public ContentResult FphAndGys([FromBody] HerpKeywordRequest par)
        {
            return Run(par, nameof(FphAndGys), (req, resp) =>
            {
                resp.data = _kfCrkdjDmnService.GetFphAndGysInfo(
                    FirstNonEmpty(req.keyWord, req.keyword, req.key), CurrentKfId(), Org(req));
            });
        }

        [HttpPost]
        [Route("SaveOutStorage")]
        public ContentResult SaveOutStorage([FromBody] CrkdjSubmitRequest par)
        {
            return Run(par, nameof(SaveOutStorage), (req, resp) =>
            {
                resp.data = SubmitCrkdj(req, (crkdj, mx) => _storageApp.OutStorageSubmit(crkdj, mx));
            });
        }

        [HttpPost]
        [Route("NewZjckdh")]
        public ContentResult NewZjckdh([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(NewZjckdh), (req, resp) =>
            {
                resp.data = new { pdh = ReceiptNo(EnumOutOrInStorageBillType.Zjck) };
            });
        }

        [HttpPost]
        [Route("BrothersOrChildren")]
        public ContentResult BrothersOrChildren([FromBody] HerpKeywordRequest par)
        {
            return Run(par, nameof(BrothersOrChildren), (req, resp) =>
            {
                resp.data = _kfWarehouseRepo.GetBrothersOrChildren(CurrentKfId(), Org(req),
                    FirstNonEmpty(req.keyword, req.keyWord, req.key));
            });
        }

        [HttpPost]
        [Route("SaveDirectDelivery")]
        public ContentResult SaveDirectDelivery([FromBody] CrkdjSubmitRequest par)
        {
            return Run(par, nameof(SaveDirectDelivery), (req, resp) =>
            {
                resp.data = SubmitCrkdj(req, (crkdj, mx) => _storageApp.DirectDeliverySubmit(crkdj, mx));
            });
        }

        [HttpPost]
        [Route("NewNbthdh")]
        public ContentResult NewNbthdh([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(NewNbthdh), (req, resp) =>
            {
                resp.data = new { pdh = ReceiptNo(EnumOutOrInStorageBillType.Nbth) };
            });
        }

        [HttpPost]
        [Route("SaveDeliveryOfReturn")]
        public ContentResult SaveDeliveryOfReturn([FromBody] CrkdjSubmitRequest par)
        {
            return Run(par, nameof(SaveDeliveryOfReturn), (req, resp) =>
            {
                resp.data = SubmitCrkdj(req, (crkdj, mx) => _storageApp.DeliveryOfReturnSubmit(crkdj, mx));
            });
        }

        [HttpPost]
        [Route("ParentOrBrothers")]
        public ContentResult ParentOrBrothers([FromBody] HerpKeywordRequest par)
        {
            return Run(par, nameof(ParentOrBrothers), (req, resp) =>
            {
                resp.data = _kfWarehouseRepo.GetParentOrBrothers(CurrentKfId(), Org(req),
                    FirstNonEmpty(req.keyword, req.keyWord, req.key));
            });
        }

        [HttpPost]
        [Route("NewCkzksdh")]
        public ContentResult NewCkzksdh([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(NewCkzksdh), (req, resp) =>
            {
                resp.data = new { pdh = ReceiptNo(EnumOutOrInStorageBillType.chukuzhikeshi) };
            });
        }

        [HttpPost]
        [Route("DeptByKf")]
        public ContentResult DeptByKf([FromBody] HerpKeywordRequest par)
        {
            return Run(par, nameof(DeptByKf), (req, resp) =>
            {
                resp.data = _relWarehouseDeptRepo.GetList(CurrentKfId(), Org(req),
                    FirstNonEmpty(req.keyword, req.keyWord, req.key) ?? "");
            });
        }

        [HttpPost]
        [Route("SaveDeliveryToDepartment")]
        public ContentResult SaveDeliveryToDepartment([FromBody] CrkdjSubmitRequest par)
        {
            return Run(par, nameof(SaveDeliveryToDepartment), (req, resp) =>
            {
                var crkdj = req.crkdj;
                var crkdjmx = req.crkdjmx;
                if (crkdj == null || string.IsNullOrWhiteSpace(crkdj.Pdh))
                    throw Fail("Số phiếu không được để trống");
                if (crkdjmx == null || crkdjmx.Count == 0)
                    throw Fail("Chi tiết phiếu không được để trống");
                ForceCrkdjIdentity(req, crkdj, crkdjmx);
                var result = new DeliveryToDepartmentProcess(
                    new DjInfDTO { crkdj = crkdj, crkdjmx = crkdjmx },
                    _kfKcxxDmnService, _kfCrkdjDmnService).Process();
                if (result.IsSucceed)
                    _storageDmnService.SynchWz(crkdj.Pdh, UserCode(req), Org(req));
                if (!result.IsSucceed) throw Fail(result.ResultMsg);
                resp.data = new { message = "Thao tác thành công", pdh = crkdj.Pdh };
            });
        }

        [HttpPost]
        [Route("NewKsSldh")]
        public ContentResult NewKsSldh([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(NewKsSldh), (req, resp) =>
            {
                resp.data = new { pdh = ReceiptNo(EnumOutOrInStorageBillType.kssl) };
            });
        }

        [HttpPost]
        [Route("SubmitDepartmentApply")]
        public ContentResult SubmitDepartmentApply([FromBody] DepartmentApplyRequest par)
        {
            return Run(par, nameof(SubmitDepartmentApply), (req, resp) =>
            {
                if (req.sld != null)
                {
                    req.sld.OrganizeId = Org(req);
                    req.sld.CreatorCode = UserCode(req);
                }
                if (req.sldmx != null)
                {
                    foreach (var mx in req.sldmx)
                    {
                        // KfApplyOrderDetailEntity không có cột OrganizeId.
                        mx.CreatorCode = UserCode(req);
                    }
                }
                var result = _applyBillApp.SubmitDepartmentApply(req.sld, req.sldmx, Org(req));
                if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
                resp.data = new { message = "Thao tác thành công", pdh = req.sld?.sldh, sldh = req.sld?.sldh };
            });
        }

        [HttpPost]
        [Route("SubmitApplyOutStock")]
        public ContentResult SubmitApplyOutStock([FromBody] ApplyOutStockRequest par)
        {
            return Run(par, nameof(SubmitApplyOutStock), (req, resp) =>
            {
                // dot-476: SubmitApplyOutStock lọc dòng theo điều kiện
                // bmdwsysl >= xfsl && sl >= bmdwsysl và bỏ qua nhóm kho không
                // còn dòng nào; nếu MỌI dòng đều bị lọc thì không chứng từ
                // nào được tạo nhưng kết quả vẫn rỗng (= thành công giả).
                // Chặn rõ trường hợp không ghi dòng nào; trường hợp một phần
                // dòng đủ điều kiện giữ nguyên hành vi lọc của gốc.
                if (req.ckmx == null || req.ckmx.Count == 0)
                    throw Fail("Chi tiết xuất kho không được để trống!");
                if (!req.ckmx.Any(p => p != null && p.bmdwsysl >= p.xfsl && p.sl >= p.bmdwsysl))
                    throw Fail("Không có chi tiết phiếu lĩnh nào đủ điều kiện phát hàng, vui lòng tải lại dữ liệu và thử lại");
                var result = _applyBillApp.SubmitApplyOutStock(req.ckmx, Org(req), UserCode(req));
                if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
                resp.data = Ok("Thao tác thành công");
            });
        }

        /// <summary>Số phiếu mới — ReceiptNoHelper của StorageController web
        /// gốc (prefix viết tắt tiếng Việt + yyyyMMddHHmmss).</summary>
        private static string ReceiptNo(EnumOutOrInStorageBillType type)
        {
            string prefix;
            switch (type)
            {
                case EnumOutOrInStorageBillType.Wbrk: prefix = "NKN"; break;
                case EnumOutOrInStorageBillType.Wbck: prefix = "XKN"; break;
                case EnumOutOrInStorageBillType.Zjck: prefix = "XKTT"; break;
                case EnumOutOrInStorageBillType.Nbth: prefix = "TLNB"; break;
                case EnumOutOrInStorageBillType.Bsby: prefix = "BHBT"; break;
                case EnumOutOrInStorageBillType.chukuzhikeshi: prefix = "XKDK"; break;
                case EnumOutOrInStorageBillType.kssl: prefix = "KL"; break;
                default: prefix = type.ToString().ToUpperInvariant(); break;
            }
            return prefix + DateTime.Now.ToString("yyyyMMddHHmmss");
        }

        private void ForceCrkdjIdentity(CrkdjSubmitRequest req, KfCrkdjEntity crkdj, List<KfCrkmxEntity> crkdjmx)
        {
            crkdj.OrganizeId = Org(req);
            crkdj.CreatorCode = UserCode(req);
            if (crkdjmx != null)
            {
                foreach (var mx in crkdjmx)
                {
                    // KfCrkmxEntity không có cột OrganizeId (theo phiếu chính).
                    mx.CreatorCode = UserCode(req);
                }
            }
        }

        private object SubmitCrkdj(CrkdjSubmitRequest req,
            Func<KfCrkdjEntity, KfCrkmxEntity[], string> submit)
        {
            var crkdj = req.crkdj;
            var crkdjmx = req.crkdjmx;
            if (crkdj == null || string.IsNullOrWhiteSpace(crkdj.Pdh))
                throw Fail("Số phiếu không được để trống");
            if (crkdjmx == null || crkdjmx.Count == 0)
                throw Fail("Chi tiết phiếu không được để trống");
            ForceCrkdjIdentity(req, crkdj, crkdjmx);
            var result = submit(crkdj, crkdjmx.ToArray());
            if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
            return new { message = "Thao tác thành công", pdh = crkdj.Pdh };
        }

        #endregion

        #region ApplyBill (ApplyBillController)

        [HttpPost]
        [Route("ApplyBillQuery")]
        public ContentResult ApplyBillQuery([FromBody] ApplyBillQueryRequest par)
        {
            return Run(par, nameof(ApplyBillQuery), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _applyOrderDmnService.SelectApplyBillInfo(pagination, req.pdh,
                    req.applyType ?? 0, req.applyProcess ?? 0,
                    StartDate(req.kssj), EndDate(req.jssj), Org(req));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("ApplyBillQueryV2")]
        public ContentResult ApplyBillQueryV2([FromBody] ApplyBillQueryV2Request par)
        {
            return Run(par, nameof(ApplyBillQueryV2), (req, resp) =>
            {
                if (string.IsNullOrWhiteSpace(req.applyProcesses))
                    throw Fail("Trạng thái lĩnh khả chọn không được để trống");
                var applyProcessList = new List<int>();
                foreach (var ap in req.applyProcesses.Split(','))
                {
                    if (int.TryParse(ap, out var apInt) && apInt > 0)
                        applyProcessList.Add(apInt);
                }
                var pagination = Page(req.page, req.rows);
                var result = _applyOrderDmnService.SelectApplyBillInfo(pagination, req.pdh,
                    req.applyType ?? 0, req.applyProcess ?? 0,
                    StartDate(req.kssj), EndDate(req.jssj), Org(req),
                    CurrentKfId(), applyProcessList);
                if (result != null && !string.IsNullOrWhiteSpace(req.slbm))
                    result = result.ToList().FindAll(p => p.rkbmId == req.slbm);
                resp.data = Paged(result, pagination);
            });
        }

        [HttpPost]
        [Route("ApplyBillDetailBySldh")]
        public ContentResult ApplyBillDetailBySldh([FromBody] ApplyBillDetailBySldhRequest par)
        {
            return Run(par, nameof(ApplyBillDetailBySldh), (req, resp) =>
            {
                resp.data = _applyOrderDmnService.SelectApplyBillDetail(
                    FirstNonEmpty(req.sldId, req.id), Org(req));
            });
        }

        [HttpPost]
        [Route("ApplyBillDetail")]
        public ContentResult ApplyBillDetail([FromBody] ApplyBillDetailRequest par)
        {
            return Run(par, nameof(ApplyBillDetail), (req, resp) =>
            {
                var sldIds = TokenToCsv(req.sldIds);
                resp.data = string.IsNullOrWhiteSpace(sldIds)
                    ? (object)new List<VApplyBillDetailEntity>()
                    : _applyOrderDmnService.SelectApplyBillDetailBySldhs(sldIds, Org(req));
            });
        }

        #endregion

        #region OutOrInStorageBill (OutOrInStorageBillController)

        [HttpPost]
        [Route("ReceiptApproval")]
        public ContentResult ReceiptApproval([FromBody] ReceiptApprovalRequest par)
        {
            return Run(par, nameof(ReceiptApproval), (req, resp) =>
            {
                if (req.dto == null) throw Fail("Dữ liệu duyệt phiếu không được để trống");
                req.dto.OrganizeId = Org(req);
                // dot-476: quy trình duyệt dispatch theo dto.djlx mà không
                // đối chiếu loại phiếu thật, và hủy duyệt nhập kho ngoài
                // (Wbrk + Cancelled) chỉ ghi khi phiếu đang Adopt — phiếu
                // lưu tạm/trạng thái lạ rơi qua mọi nhánh, không ghi dòng
                // nào nhưng vẫn trả thành công. Đối chiếu phiếu thật
                // (cùng điều kiện Validata của quy trình) trước khi duyệt:
                // loại phiếu lệch -> fail rõ thay vì chạy sai quy trình;
                // hủy duyệt Wbrk ngoài Adopt/Waiting/Refuse/Cancelled (ba
                // trạng thái sau đã có thông điệp fail riêng ở quy trình)
                // -> fail rõ thay vì thành công giả. Phiếu không tồn tại
                // vẫn để quy trình trả "Không tìm thấy phiếu" như cũ.
                var dj = _crkdjRepo.FindEntity(p => p.Id == req.dto.djId
                    && p.zt == ((int)Enumzt.Enable).ToString() && p.OrganizeId == Org(req));
                if (dj != null && dj.djlx != req.dto.djlx)
                    throw Fail("Loại phiếu không khớp với phiếu đã chỉ định, vui lòng tải lại dữ liệu và thử lại");
                if (dj != null
                    && req.dto.djlx == (int)EnumOutOrInStorageBillType.Wbrk
                    && req.dto.shzt == ((int)EnumAuditState.Cancelled).ToString()
                    && dj.auditState != ((int)EnumAuditState.Adopt).ToString()
                    && dj.auditState != ((int)EnumAuditState.Waiting).ToString()
                    && dj.auditState != ((int)EnumAuditState.Refuse).ToString()
                    && dj.auditState != ((int)EnumAuditState.Cancelled).ToString())
                    throw Fail("Trạng thái phiếu hiện tại không cho phép hủy duyệt, vui lòng tải lại dữ liệu và thử lại");
                var result = _outOrInStorageBillApprovalApp.Approval(req.dto);
                if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("UpdateReceiptFph")]
        public ContentResult UpdateReceiptFph([FromBody] UpdateReceiptFphRequest par)
        {
            return Run(par, nameof(UpdateReceiptFph), (req, resp) =>
            {
                if (_crkmxRepo.UpdateFph(req.crkmxId, req.fph) <= 0)
                    throw Fail("Sửa số hóa đơn thất bại");
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("BackToTemporary")]
        public ContentResult BackToTemporary([FromBody] BackToTemporaryRequest par)
        {
            return Run(par, nameof(BackToTemporary), (req, resp) =>
            {
                var result = _crkdjRepo.BackToTemporary(req.crkId);
                if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("ReceiptMain")]
        public ContentResult ReceiptMain([FromBody] ReceiptMainRequest par)
        {
            return Run(par, nameof(ReceiptMain), (req, resp) =>
            {
                var from = string.IsNullOrWhiteSpace(req.from) ? "query" : req.from;
                var allUseableDjlx = new[]
                {
                    ((int)EnumOutOrInStorageBillType.Wbrk).ToString(),
                    ((int)EnumOutOrInStorageBillType.Wbck).ToString(),
                    ((int)EnumOutOrInStorageBillType.Zjck).ToString(),
                    ((int)EnumOutOrInStorageBillType.Slck).ToString(),
                    ((int)EnumOutOrInStorageBillType.Nbth).ToString(),
                    ((int)EnumOutOrInStorageBillType.chukuzhikeshi).ToString()
                };
                switch (from)
                {
                    case "query":
                        if (CurrentKfLevel() != 1)
                        {
                            allUseableDjlx = new[]
                            {
                                ((int)EnumOutOrInStorageBillType.Zjck).ToString(),
                                ((int)EnumOutOrInStorageBillType.Slck).ToString(),
                                ((int)EnumOutOrInStorageBillType.Nbth).ToString(),
                                ((int)EnumOutOrInStorageBillType.chukuzhikeshi).ToString()
                            };
                        }
                        break;
                    case "approval":
                        allUseableDjlx = CurrentKfLevel() != 1 ? new[]
                            {
                                ((int)EnumOutOrInStorageBillType.Zjck).ToString(),
                                ((int)EnumOutOrInStorageBillType.Slck).ToString(),
                                ((int)EnumOutOrInStorageBillType.Nbth).ToString()
                            }
                            : new[]
                            {
                                ((int)EnumOutOrInStorageBillType.Wbrk).ToString(),
                                ((int)EnumOutOrInStorageBillType.Wbck).ToString(),
                                ((int)EnumOutOrInStorageBillType.Zjck).ToString(),
                                ((int)EnumOutOrInStorageBillType.Nbth).ToString()
                            };
                        break;
                }
                var param = req.param ?? new CrkdjSearchParamDTO();
                param.organizeId = Org(req);
                if (param.kssj == default(DateTime)) param.kssj = new DateTime(1900, 1, 1);
                if (param.jssj == default(DateTime)) param.jssj = new DateTime(2999, 12, 31);
                var pagination = Page(req.page, req.rows);
                var rows = _kfCrkdjDmnService.GetCrkdjMainList(pagination, param,
                    allUseableDjlx, CurrentKfId(), from);
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("ReceiptDetail")]
        public ContentResult ReceiptDetail([FromBody] ReceiptDetailRequest par)
        {
            return Run(par, nameof(ReceiptDetail), (req, resp) =>
            {
                resp.data = _kfCrkdjDmnService.GetCrkdjmxList(
                    FirstNonEmpty(req.crkId, req.id), Org(req));
            });
        }

        [HttpPost]
        [Route("CommonAuditState")]
        public ContentResult CommonAuditState([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(CommonAuditState), (req, resp) =>
            {
                resp.data = new object[]
                {
                    new { id = "", text = "==Tất cả==" },
                    new { id = ((int)EnumAuditState.Waiting).ToString(), text = Desc(EnumAuditState.Waiting) },
                    new { id = ((int)EnumAuditState.Adopt).ToString(), text = Desc(EnumAuditState.Adopt) },
                    new { id = ((int)EnumAuditState.Refuse).ToString(), text = Desc(EnumAuditState.Refuse) },
                    new { id = ((int)EnumAuditState.Cancelled).ToString(), text = Desc(EnumAuditState.Cancelled) },
                };
            });
        }

        [HttpPost]
        [Route("CrkmxByDeliveryNo")]
        public ContentResult CrkmxByDeliveryNo([FromBody] CrkmxByDeliveryNoRequest par)
        {
            return Run(par, nameof(CrkmxByDeliveryNo), (req, resp) =>
            {
                resp.data = _kfCrkdjDmnService.SelectCrkmxByDeliveryNo(
                    req.deliveryNo, req.djh, CurrentKfId(), Org(req), req.gysId);
            });
        }

        [HttpPost]
        [Route("DeleteTemporaryCrkdj")]
        public ContentResult DeleteTemporaryCrkdj([FromBody] DeleteTemporaryCrkdjRequest par)
        {
            return Run(par, nameof(DeleteTemporaryCrkdj), (req, resp) =>
            {
                if (req.dto == null) throw Fail("Dữ liệu phiếu nháp không được để trống");
                var result = _kfCrkdjDmnService.DeleteCrkdj(req.dto.djId);
                if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("TemporaryCrkmx")]
        public ContentResult TemporaryCrkmx([FromBody] TemporaryCrkmxRequest par)
        {
            return Run(par, nameof(TemporaryCrkmx), (req, resp) =>
            {
                resp.data = _kfCrkdjDmnService.SelectCrkmxByDeliveryNo(
                    req.deliveryNo, req.djh, CurrentKfId(), Org(req));
            });
        }

        #endregion

        #region PriceAdjustment (PriceAdjustmentController)

        [HttpPost]
        [Route("SubmitPriceRequest")]
        public ContentResult SubmitPriceRequest([FromBody] SubmitPriceRequestRequest par)
        {
            return Run(par, nameof(SubmitPriceRequest), (req, resp) =>
            {
                var param = req.param;
                if (param == null || string.IsNullOrWhiteSpace(param.productId))
                    throw Fail("Vui lòng chọn vật tư!");
                if (_wzProductRepo.FindEntity(p => p.Id == param.productId && p.OrganizeId == Org(req)) == null)
                    throw Fail("Không tìm thấy vật tư đã chỉ định");
                if (param.lsj <= 0) throw Fail("Giá bán lẻ không được để trống!");
                if (param.lsj == param.ylsj) throw Fail("Giá bán buôn không được giống giá gốc!");
                if (string.IsNullOrWhiteSpace(param.tzwj)) throw Fail("Văn bản thực hiện không được để trống!");
                if (!string.IsNullOrWhiteSpace(param.dwmc) && Encoding.Default.GetBytes(param.dwmc).Length > 10)
                    throw Fail("Đơn vị không được vượt quá 10 ký tự");
                if (Encoding.Default.GetBytes(param.tzwj).Length > 30)
                    throw Fail("Tên tệp không được vượt quá 30 ký tự");
                if (param.zxsj < Constants.MinDateTime) throw Fail("Thời gian thực hiện không được để trống!");
                if (_wzPriceAdjustmentRepo.GetUnexecutedList(param.productId, Org(req)).Any())
                    throw Fail("Vật tư này đã có đơn xin điều chỉnh giá (chưa thực hiện), vui lòng thực hiện đơn đã gửi trước!");

                var entity = new WzPriceAdjustmentEntity
                {
                    lsj = param.lsj,
                    OrganizeId = Org(req),
                    productId = param.productId,
                    zhyz = param.zhyz,
                    dwmc = param.dwmc,
                    shzt = ((int)EnumTjShzt.Waiting).ToString(),
                    tzczy = UserCode(req),
                    shczy = null,
                    tzsj = DateTime.Now,
                    tzwj = param.tzwj,
                    warehouseId = CurrentKfId(),
                    xglx = "tj",
                    zt = ((int)Enumzt.Enable).ToString(),
                    zxbz = ((int)EnumTjZxbz.Not).ToString(),
                    ylsj = param.ylsj,
                    zxsj = param.zxsj,
                    CreatorCode = UserCode(req),
                };
                entity.Create(true);
                if (string.IsNullOrWhiteSpace(entity.wztjId)) entity.wztjId = Guid.NewGuid().ToString();
                if (_wzPriceAdjustmentRepo.Insert(entity) <= 0)
                    throw Fail("Lưu thông tin điều chỉnh giá thất bại");
                resp.data = new { message = "Thao tác thành công", id = entity.wztjId };
            });
        }

        [HttpPost]
        [Route("PriceApprovalList")]
        public ContentResult PriceApprovalList([FromBody] PriceApprovalListRequest par)
        {
            return Run(par, nameof(PriceApprovalList), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _wzPriceAdjustmentDmnService.GetPriceAdjustmentList(pagination,
                    req.inputCode, req.shzt, Org(req), ((int)EnumTjZxbz.Not).ToString());
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("PriceApproval")]
        public ContentResult PriceApproval([FromBody] PriceApprovalRequest par)
        {
            return Run(par, nameof(PriceApproval), (req, resp) =>
            {
                var idList = TokenToStringList(req.ids);
                if (idList.Count == 0) throw Fail("Chưa lấy được dữ liệu cần thao tác");
                if (req.operationType != ((int)EnumTjShzt.Audited).ToString()
                    && req.operationType != ((int)EnumTjShzt.Refuse).ToString()
                    && req.operationType != ((int)EnumTjShzt.Revoke).ToString())
                    throw Fail("Thao tác không hợp lệ");
                var result = _wzPriceAdjustmentDmnService.Approval(
                    idList, req.operationType, UserCode(req), Org(req));
                if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("PriceExecute")]
        public ContentResult PriceExecute([FromBody] PriceExecuteRequest par)
        {
            return Run(par, nameof(PriceExecute), (req, resp) =>
            {
                var result = _adjustPriceApp.AdjustPriceExecute(TokenToCsv(req.ids));
                if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("PriceHistory")]
        public ContentResult PriceHistory([FromBody] PriceHistoryRequest par)
        {
            return Run(par, nameof(PriceHistory), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _wzPriceAdjustmentDmnService.GetPriceAdjustmentHistoryList(pagination,
                    req.inputCode, Org(req), StartDate(req.startTime), EndDate(req.endTime), CurrentKfId());
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("PriceProfitLoss")]
        public ContentResult PriceProfitLoss([FromBody] PriceProfitLossRequest par)
        {
            return Run(par, nameof(PriceProfitLoss), (req, resp) =>
            {
                var param = req.param ?? new PriceAdjustmentProfitLossDTO();
                param.kfList = new List<string>();
                param.organizeId = Org(req);
                var kfList = Constants.CurrentKf.kfList;
                if (kfList != null && kfList.Count > 0)
                {
                    kfList.ForEach(p =>
                    {
                        param.kfList.Add("'" + (p.kfId ?? "").Replace("'", "''") + "'");
                    });
                }
                var pagination = Page(req.page, req.rows);
                var rows = _wzPriceAdjustmentDmnService.GetPriceAdjustmentProfitLoss(pagination, param);
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("CurrentUserKfList")]
        public ContentResult CurrentUserKfList([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(CurrentUserKfList), (req, resp) =>
            {
                resp.data = Constants.CurrentKf.kfList ?? new List<KfInfoModel>();
            });
        }

        #endregion

        #region ProfitAndLoss (ProfitAndLossController)

        [HttpPost]
        [Route("SyyyList")]
        public ContentResult SyyyList([FromBody] SyyyListRequest par)
        {
            return Run(par, nameof(SyyyList), (req, resp) =>
            {
                var kw = (FirstNonEmpty(req.keyWord, req.keyword) ?? "").Trim();
                var all = _kcSyyyRepo.FindList(p => "" == kw || (p.syyy != null && p.syyy.Contains(kw)));
                resp.data = PagedList(all, Page(req.page, req.rows));
            });
        }

        [HttpPost]
        [Route("SyyyInfo")]
        public ContentResult SyyyInfo([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(SyyyInfo), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                resp.data = _kcSyyyRepo.FindEntity(p => p.Id == id);
            });
        }

        [HttpPost]
        [Route("SyyySubmit")]
        public ContentResult SyyySubmit([FromBody] SyyySubmitRequest par)
        {
            return Run(par, nameof(SyyySubmit), (req, resp) =>
            {
                var entity = req.entity;
                if (entity == null) throw Fail("Thông tin nguyên nhân không được để trống");
                if (string.IsNullOrWhiteSpace(entity.syyy)) throw Fail("Nguyên nhân lãi lỗ bắt buộc");
                if (Encoding.Default.GetBytes(entity.syyy).Length > 100)
                    throw Fail("Nguyên nhân lãi lỗ không được vượt quá 100 ký tự");
                if (string.IsNullOrWhiteSpace(entity.sybz)
                    || (entity.sybz != ((int)EnumSybz.Loss).ToString()
                        && entity.sybz != ((int)EnumSybz.Profit).ToString()))
                    throw Fail("Dấu hiệu lãi lỗ không hợp lệ");
                var keyWord = FirstNonEmpty(req.keyValue, req.keyWord);
                var isEdit = !string.IsNullOrWhiteSpace(keyWord);
                entity.zt = NormFlag(entity.zt, isEdit, "1");
                entity.CreatorCode = UserCode(req);
                if (_kcSyyyRepo.SubmitForm(entity, keyWord) <= 0)
                    throw Fail("Thao tác thất bại");
                resp.data = new { message = "Thao tác thành công", id = isEdit ? keyWord : entity.Id };
            });
        }

        [HttpPost]
        [Route("SyyyDelete")]
        public ContentResult SyyyDelete([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(SyyyDelete), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                Require(id, "Mã nguyên nhân không được để trống");
                if (_kcSyyyRepo.FindEntity(p => p.Id == id) == null) throw Fail("Xóa thất bại");
                if (_kcSyyyRepo.DeleteSyyyById(id) <= 0) throw Fail("Xóa thất bại");
                resp.data = Ok("Xóa thành công");
            });
        }

        [HttpPost]
        [Route("LossReasonList")]
        public ContentResult LossReasonList([FromBody] LossReasonListRequest par)
        {
            return Run(par, nameof(LossReasonList), (req, resp) =>
            {
                var sybz = req.sybz ?? "";
                resp.data = _kcSyyyRepo.IQueryable(p =>
                    p.zt == ((int)Enumzt.Enable).ToString() && (p.sybz == sybz || "" == sybz)).ToList();
            });
        }

        [HttpPost]
        [Route("LossProfitList")]
        public ContentResult LossProfitList([FromBody] LossProfitListRequest par)
        {
            return Run(par, nameof(LossProfitList), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _kcSyxxDmnService.SelectLossAndProditInfoList(pagination,
                    req.param ?? new LossAndProditSearchDTO(), CurrentKfId(), Org(req));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("GenerateLossDjh")]
        public ContentResult GenerateLossDjh([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(GenerateLossDjh), (req, resp) =>
            {
                var djh = ReceiptNo(EnumOutOrInStorageBillType.Bsby);
                resp.data = new { djh = djh, pdh = djh };
            });
        }

        [HttpPost]
        [Route("ZrrList")]
        public ContentResult ZrrList([FromBody] ZrrListRequest par)
        {
            return Run(par, nameof(ZrrList), (req, resp) =>
            {
                // Gốc bỏ qua inputCode, trả toàn bộ nhân viên của tổ chức.
                resp.data = _sysUserDmnService.GetStaffListByOrg(Org(req));
            });
        }

        [HttpPost]
        [Route("LossProfitSubmit")]
        public ContentResult LossProfitSubmit([FromBody] LossProfitSubmitRequest par)
        {
            return Run(par, nameof(LossProfitSubmit), (req, resp) =>
            {
                var result = _stockInventoryApp.LossAndProfitSubmit(req.plist,
                    FirstNonEmpty(req.warehouseId, CurrentKfId()));
                if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
                resp.data = Ok("Thao tác thành công");
            });
        }

        #endregion

        #region StockInventory (StockInventoryController)

        [HttpPost]
        [Route("InventoryDates")]
        public ContentResult InventoryDates([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(InventoryDates), (req, resp) =>
            {
                resp.data = _stockInventoryDmnService.GetPdSj(
                    FirstNonEmpty(req.warehouseId, CurrentKfId()), Org(req));
            });
        }

        [HttpPost]
        [Route("StartInventory")]
        public ContentResult StartInventory([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(StartInventory), (req, resp) =>
            {
                var result = _stockInventoryApp.StartInventory(
                    FirstNonEmpty(req.warehouseId, CurrentKfId()), Org(req));
                resp.data = new { message = "Thao tác thành công", inventory = result };
            });
        }

        [HttpPost]
        [Route("InventoryQueryList")]
        public ContentResult InventoryQueryList([FromBody] InventoryQueryRequest par)
        {
            return Run(par, nameof(InventoryQueryList), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = req.param == null || req.param.pdId <= 0
                    ? null
                    : _stockInventoryDmnService.QueryInventoryInfoList(pagination, req.param, CurrentKfId(), Org(req));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("InventoryQueryNoPc")]
        public ContentResult InventoryQueryNoPc([FromBody] InventoryQueryRequest par)
        {
            return Run(par, nameof(InventoryQueryNoPc), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = req.param == null || req.param.pdId <= 0
                    ? null
                    : _stockInventoryDmnService.QueryInventoryInfoListNoPc(pagination, req.param, CurrentKfId(), Org(req));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("SaveInventory")]
        public ContentResult SaveInventory([FromBody] SaveInventoryRequest par)
        {
            return Run(par, nameof(SaveInventory), (req, resp) =>
            {
                List<SaveInventoryDTO> list;
                if (req.resultObjArr == null || req.resultObjArr.Type == JTokenType.Null)
                {
                    list = new List<SaveInventoryDTO>();
                }
                else if (req.resultObjArr.Type == JTokenType.String)
                {
                    var json = req.resultObjArr.ToString();
                    list = string.IsNullOrWhiteSpace(json)
                        ? new List<SaveInventoryDTO>()
                        : JsonConvert.DeserializeObject<List<SaveInventoryDTO>>(json)
                            ?? new List<SaveInventoryDTO>();
                }
                else
                {
                    list = req.resultObjArr.ToObject<List<SaveInventoryDTO>>()
                        ?? new List<SaveInventoryDTO>();
                }
                _stockInventoryApp.SaveInventoryInfo(list, req.pdId, req.noPc);
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("CancelInventory")]
        public ContentResult CancelInventory([FromBody] InventoryPdRequest par)
        {
            return Run(par, nameof(CancelInventory), (req, resp) =>
            {
                _stockInventoryApp.CancelInventory(req.pdId);
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("EndInventory")]
        public ContentResult EndInventory([FromBody] InventoryPdRequest par)
        {
            return Run(par, nameof(EndInventory), (req, resp) =>
            {
                _stockInventoryApp.EndInventory(req.pdId);
                if ("1".Equals(req.autoCarryDown))
                {
                    var carryOverResult = _kcKcjzDmnService.CarryOverProduct(
                        CurrentKfId(), Org(req), UserCode(req));
                    if (!string.IsNullOrWhiteSpace(carryOverResult))
                        throw Fail(carryOverResult);
                }
                resp.data = Ok("Thao tác thành công");
            });
        }

        #endregion

        #region StockCarryOver (StockCarryOverController)

        [HttpPost]
        [Route("CarryLsjzDate")]
        public ContentResult CarryLsjzDate([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(CarryLsjzDate), (req, resp) =>
            {
                resp.data = _kcKcjzRepo.GetlsjzDateTime(CurrentKfId(), Org(req));
            });
        }

        [HttpPost]
        [Route("CarryJzJssjDate")]
        public ContentResult CarryJzJssjDate([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(CarryJzJssjDate), (req, resp) =>
            {
                var list = _kcKcjzRepo.GetlsjzDateTime(CurrentKfId(), Org(req));
                list.Insert(0, new SelectVo { value = "", text = "Hiện tại" });
                resp.data = list;
            });
        }

        [HttpPost]
        [Route("LastCarryTime")]
        public ContentResult LastCarryTime([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(LastCarryTime), (req, resp) =>
            {
                var lastCarryTime = _kcKcjzRepo.GetLastJzData(CurrentKfId(), Org(req));
                resp.data = new
                {
                    message = lastCarryTime == null ? "" : lastCarryTime.jzsj.ToString(Constants.DateTimeFormat),
                    jzsj = lastCarryTime == null ? "" : lastCarryTime.jzsj.ToString(Constants.DateTimeFormat),
                };
            });
        }

        [HttpPost]
        [Route("CarryOverDetail")]
        public ContentResult CarryOverDetail([FromBody] CarryOverDetailRequest par)
        {
            return Run(par, nameof(CarryOverDetail), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _kcKcjzDmnService.SelectCarryOverDetail(pagination, req.jzsj,
                    FirstNonEmpty(req.keyWork, req.keyWord), CurrentKfId(), Org(req));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("CarryOverProduct")]
        public ContentResult CarryOverProduct([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(CarryOverProduct), (req, resp) =>
            {
                var ret = _kcKcjzDmnService.CarryOverProduct(CurrentKfId(), Org(req), UserCode(req));
                if (!string.IsNullOrWhiteSpace(ret)) throw Fail("Kết chuyển thất bại");
                resp.data = Ok("Thao tác thành công");
            });
        }

        #endregion

        #region PSIStatistics (PSIStatisticsController)

        [HttpPost]
        [Route("PsiStatistics")]
        public ContentResult PsiStatistics([FromBody] PsiStatisticsRequest par)
        {
            return Run(par, nameof(PsiStatistics), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _kcKcjzDmnService.GetPsiStatistics(pagination,
                    req.param ?? new PsiStatisticsDTO(), CurrentKfId(), Org(req));
                resp.data = Paged(rows, pagination);
            });
        }

        #endregion
    }
}
