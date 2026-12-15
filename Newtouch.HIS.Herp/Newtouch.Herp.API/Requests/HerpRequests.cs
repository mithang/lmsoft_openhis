using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text.RegularExpressions;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using Newtouch.Herp.API.Common;
using Newtouch.Herp.Domain.DTO.InputDto;
using Newtouch.Herp.Domain.DTO.InputDto.Purchase;
using Newtouch.Herp.Domain.Entity;
using Newtouch.Herp.Domain.Entity.Purchase;
using Newtouch.Herp.Domain.Entity.VEntity;
using Newtouch.Herp.Domain.ValueObjects;
using Newtouch.Herp.Domain.ValueObjects.Purchase;

namespace Newtouch.Herp.API.Requests
{
    /// <summary>
    /// dot-146: request base cho api/Herp (parity 22 controller nghiệp vụ web
    /// .NET Herp). Kế thừa RequestBase gốc (AppId/Token/TokenType/Timestamp)
    /// + OrganizeId/identity do BFF (web-herp) truyền từ session đã kiểm
    /// chứng. GIỚI HẠN (ghi rõ theo contract dot-145): backend chỉ xác thực
    /// token dịch vụ svc-nextjs (Auth/GetToken TokenType=Herp) qua
    /// CommonExecute; OrganizeId/identity trong body được tin theo BFF —
    /// không có chữ ký riêng cho từng user. Mọi truy vấn/ghi theo key vẫn ép
    /// predicate OrganizeId (khi entity có cột này) để không IDOR chéo tổ
    /// chức, entity ghi ép OrganizeId/CreatorCode từ identity.
    /// warehouseId = kho hiện tại của user (Constants.CurrentKf của web gốc);
    /// trống thì backend suy kho đầu tiên của user như lúc đăng nhập web.
    /// userId (tùy chọn, ngoài contract tối thiểu): Sys_User.Id nếu BFF có.
    /// </summary>
    public class HerpRequestBase : RequestBase
    {
        // Tên property cố ý khác case với Identity.OrganizeId của token dịch
        // vụ: ApiControllerBase.MapIdentityToRequest map identity của token
        // (svc-nextjs, OrganizeId = TopOrganizeId) lên request theo đúng tên
        // property — nếu trùng tên "OrganizeId" nó sẽ ghi đè OrganizeId của
        // envelope BFF (org bệnh viện của session) bằng TopOrganizeId.
        // JSON vẫn là "OrganizeId" theo contract.
        [JsonProperty("OrganizeId")]
        public string organizeId { get; set; }
        public string userCode { get; set; }
        public string rygh { get; set; }
        public string userName { get; set; }
        public string deptCode { get; set; }
        public string deptName { get; set; }
        public string staffId { get; set; }
        public string warehouseId { get; set; }
        public string userId { get; set; }
    }

    /// <summary>Request chỉ có phân trang (page/rows, mặc định 1/20, tối đa 500).</summary>
    public class HerpPagedRequest : HerpRequestBase
    {
        public int? page { get; set; }
        public int? rows { get; set; }
    }

    /// <summary>Request theo khóa: nhận id/keyValue/keyWord (tên gốc từng action).</summary>
    public class HerpIdRequest : HerpRequestBase
    {
        public string id { get; set; }
        public string keyValue { get; set; }
        public string keyWord { get; set; }
    }

    /// <summary>Request theo từ khóa: nhận keyword/keyWord/key.</summary>
    public class HerpKeywordRequest : HerpRequestBase
    {
        public string keyword { get; set; }
        public string keyWord { get; set; }
        public string key { get; set; }
    }

    // ---- Product (ProductController) ----
    public class ProductListRequest : HerpPagedRequest
    {
        public string lb { get; set; }
        public string zt { get; set; }
        public string keyWord { get; set; }
        public string keyword { get; set; }
    }

    public class ProductSubmitRequest : HerpRequestBase
    {
        public VProductInfoEntity entity { get; set; }
        public string keyValue { get; set; }
    }

    public class CheckProductCodeRequest : HerpRequestBase
    {
        public string productCode { get; set; }
        public string keyValue { get; set; }
        public string keyWord { get; set; }
    }

    public class ProductDetailRequest : HerpRequestBase
    {
        public string keyword { get; set; }
        public string keyWord { get; set; }
        public string productId { get; set; }
    }

    public class ProductUnitsRequest : HerpRequestBase
    {
        public string productId { get; set; }
        public string keyword { get; set; }
        public string keyWord { get; set; }
    }

    public class ProductUnitListRequest : HerpRequestBase
    {
        public string id { get; set; }
        public string productId { get; set; }
        public string keyWord { get; set; }
    }

    public class ProductUnitSubmitRequest : HerpRequestBase
    {
        public ProductUnitRelVo rel { get; set; }
    }

    public class ProductUnitDeleteRequest : HerpRequestBase
    {
        public string relId { get; set; }
        public string id { get; set; }
    }

    public class ProductByTypeRequest : HerpRequestBase
    {
        public string typId { get; set; }
        public string typeId { get; set; }
    }

    // ---- ProductType / ProductUnit / ProductCrkfs ----
    public class TypeListRequest : HerpRequestBase
    {
        public string keyWord { get; set; }
        public string keyword { get; set; }
    }

    public class TypeSubmitRequest : HerpRequestBase
    {
        public WzTypeEntity entity { get; set; }
        public string keyValue { get; set; }
        public string keyWord { get; set; }
    }

    public class UnitListRequest : HerpPagedRequest
    {
        public string keyWord { get; set; }
        public string keyword { get; set; }
    }

    public class UnitSubmitRequest : HerpRequestBase
    {
        public WzUnitEntity entity { get; set; }
        public string keyValue { get; set; }
        public string keyWord { get; set; }
    }

    public class CrkfsListRequest : HerpPagedRequest
    {
        public string keyWord { get; set; }
        public string keyword { get; set; }
    }

    public class CrkfsSubmitRequest : HerpRequestBase
    {
        public WzCrkfsEntity entity { get; set; }
        public string keyValue { get; set; }
        public string keyWord { get; set; }
    }

    // ---- ProductSfxm ----
    public class SfxmRelListRequest : HerpPagedRequest
    {
        public string sfdlCode { get; set; }
        public string productTypeId { get; set; }
        public string zt { get; set; }
    }

    public class SfxmBySfdlRequest : HerpRequestBase
    {
        public string sfdlCode { get; set; }
    }

    public class SfxmRelSubmitRequest : HerpRequestBase
    {
        public string key { get; set; }
        public string keyValue { get; set; }
        public string zt { get; set; }
        public string productId { get; set; }
        public string sfxmCode { get; set; }
        public string sfxmmc { get; set; }
        public string sfdlCode { get; set; }
        public string sfdlmc { get; set; }
    }

    // ---- Supplier ----
    public class SupplierListRequest : HerpPagedRequest
    {
        public string keyWord { get; set; }
        public string keyword { get; set; }
    }

    public class SupplierSubmitRequest : HerpRequestBase
    {
        public GysSupplierEntity entity { get; set; }
        public string keyValue { get; set; }
        public string keyWord { get; set; }
    }

    public class ContactSubmitRequest : HerpRequestBase
    {
        public SupplierContactVO contact { get; set; }
    }

    // ---- Licence ----
    public class LicenceListRequest : HerpPagedRequest
    {
        public string keyWord { get; set; }
        public string keyword { get; set; }
        public string belongedId { get; set; }
        public string licenceTypeId { get; set; }
    }

    public class LicenceSubmitRequest : HerpRequestBase
    {
        public LicLicenceEntity entity { get; set; }
        public string keyValue { get; set; }
    }

    public class LicenceTypeListRequest : HerpPagedRequest
    {
        public string keyWord { get; set; }
        public string keyword { get; set; }
    }

    public class LicenceTypeSubmitRequest : HerpRequestBase
    {
        public LicLicenceTypeEntity entity { get; set; }
        public string keyValue { get; set; }
        public string keyWord { get; set; }
    }

    public class LicenceTypeSelectRequest : HerpRequestBase
    {
        public string belonged { get; set; }
        public string belongedId { get; set; }
    }

    public class LicenceBelongedListRequest : HerpPagedRequest
    {
        public string keyWord { get; set; }
        public string keyword { get; set; }
    }

    public class LicenceBelongedSubmitRequest : HerpRequestBase
    {
        public LicLicenceBelongedEntity entity { get; set; }
        public string keyValue { get; set; }
        public string keyWord { get; set; }
    }

    // ---- Warehouse ----
    public class WarehouseListRequest : HerpRequestBase
    {
        public string keyWord { get; set; }
        public string keyword { get; set; }
    }

    /// <summary>staffghs/departmentIds: chuỗi "a,b,c" như form web gốc hoặc
    /// mảng JSON — controller chuẩn hóa cả hai (JToken).</summary>
    public class WarehouseSubmitRequest : HerpRequestBase
    {
        public KfWarehouseEntity entity { get; set; }
        public JToken staffghs { get; set; }
        public JToken departmentIds { get; set; }
        public string keyValue { get; set; }
        public string keyWord { get; set; }
    }

    public class WarehouseTreeRequest : HerpRequestBase
    {
        public string keyWord { get; set; }
        public string keyword { get; set; }
        public string id { get; set; }
    }

    public class SyncProductListRequest : HerpPagedRequest
    {
        // warehouseId ở base (kho đích đồng bộ; envelope ghi đè nếu BFF đặt
        // kho hiện tại — xem báo cáo dot-146).
        public string keyWord { get; set; }
        public string keyword { get; set; }
        public string wzlb { get; set; }
    }

    public class ControlWzRequest : HerpRequestBase
    {
        public string relId { get; set; }
        public string op { get; set; }
    }

    public class FreshWhWzRelRequest : HerpRequestBase
    {
        public JToken productIds { get; set; }
        public int opereateType { get; set; }
    }

    public class KfWzUnitRequest : HerpRequestBase
    {
        public string relId { get; set; }
        public string id { get; set; }
    }

    public class UpdateKfWzUnitRequest : HerpRequestBase
    {
        public string relId { get; set; }
        public string unitId { get; set; }
    }

    public class WarehouseProductsRequest : HerpPagedRequest
    {
        public string keyWord { get; set; }
        public string keyword { get; set; }
        public string lb { get; set; }
        public string kzbz { get; set; }
        public string zt { get; set; }
        public string wzzt { get; set; }
    }

    // ---- Storage ----
    public class DeptStockListRequest : HerpRequestBase
    {
        public string key { get; set; }
        public string keyword { get; set; }
        public string gysId { get; set; }
        public string deliveryNo { get; set; }
    }

    public class StockByWarehouseRequest : HerpRequestBase
    {
        public string key { get; set; }
        public string keyword { get; set; }
    }

    public class ProductJurisdictionRequest : HerpRequestBase
    {
        public string targetDepartment { get; set; }
        public string productId { get; set; }
    }

    public class DeptStockPageRequest : HerpPagedRequest
    {
        public string key { get; set; }
        public string keyword { get; set; }
    }

    public class StockByGysRequest : HerpRequestBase
    {
        public string key { get; set; }
        public string keyword { get; set; }
        public string deliveryNo { get; set; }
        public string gysId { get; set; }
    }

    /// <summary>Tham số gốc GetWarehouseStorage của StorageController.</summary>
    public class WarehouseStorageRequest : HerpPagedRequest
    {
        public string keyWord { get; set; }
        public string keyword { get; set; }
        public string lb { get; set; }
        public string kzbz { get; set; }
        public string zt { get; set; }
        public string wzzt { get; set; }
        public string xslkc { get; set; }
        public string ygq { get; set; }
        public string mxyx { get; set; }
        public string kccg { get; set; }
    }

    public class WarehouseStorageDetailRequest : HerpRequestBase
    {
        public string proId { get; set; }
        public string productId { get; set; }
        public string zt { get; set; }
    }

    public class UpdateKcxxZtRequest : HerpRequestBase
    {
        public string proId { get; set; }
        public string productId { get; set; }
        public string ph { get; set; }
        public string pc { get; set; }
        public string zt { get; set; }
    }

    public class ProductBatchRequest : HerpRequestBase
    {
        public string proId { get; set; }
        public string productId { get; set; }
        public string gysId { get; set; }
        public string deliveryNo { get; set; }
        public string keyword { get; set; }
        public string keyWord { get; set; }
    }

    public class StorageSupplierListRequest : HerpRequestBase
    {
        public string key { get; set; }
        public string keyword { get; set; }
    }

    /// <summary>Tham số gốc GetExpiredStorageDetail của StorageController.</summary>
    public class ExpiredStorageRequest : HerpPagedRequest
    {
        public string keyWord { get; set; }
        public string keyword { get; set; }
        public string lb { get; set; }
        public string kzbz { get; set; }
        public string zt { get; set; }
        public string wzzt { get; set; }
        public string xslkc { get; set; }
        public string mxyx { get; set; }
    }

    public class StorageIOModeRequest : HerpRequestBase
    {
        public string crkbz { get; set; }
    }

    /// <summary>Phiếu nhập/xuất kho: crkdj + crkdjmx[] đúng entity gốc.</summary>
    public class CrkdjSubmitRequest : HerpRequestBase
    {
        public KfCrkdjEntity crkdj { get; set; }
        public List<KfCrkmxEntity> crkdjmx { get; set; }
    }

    public class DepartmentApplyRequest : HerpRequestBase
    {
        public KfApplyOrderEntity sld { get; set; }
        public List<KfApplyOrderDetailEntity> sldmx { get; set; }
    }

    public class ApplyOutStockRequest : HerpRequestBase
    {
        public List<VApplyBillDetailEntity> ckmx { get; set; }
    }

    // ---- ApplyBill ----
    public class ApplyBillQueryRequest : HerpPagedRequest
    {
        public string kssj { get; set; }
        public string jssj { get; set; }
        public string pdh { get; set; }
        public int? applyType { get; set; }
        public int? applyProcess { get; set; }
    }

    public class ApplyBillQueryV2Request : HerpPagedRequest
    {
        public string kssj { get; set; }
        public string jssj { get; set; }
        public string pdh { get; set; }
        public int? applyType { get; set; }
        public int? applyProcess { get; set; }
        public string slbm { get; set; }
        public string applyProcesses { get; set; }
    }

    public class ApplyBillDetailBySldhRequest : HerpRequestBase
    {
        public string sldId { get; set; }
        public string id { get; set; }
    }

    /// <summary>sldIds: chuỗi "a,b,c" như gốc hoặc mảng JSON.</summary>
    public class ApplyBillDetailRequest : HerpRequestBase
    {
        public JToken sldIds { get; set; }
    }

    // ---- OutOrInStorageBill ----
    public class ReceiptApprovalRequest : HerpRequestBase
    {
        public BillApprovalDTO dto { get; set; }
    }

    public class UpdateReceiptFphRequest : HerpRequestBase
    {
        public long crkmxId { get; set; }
        public string fph { get; set; }
    }

    public class BackToTemporaryRequest : HerpRequestBase
    {
        public long crkId { get; set; }
    }

    public class ReceiptMainRequest : HerpPagedRequest
    {
        public CrkdjSearchParamDTO param { get; set; }
        public string from { get; set; }
    }

    public class ReceiptDetailRequest : HerpRequestBase
    {
        public string crkId { get; set; }
        public string id { get; set; }
    }

    public class CrkmxByDeliveryNoRequest : HerpRequestBase
    {
        public string deliveryNo { get; set; }
        public string gysId { get; set; }
        public string djh { get; set; }
    }

    public class DeleteTemporaryCrkdjRequest : HerpRequestBase
    {
        public BillApprovalDTO dto { get; set; }
    }

    public class TemporaryCrkmxRequest : HerpRequestBase
    {
        public string deliveryNo { get; set; }
        public string djh { get; set; }
    }

    // ---- PurchasingPlan ----
    public class SubmitFillPlanRequest : HerpRequestBase
    {
        public CgPurchaseOrderEntity pp { get; set; }
        public List<CgPurchaseOrderDetailEntity> ppmx { get; set; }
    }

    public class PlanCgdhRequest : HerpRequestBase
    {
        public string cgdh { get; set; }
    }

    public class AuditPlanRequest : HerpRequestBase
    {
        public string cgdh { get; set; }
        public int auditState { get; set; }
        public string remarks { get; set; }
    }

    public class PlanInfoRequest : HerpPagedRequest
    {
        public string cgdh { get; set; }
        public string kssj { get; set; }
        public string jssj { get; set; }
        public int? auditState { get; set; }
    }

    public class AdoptPlanInfoRequest : HerpPagedRequest
    {
        public string cgdh { get; set; }
        // Lọc theo khoa nhận; trùng tên deptCode của envelope (BFF ghi đè
        // bằng khoa của user) — xem báo cáo dot-146.
        public new string deptCode { get; set; }
        public string kssj { get; set; }
        public string jssj { get; set; }
    }

    // ---- PurchasingOrder ----
    public class SubmitGeneratingOrderRequest : HerpRequestBase
    {
        public List<VCgPurchaseOrderDetailEntity> cgmx { get; set; }
        public string remark { get; set; }
    }

    public class OrderInfoRequest : HerpPagedRequest
    {
        public string orderNo { get; set; }
        public int? orderType { get; set; }
        public int? orderProcess { get; set; }
        public string kssj { get; set; }
        public string jssj { get; set; }
    }

    public class OrderNoRequest : HerpRequestBase
    {
        public string orderNo { get; set; }
    }

    public class TempOrderInfoRequest : HerpPagedRequest
    {
        public string orderNo { get; set; }
        public string kssj { get; set; }
        public string jssj { get; set; }
    }

    public class AuditOrderRequest : HerpRequestBase
    {
        public string orderNo { get; set; }
        public int orderType { get; set; }
        public string remarks { get; set; }
    }

    public class CgOrderViewRequest : HerpRequestBase
    {
        public string kssj { get; set; }
        public string jssj { get; set; }
        public string fph { get; set; }
        public string orderNo { get; set; }
    }

    public class CgOrderDetailRequest : HerpRequestBase
    {
        public string subOrderNo { get; set; }
        public string orderNo { get; set; }
    }

    public class UpdateOrderFphRequest : HerpRequestBase
    {
        public string subOrderNo { get; set; }
        public string fph { get; set; }
    }

    // ---- PriceAdjustment ----
    public class SubmitPriceRequestRequest : HerpRequestBase
    {
        public SubmitPriceAdjustmentRequestDTO param { get; set; }
    }

    public class PriceApprovalListRequest : HerpPagedRequest
    {
        public string inputCode { get; set; }
        public string shzt { get; set; }
    }

    /// <summary>ids: chuỗi "a,b,c" như gốc hoặc mảng JSON.</summary>
    public class PriceApprovalRequest : HerpRequestBase
    {
        public JToken ids { get; set; }
        public string operationType { get; set; }
    }

    public class PriceExecuteRequest : HerpRequestBase
    {
        public JToken ids { get; set; }
    }

    public class PriceHistoryRequest : HerpPagedRequest
    {
        public string inputCode { get; set; }
        public string startTime { get; set; }
        public string endTime { get; set; }
    }

    public class PriceProfitLossRequest : HerpPagedRequest
    {
        public PriceAdjustmentProfitLossDTO param { get; set; }
    }

    // ---- ProfitAndLoss ----
    public class SyyyListRequest : HerpPagedRequest
    {
        public string keyWord { get; set; }
        public string keyword { get; set; }
    }

    public class SyyySubmitRequest : HerpRequestBase
    {
        public KcSyyyEntity entity { get; set; }
        public string keyValue { get; set; }
        public string keyWord { get; set; }
    }

    public class LossReasonListRequest : HerpRequestBase
    {
        public string sybz { get; set; }
    }

    public class LossProfitListRequest : HerpPagedRequest
    {
        public LossAndProditSearchDTO param { get; set; }
    }

    public class ZrrListRequest : HerpRequestBase
    {
        public string inputCode { get; set; }
    }

    public class LossProfitSubmitRequest : HerpRequestBase
    {
        public List<LossAndProditSubmitDTO> plist { get; set; }
        // warehouseId ở base (kho báo hỏng/thừa).
    }

    // ---- StockInventory / StockCarryOver / PSIStatistics ----
    public class InventoryQueryRequest : HerpPagedRequest
    {
        public InventorySearchDTO param { get; set; }
    }

    /// <summary>resultObjArr: mảng JSON hoặc chuỗi JSON như form web gốc.</summary>
    public class SaveInventoryRequest : HerpRequestBase
    {
        public JToken resultObjArr { get; set; }
        public long pdId { get; set; }
        public string noPc { get; set; }
    }

    public class InventoryPdRequest : HerpRequestBase
    {
        public long pdId { get; set; }
        public string autoCarryDown { get; set; }
    }

    public class CarryOverDetailRequest : HerpPagedRequest
    {
        public string jzsj { get; set; }
        public string keyWork { get; set; }
        public string keyWord { get; set; }
    }

    public class PsiStatisticsRequest : HerpPagedRequest
    {
        public PsiStatisticsDTO param { get; set; }
    }

    // ---- Purchase ----
    public class PurchaseGridRequest : HerpPagedRequest
    {
        public string kssj { get; set; }
        public string jssj { get; set; }
        public int? ddzt { get; set; }
    }

    public class PurchaseIdRequest : HerpRequestBase
    {
        public string cgId { get; set; }
        public string id { get; set; }
    }

    public class PurchaseStateRequest : HerpRequestBase
    {
        public string cgId { get; set; }
        public int ddzt { get; set; }
    }

    public class SubmitPurchaseRequest : HerpRequestBase
    {
        public PurchaseEntity entity { get; set; }
        public List<PurchaseDetailEntity> detail { get; set; }
        public string keyValue { get; set; }
    }

    public class BillGridRequest : HerpRequestBase
    {
        public string qybm { get; set; }
        public string fpmxbhcxtj { get; set; }
    }

    public class BillAcceptRequest : HerpRequestBase
    {
        public PurchaseMainYY132 main { get; set; }
    }

    public class DeliveryGridRequest : HerpRequestBase
    {
        public string qybm { get; set; }
        public string psmxbhcxtj { get; set; }
    }

    public class DeliveryAcceptRequest : HerpRequestBase
    {
        public PurchaseDeliveryVO vo { get; set; }
    }

    public class PurchaseStoreRequest : HerpRequestBase
    {
        public string cgId { get; set; }
        public string keyword { get; set; }
    }

    public class BillPayGridRequest : HerpRequestBase
    {
        public PurchaseMainYY157 main { get; set; }
    }

    public class BillPayAcceptRequest : HerpRequestBase
    {
        public PurchaseMainYY133 main { get; set; }
    }

    public class LocationSubmitRequest : HerpRequestBase
    {
        public PurchaseLocationEntity entity { get; set; }
    }

    public class LocationDeleteRequest : HerpRequestBase
    {
        public string id { get; set; }
        public int psdzt { get; set; }
        public string czlx { get; set; }
    }

    /// <summary>YY query: yy = "151"/"152"/... (hoặc "YY151"), main là object
    /// tự do, controller deserialize vào đúng DTO gốc theo yy.</summary>
    public class YyQueryRequest : HerpRequestBase
    {
        public string yy { get; set; }
        public JObject main { get; set; }
    }

    // ---- ReturnedMaterials ----
    public class ReturnedGridRequest : HerpPagedRequest
    {
        public string kssj { get; set; }
        public string jssj { get; set; }
    }

    public class ReturnedIdRequest : HerpRequestBase
    {
        public string thId { get; set; }
        public string id { get; set; }
    }

    public class ReturnedStateRequest : HerpRequestBase
    {
        public string thId { get; set; }
        public int thdzt { get; set; }
    }

    public class SubmitReturnedRequest : HerpRequestBase
    {
        public ReturnedEntity entity { get; set; }
        public List<ReturnedDetailEntity> detail { get; set; }
        public string keyValue { get; set; }
    }
}

namespace Newtouch.Herp.API.Converters
{
    /// <summary>
    /// dot-146: converter ngày JSON cho Herp.API (mirror EMR.API dot-145 /
    /// Sett.API / CIS.API). Newtonsoft mặc định parse chuỗi ngày theo
    /// InvariantCulture nên "01/10/2024" bị đọc nhầm MM/dd; converter thử
    /// dd/MM/yyyy (giao diện Việt Nam) trước, rồi ISO yyyy-MM-dd (contract
    /// frontend gửi), rồi MM/dd/yyyy (dạng binder cũ chấp nhận).
    /// Chỉ tác động deserialization của MVC input formatter; response đi qua
    /// ApiControllerBase.CreateResponse (JsonConvert settings riêng).
    /// </summary>
    public class ViDateTimeJsonConverter : JsonConverter<DateTime>
    {
        internal static readonly string[] DateFormats = new[]
        {
            "dd/MM/yyyy", "d/M/yyyy", "dd/M/yyyy", "d/MM/yyyy",
            "dd/MM/yyyy HH:mm:ss", "d/M/yyyy H:mm:ss", "dd/MM/yyyy H:mm:ss", "d/M/yyyy HH:mm:ss",
            "dd/MM/yyyy HH:mm", "d/M/yyyy H:mm",
            "yyyy-MM-dd", "yyyy-M-d", "yyyy-MM", "yyyy", "yyyyMM",
            "yyyy-MM-dd HH:mm:ss", "yyyy-M-d H:mm:ss", "yyyy-MM-dd H:mm:ss", "yyyy-M-d HH:mm:ss",
            "yyyy-MM-dd HH:mm", "yyyy-M-d H:mm",
            "yyyy-MM-ddTHH:mm:ss", "yyyy-MM-ddTHH:mm",
            "MM/dd/yyyy", "M/d/yyyy", "MM/d/yyyy", "M/dd/yyyy",
            "MM/dd/yyyy HH:mm:ss", "M/d/yyyy H:mm:ss", "MM/dd/yyyy H:mm:ss", "M/d/yyyy HH:mm:ss",
            "MM/dd/yyyy HH:mm", "M/d/yyyy H:mm",
            "HH:mm:ss", "H:mm:ss", "HH:mm", "H:mm",
        };

        public override DateTime ReadJson(JsonReader reader, Type objectType, DateTime existingValue, bool hasExistingValue, JsonSerializer serializer)
        {
            if (reader.TokenType == JsonToken.Null)
            {
                throw new JsonSerializationException("Cannot convert null value to System.DateTime.");
            }
            if (reader.TokenType == JsonToken.Date)
            {
                return (DateTime)reader.Value;
            }
            var value = reader.Value == null ? null : reader.Value.ToString();
            if (string.IsNullOrWhiteSpace(value))
            {
                throw new JsonSerializationException("Cannot convert empty value to System.DateTime.");
            }
            value = Regex.Replace(value.Trim(), @"\s+", " ");
            if (DateTime.TryParseExact(value, DateFormats, CultureInfo.InvariantCulture,
                    DateTimeStyles.None, out var parsed))
            {
                return parsed;
            }
            throw new JsonSerializationException($"Could not convert string to DateTime: {value}.");
        }

        public override void WriteJson(JsonWriter writer, DateTime value, JsonSerializer serializer)
        {
            writer.WriteValue(value.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture));
        }
    }

    /// <summary>Nullable: null/chuỗi rỗng = null (field ngày trống của form
    /// nghĩa là không lọc), còn lại như <see cref="ViDateTimeJsonConverter"/>.</summary>
    public class ViNullableDateTimeJsonConverter : JsonConverter<DateTime?>
    {
        private static readonly ViDateTimeJsonConverter Inner = new ViDateTimeJsonConverter();

        public override DateTime? ReadJson(JsonReader reader, Type objectType, DateTime? existingValue, bool hasExistingValue, JsonSerializer serializer)
        {
            if (reader.TokenType == JsonToken.Null)
            {
                return null;
            }
            if (reader.TokenType == JsonToken.String
                && string.IsNullOrWhiteSpace(reader.Value as string))
            {
                return null;
            }
            return Inner.ReadJson(reader, typeof(DateTime), default(DateTime), false, serializer);
        }

        public override void WriteJson(JsonWriter writer, DateTime? value, JsonSerializer serializer)
        {
            if (value == null)
            {
                writer.WriteNull();
                return;
            }
            Inner.WriteJson(writer, value.Value, serializer);
        }
    }
}
