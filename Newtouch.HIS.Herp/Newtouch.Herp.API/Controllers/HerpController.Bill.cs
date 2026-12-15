using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.Herp.API.Requests;
using Newtouch.Herp.Domain.Entity.VEntity;
using Newtouch.Herp.Infrastructure.Common;
using Newtouch.Herp.Infrastructure.Enum;

namespace Newtouch.Herp.API.Controllers
{
    /// <summary>
    /// dot-146 (tiếp): PurchasingPlan / PurchasingOrder — copy-adapt thân
    /// action web gốc, OrganizeId/UserCode/DepartmentCode từ envelope.
    /// </summary>
    public partial class HerpController
    {
        #region PurchasingPlan (PurchasingPlanController)

        [HttpPost]
        [Route("NewPlanBillNo")]
        public ContentResult NewPlanBillNo([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(NewPlanBillNo), (req, resp) =>
            {
                var cgdh = ReceiptNoManage.GetNewReceiptNo(Desc(EnumOutOrInStorageBillType.purchasingPlan));
                resp.data = new { cgdh = cgdh, pdh = cgdh };
            });
        }

        [HttpPost]
        [Route("SubmitFillPlan")]
        public ContentResult SubmitFillPlan([FromBody] SubmitFillPlanRequest par)
        {
            return Run(par, nameof(SubmitFillPlan), (req, resp) =>
            {
                var pp = req.pp;
                if (pp == null) throw Fail("Thông tin chính kế hoạch mua sắm không được để trống");
                pp.rkbmCode = pp.rkbmCode ?? req.deptCode;
                pp.cgdh = pp.cgdh ?? ReceiptNoManage.GetNewReceiptNo(Desc(EnumOutOrInStorageBillType.purchasingPlan));
                pp.zt = ((int)Enumzt.Enable).ToString();
                pp.OrganizeId = Org(req);
                pp.CreatorCode = UserCode(req);
                if (req.ppmx != null)
                {
                    foreach (var mx in req.ppmx)
                    {
                        // CgPurchaseOrderDetailEntity không có cột OrganizeId.
                        mx.CreatorCode = UserCode(req);
                    }
                }
                var result = _purchasingPlanApp.SubmitFillPurchasingPlan(pp, req.ppmx, UserCode(req), Org(req));
                if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
                resp.data = new { message = "Thao tác thành công", cgdh = pp.cgdh };
            });
        }

        [HttpPost]
        [Route("CheckTemporaryBill")]
        public ContentResult CheckTemporaryBill([FromBody] PlanCgdhRequest par)
        {
            return Run(par, nameof(CheckTemporaryBill), (req, resp) =>
            {
                var entity = new Newtouch.Herp.Domain.Entity.CgPurchaseOrderEntity();
                var result = _purchasingPlanApp.CheckIsAuditRefuseOrTemporaryBill(req.cgdh, Org(req), ref entity);
                if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
                resp.data = new { message = "Thao tác thành công", entity = entity };
            });
        }

        [HttpPost]
        [Route("AuditPlan")]
        public ContentResult AuditPlan([FromBody] AuditPlanRequest par)
        {
            return Run(par, nameof(AuditPlan), (req, resp) =>
            {
                var result = _purchasingPlanApp.SubmitAuditPurchasingPlan(
                    req.cgdh, req.auditState, req.remarks, Org(req), UserCode(req));
                if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("PlanInfo")]
        public ContentResult PlanInfo([FromBody] PlanInfoRequest par)
        {
            return Run(par, nameof(PlanInfo), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _cgPurchaseOrderDmnService.SelectPurchaseOrder(pagination, req.cgdh,
                    StartDate(req.kssj), EndDate(req.jssj), req.auditState ?? -1, UserCode(req), Org(req));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("AdoptPlanInfo")]
        public ContentResult AdoptPlanInfo([FromBody] AdoptPlanInfoRequest par)
        {
            return Run(par, nameof(AdoptPlanInfo), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _cgPurchaseOrderDmnService.SelectAdoptPurchasingPlanInfo(pagination,
                    req.cgdh, FirstNonEmpty(req.deptCode, par.deptCode),
                    StartDate(req.kssj), EndDate(req.jssj), Org(req));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("AuditPlanInfo")]
        public ContentResult AuditPlanInfo([FromBody] PlanInfoRequest par)
        {
            return Run(par, nameof(AuditPlanInfo), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _cgPurchaseOrderDmnService.SelectPurchaseOrder(pagination, req.cgdh,
                    StartDate(req.kssj), EndDate(req.jssj), req.auditState ?? -1, UserCode(req), Org(req));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("PlanDetail")]
        public ContentResult PlanDetail([FromBody] PlanCgdhRequest par)
        {
            return Run(par, nameof(PlanDetail), (req, resp) =>
            {
                resp.data = PlanDetailList(req.cgdh, waiting: false, orgId: Org(req));
            });
        }

        [HttpPost]
        [Route("WaitingPlanDetail")]
        public ContentResult WaitingPlanDetail([FromBody] PlanCgdhRequest par)
        {
            return Run(par, nameof(WaitingPlanDetail), (req, resp) =>
            {
                resp.data = PlanDetailList(req.cgdh, waiting: true, orgId: Org(req));
            });
        }

        private List<VCgPurchaseOrderDetailEntity> PlanDetailList(string cgdh, bool waiting, string orgId)
        {
            var result = new List<VCgPurchaseOrderDetailEntity>();
            if (string.IsNullOrWhiteSpace(cgdh)) return result;
            foreach (var t in cgdh.Split(','))
            {
                if (string.IsNullOrWhiteSpace(t)) continue;
                result.AddRange(waiting
                    ? _cgPurchaseOrderDmnService.SelectWaitingPurchasePlanDetail(t, orgId)
                    : _cgPurchaseOrderDmnService.SelectPurchaseOrderDetail(t, orgId));
            }
            return result;
        }

        [HttpPost]
        [Route("AdoptWaitingPlanInfo")]
        public ContentResult AdoptWaitingPlanInfo([FromBody] AdoptPlanInfoRequest par)
        {
            return Run(par, nameof(AdoptWaitingPlanInfo), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _cgPurchaseOrderDmnService.SelectAdoptWaitingPurchasePlanInfo(pagination,
                    req.cgdh, FirstNonEmpty(req.deptCode, par.deptCode),
                    StartDate(req.kssj), EndDate(req.jssj), Org(req));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("CancelPlan")]
        public ContentResult CancelPlan([FromBody] PlanCgdhRequest par)
        {
            return Run(par, nameof(CancelPlan), (req, resp) =>
            {
                if (string.IsNullOrWhiteSpace(req.cgdh))
                    throw Fail("Số kế hoạch mua sắm không được để trống");
                var result = _purchasingPlanApp.CancelPurchasingPlan(req.cgdh, Org(req), UserCode(req));
                if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("SubmitPlan")]
        public ContentResult SubmitPlan([FromBody] PlanCgdhRequest par)
        {
            return Run(par, nameof(SubmitPlan), (req, resp) =>
            {
                var result = _purchasingPlanApp.SubmitPurchasingPlan(req.cgdh, Org(req));
                if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
                resp.data = Ok("Thao tác thành công");
            });
        }

        #endregion

        #region PurchasingOrder (PurchasingOrderController)

        [HttpPost]
        [Route("SubmitGeneratingOrder")]
        public ContentResult SubmitGeneratingOrder([FromBody] SubmitGeneratingOrderRequest par)
        {
            return Run(par, nameof(SubmitGeneratingOrder), (req, resp) =>
            {
                var result = _purchasingOrderApp.SubmitGeneratingPurchaseOrder(
                    req.cgmx, UserCode(req), Org(req), req.remark);
                if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("OrderInfo")]
        public ContentResult OrderInfo([FromBody] OrderInfoRequest par)
        {
            return Run(par, nameof(OrderInfo), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _cgOrderDmnService.SelectCgOrder(pagination, req.orderNo,
                    req.orderType ?? 0, req.orderProcess ?? 0, Org(req),
                    StartDate(req.kssj), EndDate(req.jssj));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("OrderDetailGroup")]
        public ContentResult OrderDetailGroup([FromBody] OrderNoRequest par)
        {
            return Run(par, nameof(OrderDetailGroup), (req, resp) =>
            {
                resp.data = _cgOrderDmnService.SelectCgOrderDetailGroupByCgdh(req.orderNo, Org(req));
            });
        }

        [HttpPost]
        [Route("OrderDetailNoCgdh")]
        public ContentResult OrderDetailNoCgdh([FromBody] OrderNoRequest par)
        {
            return Run(par, nameof(OrderDetailNoCgdh), (req, resp) =>
            {
                resp.data = _cgOrderDmnService.SelectCgOrderDetailNoCgdh(req.orderNo, Org(req));
            });
        }

        [HttpPost]
        [Route("TempOrderInfo")]
        public ContentResult TempOrderInfo([FromBody] TempOrderInfoRequest par)
        {
            return Run(par, nameof(TempOrderInfo), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _cgOrderDmnService.SelectCgOrder(pagination, req.orderNo,
                    (int)EnumOrderTypeHrp.TempOrder, (int)EnumOrderProcess.Waiting, Org(req),
                    StartDate(req.kssj), EndDate(req.jssj));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("AuditOrder")]
        public ContentResult AuditOrder([FromBody] AuditOrderRequest par)
        {
            return Run(par, nameof(AuditOrder), (req, resp) =>
            {
                var result = _purchasingOrderApp.SubmitAuditPurchasingOrder(
                    req.orderNo, req.orderType, req.remarks, UserCode(req), Org(req));
                if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("CgOrderView")]
        public ContentResult CgOrderView([FromBody] CgOrderViewRequest par)
        {
            return Run(par, nameof(CgOrderView), (req, resp) =>
            {
                resp.data = _cgOrderDmnService.SelectCgOrderView(
                    StartDate(req.kssj), EndDate(req.jssj), req.fph, req.orderNo, Org(req));
            });
        }

        [HttpPost]
        [Route("CgOrderDetail")]
        public ContentResult CgOrderDetail([FromBody] CgOrderDetailRequest par)
        {
            return Run(par, nameof(CgOrderDetail), (req, resp) =>
            {
                resp.data = _cgOrderDmnService.SelectCgOrderDetail(
                    FirstNonEmpty(req.subOrderNo, req.orderNo), Org(req));
            });
        }

        [HttpPost]
        [Route("CgOrderDetailImport")]
        public ContentResult CgOrderDetailImport([FromBody] CgOrderDetailRequest par)
        {
            return Run(par, nameof(CgOrderDetailImport), (req, resp) =>
            {
                resp.data = _cgOrderDmnService.SelectCgOrderDetailImport(
                    FirstNonEmpty(req.subOrderNo, req.orderNo), Org(req));
            });
        }

        [HttpPost]
        [Route("UpdateOrderFph")]
        public ContentResult UpdateOrderFph([FromBody] UpdateOrderFphRequest par)
        {
            return Run(par, nameof(UpdateOrderFph), (req, resp) =>
            {
                if (!string.IsNullOrWhiteSpace(req.fph)
                    && System.Text.Encoding.Default.GetBytes(req.fph).Length > 30)
                    throw Fail("Số hóa đơn không được vượt quá 30 ký tự");
                if (_cgOrderDmnService.PurchaseDdbhUpdate(req.subOrderNo, req.fph, UserCode(req)) <= 0)
                    throw Fail("Sửa số hóa đơn thất bại");
                resp.data = Ok("Thao tác thành công");
            });
        }

        #endregion
    }
}
