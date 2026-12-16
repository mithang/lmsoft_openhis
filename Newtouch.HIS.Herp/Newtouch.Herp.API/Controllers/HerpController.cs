using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Globalization;
using System.Linq;
using System.Reflection;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using Newtouch.Herp.API.Common;
using Newtouch.Herp.API.Requests;
using Newtouch.Herp.Application.Interface;
using Newtouch.Herp.Domain.Entity;
using Newtouch.Herp.Domain.Entity.Product;
using Newtouch.Herp.Domain.Entity.VEntity;
using Newtouch.Herp.Domain.IDomainServices;
using Newtouch.Herp.Domain.IRepository;
using Newtouch.Herp.Domain.ValueObjects;
using Newtouch.Herp.Infrastructure;
using Newtouch.Herp.Infrastructure.Enum;
using Newtouch.Herp.Infrastructure.ExException;
using Newtouch.Herp.Infrastructure.Model;
using NewtouchHIS.Lib.Base.Extension;
using NewtouchHIS.Lib.Base.Model;
using NewtouchHIS.Lib.Base.Utilities;
using NewtouchHIS.Lib.Framework.Operator;
using LibFailedException = NewtouchHIS.Lib.Base.Exceptions.FailedException;
using ResponseResultCode = Newtouch.Herp.API.Common.ResponseResultCode;

namespace Newtouch.Herp.API.Controllers
{
    /// <summary>
    /// dot-146: API bọc đúng logic 22 controller nghiệp vụ web .NET Herp gốc
    /// (Areas/*/Controllers + Home) cho web-herp (Next.js) qua BFF.
    /// POST api/Herp/&lt;ActionName&gt;, token dịch vụ svc-nextjs
    /// (Auth/GetToken TokenType=Herp) kiểm bởi CommonExecute, envelope
    /// {code:10000,msg,data}; list phân trang data={rows,total,page,records},
    /// list thường data=[...], object data={...}, ghi data={message,...}.
    /// Lỗi nghiệp vụ (Error của web gốc / FailedException domain) -> FAIL
    /// (code 40004) với sub_msg tiếng Việt như gốc.
    ///
    /// AN TOÀN / GIỚI HẠN:
    /// - OrganizeId/identity lấy từ body do BFF truyền (session đã kiểm chứng
    ///   phía BFF); backend chỉ xác thực token dịch vụ — không có chữ ký
    ///   từng user (contract dot-145).
    /// - Mọi Find/Delete/Update theo key kèm predicate OrganizeId khi entity
    ///   có cột này (danh mục dùng chung wz_type/wz_unit/wz_crkfs/lic_*Type/
    ///   lic_*Belonged/kc_syyy không có OrganizeId trong schema gốc nên chỉ
    ///   kiểm tồn tại, đúng gốc); entity ghi ép OrganizeId + CreatorCode từ
    ///   identity, không tin client.
    /// - Domain Herp gốc đọc OperatorProvider.GetCurrent() (cookie->Redis) và
    ///   Constants.CurrentKf (kho hiện tại theo user) ở nhiều App/DmnService.
    ///   Mỗi request, controller seed ngữ cảnh đó TỪ ENVELOPE: ghi operator
    ///   vào Redis dưới token GUID ngẫu nhiên + đặt cookie vào request phía
    ///   server (không set response cookie, xóa key Redis sau request), và
    ///   SetCurrentKf theo warehouseId của envelope (trống -> kho đầu tiên
    ///   của user như lúc đăng nhập web; level/kfList suy từ DB). Đây không
    ///   phải phiên đăng nhập: token seed không bao giờ rời server.
    /// - Upload file/ảnh (Licence UploadFile, Product UploadImag): dot-164
    ///   có action multipart riêng (HerpController.Upload.cs) bọc đúng app
    ///   gốc; PurchaseUpload* gọi hệ thống ngoài YY vẫn KHÔNG giả lập.
    ///   entity.imageUrl/fileUrl giữ nguyên giá trị client gửi (đường dẫn
    ///   đã có), không ghi đè rỗng như web khi không chọn file.
    /// </summary>
    [ApiController]
    [Route("api/Herp")]
    [DefaultAuthorize]
    public partial class HerpController : ApiControllerBase<HerpController>
    {
        private readonly IWzProductDmnService _wzProductDmnService;
        private readonly IProductApp _productApp;
        private readonly IWzProductRepo _wzProductRepo;
        private readonly IRelProductUnitRepo _relProductUnitRepo;
        private readonly IWzTypeRepo _wzTypeRepo;
        private readonly IProductTypeApp _productTypeApp;
        private readonly IWzUnitRepo _wzUnitRepo;
        private readonly IWzUnitApp _wzUnitApp;
        private readonly IWzCrkfsRepo _wzCrkfsRepo;
        private readonly IWzCrkfsApp _wzCrkfsApp;
        private readonly IBaseDataDmnService _baseDataDmnService;
        private readonly IRelProductAndsfxmApp _relProductAndsfxmApp;
        private readonly IRelProductAndsfxmDmnService _relProductAndsfxmDmnService;
        private readonly IRelProductAndsfxmRepo _relProductAndsfxmRepo;
        private readonly IGysSupplierRepo _gysSupplierRepo;
        private readonly IGysContactsRepo _gysContactsRepo;
        private readonly IGysSupplierDmnService _gysSupplierDmnService;
        private readonly ISupplierApp _supplierApp;
        private readonly ILicLicenceBelongedRepo _licLicenceBelongedRepo;
        private readonly ILicLicenceDmnService _licLicenceDmnService;
        private readonly ILicLicenceTypeRepo _licLicenceTypeRepo;
        private readonly ILicLicenceRepo _licLicenceRepo;
        private readonly ISysDepartmentRepo _sysDepartmentRepo;
        private readonly IRelWarehouseDeptRepo _relWarehouseDeptRepo;
        private readonly ISysStaffRepo _sysStaffRepo;
        private readonly IRelWarehouseUserRepo _relWarehouseUserRepo;
        private readonly IWarehouseApp _warehouseApp;
        private readonly IWarehouseDmnService _warehouseDmnService;
        private readonly IKfWarehouseRepo _kfWarehouseRepo;
        private readonly IRelProductWarehouseRepo _relProductWarehouseRepo;
        private readonly ISysUserDmnService _sysUserDmnService;
        private readonly IKfCrkdjDmnService _kfCrkdjDmnService;
        private readonly IStorageManageDmnService _storageDmnService;
        private readonly IStorageApp _storageApp;
        private readonly IKfKcxxRepo _kfKcxxRepo;
        private readonly IApplyBillApp _applyBillApp;
        private readonly IKfKcxxDmnService _kfKcxxDmnService;
        private readonly IKfApplyOrderDmnService _applyOrderDmnService;
        private readonly IKfCrkdjRepo _crkdjRepo;
        private readonly IKfCrkmxRepo _crkmxRepo;
        private readonly IOutOrInStorageBillApprovalApp _outOrInStorageBillApprovalApp;
        private readonly IPurchasingPlanApp _purchasingPlanApp;
        private readonly ICgPurchaseOrderDmnService _cgPurchaseOrderDmnService;
        private readonly IPurchasingOrderApp _purchasingOrderApp;
        private readonly ICgOrderDmnService _cgOrderDmnService;
        private readonly IWzPriceAdjustmentRepo _wzPriceAdjustmentRepo;
        private readonly IWzPriceAdjustmentDmnService _wzPriceAdjustmentDmnService;
        private readonly IAdjustPriceApp _adjustPriceApp;
        private readonly IKcSyyyRepo _kcSyyyRepo;
        private readonly IKcSyxxDmnService _kcSyxxDmnService;
        private readonly IStockInventoryApp _stockInventoryApp;
        private readonly IStockInventoryDmnService _stockInventoryDmnService;
        private readonly IKcKcjzDmnService _kcKcjzDmnService;
        private readonly IKcKcjzRepo _kcKcjzRepo;
        private readonly Newtouch.Herp.Domain.IRepository.Purchase.IPurchaseRepo _purchaseRepo;
        private readonly Newtouch.Herp.Domain.IRepository.Purchase.IPurchaseDetailRepo _purchaseDetailRepo;
        private readonly Newtouch.Herp.Domain.IDomainServices.Purchase.IPurchaseDmnService _purchaseDmnService;
        private readonly Newtouch.Herp.Domain.IDomainServices.Purchase.ISunPurchaseDmnService _sunPurchaseDmnService;
        private readonly Newtouch.Herp.Domain.IRepository.Purchase.IPurchaseLocationRepo _purchaseLocationRepo;
        private readonly Newtouch.Herp.Domain.IRepository.Purchase.IPurchaseBillRepo _purchaseBillRepo;
        private readonly Newtouch.Herp.Domain.IRepository.Purchase.IReturnedRepo _returnedRepo;
        private readonly Newtouch.Herp.Domain.IRepository.Purchase.IReturnedDetailRepo _returnedDetailRepo;
        private readonly IHomeApp _homeApp;
        private readonly ISysConfigRepo _sysConfigRepo;
        private readonly ILicLicenceApp _licLicenceApp;

        public HerpController(IUserIdentityResolver<Newtouch.Herp.API.Common.Identity> userIdentityResolver,
            IWzProductDmnService wzProductDmnService, IProductApp productApp,
            IWzProductRepo wzProductRepo, IRelProductUnitRepo relProductUnitRepo,
            IWzTypeRepo wzTypeRepo, IProductTypeApp productTypeApp,
            IWzUnitRepo wzUnitRepo, IWzUnitApp wzUnitApp,
            IWzCrkfsRepo wzCrkfsRepo, IWzCrkfsApp wzCrkfsApp,
            IBaseDataDmnService baseDataDmnService, IRelProductAndsfxmApp relProductAndsfxmApp,
            IRelProductAndsfxmDmnService relProductAndsfxmDmnService, IRelProductAndsfxmRepo relProductAndsfxmRepo,
            IGysSupplierRepo gysSupplierRepo, IGysContactsRepo gysContactsRepo,
            IGysSupplierDmnService gysSupplierDmnService, ISupplierApp supplierApp,
            ILicLicenceBelongedRepo licLicenceBelongedRepo, ILicLicenceDmnService licLicenceDmnService,
            ILicLicenceTypeRepo licLicenceTypeRepo, ILicLicenceRepo licLicenceRepo,
            ISysDepartmentRepo sysDepartmentRepo, IRelWarehouseDeptRepo relWarehouseDeptRepo,
            ISysStaffRepo sysStaffRepo, IRelWarehouseUserRepo relWarehouseUserRepo,
            IWarehouseApp warehouseApp, IWarehouseDmnService warehouseDmnService,
            IKfWarehouseRepo kfWarehouseRepo, IRelProductWarehouseRepo relProductWarehouseRepo,
            ISysUserDmnService sysUserDmnService, IKfCrkdjDmnService kfCrkdjDmnService,
            IStorageManageDmnService storageDmnService, IStorageApp storageApp,
            IKfKcxxRepo kfKcxxRepo, IApplyBillApp applyBillApp, IKfKcxxDmnService kfKcxxDmnService,
            IKfApplyOrderDmnService applyOrderDmnService, IKfCrkdjRepo crkdjRepo, IKfCrkmxRepo crkmxRepo,
            IOutOrInStorageBillApprovalApp outOrInStorageBillApprovalApp,
            IPurchasingPlanApp purchasingPlanApp, ICgPurchaseOrderDmnService cgPurchaseOrderDmnService,
            IPurchasingOrderApp purchasingOrderApp, ICgOrderDmnService cgOrderDmnService,
            IWzPriceAdjustmentRepo wzPriceAdjustmentRepo, IWzPriceAdjustmentDmnService wzPriceAdjustmentDmnService,
            IAdjustPriceApp adjustPriceApp, IKcSyyyRepo kcSyyyRepo, IKcSyxxDmnService kcSyxxDmnService,
            IStockInventoryApp stockInventoryApp, IStockInventoryDmnService stockInventoryDmnService,
            IKcKcjzDmnService kcKcjzDmnService, IKcKcjzRepo kcKcjzRepo,
            Newtouch.Herp.Domain.IRepository.Purchase.IPurchaseRepo purchaseRepo,
            Newtouch.Herp.Domain.IRepository.Purchase.IPurchaseDetailRepo purchaseDetailRepo,
            Newtouch.Herp.Domain.IDomainServices.Purchase.IPurchaseDmnService purchaseDmnService,
            Newtouch.Herp.Domain.IDomainServices.Purchase.ISunPurchaseDmnService sunPurchaseDmnService,
            Newtouch.Herp.Domain.IRepository.Purchase.IPurchaseLocationRepo purchaseLocationRepo,
            Newtouch.Herp.Domain.IRepository.Purchase.IPurchaseBillRepo purchaseBillRepo,
            Newtouch.Herp.Domain.IRepository.Purchase.IReturnedRepo returnedRepo,
            Newtouch.Herp.Domain.IRepository.Purchase.IReturnedDetailRepo returnedDetailRepo,
            IHomeApp homeApp, ISysConfigRepo sysConfigRepo, ILicLicenceApp licLicenceApp)
            : base(userIdentityResolver)
        {
            _wzProductDmnService = wzProductDmnService;
            _productApp = productApp;
            _wzProductRepo = wzProductRepo;
            _relProductUnitRepo = relProductUnitRepo;
            _wzTypeRepo = wzTypeRepo;
            _productTypeApp = productTypeApp;
            _wzUnitRepo = wzUnitRepo;
            _wzUnitApp = wzUnitApp;
            _wzCrkfsRepo = wzCrkfsRepo;
            _wzCrkfsApp = wzCrkfsApp;
            _baseDataDmnService = baseDataDmnService;
            _relProductAndsfxmApp = relProductAndsfxmApp;
            _relProductAndsfxmDmnService = relProductAndsfxmDmnService;
            _relProductAndsfxmRepo = relProductAndsfxmRepo;
            _gysSupplierRepo = gysSupplierRepo;
            _gysContactsRepo = gysContactsRepo;
            _gysSupplierDmnService = gysSupplierDmnService;
            _supplierApp = supplierApp;
            _licLicenceBelongedRepo = licLicenceBelongedRepo;
            _licLicenceDmnService = licLicenceDmnService;
            _licLicenceTypeRepo = licLicenceTypeRepo;
            _licLicenceRepo = licLicenceRepo;
            _sysDepartmentRepo = sysDepartmentRepo;
            _relWarehouseDeptRepo = relWarehouseDeptRepo;
            _sysStaffRepo = sysStaffRepo;
            _relWarehouseUserRepo = relWarehouseUserRepo;
            _warehouseApp = warehouseApp;
            _warehouseDmnService = warehouseDmnService;
            _kfWarehouseRepo = kfWarehouseRepo;
            _relProductWarehouseRepo = relProductWarehouseRepo;
            _sysUserDmnService = sysUserDmnService;
            _kfCrkdjDmnService = kfCrkdjDmnService;
            _storageDmnService = storageDmnService;
            _storageApp = storageApp;
            _kfKcxxRepo = kfKcxxRepo;
            _applyBillApp = applyBillApp;
            _kfKcxxDmnService = kfKcxxDmnService;
            _applyOrderDmnService = applyOrderDmnService;
            _crkdjRepo = crkdjRepo;
            _crkmxRepo = crkmxRepo;
            _outOrInStorageBillApprovalApp = outOrInStorageBillApprovalApp;
            _purchasingPlanApp = purchasingPlanApp;
            _cgPurchaseOrderDmnService = cgPurchaseOrderDmnService;
            _purchasingOrderApp = purchasingOrderApp;
            _cgOrderDmnService = cgOrderDmnService;
            _wzPriceAdjustmentRepo = wzPriceAdjustmentRepo;
            _wzPriceAdjustmentDmnService = wzPriceAdjustmentDmnService;
            _adjustPriceApp = adjustPriceApp;
            _kcSyyyRepo = kcSyyyRepo;
            _kcSyxxDmnService = kcSyxxDmnService;
            _stockInventoryApp = stockInventoryApp;
            _stockInventoryDmnService = stockInventoryDmnService;
            _kcKcjzDmnService = kcKcjzDmnService;
            _kcKcjzRepo = kcKcjzRepo;
            _purchaseRepo = purchaseRepo;
            _purchaseDetailRepo = purchaseDetailRepo;
            _purchaseDmnService = purchaseDmnService;
            _sunPurchaseDmnService = sunPurchaseDmnService;
            _purchaseLocationRepo = purchaseLocationRepo;
            _purchaseBillRepo = purchaseBillRepo;
            _returnedRepo = returnedRepo;
            _returnedDetailRepo = returnedDetailRepo;
            _homeApp = homeApp;
            _sysConfigRepo = sysConfigRepo;
            _licLicenceApp = licLicenceApp;
        }

        #region Helpers

        /// <summary>Chạy action qua CommonExecute (kiểm token dịch vụ);
        /// lỗi nghiệp vụ (FailedException domain / Error của web gốc qua
        /// Fail()) giữ nguyên message tiếng Việt trong sub_msg, code FAIL.</summary>
        private ContentResult Run<TReq>(TReq req, string actionName, Action<TReq, DefaultResponse> action)
            where TReq : HerpRequestBase
        {
            Action<TReq, DefaultResponse> ac = (r, resp) =>
            {
                if (r == null)
                {
                    resp.code = ResponseResultCode.FAIL;
                    resp.sub_msg = "Dữ liệu yêu cầu không được để trống.";
                    return;
                }
                string seedToken = null;
                try
                {
                    seedToken = SeedOperatorContext(r);
                    action(r, resp);
                    if (resp.code == 0)
                        resp.code = ResponseResultCode.SUCCESS;
                }
                catch (LibFailedException ex)
                {
                    resp.code = ResponseResultCode.FAIL;
                    resp.sub_msg = !string.IsNullOrWhiteSpace(ex.Msg) ? ex.Msg : ex.Message;
                    resp.data = null;
                }
                catch (Newtouch.Herp.API.Common.FailedException ex)
                {
                    resp.code = ResponseResultCode.FAIL;
                    resp.sub_msg = !string.IsNullOrWhiteSpace(ex.Msg) ? ex.Msg : ex.Message;
                    resp.data = null;
                }
                catch (ProcessException ex)
                {
                    resp.code = ResponseResultCode.FAIL;
                    resp.sub_msg = !string.IsNullOrWhiteSpace(ex.Msg) ? ex.Msg : ex.Message;
                    resp.data = null;
                }
                finally
                {
                    if (seedToken != null)
                    {
                        try { RedisHelper.Remove(seedToken); } catch { }
                    }
                }
            };
            return CreateResponse(CommonExecute(ac, req, actionName));
        }

        /// <summary>Seed OperatorProvider + Constants.CurrentKf từ envelope
        /// (xem ghi chú đầu class). Trả token seed để xóa khỏi Redis sau
        /// request; null nếu không seed được (domain sẽ tự báo lỗi như khi
        /// chưa đăng nhập web).</summary>
        private string SeedOperatorContext(HerpRequestBase req)
        {
            var orgId = Org(req);
            var userKey = FirstNonEmpty(req.userId, req.staffId, req.userCode, req.rygh);
            var opr = new OperatorModel
            {
                UserId = userKey,
                StaffId = req.staffId,
                UserCode = UserCode(req),
                rygh = Rygh(req),
                UserName = req.userName,
                DepartmentCode = req.deptCode,
                DepartmentName = req.deptName,
                OrganizeId = orgId,
            };
            try { opr.TopOrganizeId = Constants.TopOrganizeId; } catch { }

            // Kho hiện tại: warehouseId của envelope, trống -> kho đầu tiên
            // của user (đúng LoginController.OprBeforeSave của web gốc);
            // kfList/level suy từ rel_warehouseUser + kf_warehouse.
            var kfModel = new LoginUserCurrentKfModel
            {
                userId = userKey,
                gh = Rygh(req),
                staffName = req.userName,
                OrganizeId = orgId,
            };
            try
            {
                var ghList = new[] { Rygh(req), UserCode(req) }
                    .Where(g => !string.IsNullOrWhiteSpace(g)).Distinct().ToList();
                var rels = ghList.Count == 0
                    ? new List<RelWarehouseUserEntity>()
                    : _relWarehouseUserRepo.IQueryable(p => p.OrganizeId == orgId && p.zt == "1" && ghList.Contains(p.gh)).ToList();
                var kfIds = rels.Select(p => p.warehouseId).Where(id => !string.IsNullOrWhiteSpace(id)).Distinct().ToList();
                var warehouses = kfIds.Count == 0
                    ? new List<KfWarehouseEntity>()
                    : _kfWarehouseRepo.IQueryable(p => p.OrganizeId == orgId && p.zt == "1" && kfIds.Contains(p.Id)).ToList();
                foreach (var kfId in kfIds)
                {
                    var wh = warehouses.FirstOrDefault(p => p.Id == kfId);
                    if (wh == null) continue;
                    kfModel.kfList.Add(new KfInfoModel { kfId = wh.Id, kfName = wh.name, kfLeve = wh.level });
                }
                var currentId = !string.IsNullOrWhiteSpace(req.warehouseId)
                    ? req.warehouseId.Trim()
                    : kfModel.kfList.FirstOrDefault()?.kfId;
                if (!string.IsNullOrWhiteSpace(currentId))
                {
                    var current = warehouses.FirstOrDefault(p => p.Id == currentId)
                        ?? _kfWarehouseRepo.FindEntity(p => p.Id == currentId && p.OrganizeId == orgId);
                    kfModel.currentKfId = currentId;
                    kfModel.currentKfName = current?.name;
                    kfModel.currentKfLevel = current?.level ?? 0;
                }
            }
            catch
            {
                // Suy kho lỗi (DB/rel trống): giữ warehouseId envelope nếu có,
                // action cần kho sẽ tự trả rỗng/lỗi nghiệp vụ như web khi
                // user chưa cấu hình kho.
                if (!string.IsNullOrWhiteSpace(req.warehouseId))
                    kfModel.currentKfId = req.warehouseId.Trim();
            }
            if (!string.IsNullOrWhiteSpace(userKey))
                Constants.SetCurrentKf(userKey, kfModel);

            try
            {
                var seedToken = Guid.NewGuid().ToString();
                RedisHelper.SetString(seedToken, JsonConvert.SerializeObject(opr), TimeSpan.FromMinutes(5));
                var cookieKey = OperatorProvider.LocalhostCookieKey;
                var existing = HttpContext.Request.Headers["Cookie"].ToString();
                HttpContext.Request.Headers["Cookie"] = string.IsNullOrWhiteSpace(existing)
                    ? cookieKey + "=" + seedToken
                    : existing + "; " + cookieKey + "=" + seedToken;
                return seedToken;
            }
            catch
            {
                return null;
            }
        }

        private static string Org(HerpRequestBase req)
        {
            if (string.IsNullOrWhiteSpace(req.organizeId))
                throw new LibFailedException("Mã tổ chức không được để trống.");
            return req.organizeId.Trim();
        }

        private static string UserCode(HerpRequestBase req)
        {
            return !string.IsNullOrWhiteSpace(req.userCode) ? req.userCode.Trim()
                : (req.rygh ?? "").Trim();
        }

        private static string Rygh(HerpRequestBase req)
        {
            return !string.IsNullOrWhiteSpace(req.rygh) ? req.rygh.Trim()
                : (req.userCode ?? "").Trim();
        }

        /// <summary>Kho hiện tại đã seed (envelope hoặc suy từ user).</summary>
        private static string CurrentKfId()
        {
            try { return Constants.CurrentKf.currentKfId; } catch { return null; }
        }

        private static int CurrentKfLevel()
        {
            try { return Constants.CurrentKf.currentKfLevel; } catch { return 0; }
        }

        private static Pagination Page(int? page, int? rows)
        {
            var pagination = new Pagination
            {
                page = page.HasValue && page.Value > 0 ? page.Value : 1,
                rows = rows.HasValue && rows.Value > 0 ? Math.Min(rows.Value, 500) : 20,
            };
            return pagination;
        }

        private static object Paged(object rows, Pagination pagination)
        {
            return new
            {
                rows = rows ?? new List<object>(),
                total = pagination.total,
                page = pagination.page,
                records = pagination.records,
            };
        }

        /// <summary>Phân trang tại controller cho list đã lọc (mẫu web gốc ở
        /// ProductUnit/ProductCrkfs/LicenceBelonged/ProfitAndLoss).</summary>
        private static object PagedList<T>(List<T> all, Pagination pagination)
        {
            all = all ?? new List<T>();
            pagination.records = all.Count;
            var pageRows = all.Skip(((pagination.page ?? 1) - 1) * (pagination.rows ?? 20))
                .Take(pagination.rows ?? 20).ToList();
            return Paged(pageRows, pagination);
        }

        private static DateTime? ParseDate(string value)
        {
            if (string.IsNullOrWhiteSpace(value)) return null;
            string[] formats =
            {
                "yyyy-MM-dd", "yyyy-MM-dd HH:mm:ss", "yyyy-MM-ddTHH:mm:ss", "yyyy-MM-ddTHH:mm",
                "dd/MM/yyyy", "dd/MM/yyyy HH:mm:ss",
            };
            if (DateTime.TryParseExact(value.Trim(), formats, CultureInfo.InvariantCulture,
                    DateTimeStyles.None, out var dt))
                return dt;
            if (DateTime.TryParse(value.Trim(), new CultureInfo("vi-VN"), DateTimeStyles.None, out dt))
                return dt;
            throw new LibFailedException("Ngày không đúng định dạng.");
        }

        /// <summary>Ngày bắt đầu/kết thúc cho grid: trống = không giới hạn
        /// (web gốc binder DateTime trống thành 0001-01-01 cho kết quả rỗng;
        /// API coi trống là không lọc, frontend gửi ISO yyyy-MM-dd).</summary>
        private static DateTime StartDate(string value)
        {
            return ParseDate(value) ?? new DateTime(1900, 1, 1);
        }

        private static DateTime EndDate(string value)
        {
            return ParseDate(value) ?? new DateTime(2999, 12, 31);
        }

        private static void Require(string value, string message)
        {
            if (string.IsNullOrWhiteSpace(value))
                throw new LibFailedException(message);
        }

        /// <summary>Error(message) của web gốc -> FAIL sub_msg.</summary>
        private static LibFailedException Fail(string message)
        {
            return new LibFailedException(message);
        }

        /// <summary>Success(message) của web gốc -> data={message}.</summary>
        private static object Ok(string message)
        {
            return new { message = message };
        }

        private static string FirstNonEmpty(params string[] values)
        {
            foreach (var v in values)
            {
                if (!string.IsNullOrWhiteSpace(v)) return v.Trim();
            }
            return null;
        }

        /// <summary>Chuẩn hóa cờ zt/checkbox: "1"/"on"/"true" -> "1", còn lại
        /// "0"; trống khi sửa -> null (App merge bỏ-null giữ giá trị cũ, đúng
        /// semantics sửa thiếu field của web gốc), trống khi tạo -> mặc định
        /// truyền vào (zt tạo mới mặc định "1", cờ phụ mặc định "0").</summary>
        private static string NormFlag(string value, bool isEdit, string createDefault)
        {
            if (string.IsNullOrWhiteSpace(value))
                return isEdit ? null : createDefault;
            var v = value.Trim();
            return v == "1" || string.Equals(v, "on", StringComparison.OrdinalIgnoreCase)
                || string.Equals(v, "true", StringComparison.OrdinalIgnoreCase) ? "1" : "0";
        }

        /// <summary>JToken chuỗi "a,b,c" hoặc mảng -> List&lt;string&gt;.</summary>
        private static List<string> TokenToStringList(JToken token)
        {
            var result = new List<string>();
            if (token == null || token.Type == JTokenType.Null) return result;
            if (token.Type == JTokenType.Array)
            {
                foreach (var item in (JArray)token)
                {
                    var s = item?.ToString();
                    if (!string.IsNullOrWhiteSpace(s)) result.Add(s.Trim());
                }
                return result;
            }
            foreach (var part in token.ToString().Split(','))
            {
                if (!string.IsNullOrWhiteSpace(part)) result.Add(part.Trim());
            }
            return result;
        }

        private static string TokenToCsv(JToken token)
        {
            return string.Join(",", TokenToStringList(token));
        }

        /// <summary>JSON cây của web gốc (TreeGridJson/TreeSelectJson/
        /// TreeViewJson) -> object để đặt vào data giữ nguyên shape.</summary>
        private static object TreeJson(string json)
        {
            if (string.IsNullOrWhiteSpace(json)) return new List<object>();
            try { return JToken.Parse(json); }
            catch { return new List<object>(); }
        }

        private static string Desc(System.Enum value)
        {
            var field = value.GetType().GetField(value.ToString());
            return field?.GetCustomAttribute<DescriptionAttribute>()?.Description ?? value.ToString();
        }

        private static bool TooLong(string s, int maxBytes)
        {
            return !string.IsNullOrEmpty(s) && Encoding.Default.GetBytes(s).Length > maxBytes;
        }

        #endregion

        #region Product (ProductController)

        [HttpPost]
        [Route("ProductList")]
        public ContentResult ProductList([FromBody] ProductListRequest par)
        {
            return Run(par, nameof(ProductList), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _wzProductDmnService.GetList(pagination, Org(req), req.lb, req.zt,
                    FirstNonEmpty(req.keyWord, req.keyword));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("ProductInfo")]
        public ContentResult ProductInfo([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(ProductInfo), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                resp.data = _wzProductDmnService.GetProductInfo(id, Org(req));
            });
        }

        [HttpPost]
        [Route("ProductDelete")]
        public ContentResult ProductDelete([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(ProductDelete), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                Require(id, "Mã vật tư không được để trống");
                // DeleteProduct gốc xóa theo Id không kèm org: kiểm org trước.
                var entity = _wzProductRepo.FindEntity(p => p.Id == id && p.OrganizeId == Org(req));
                if (entity == null) throw Fail("Không tìm thấy vật tư");
                _wzProductDmnService.DeleteProduct(id);
                resp.data = Ok("Xóa thành công");
            });
        }

        [HttpPost]
        [Route("ProductSubmit")]
        public ContentResult ProductSubmit([FromBody] ProductSubmitRequest par)
        {
            return Run(par, nameof(ProductSubmit), (req, resp) =>
            {
                var entity = req.entity;
                if (entity == null) throw Fail("Nội dung gửi lên không được để trống");
                var keyValue = req.keyValue;
                var isEdit = !string.IsNullOrWhiteSpace(keyValue);
                if (!isEdit)
                {
                    if (string.IsNullOrWhiteSpace(entity.name)) throw Fail("Vui lòng nhập tên vật tư");
                    if (string.IsNullOrWhiteSpace(entity.productCode)) throw Fail("Vui lòng nhập mã vật tư");
                    if (string.IsNullOrWhiteSpace(entity.typeId)) throw Fail("Vui lòng chọn loại vật tư");
                    if (string.IsNullOrWhiteSpace(entity.minUnit)) throw Fail("Vui lòng chọn đơn vị nhỏ nhất");
                }
                else if (_wzProductRepo.FindEntity(p => p.Id == keyValue && p.OrganizeId == Org(req)) == null)
                {
                    throw Fail("Không tìm thấy vật tư");
                }
                if (!string.IsNullOrEmpty(_wzProductDmnService.CheckProductCode(entity.productCode, keyValue)))
                    throw Fail("Mã vật tư đã tồn tại");
                entity.zt = NormFlag(entity.zt, isEdit, "1");
                entity.sflkc = NormFlag(entity.sflkc, isEdit, "0");
                entity.sffy = NormFlag(entity.sffy, isEdit, "0");
                entity.sfgt = NormFlag(entity.sfgt, isEdit, "0");
                entity.iswzsame = NormFlag(entity.iswzsame, isEdit, "0");
                entity.OrganizeId = Org(req);
                entity.CreatorCode = UserCode(req);
                // Không upload ảnh trong API: giữ imageUrl client gửi.
                if (_productApp.SubmitForm(entity, keyValue) <= 0)
                    throw Fail("Thao tác thất bại");
                resp.data = new { message = "Thao tác thành công", id = isEdit ? keyValue : entity.Id };
            });
        }

        [HttpPost]
        [Route("ProductCode")]
        public ContentResult ProductCode([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(ProductCode), (req, resp) =>
            {
                resp.data = new { productCode = _wzProductDmnService.GetProductCode() };
            });
        }

        [HttpPost]
        [Route("CheckProductCode")]
        public ContentResult CheckProductCode([FromBody] CheckProductCodeRequest par)
        {
            return Run(par, nameof(CheckProductCode), (req, resp) =>
            {
                var exists = _wzProductDmnService.CheckProductCode(req.productCode,
                    FirstNonEmpty(req.keyValue, req.keyWord));
                resp.data = new { exists = !string.IsNullOrEmpty(exists), id = exists };
            });
        }

        [HttpPost]
        [Route("ProductDetail")]
        public ContentResult ProductDetail([FromBody] ProductDetailRequest par)
        {
            return Run(par, nameof(ProductDetail), (req, resp) =>
            {
                resp.data = _wzProductDmnService.SelectProductDetail(
                    FirstNonEmpty(req.keyword, req.keyWord, req.productId), Org(req));
            });
        }

        [HttpPost]
        [Route("ProductUnits")]
        public ContentResult ProductUnits([FromBody] ProductUnitsRequest par)
        {
            return Run(par, nameof(ProductUnits), (req, resp) =>
            {
                resp.data = _wzProductDmnService.SelectProductUnits(
                    FirstNonEmpty(req.productId, req.keyword, req.keyWord), Org(req));
            });
        }

        [HttpPost]
        [Route("ProductUnitList")]
        public ContentResult ProductUnitList([FromBody] ProductUnitListRequest par)
        {
            return Run(par, nameof(ProductUnitList), (req, resp) =>
            {
                var productId = FirstNonEmpty(req.id, req.productId, req.keyWord);
                resp.data = _relProductUnitRepo.IQueryable(
                    p => p.productId == productId && p.OrganizeId == Org(req)).ToList();
            });
        }

        [HttpPost]
        [Route("ProductUnitSubmit")]
        public ContentResult ProductUnitSubmit([FromBody] ProductUnitSubmitRequest par)
        {
            return Run(par, nameof(ProductUnitSubmit), (req, resp) =>
            {
                if (req.rel == null) throw Fail("Thao tác thất bại");
                if (_productApp.SubmitRelProductUnit(req.rel, Org(req)) <= 0)
                    throw Fail("Thao tác thất bại");
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("ProductUnitDelete")]
        public ContentResult ProductUnitDelete([FromBody] ProductUnitDeleteRequest par)
        {
            return Run(par, nameof(ProductUnitDelete), (req, resp) =>
            {
                var relId = FirstNonEmpty(req.relId, req.id);
                Require(relId, "Mã quan hệ đơn vị không được để trống");
                var entity = _relProductUnitRepo.FindEntity(p => p.Id == relId && p.OrganizeId == Org(req));
                if (entity == null) throw Fail("Xóa thất bại");
                if (_relProductUnitRepo.DeleteById(relId) <= 0) throw Fail("Xóa thất bại");
                resp.data = Ok("Xóa thành công");
            });
        }

        [HttpPost]
        [Route("ProductByType")]
        public ContentResult ProductByType([FromBody] ProductByTypeRequest par)
        {
            return Run(par, nameof(ProductByType), (req, resp) =>
            {
                var typId = FirstNonEmpty(req.typId, req.typeId);
                var data = _wzProductRepo.IQueryable(
                    p => p.typeId == typId && p.zt == "1" && p.OrganizeId == Org(req)).ToList();
                resp.data = data;
            });
        }

        #endregion

        #region ProductType (ProductTypeController)

        [HttpPost]
        [Route("TypeList")]
        public ContentResult TypeList([FromBody] TypeListRequest par)
        {
            return Run(par, nameof(TypeList), (req, resp) =>
            {
                var keyWord = FirstNonEmpty(req.keyWord, req.keyword);
                var data = _wzTypeRepo.IQueryable().ToList();
                if (!string.IsNullOrWhiteSpace(keyWord))
                    data = data.TreeWhere(t => t.name != null && t.name.Contains(keyWord), parentId: "ParentId");
                var treeList = (from item in data
                                let hasChildren = data.Count(t => t.parentId == item.Id) != 0
                                select new TreeGridModel
                                {
                                    id = item.Id,
                                    isLeaf = hasChildren,
                                    parentId = item.parentId,
                                    expanded = hasChildren,
                                    entityJson = item.ToJson()
                                }).ToList();
                resp.data = TreeJson(treeList.TreeGridJson(null));
            });
        }

        [HttpPost]
        [Route("TypeInfo")]
        public ContentResult TypeInfo([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(TypeInfo), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                resp.data = _wzTypeRepo.FindEntity(p => p.Id == id);
            });
        }

        [HttpPost]
        [Route("TypeSubmit")]
        public ContentResult TypeSubmit([FromBody] TypeSubmitRequest par)
        {
            return Run(par, nameof(TypeSubmit), (req, resp) =>
            {
                var entity = req.entity;
                if (entity == null) throw Fail("Thông tin loại vật tư không được để trống");
                var keyWord = FirstNonEmpty(req.keyValue, req.keyWord);
                var isEdit = !string.IsNullOrWhiteSpace(keyWord);
                if (!isEdit && string.IsNullOrWhiteSpace(entity.name))
                    throw Fail("Vui lòng nhập tên loại vật tư");
                entity.zt = NormFlag(entity.zt, isEdit, "1");
                entity.CreatorCode = UserCode(req);
                if (_productTypeApp.SubmitForm(entity, keyWord) <= 0)
                    throw Fail("Thao tác thất bại");
                resp.data = new { message = "Thao tác thành công", id = isEdit ? keyWord : entity.Id };
            });
        }

        [HttpPost]
        [Route("TypeDelete")]
        public ContentResult TypeDelete([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(TypeDelete), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                Require(id, "Mã loại vật tư không được để trống");
                if (_wzTypeRepo.FindEntity(p => p.Id == id) == null) throw Fail("Xóa thất bại");
                if (_wzTypeRepo.DeleteUnitById(id) <= 0) throw Fail("Xóa thất bại");
                resp.data = Ok("Xóa thành công");
            });
        }

        [HttpPost]
        [Route("TypeTree")]
        public ContentResult TypeTree([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(TypeTree), (req, resp) =>
            {
                var warehouse = _wzTypeRepo.IQueryable(p => p.zt == "1").ToList();
                var treeList = warehouse.Select(item => new TreeSelectModel
                {
                    id = item.Id,
                    text = item.name,
                    parentId = item.parentId
                }).ToList();
                resp.data = TreeJson(treeList.TreeSelectJson(null));
            });
        }

        #endregion

        #region ProductUnit (ProductUnitController)

        [HttpPost]
        [Route("UnitList")]
        public ContentResult UnitList([FromBody] UnitListRequest par)
        {
            return Run(par, nameof(UnitList), (req, resp) =>
            {
                var keyWord = FirstNonEmpty(req.keyWord, req.keyword) ?? "";
                var all = _wzUnitRepo.IQueryable()
                    .Where(p => "" == keyWord || (p.name != null && p.name.Contains(keyWord.Trim()))).ToList();
                resp.data = PagedList(all, Page(req.page, req.rows));
            });
        }

        [HttpPost]
        [Route("UnitSelect")]
        public ContentResult UnitSelect([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(UnitSelect), (req, resp) =>
            {
                resp.data = _wzUnitRepo.IQueryable(
                    p => p.zt == ((int)Enumzt.Enable).ToString()).ToList();
            });
        }

        [HttpPost]
        [Route("UnitInfo")]
        public ContentResult UnitInfo([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(UnitInfo), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                resp.data = _wzUnitRepo.FindEntity(p => p.Id == id);
            });
        }

        [HttpPost]
        [Route("UnitSubmit")]
        public ContentResult UnitSubmit([FromBody] UnitSubmitRequest par)
        {
            return Run(par, nameof(UnitSubmit), (req, resp) =>
            {
                var entity = req.entity;
                if (entity == null) throw Fail("Thông tin đơn vị không được để trống");
                var keyWord = FirstNonEmpty(req.keyValue, req.keyWord);
                var isEdit = !string.IsNullOrWhiteSpace(keyWord);
                if (!string.IsNullOrWhiteSpace(entity.name))
                {
                    var o = !isEdit
                        ? _wzUnitRepo.FindEntity(p => p.name.Trim() == entity.name.Trim())
                        : _wzUnitRepo.FindEntity(p => p.name.Trim() == entity.name.Trim() && p.Id != keyWord);
                    if (o != null) throw Fail("Đơn vị này đã tồn tại, vui lòng không gửi trùng!");
                }
                else if (!isEdit)
                {
                    throw Fail("Vui lòng nhập tên đơn vị");
                }
                entity.zt = NormFlag(entity.zt, isEdit, "1");
                entity.CreatorCode = UserCode(req);
                if (_wzUnitApp.SubmitForm(entity, keyWord) <= 0)
                    throw Fail("Thao tác thất bại");
                resp.data = new { message = "Thao tác thành công", id = isEdit ? keyWord : entity.Id };
            });
        }

        [HttpPost]
        [Route("UnitDelete")]
        public ContentResult UnitDelete([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(UnitDelete), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                Require(id, "Mã đơn vị không được để trống");
                if (_wzUnitRepo.FindEntity(p => p.Id == id) == null) throw Fail("Xóa thất bại");
                if (_wzUnitRepo.DeleteUnitById(id) <= 0) throw Fail("Xóa thất bại");
                resp.data = Ok("Xóa thành công");
            });
        }

        #endregion

        #region ProductCrkfs (ProductCrkfsController)

        [HttpPost]
        [Route("CrkfsList")]
        public ContentResult CrkfsList([FromBody] CrkfsListRequest par)
        {
            return Run(par, nameof(CrkfsList), (req, resp) =>
            {
                var keyWord = FirstNonEmpty(req.keyWord, req.keyword) ?? "";
                var all = _wzCrkfsRepo.IQueryable()
                    .Where(p => "" == keyWord || (p.crkfsmc != null && p.crkfsmc.Contains(keyWord.Trim()))).ToList();
                resp.data = PagedList(all, Page(req.page, req.rows));
            });
        }

        [HttpPost]
        [Route("CrkfsInfo")]
        public ContentResult CrkfsInfo([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(CrkfsInfo), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                resp.data = _wzCrkfsRepo.FindEntity(p => p.Id == id);
            });
        }

        [HttpPost]
        [Route("CrkfsSubmit")]
        public ContentResult CrkfsSubmit([FromBody] CrkfsSubmitRequest par)
        {
            return Run(par, nameof(CrkfsSubmit), (req, resp) =>
            {
                var entity = req.entity;
                if (entity == null) throw Fail("Thông tin phương thức nhập/xuất kho không được để trống");
                var keyWord = FirstNonEmpty(req.keyValue, req.keyWord);
                var isEdit = !string.IsNullOrWhiteSpace(keyWord);
                if (!isEdit)
                {
                    if (string.IsNullOrWhiteSpace(entity.crkfsmc))
                        throw Fail("Vui lòng nhập tên phương thức nhập/xuất kho");
                    if (string.IsNullOrWhiteSpace(entity.crkbz))
                        throw Fail("Vui lòng nhập ký hiệu phương thức nhập/xuất kho");
                }
                entity.zt = NormFlag(entity.zt, isEdit, "1");
                entity.CreatorCode = UserCode(req);
                if (_wzCrkfsApp.SubmitForm(entity, keyWord) <= 0)
                    throw Fail("Thao tác thất bại");
                resp.data = new { message = "Thao tác thành công", id = isEdit ? keyWord : entity.Id };
            });
        }

        [HttpPost]
        [Route("CrkfsDelete")]
        public ContentResult CrkfsDelete([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(CrkfsDelete), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                Require(id, "Mã phương thức nhập/xuất kho không được để trống");
                if (_wzCrkfsRepo.FindEntity(p => p.Id == id) == null) throw Fail("Xóa thất bại");
                if (_wzCrkfsRepo.DeleteCrkfsById(id) <= 0) throw Fail("Xóa thất bại");
                resp.data = Ok("Xóa thành công");
            });
        }

        #endregion

        #region ProductSfxm (ProductSfxmController)

        [HttpPost]
        [Route("SfxmRelList")]
        public ContentResult SfxmRelList([FromBody] SfxmRelListRequest par)
        {
            return Run(par, nameof(SfxmRelList), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _relProductAndsfxmDmnService.SelectProductAndsfxm(
                    pagination, req.sfdlCode, req.productTypeId, Org(req), req.zt);
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("SfxmRelInfo")]
        public ContentResult SfxmRelInfo([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(SfxmRelInfo), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                resp.data = _relProductAndsfxmDmnService.SelectProductAndsfxm(id, Org(req))
                    ?? new RelProductAndsfxmVo();
            });
        }

        [HttpPost]
        [Route("SfdlList")]
        public ContentResult SfdlList([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(SfdlList), (req, resp) =>
            {
                var data = _baseDataDmnService.SelectSfdl(Org(req));
                if (data == null || data.Count <= 0)
                {
                    resp.data = new List<object>();
                    return;
                }
                var treeList = data.Select(item => new TreeSelectModel
                {
                    id = item.dlCode,
                    text = item.dlmc,
                    parentId = (item.ParentId ?? 0).ToString()
                }).ToList();
                resp.data = TreeJson(treeList.TreeSelectJson());
            });
        }

        [HttpPost]
        [Route("SfxmBySfdl")]
        public ContentResult SfxmBySfdl([FromBody] SfxmBySfdlRequest par)
        {
            return Run(par, nameof(SfxmBySfdl), (req, resp) =>
            {
                resp.data = (object)_baseDataDmnService.SelectSfxm(req.sfdlCode, Org(req))
                    ?? new List<object>();
            });
        }

        [HttpPost]
        [Route("SfxmRelSubmit")]
        public ContentResult SfxmRelSubmit([FromBody] SfxmRelSubmitRequest par)
        {
            return Run(par, nameof(SfxmRelSubmit), (req, resp) =>
            {
                var entity = new RelProductAndsfxmEntity
                {
                    Id = FirstNonEmpty(req.key, req.keyValue),
                    zt = req.zt,
                    OrganizeId = Org(req),
                    productId = req.productId,
                    sfxmCode = req.sfxmCode,
                    sfxmmc = req.sfxmmc,
                    sfdlCode = req.sfdlCode,
                    sfdlmc = req.sfdlmc,
                };
                var result = _relProductAndsfxmApp.SubmitRelProductAndsfxm(entity);
                if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("SfxmRelDelete")]
        public ContentResult SfxmRelDelete([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(SfxmRelDelete), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                if (string.IsNullOrWhiteSpace(id))
                    throw Fail("Vui lòng chỉ định quan hệ đối chiếu cần xóa");
                var entity = _relProductAndsfxmRepo.FindEntity(p => p.Id == id && p.OrganizeId == Org(req));
                if (entity == null) throw Fail("Không tìm thấy quan hệ đối chiếu đã chỉ định");
                if (_relProductAndsfxmRepo.Delete(entity) <= 0)
                    throw Fail("Xóa quan hệ đối chiếu đã chỉ định thất bại");
                resp.data = Ok("Xóa thành công");
            });
        }

        #endregion

        #region Supplier (SupplierController)

        [HttpPost]
        [Route("SupplierList")]
        public ContentResult SupplierList([FromBody] SupplierListRequest par)
        {
            return Run(par, nameof(SupplierList), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _gysSupplierRepo.GetList(pagination, Org(req),
                    FirstNonEmpty(req.keyWord, req.keyword));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("SupplierSelect")]
        public ContentResult SupplierSelect([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(SupplierSelect), (req, resp) =>
            {
                // Gốc chỉ lọc zt (không org); API ép thêm OrganizeId.
                resp.data = _gysSupplierRepo.IQueryable(
                    p => p.zt == ((int)Enumzt.Enable).ToString() && p.OrganizeId == Org(req)).ToList();
            });
        }

        [HttpPost]
        [Route("SupplierInfo")]
        public ContentResult SupplierInfo([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(SupplierInfo), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                resp.data = _gysSupplierRepo.FindEntity(p => p.Id == id && p.OrganizeId == Org(req));
            });
        }

        [HttpPost]
        [Route("SupplierSubmit")]
        public ContentResult SupplierSubmit([FromBody] SupplierSubmitRequest par)
        {
            return Run(par, nameof(SupplierSubmit), (req, resp) =>
            {
                var entity = req.entity;
                if (entity == null) throw Fail("Thông tin nhà cung cấp không được để trống");
                if (string.IsNullOrWhiteSpace(entity.name))
                    throw Fail("Tên nhà cung cấp không được để trống");
                var keyWord = FirstNonEmpty(req.keyValue, req.keyWord);
                var isEdit = !string.IsNullOrWhiteSpace(keyWord);
                entity.zt = NormFlag(entity.zt, isEdit, "1");
                entity.OrganizeId = Org(req);
                entity.CreatorCode = UserCode(req);
                if (!_supplierApp.SubmitForm(entity, keyWord))
                    throw Fail("Không tìm thấy nhà cung cấp");
                resp.data = new { message = "Thao tác thành công", id = isEdit ? keyWord : entity.Id };
            });
        }

        [HttpPost]
        [Route("SupplierDelete")]
        public ContentResult SupplierDelete([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(SupplierDelete), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                if (string.IsNullOrWhiteSpace(id)) throw Fail("Mã nhà cung cấp không được để trống");
                var entity = _gysSupplierRepo.FindEntity(p => p.Id == id && p.OrganizeId == Org(req));
                if (entity == null) throw Fail("Không tìm thấy nhà cung cấp");
                _gysSupplierDmnService.DeleteSupplier(id);
                resp.data = Ok("Xóa thành công");
            });
        }

        [HttpPost]
        [Route("SupplierContacts")]
        public ContentResult SupplierContacts([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(SupplierContacts), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                resp.data = _gysContactsRepo.IQueryable(
                    p => p.supplierId == id && p.OrganizeId == Org(req)).ToList();
            });
        }

        [HttpPost]
        [Route("ContactSubmit")]
        public ContentResult ContactSubmit([FromBody] ContactSubmitRequest par)
        {
            return Run(par, nameof(ContactSubmit), (req, resp) =>
            {
                var contact = req.contact;
                if (contact != null && !string.IsNullOrWhiteSpace(contact.id))
                {
                    var existing = _gysContactsRepo.FindEntity(
                        p => p.Id == contact.id && p.OrganizeId == Org(req));
                    if (existing == null) throw Fail("Không tìm thấy người liên hệ");
                    if (_gysContactsRepo.UpdateContact(contact) <= 0)
                        throw Fail("Sửa người liên hệ thất bại");
                    resp.data = Ok("Sửa người liên hệ thành công");
                    return;
                }
                if (contact == null || string.IsNullOrWhiteSpace(contact.keyWord))
                    throw Fail("Không tìm thấy nhà cung cấp");
                var supplier = _gysSupplierRepo.FindEntity(
                    p => p.Id == contact.keyWord && p.OrganizeId == Org(req));
                if (supplier == null) throw Fail("Không tìm thấy nhà cung cấp");
                if (_gysContactsRepo.InserContact(contact, Org(req)) <= 0)
                    throw Fail("Thêm người liên hệ thất bại");
                resp.data = Ok("Thêm người liên hệ thành công");
            });
        }

        [HttpPost]
        [Route("ContactDelete")]
        public ContentResult ContactDelete([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(ContactDelete), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                var entity = _gysContactsRepo.FindEntity(p => p.Id == id && p.OrganizeId == Org(req));
                if (entity == null) throw Fail("Không tìm thấy người liên hệ");
                if (!string.IsNullOrWhiteSpace(entity.Id)) _gysContactsRepo.Delete(entity);
                resp.data = Ok("Xóa người liên hệ thành công");
            });
        }

        [HttpPost]
        [Route("Producers")]
        public ContentResult Producers([FromBody] HerpKeywordRequest par)
        {
            return Run(par, nameof(Producers), (req, resp) =>
            {
                resp.data = _gysSupplierRepo.GetList(Org(req),
                    FirstNonEmpty(req.keyword, req.keyWord, req.key),
                    (int)EnumSupplierType.Producer, ((int)Enumzt.Enable).ToString());
            });
        }

        [HttpPost]
        [Route("Suppliers")]
        public ContentResult Suppliers([FromBody] HerpKeywordRequest par)
        {
            return Run(par, nameof(Suppliers), (req, resp) =>
            {
                resp.data = _gysSupplierRepo.GetList(Org(req),
                    FirstNonEmpty(req.keyword, req.keyWord, req.key),
                    (int)EnumSupplierType.Distributor, ((int)Enumzt.Enable).ToString());
            });
        }

        #endregion

        #region Licence (LicenceController)

        [HttpPost]
        [Route("LicenceList")]
        public ContentResult LicenceList([FromBody] LicenceListRequest par)
        {
            return Run(par, nameof(LicenceList), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _licLicenceDmnService.GetLicenceList(pagination,
                    FirstNonEmpty(req.keyWord, req.keyword), req.belongedId, req.licenceTypeId, Org(req));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("LicenceInfo")]
        public ContentResult LicenceInfo([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(LicenceInfo), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                resp.data = _licLicenceRepo.FindEntity(p => p.Id == id && p.OrganizeId == Org(req));
            });
        }

        [HttpPost]
        [Route("LicenceSubmit")]
        public ContentResult LicenceSubmit([FromBody] LicenceSubmitRequest par)
        {
            return Run(par, nameof(LicenceSubmit), (req, resp) =>
            {
                var entity = req.entity;
                if (entity == null) throw Fail("Thông tin chứng chỉ không được để trống");
                if (string.IsNullOrWhiteSpace(entity.belongedId)) throw Fail("Phải chọn chủ thể giấy phép");
                if (string.IsNullOrWhiteSpace(entity.licenceTypeId)) throw Fail("Phải chọn loại giấy phép");
                if (string.IsNullOrWhiteSpace(entity.licenceNo)) throw Fail("Phải nhập số giấy phép");
                if (string.IsNullOrWhiteSpace(entity.objectName)) throw Fail("Phải nhập tên đối tượng");
                var isEdit = !string.IsNullOrWhiteSpace(req.keyValue);
                if (isEdit && _licLicenceRepo.FindEntity(
                        p => p.Id == req.keyValue && p.OrganizeId == Org(req)) == null)
                    throw Fail("Không tìm thấy chứng chỉ");
                entity.zt = NormFlag(entity.zt, isEdit, "1");
                entity.OrganizeId = Org(req);
                entity.CreatorCode = UserCode(req);
                // Không upload file trong API: giữ fileUrl client gửi.
                if (_licLicenceRepo.SubmitForm(entity, req.keyValue) <= 0)
                    throw Fail("Thao tác thất bại");
                resp.data = new { message = "Thao tác thành công", id = isEdit ? req.keyValue : entity.Id };
            });
        }

        [HttpPost]
        [Route("LicenceDelete")]
        public ContentResult LicenceDelete([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(LicenceDelete), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                var entity = _licLicenceRepo.FindEntity(p => p.Id == id && p.OrganizeId == Org(req));
                if (entity == null) throw Fail("Xóa thất bại");
                if (_licLicenceRepo.Delete(entity) <= 0) throw Fail("Xóa thất bại");
                resp.data = Ok("Xóa thành công");
            });
        }

        [HttpPost]
        [Route("LicenceTypeList")]
        public ContentResult LicenceTypeList([FromBody] LicenceTypeListRequest par)
        {
            return Run(par, nameof(LicenceTypeList), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _licLicenceDmnService.GetLicenceTypeList(pagination,
                    FirstNonEmpty(req.keyWord, req.keyword) ?? "");
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("LicenceTypeInfo")]
        public ContentResult LicenceTypeInfo([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(LicenceTypeInfo), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                resp.data = _licLicenceTypeRepo.FindEntity(p => p.Id == id);
            });
        }

        [HttpPost]
        [Route("LicenceTypeSubmit")]
        public ContentResult LicenceTypeSubmit([FromBody] LicenceTypeSubmitRequest par)
        {
            return Run(par, nameof(LicenceTypeSubmit), (req, resp) =>
            {
                var entity = req.entity;
                if (entity == null) throw Fail("Thông tin loại chứng chỉ không được để trống");
                if (string.IsNullOrWhiteSpace(entity.belongedId)) throw Fail("Phải chọn chủ thể giấy phép");
                if (string.IsNullOrWhiteSpace(entity.typeName)) throw Fail("Phải nhập loại");
                var keyWord = FirstNonEmpty(req.keyValue, req.keyWord);
                var isEdit = !string.IsNullOrWhiteSpace(keyWord);
                entity.zt = NormFlag(entity.zt, isEdit, "1");
                entity.CreatorCode = UserCode(req);
                if (_licLicenceTypeRepo.SubmitForm(entity, keyWord) <= 0)
                    throw Fail("Thao tác thất bại");
                resp.data = new { message = "Thao tác thành công", id = isEdit ? keyWord : entity.Id };
            });
        }

        [HttpPost]
        [Route("LicenceTypeDelete")]
        public ContentResult LicenceTypeDelete([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(LicenceTypeDelete), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                var entity = _licLicenceTypeRepo.FindEntity(p => p.Id == id);
                if (entity == null) throw Fail("Xóa thất bại");
                if (_licLicenceTypeRepo.Delete(entity) <= 0) throw Fail("Xóa thất bại");
                resp.data = Ok("Xóa thành công");
            });
        }

        [HttpPost]
        [Route("LicenceTypeSelect")]
        public ContentResult LicenceTypeSelect([FromBody] LicenceTypeSelectRequest par)
        {
            return Run(par, nameof(LicenceTypeSelect), (req, resp) =>
            {
                var belonged = FirstNonEmpty(req.belonged, req.belongedId) ?? "";
                resp.data = _licLicenceTypeRepo.IQueryable(
                        p => p.belongedId.Contains(belonged) && p.zt == ((int)Enumzt.Enable).ToString())
                    .Select(s => new { id = s.Id, text = s.typeName }).ToList();
            });
        }

        [HttpPost]
        [Route("LicenceBelongedList")]
        public ContentResult LicenceBelongedList([FromBody] LicenceBelongedListRequest par)
        {
            return Run(par, nameof(LicenceBelongedList), (req, resp) =>
            {
                var keyWord = (FirstNonEmpty(req.keyWord, req.keyword) ?? "").Trim();
                var all = _licLicenceBelongedRepo.FindList(
                    p => "" == keyWord || (p.belonged != null && p.belonged.Contains(keyWord)));
                resp.data = PagedList(all, Page(req.page, req.rows));
            });
        }

        [HttpPost]
        [Route("LicenceBelongedInfo")]
        public ContentResult LicenceBelongedInfo([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(LicenceBelongedInfo), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                resp.data = _licLicenceBelongedRepo.FindEntity(p => p.Id == id);
            });
        }

        [HttpPost]
        [Route("LicenceBelongedSubmit")]
        public ContentResult LicenceBelongedSubmit([FromBody] LicenceBelongedSubmitRequest par)
        {
            return Run(par, nameof(LicenceBelongedSubmit), (req, resp) =>
            {
                var entity = req.entity;
                if (entity == null) throw Fail("Thông tin chủ thể chứng chỉ không được để trống");
                if (string.IsNullOrWhiteSpace(entity.belonged)) throw Fail("Phải nhập tên chủ thể");
                var keyWord = FirstNonEmpty(req.keyValue, req.keyWord);
                var isEdit = !string.IsNullOrWhiteSpace(keyWord);
                entity.zt = NormFlag(entity.zt, isEdit, "1");
                entity.CreatorCode = UserCode(req);
                if (_licLicenceBelongedRepo.SubmitForm(entity, keyWord) <= 0)
                    throw Fail("Thao tác thất bại");
                resp.data = new { message = "Thao tác thành công", id = isEdit ? keyWord : entity.Id };
            });
        }

        [HttpPost]
        [Route("LicenceBelongedDelete")]
        public ContentResult LicenceBelongedDelete([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(LicenceBelongedDelete), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                var entity = _licLicenceBelongedRepo.FindEntity(p => p.Id == id);
                if (entity == null) throw Fail("Xóa thất bại");
                if (_licLicenceBelongedRepo.Delete(entity) <= 0) throw Fail("Xóa thất bại");
                resp.data = Ok("Xóa thành công");
            });
        }

        [HttpPost]
        [Route("LicenceBelongedSelect")]
        public ContentResult LicenceBelongedSelect([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(LicenceBelongedSelect), (req, resp) =>
            {
                resp.data = _licLicenceBelongedRepo.IQueryable(
                        p => p.zt == ((int)Enumzt.Enable).ToString())
                    .Select(p => new { id = p.Id, text = p.belonged }).ToList().Distinct().ToList();
            });
        }

        [HttpPost]
        [Route("BelongedList")]
        public ContentResult BelongedList([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(BelongedList), (req, resp) =>
            {
                resp.data = _licLicenceBelongedRepo.IQueryable(
                        p => p.zt == ((int)Enumzt.Enable).ToString())
                    .Select(s => new { id = s.Id, text = s.belonged }).ToList();
            });
        }

        #endregion

        #region Warehouse (WarehouseController)

        [HttpPost]
        [Route("WarehouseList")]
        public ContentResult WarehouseList([FromBody] WarehouseListRequest par)
        {
            return Run(par, nameof(WarehouseList), (req, resp) =>
            {
                var keyWord = FirstNonEmpty(req.keyWord, req.keyword);
                var data = _warehouseDmnService.QueryWarehouseInfo("", Org(req));
                if (!string.IsNullOrWhiteSpace(keyWord))
                    data = data.ToList().TreeWhere(t => t.name != null && t.name.Contains(keyWord), parentId: "ParentId");
                var treeList = (from item in data
                                let hasChildren = data.Count(t => t.parentId == item.Id) != 0
                                select new TreeGridModel
                                {
                                    id = item.Id,
                                    isLeaf = hasChildren,
                                    parentId = item.parentId,
                                    expanded = hasChildren,
                                    entityJson = item.ToJson()
                                }).ToList();
                resp.data = TreeJson(treeList.TreeGridJson(null));
            });
        }

        [HttpPost]
        [Route("WarehouseInfo")]
        public ContentResult WarehouseInfo([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(WarehouseInfo), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                resp.data = _kfWarehouseRepo.FindEntity(p => p.Id == id && p.OrganizeId == Org(req));
            });
        }

        [HttpPost]
        [Route("WarehouseSubmit")]
        public ContentResult WarehouseSubmit([FromBody] WarehouseSubmitRequest par)
        {
            return Run(par, nameof(WarehouseSubmit), (req, resp) =>
            {
                var entity = req.entity;
                if (entity == null) throw Fail("Thông tin kho không được để trống");
                if (string.IsNullOrWhiteSpace(entity.name)) throw Fail("Tên kho không được để trống");
                var keyWord = FirstNonEmpty(req.keyValue, req.keyWord);
                var isEdit = !string.IsNullOrWhiteSpace(keyWord);
                entity.zt = NormFlag(entity.zt, isEdit, "1");
                entity.isDefSyn = NormFlag(entity.isDefSyn, isEdit, "0");
                entity.OrganizeId = Org(req);
                entity.CreatorCode = UserCode(req);
                var staffghs = TokenToStringList(req.staffghs);
                var departmentIds = TokenToStringList(req.departmentIds);
                if (!_warehouseApp.SubmitForm(entity,
                        staffghs.Count > 0 ? staffghs.ToArray() : null,
                        departmentIds.Count > 0 ? departmentIds.ToArray() : null,
                        keyWord))
                    throw Fail("Không tìm thấy kho");
                resp.data = new { message = "Thao tác thành công", id = isEdit ? keyWord : entity.Id };
            });
        }

        [HttpPost]
        [Route("WarehouseDelete")]
        public ContentResult WarehouseDelete([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(WarehouseDelete), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                if (string.IsNullOrWhiteSpace(id)) throw Fail("Mã kho không được để trống");
                var entity = _kfWarehouseRepo.FindEntity(p => p.Id == id && p.OrganizeId == Org(req));
                if (entity == null) throw Fail("Không tìm thấy kho");
                _warehouseDmnService.DeleteWarehouse(id);
                resp.data = Ok("Xóa thành công.");
            });
        }

        [HttpPost]
        [Route("WarehouseDeptTree")]
        public ContentResult WarehouseDeptTree([FromBody] WarehouseTreeRequest par)
        {
            return Run(par, nameof(WarehouseDeptTree), (req, resp) =>
            {
                var warehouseId = FirstNonEmpty(req.keyWord, req.keyword, req.id);
                var depts = _sysDepartmentRepo.GetList(Org(req), ((int)Enumzt.Enable).ToString());
                var treeList = new List<TreeViewModel>();
                if (depts != null && depts.Count > 0)
                {
                    var deptWareRel = _relWarehouseDeptRepo.GetListByWarehouseId(warehouseId, Org(req))
                        ?? new List<RelWarehouseDeptEntity>();
                    depts.ToList().ForEach(p =>
                    {
                        treeList.Add(new TreeViewModel
                        {
                            id = p.Id,
                            text = p.Name,
                            value = p.Id,
                            parentId = p.ParentId,
                            isexpand = true,
                            complete = true,
                            showcheck = true,
                            hasChildren = true,
                            checkstate = deptWareRel.Any(q => q.deptId == p.Id) ? 1 : 0
                        });
                    });
                }
                resp.data = TreeJson(treeList.TreeViewJson(null));
            });
        }

        [HttpPost]
        [Route("WarehouseStaffTree")]
        public ContentResult WarehouseStaffTree([FromBody] WarehouseTreeRequest par)
        {
            return Run(par, nameof(WarehouseStaffTree), (req, resp) =>
            {
                var warehouseId = FirstNonEmpty(req.keyWord, req.keyword, req.id);
                var staff = _sysStaffRepo.GetValidStaffListByOrganizeId(Org(req));
                var treeList = new List<TreeViewModel>();
                if (staff != null && staff.Count > 0)
                {
                    var staffWareRel = _relWarehouseUserRepo.GetListByWarehouseId(warehouseId, Org(req))
                        ?? new List<RelWarehouseUserEntity>();
                    staff.ToList().ForEach(p =>
                    {
                        treeList.Add(new TreeViewModel
                        {
                            id = p.gh,
                            text = p.Name + "(" + p.gh + ")",
                            value = p.gh,
                            parentId = null,
                            isexpand = true,
                            complete = true,
                            showcheck = true,
                            hasChildren = true,
                            checkstate = staffWareRel.Any(q => q.gh == p.gh) ? 1 : 0
                        });
                    });
                }
                resp.data = TreeJson(treeList.TreeViewJson(null));
            });
        }

        [HttpPost]
        [Route("WarehouseTypeTree")]
        public ContentResult WarehouseTypeTree([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(WarehouseTypeTree), (req, resp) =>
            {
                var warehouse = _kfWarehouseRepo.IQueryable(
                    p => p.OrganizeId == Org(req) && p.zt == ((int)Enumzt.Enable).ToString()).ToList();
                var treeList = warehouse.Select(item => new TreeSelectModel
                {
                    id = item.Id,
                    text = item.name,
                    parentId = item.parentId
                }).ToList();
                resp.data = TreeJson(treeList.TreeSelectJson(null));
            });
        }

        [HttpPost]
        [Route("SyncProductList")]
        public ContentResult SyncProductList([FromBody] SyncProductListRequest par)
        {
            return Run(par, nameof(SyncProductList), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _warehouseDmnService.GetSyncProductList(pagination,
                    FirstNonEmpty(req.warehouseId, CurrentKfId()), req.wzlb,
                    FirstNonEmpty(req.keyWord, req.keyword), Org(req));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("ControlWz")]
        public ContentResult ControlWz([FromBody] ControlWzRequest par)
        {
            return Run(par, nameof(ControlWz), (req, resp) =>
            {
                var warehouseId = FirstNonEmpty(req.warehouseId, CurrentKfId());
                var rel = _relProductWarehouseRepo.FindEntity(
                    p => p.Id == req.relId && p.OrganizeId == Org(req) && p.warehouseId == warehouseId);
                if (rel == null) throw Fail("Không tìm thấy thông tin vật tư kho đã chỉ định");
                rel.zt = req.op == ((int)Enumzt.Enable).ToString()
                    ? ((int)Enumzt.Enable).ToString()
                    : ((int)Enumzt.Disable).ToString();
                rel.Modify();
                if (_relProductWarehouseRepo.Update(rel) <= 0) throw Fail("Kiểm soát thất bại");
                resp.data = Ok("Kiểm soát thành công");
            });
        }

        [HttpPost]
        [Route("FreshWhWzRel")]
        public ContentResult FreshWhWzRel([FromBody] FreshWhWzRelRequest par)
        {
            return Run(par, nameof(FreshWhWzRel), (req, resp) =>
            {
                var list = TokenToStringList(req.productIds);
                var warehouseId = FirstNonEmpty(req.warehouseId, CurrentKfId());
                if (!_warehouseApp.FreshWhAndwzRelList(list, req.opereateType, Org(req), warehouseId))
                    throw Fail("Thao tác thất bại");
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("KfWzUnit")]
        public ContentResult KfWzUnit([FromBody] KfWzUnitRequest par)
        {
            return Run(par, nameof(KfWzUnit), (req, resp) =>
            {
                var relId = FirstNonEmpty(req.relId, req.id);
                resp.data = _relProductWarehouseRepo.FindEntity(
                    p => p.Id == relId && p.OrganizeId == Org(req));
            });
        }

        [HttpPost]
        [Route("UnitByProId")]
        public ContentResult UnitByProId([FromBody] KfWzUnitRequest par)
        {
            return Run(par, nameof(UnitByProId), (req, resp) =>
            {
                var relId = FirstNonEmpty(req.relId, req.id);
                resp.data = _wzProductDmnService.GetProductAndUnitByProId(relId, Org(req));
            });
        }

        [HttpPost]
        [Route("UpdateKfWzUnit")]
        public ContentResult UpdateKfWzUnit([FromBody] UpdateKfWzUnitRequest par)
        {
            return Run(par, nameof(UpdateKfWzUnit), (req, resp) =>
            {
                var entity = _relProductWarehouseRepo.FindEntity(
                    p => p.Id == req.relId && p.OrganizeId == Org(req));
                if (entity == null) throw Fail("Không tìm thấy thông tin vật tư kho đã chỉ định");
                entity.unitId = req.unitId;
                entity.Modify();
                if (_relProductWarehouseRepo.Update(entity) <= 0) throw Fail("Thao tác thất bại");
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("BmWzLb")]
        public ContentResult BmWzLb([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(BmWzLb), (req, resp) =>
            {
                resp.data = _wzProductDmnService.GetBmWzLb(
                    FirstNonEmpty(req.warehouseId, CurrentKfId()), Org(req));
            });
        }

        [HttpPost]
        [Route("WarehouseProducts")]
        public ContentResult WarehouseProducts([FromBody] WarehouseProductsRequest par)
        {
            return Run(par, nameof(WarehouseProducts), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _warehouseDmnService.GetWarehouseProducts(pagination,
                    FirstNonEmpty(req.keyWord, req.keyword), req.lb, req.kzbz,
                    FirstNonEmpty(req.zt, req.wzzt), Org(req),
                    FirstNonEmpty(req.warehouseId, CurrentKfId()));
                resp.data = Paged(rows, pagination);
            });
        }

        #endregion

        #region Department (DepartmentController)

        [HttpPost]
        [Route("DepartmentQuery")]
        public ContentResult DepartmentQuery([FromBody] HerpKeywordRequest par)
        {
            return Run(par, nameof(DepartmentQuery), (req, resp) =>
            {
                resp.data = _sysDepartmentRepo.GetList(Org(req), zt: "1",
                    keyword: FirstNonEmpty(req.keyword, req.keyWord, req.key));
            });
        }

        [HttpPost]
        [Route("CurrentUserDepartment")]
        public ContentResult CurrentUserDepartment([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(CurrentUserDepartment), (req, resp) =>
            {
                resp.data = _sysUserDmnService.SelectUserDepartment(UserCode(req), Org(req));
            });
        }

        #endregion

        #region DeliveryQuery (DeliveryQueryController)

        [HttpPost]
        [Route("InStorageDelivery")]
        public ContentResult InStorageDelivery([FromBody] HerpKeywordRequest par)
        {
            return Run(par, nameof(InStorageDelivery), (req, resp) =>
            {
                resp.data = _kfCrkdjDmnService.SelectInStorageDeliveryInfo(
                    FirstNonEmpty(req.keyword, req.keyWord, req.key),
                    CurrentKfId(), UserCode(req), Org(req));
            });
        }

        [HttpPost]
        [Route("OutStorageDelivery")]
        public ContentResult OutStorageDelivery([FromBody] HerpKeywordRequest par)
        {
            return Run(par, nameof(OutStorageDelivery), (req, resp) =>
            {
                resp.data = _kfCrkdjDmnService.SelectInStorageDeliveryInfo(
                    FirstNonEmpty(req.keyword, req.keyWord, req.key),
                    CurrentKfId(), UserCode(req), Org(req),
                    ((int)EnumAuditState.Adopt).ToString());
            });
        }

        #endregion

        #region Home (HomeController)

        [HttpPost]
        [Route("PendingCount")]
        public ContentResult PendingCount([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(PendingCount), (req, resp) =>
            {
                resp.data = _homeApp.GetPendingCount();
            });
        }

        [HttpPost]
        [Route("NeedDeal")]
        public ContentResult NeedDeal([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(NeedDeal), (req, resp) =>
            {
                resp.data = new { html = _homeApp.AssembleNeedDealHtml() };
            });
        }

        [HttpPost]
        [Route("PsiByKf")]
        public ContentResult PsiByKf([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(PsiByKf), (req, resp) =>
            {
                try
                {
                    var result = new Newtouch.Herp.Domain.DTO.OutputDto.MonthlySummaryDTO[3];
                    result[0] = _homeApp.GetPsiCountVoByKf(
                        _storageDmnService.GetCkCountByKf(CurrentKfId(), Org(req)));
                    result[1] = _homeApp.GetPsiCountVoByKf(
                        _storageDmnService.GetRkCountByKf(CurrentKfId(), Org(req)));
                    result[2] = _homeApp.GetPsiCountVoByKf(
                        _storageDmnService.GetSyCountByKf(CurrentKfId(), Org(req)));
                    resp.data = result;
                }
                catch (LibFailedException) { throw; }
                catch
                {
                    throw Fail("Không thể lấy dữ liệu từ cơ sở dữ liệu. Vui lòng thử lại sau.");
                }
            });
        }

        [HttpPost]
        [Route("RkCountByLx")]
        public ContentResult RkCountByLx([FromBody] HerpRequestBase par)
        {
            return Run(par, nameof(RkCountByLx), (req, resp) =>
            {
                try
                {
                    var result = _storageDmnService.GetRkCountByLx(CurrentKfId(), Org(req))
                        ?? new List<ClassificationStatisticsEntity>();
                    _homeApp.TransformRkCount(result);
                    resp.data = result;
                }
                catch (LibFailedException) { throw; }
                catch
                {
                    throw Fail("Không thể lấy dữ liệu từ cơ sở dữ liệu. Vui lòng thử lại sau.");
                }
            });
        }

        #endregion
    }
}
