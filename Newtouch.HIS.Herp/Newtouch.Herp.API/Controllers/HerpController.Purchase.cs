using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json.Linq;
using Newtouch.Herp.API.Requests;
using Newtouch.Herp.Domain.DTO.InputDto.Purchase;
using Newtouch.Herp.Domain.DTO.OutputDto.Purchase;
using Newtouch.Herp.Domain.Entity.Purchase;
using Newtouch.Herp.Domain.ValueObjects.Purchase;

namespace Newtouch.Herp.API.Controllers
{
    /// <summary>
    /// dot-146 (tiếp): Purchase / ReturnedMaterials — copy-adapt thân action
    /// web gốc. Các action YY (Bill/Delivery/BillPay/YyQuery/LocationDelete)
    /// gọi đúng SunPurchaseDmnService gốc (hệ thống mua sắm tập trung ngoài);
    /// dịch vụ không khả dụng -> FAIL rõ ràng như SunUnavailable của web gốc,
    /// không giả lập dữ liệu. PurchaseUpload*/SubmitAndUploadPurchase/
    /// LocationUpload không có trong API (upload/gọi ngoài, theo contract).
    /// </summary>
    public partial class HerpController
    {
        private static Exception SunUnavailable()
        {
            return Fail("Dịch vụ mua sắm tập trung hiện không khả dụng, vui lòng thử lại sau.");
        }

        // Guard dùng chung SubmitPurchase (copy ValidatePurchase web gốc,
        // message theo UI Form.cshtml).
        private static void ValidatePurchase(PurchaseEntity cgEntity, List<PurchaseDetailEntity> cgmxList)
        {
            if (cgEntity == null) throw Fail("Dữ liệu đơn mua hàng không được để trống");
            if (string.IsNullOrWhiteSpace(cgEntity.czlx)) throw Fail("Loại thao tác không được để trống");
            if (TooLong(cgEntity.czlx, 1)) throw Fail("Loại thao tác không được vượt quá 1 ký tự");
            if (string.IsNullOrWhiteSpace(cgEntity.yybm)) throw Fail("Mã bệnh viện không được để trống");
            if (TooLong(cgEntity.yybm, 20)) throw Fail("Mã bệnh viện không được vượt quá 20 ký tự");
            if (string.IsNullOrWhiteSpace(cgEntity.psdbm)) throw Fail("Mã điểm giao hàng là bắt buộc");
            if (TooLong(cgEntity.psdbm, 20)) throw Fail("Mã điểm giao hàng không được vượt quá 20 ký tự");
            if (string.IsNullOrWhiteSpace(cgEntity.ddlx)) throw Fail("Loại đơn hàng không được để trống");
            if (TooLong(cgEntity.ddlx, 1)) throw Fail("Loại đơn hàng không được vượt quá 1 ký tự");
            if (TooLong(cgEntity.cgfs, 1)) throw Fail("Phương thức mua sắm không được vượt quá 1 ký tự");
            if (TooLong(cgEntity.sfhbsfw, 1)) throw Fail("Có kèm dịch vụ đi kèm không được vượt quá 1 ký tự");
            if (TooLong(cgEntity.zwdhrq, 10)) throw Fail("Ngày giao hàng muộn nhất không được vượt quá 10 ký tự");
            if (TooLong(cgEntity.xtbm, 80)) throw Fail("Mã hệ thống không được vượt quá 80 ký tự");
            if (cgmxList == null || cgmxList.Count == 0) throw Fail("Vui lòng chọn dữ liệu cần chỉnh sửa!");
            foreach (var d in cgmxList)
            {
                if (d == null) throw Fail("Dữ liệu chi tiết đơn mua hàng không được để trống");
                if (string.IsNullOrWhiteSpace(d.productCode)) throw Fail("Thuốc là bắt buộc");
                if (TooLong(d.productCode, 20)) throw Fail("Mã thuốc không được vượt quá 20 ký tự");
                if (string.IsNullOrWhiteSpace(d.sxh)) throw Fail("Số thứ tự không được để trống");
                if (TooLong(d.sxh, 20)) throw Fail("Số thứ tự không được vượt quá 20 ký tự");
                if (string.IsNullOrWhiteSpace(d.cglx)) throw Fail("Loại mua sắm không được để trống");
                if (TooLong(d.cglx, 1)) throw Fail("Loại mua sắm không được vượt quá 1 ký tự");
                if (string.IsNullOrWhiteSpace(d.cgggxh)) throw Fail("Quy cách mua sắm không được để trống");
                if (TooLong(d.cgggxh, 300)) throw Fail("Quy cách mua sắm không được vượt quá 300 ký tự");
                if (string.IsNullOrWhiteSpace(d.cgsl) || !decimal.TryParse(d.cgsl, out var cgsl) || cgsl <= 0 || cgsl != Math.Floor(cgsl))
                    throw Fail("Số lượng phải là số nguyên lớn hơn 0");
                if (string.IsNullOrWhiteSpace(d.cgdj) || !decimal.TryParse(d.cgdj, out var cgdj) || cgdj < 0)
                    throw Fail("Đơn giá phải là số không âm");
                if (string.IsNullOrWhiteSpace(d.qybm)) throw Fail("Mã doanh nghiệp không được để trống");
                if (TooLong(d.qybm, 20)) throw Fail("Mã doanh nghiệp không được vượt quá 20 ký tự");
                if (string.IsNullOrWhiteSpace(d.sfjj)) throw Fail("Có đàm phán giá không được để trống");
                if (TooLong(d.sfjj, 10)) throw Fail("Có đàm phán giá không được vượt quá 10 ký tự");
                if (string.IsNullOrWhiteSpace(d.psyq)) throw Fail("Yêu cầu giao hàng không được để trống");
                if (TooLong(d.psyq, 10)) throw Fail("Yêu cầu giao hàng không được vượt quá 10 ký tự");
                if (string.IsNullOrWhiteSpace(d.dcpsbs)) throw Fail("Dấu hiệu giao hàng không được để trống");
                if (TooLong(d.dcpsbs, 10)) throw Fail("Dấu hiệu giao hàng không được vượt quá 10 ký tự");
                if (TooLong(d.hctbdm, 30)) throw Fail("Mã thầu không được vượt quá 30 ký tự");
                if (TooLong(d.hcxfdm, 80)) throw Fail("Mã thầu phụ không được vượt quá 80 ký tự");
                if (TooLong(d.yybddm, 20)) throw Fail("Mã bệnh viện của thuốc không được vượt quá 20 ký tự");
                if (TooLong(d.pssm, 300)) throw Fail("Mô tả giao hàng không được vượt quá 300 ký tự");
                if (TooLong(d.cwxx, 80)) throw Fail("Thông tin lỗi không được vượt quá 80 ký tự");
                if (TooLong(d.bzsm, 80)) throw Fail("Ghi chú không được vượt quá 80 ký tự");
            }
        }

        #region Purchase (PurchaseController)

        [HttpPost]
        [Route("PurchaseGrid")]
        public ContentResult PurchaseGrid([FromBody] PurchaseGridRequest par)
        {
            return Run(par, nameof(PurchaseGrid), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _purchaseRepo.GetPurchaseGridJson(pagination,
                    StartDate(req.kssj), EndDate(req.jssj), Org(req), req.ddzt ?? 0);
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("PurchaseById")]
        public ContentResult PurchaseById([FromBody] PurchaseIdRequest par)
        {
            return Run(par, nameof(PurchaseById), (req, resp) =>
            {
                resp.data = _purchaseDmnService.QueryPurchasebyId(
                    FirstNonEmpty(req.cgId, req.id), Org(req));
            });
        }

        [HttpPost]
        [Route("PurchaseDetailById")]
        public ContentResult PurchaseDetailById([FromBody] PurchaseIdRequest par)
        {
            return Run(par, nameof(PurchaseDetailById), (req, resp) =>
            {
                resp.data = _purchaseDmnService.QueryPurchaseDetailbyId(
                    FirstNonEmpty(req.cgId, req.id), Org(req));
            });
        }

        [HttpPost]
        [Route("PurchaseDelete")]
        public ContentResult PurchaseDelete([FromBody] PurchaseIdRequest par)
        {
            return Run(par, nameof(PurchaseDelete), (req, resp) =>
            {
                _purchaseRepo.PurchaseDelete(FirstNonEmpty(req.cgId, req.id), Org(req));
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("PurchaseState")]
        public ContentResult PurchaseState([FromBody] PurchaseStateRequest par)
        {
            return Run(par, nameof(PurchaseState), (req, resp) =>
            {
                _purchaseRepo.PurchaseStateUpdate(FirstNonEmpty(req.cgId), req.ddzt, Org(req));
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("SubmitPurchase")]
        public ContentResult SubmitPurchase([FromBody] SubmitPurchaseRequest par)
        {
            return Run(par, nameof(SubmitPurchase), (req, resp) =>
            {
                var cgEntity = req.entity;
                var cgmxList = req.detail ?? new List<PurchaseDetailEntity>();
                ValidatePurchase(cgEntity, cgmxList);
                cgEntity.OrganizeId = Org(req);
                cgEntity.CreatorCode = UserCode(req);
                cgEntity.jls = cgmxList.Count;
                var cgId = _purchaseRepo.SubmitForm(cgEntity, req.keyValue);
                if (req.keyValue != null)
                    _purchaseDetailRepo.DeleteItem(cgId, Org(req));
                foreach (var cgmx in cgmxList)
                {
                    cgmx.OrganizeId = Org(req);
                    cgmx.CreatorCode = UserCode(req);
                    _purchaseDetailRepo.InsertItem(cgmx, cgId);
                }
                resp.data = new { message = "Thao tác thành công", cgId = cgId };
            });
        }

        [HttpPost]
        [Route("BillGrid")]
        public ContentResult BillGrid([FromBody] BillGridRequest par)
        {
            return Run(par, nameof(BillGrid), (req, resp) =>
            {
                var result = _sunPurchaseDmnService.Purchase_YY156(Org(req), req.qybm, req.fpmxbhcxtj);
                if (result == null) throw SunUnavailable();
                resp.data = result;
            });
        }

        [HttpPost]
        [Route("BillAccept")]
        public ContentResult BillAccept([FromBody] BillAcceptRequest par)
        {
            return Run(par, nameof(BillAccept), (req, resp) =>
            {
                if (req.main == null) throw Fail("Dữ liệu hóa đơn không được để trống");
                var result = _sunPurchaseDmnService.Purchase_YY132(req.main, Org(req));
                if (!string.IsNullOrEmpty(result)) throw Fail("Nghiệm thu hóa đơn thất bại: " + result);
                _purchaseBillRepo.InsertItem(req.main, Org(req));
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("DeliveryGrid")]
        public ContentResult DeliveryGrid([FromBody] DeliveryGridRequest par)
        {
            return Run(par, nameof(DeliveryGrid), (req, resp) =>
            {
                var result = _sunPurchaseDmnService.Purchase_YY153(Org(req), req.qybm, req.psmxbhcxtj);
                if (result == null) throw SunUnavailable();
                resp.data = result;
            });
        }

        [HttpPost]
        [Route("DeliveryAccept")]
        public ContentResult DeliveryAccept([FromBody] DeliveryAcceptRequest par)
        {
            return Run(par, nameof(DeliveryAccept), (req, resp) =>
            {
                var vo = req.vo;
                if (vo == null) throw Fail("Dữ liệu phiếu giao hàng không được để trống");
                var main = new PurchaseMainYY131 { PSYSLX = vo.PSYSLX, JLS = 1 };
                var list = new List<PurchaseStructYY131>
                {
                    new PurchaseStructYY131
                    {
                        HCTBDM = vo.HCTBDM,
                        PSL = vo.PSL,
                        PSMXBH = vo.PSMXBH,
                        SCPH = vo.SCPH,
                        YSBGS = vo.YSBGS,
                        YSBZSM = vo.YSBZSM,
                        YSTGS = vo.YSTGS,
                    }
                };
                var result = _sunPurchaseDmnService.Purchase_YY131(main, list, Org(req));
                if (!string.IsNullOrEmpty(result)) throw Fail("Nghiệm thu phiếu giao hàng thất bại: " + result);
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("PurchaseStore")]
        public ContentResult PurchaseStore([FromBody] PurchaseStoreRequest par)
        {
            return Run(par, nameof(PurchaseStore), (req, resp) =>
            {
                resp.data = _purchaseDmnService.QueryPurchaseStorebyId(req.cgId, Org(req), CurrentKfId());
            });
        }

        [HttpPost]
        [Route("BillPayGrid")]
        public ContentResult BillPayGrid([FromBody] BillPayGridRequest par)
        {
            return Run(par, nameof(BillPayGrid), (req, resp) =>
            {
                var main = req.main ?? new PurchaseMainYY157();
                var sfwj = "0";
                var result = new List<PurchaseYY157VO>();
                while (sfwj == "0")
                {
                    var entity = _sunPurchaseDmnService.Purchase_YY157(main, Org(req));
                    if (entity == null) throw SunUnavailable();
                    if (entity.DETAIL?.STRUCT != null)
                    {
                        foreach (var obj in entity.DETAIL.STRUCT)
                        {
                            if (obj.FPZT == "20" || obj.FPZT == "30")
                            {
                                result.Add(new PurchaseYY157VO
                                {
                                    ZFBZ = obj.FPZT == "30" ? "Đã thanh toán" : "Chưa thanh toán",
                                    QYMC = _gysSupplierRepo.IQueryable(p =>
                                            p.py == obj.QYBM && p.OrganizeId == Org(req) && p.zt == "1")
                                        .ToList().FirstOrDefault()?.name ?? obj.QYBM,
                                    FPBH = obj.FPBH,
                                    FPDM = obj.FPDM,
                                    FPH = obj.FPH,
                                    FPRQ = obj.FPRQ,
                                    FPHSZJE = obj.FPHSZJE,
                                    QYBM = obj.QYBM,
                                    YYBM = obj.YYBM,
                                    PSDBM = obj.PSDBM,
                                    FPZT = obj.FPZT,
                                });
                            }
                        }
                    }
                    sfwj = entity.MAIN.SFWJ;
                    main.FPBHCXTJ = entity.MAIN.DCZHFPBH;
                }
                resp.data = result;
            });
        }

        [HttpPost]
        [Route("BillPayAccept")]
        public ContentResult BillPayAccept([FromBody] BillPayAcceptRequest par)
        {
            return Run(par, nameof(BillPayAccept), (req, resp) =>
            {
                if (req.main == null) throw Fail("Dữ liệu thanh toán hóa đơn không được để trống");
                var result = _sunPurchaseDmnService.Purchase_YY133(req.main, Org(req));
                if (!string.IsNullOrEmpty(result)) throw Fail("Xác nhận thanh toán hóa đơn thất bại: " + result);
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("LocationList")]
        public ContentResult LocationList([FromBody] HerpPagedRequest par)
        {
            return Run(par, nameof(LocationList), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var all = _purchaseLocationRepo.IQueryable()
                    .Where(p => p.OrganizeId == Org(req) && p.zt == "1")
                    .OrderByDescending(p => p.CreateTime).ToList();
                resp.data = PagedList(all, pagination);
            });
        }

        [HttpPost]
        [Route("LocationById")]
        public ContentResult LocationById([FromBody] HerpIdRequest par)
        {
            return Run(par, nameof(LocationById), (req, resp) =>
            {
                var id = FirstNonEmpty(req.id, req.keyValue, req.keyWord);
                resp.data = _purchaseLocationRepo.IQueryable()
                    .Where(p => p.Id == id && p.OrganizeId == Org(req) && p.zt == "1" && p.psdzt != 3)
                    .OrderByDescending(p => p.CreateTime).ToList().FirstOrDefault();
            });
        }

        [HttpPost]
        [Route("LocationSubmit")]
        public ContentResult LocationSubmit([FromBody] LocationSubmitRequest par)
        {
            return Run(par, nameof(LocationSubmit), (req, resp) =>
            {
                var entity = req.entity;
                if (entity == null) throw Fail("Dữ liệu điểm giao hàng không được để trống");
                if (string.IsNullOrWhiteSpace(entity.psdbm)) throw Fail("Mã điểm giao hàng là bắt buộc");
                if (TooLong(entity.psdbm, 50)) throw Fail("Mã điểm giao hàng không được vượt quá 50 ký tự");
                if (string.IsNullOrWhiteSpace(entity.psdmc)) throw Fail("Tên điểm giao hàng là bắt buộc");
                if (TooLong(entity.psdmc, 50)) throw Fail("Tên điểm giao hàng không được vượt quá 50 ký tự");
                if (string.IsNullOrWhiteSpace(entity.psdz)) throw Fail("Địa chỉ giao hàng là bắt buộc");
                if (TooLong(entity.psdz, 50)) throw Fail("Địa chỉ giao hàng không được vượt quá 50 ký tự");
                if (string.IsNullOrWhiteSpace(entity.lxrxm)) throw Fail("Họ tên người liên hệ là bắt buộc");
                if (TooLong(entity.lxrxm, 50)) throw Fail("Họ tên người liên hệ không được vượt quá 50 ký tự");
                if (string.IsNullOrWhiteSpace(entity.lxdh)) throw Fail("Số điện thoại liên hệ là bắt buộc");
                if (TooLong(entity.lxdh, 50)) throw Fail("Số điện thoại liên hệ không được vượt quá 50 ký tự");
                if (string.IsNullOrWhiteSpace(entity.yzbm)) throw Fail("Mã bưu chính là bắt buộc");
                if (TooLong(entity.yzbm, 50)) throw Fail("Mã bưu chính không được vượt quá 50 ký tự");
                entity.OrganizeId = Org(req);
                entity.CreatorCode = UserCode(req);
                _purchaseLocationRepo.SubmitForm(entity, Org(req), entity.Id);
                resp.data = new { message = "Thao tác thành công", id = entity.Id };
            });
        }

        [HttpPost]
        [Route("LocationDelete")]
        public ContentResult LocationDelete([FromBody] LocationDeleteRequest par)
        {
            return Run(par, nameof(LocationDelete), (req, resp) =>
            {
                var result = _sunPurchaseDmnService.Purchase_YY101(Org(req), req.id, req.czlx);
                if (result == "Success")
                {
                    _purchaseLocationRepo.LocationStateUpdate(req.id, Org(req), req.psdzt);
                    resp.data = Ok("Thao tác thành công");
                    return;
                }
                throw Fail("Hủy điểm giao hàng thất bại: " + result);
            });
        }

        /// <summary>YY query 151/152/154/155/157/158/159/160/161/162/164:
        /// vòng lặp phân trang SFWJ đúng web gốc, main deserialize vào đúng
        /// DTO gốc theo yy. 154/157 thay QYBM bằng tên nhà cung cấp như gốc.</summary>
        [HttpPost]
        [Route("YyQuery")]
        public ContentResult YyQuery([FromBody] YyQueryRequest par)
        {
            return Run(par, nameof(YyQuery), (req, resp) =>
            {
                var yy = (req.yy ?? "").Trim().ToUpperInvariant().Replace("YY", "");
                var main = req.main ?? new JObject();
                var orgId = Org(req);
                switch (yy)
                {
                    case "151":
                        resp.data = YyLoop<PurchaseMainYY151, OutputYY151, OutputStructYY151>(
                            main, orgId, (m, o) => _sunPurchaseDmnService.Purchase_YY151(m, o),
                            e => e.MAIN.SFWJ, e => e.MAIN.DCZHDDMXBH, (m, bh) => m.DDMXBHCXTJ = bh,
                            e => e.DETAIL?.STRUCT);
                        break;
                    case "152":
                        resp.data = YyLoop<PurchaseMainYY152, OutputYY152, OutputStructYY152>(
                            main, orgId, (m, o) => _sunPurchaseDmnService.Purchase_YY152(m, o),
                            e => e.MAIN.SFWJ, e => e.MAIN.DCZHTHMXBH, (m, bh) => m.THMXBHCXTJ = bh,
                            e => e.DETAIL?.STRUCT);
                        break;
                    case "154":
                        resp.data = YyLoop<PurchaseMainYY154, OutputYY154, OutputStructYY154>(
                            main, orgId, (m, o) => _sunPurchaseDmnService.Purchase_YY154(m, o),
                            e => e.MAIN.SFWJ, e => e.MAIN.DCZHPSDBH, (m, bh) => m.PSDBHCXTJ = bh,
                            e => e.DETAIL?.STRUCT,
                            obj => obj.QYBM = SupplierNameByPy(obj.QYBM, orgId));
                        break;
                    case "155":
                        resp.data = YyLoop<PurchaseMainYY155, OutputYY155, OutputStructYY155>(
                            main, orgId, (m, o) => _sunPurchaseDmnService.Purchase_YY155(m, o),
                            e => e.MAIN.SFWJ, e => e.MAIN.DCZHPSMXBH, (m, bh) => m.PSMXBHCXTJ = bh,
                            e => e.DETAIL?.STRUCT);
                        break;
                    case "157":
                        resp.data = YyLoop<PurchaseMainYY157, OutputYY157, OutputStructYY157>(
                            main, orgId, (m, o) => _sunPurchaseDmnService.Purchase_YY157(m, o),
                            e => e.MAIN.SFWJ, e => e.MAIN.DCZHFPBH, (m, bh) => m.FPBHCXTJ = bh,
                            e => e.DETAIL?.STRUCT,
                            obj => obj.QYBM = SupplierNameByPy(obj.QYBM, orgId));
                        break;
                    case "158":
                        resp.data = YyLoop<PurchaseMainYY158, OutputYY158, OutputStructYY158>(
                            main, orgId, (m, o) => _sunPurchaseDmnService.Purchase_YY158(m, o),
                            e => e.MAIN.SFWJ, e => e.MAIN.DCZHFPMXBH, (m, bh) => m.FPMXBHCXTJ = bh,
                            e => e.DETAIL?.STRUCT);
                        break;
                    case "159":
                        resp.data = YyLoop<PurchaseMainYY159, OutputYY159, OutputStructYY159>(
                            main, orgId, (m, o) => _sunPurchaseDmnService.Purchase_YY159(m, o),
                            e => e.MAIN.SFWJ, e => e.MAIN.DCZHDDMXBH, (m, bh) => m.DDMXBHCXTJ = bh,
                            e => e.DETAIL?.STRUCT);
                        break;
                    case "160":
                        resp.data = YyLoop<PurchaseMainYY160, OutputYY160, OutputStructYY160>(
                            main, orgId, (m, o) => _sunPurchaseDmnService.Purchase_YY160(m, o),
                            e => e.MAIN.SFWJ, e => e.MAIN.DCZHFPBH, (m, bh) => m.FPBHCXTJ = bh,
                            e => e.DETAIL?.STRUCT);
                        break;
                    case "161":
                        resp.data = YyLoop<PurchaseMainYY161, OutputYY161, OutputStructYY161>(
                            main, orgId, (m, o) => _sunPurchaseDmnService.Purchase_YY161(m, o),
                            e => e.MAIN.SFWJ, e => e.MAIN.DCZHPSMXBH, (m, bh) => m.PSMXBHCXTJ = bh,
                            e => e.DETAIL?.STRUCT);
                        break;
                    case "162":
                        resp.data = YyLoop<PurchaseMainYY162, OutputYY162, OutputStructYY162>(
                            main, orgId, (m, o) => _sunPurchaseDmnService.Purchase_YY162(m, o),
                            e => e.MAIN.SFWJ, e => e.MAIN.DCZHTHMXBH, (m, bh) => m.THMXBHCXTJ = bh,
                            e => e.DETAIL?.STRUCT);
                        break;
                    case "164":
                        resp.data = YyLoop<PurchaseMainYY164, OutputYY164, OutputStructYY164>(
                            main, orgId, (m, o) => _sunPurchaseDmnService.Purchase_YY164(m, o),
                            e => e.MAIN.SFWJ, e => e.MAIN.DCZHQYBM, (m, bh) => m.QYBMCXTJ = bh,
                            e => e.DETAIL?.STRUCT);
                        break;
                    default:
                        throw Fail("Mã truy vấn YY không được hỗ trợ: " + (req.yy ?? ""));
                }
            });
        }

        private string SupplierNameByPy(string qybm, string orgId)
        {
            return _gysSupplierRepo.IQueryable()
                .Where(p => p.py == qybm && p.OrganizeId == orgId && p.zt == "1")
                .ToList().FirstOrDefault()?.name ?? qybm;
        }

        private List<TStruct> YyLoop<TMain, TOutput, TStruct>(
            JObject mainJson, string orgId,
            Func<TMain, string, TOutput> call,
            Func<TOutput, string> sfwjOf,
            Func<TOutput, string> lastBhOf,
            Action<TMain, string> setNextBh,
            Func<TOutput, List<TStruct>> structOf,
            Action<TStruct> transform = null)
            where TMain : class, new()
            where TOutput : class
        {
            var main = mainJson.ToObject<TMain>() ?? new TMain();
            var result = new List<TStruct>();
            var sfwj = "0";
            while (sfwj == "0")
            {
                var entity = call(main, orgId);
                if (entity == null) throw SunUnavailable();
                var structList = structOf(entity);
                if (structList != null)
                {
                    foreach (var obj in structList)
                    {
                        transform?.Invoke(obj);
                        result.Add(obj);
                    }
                }
                sfwj = sfwjOf(entity);
                setNextBh(main, lastBhOf(entity));
            }
            return result;
        }

        #endregion

        #region ReturnedMaterials (ReturnedMaterialsController)

        [HttpPost]
        [Route("ReturnedGrid")]
        public ContentResult ReturnedGrid([FromBody] ReturnedGridRequest par)
        {
            return Run(par, nameof(ReturnedGrid), (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _returnedRepo.GetReturnedGridJson(pagination,
                    StartDate(req.kssj), EndDate(req.jssj), Org(req));
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("ReturnedById")]
        public ContentResult ReturnedById([FromBody] ReturnedIdRequest par)
        {
            return Run(par, nameof(ReturnedById), (req, resp) =>
            {
                resp.data = _purchaseDmnService.QueryPurchaseReturnbyId(
                    FirstNonEmpty(req.thId, req.id), Org(req));
            });
        }

        [HttpPost]
        [Route("ReturnedDetailById")]
        public ContentResult ReturnedDetailById([FromBody] ReturnedIdRequest par)
        {
            return Run(par, nameof(ReturnedDetailById), (req, resp) =>
            {
                resp.data = _purchaseDmnService.QueryPurchaseReturnDetailbyId(
                    FirstNonEmpty(req.thId, req.id), Org(req));
            });
        }

        [HttpPost]
        [Route("ReturnedDelete")]
        public ContentResult ReturnedDelete([FromBody] ReturnedIdRequest par)
        {
            return Run(par, nameof(ReturnedDelete), (req, resp) =>
            {
                _returnedRepo.PurchaseReturnDelete(FirstNonEmpty(req.thId, req.id), Org(req));
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("ReturnedState")]
        public ContentResult ReturnedState([FromBody] ReturnedStateRequest par)
        {
            return Run(par, nameof(ReturnedState), (req, resp) =>
            {
                _returnedRepo.PurchaseReturnStateUpdate(FirstNonEmpty(req.thId), req.thdzt, Org(req));
                resp.data = Ok("Thao tác thành công");
            });
        }

        [HttpPost]
        [Route("SubmitReturned")]
        public ContentResult SubmitReturned([FromBody] SubmitReturnedRequest par)
        {
            return Run(par, nameof(SubmitReturned), (req, resp) =>
            {
                var thEntity = req.entity;
                if (thEntity == null) throw Fail("Thông tin trả hàng không được để trống");
                var thmxList = req.detail ?? new List<ReturnedDetailEntity>();
                if (thmxList.Count == 0) throw Fail("Vui lòng chọn dữ liệu cần chỉnh sửa!");
                thEntity.OrganizeId = Org(req);
                thEntity.CreatorCode = UserCode(req);
                thEntity.JLS = thmxList.Count;
                var thId = _returnedRepo.SubmitForm(thEntity, req.keyValue);
                if (req.keyValue != null)
                    _returnedDetailRepo.DeleteItem(thId, Org(req));
                foreach (var cgmx in thmxList)
                {
                    cgmx.OrganizeId = Org(req);
                    cgmx.CreatorCode = UserCode(req);
                    _returnedDetailRepo.InsertItem(cgmx, thId);
                }
                resp.data = new { message = "Thao tác thành công", thId = thId };
            });
        }

        #endregion
    }
}
