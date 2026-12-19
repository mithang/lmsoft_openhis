using Microsoft.AspNetCore.Mvc;
using Newtouch.EMR.API.Requests;
using Newtouch.EMR.Domain.Entity;
using Newtouch.EMR.Domain.ValueObjects.MedicalRecord;
using NewtouchHIS.Lib.Base.Exceptions;
using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.Linq;

namespace Newtouch.EMR.API.Controllers
{
    /// <summary>dot-145 (tiếp): LIS/PACS/y lệnh, điều dưỡng, trang đầu
    /// bệnh án, ghi chép điều dưỡng theo mẫu. Logic bọc đúng action web
    /// gốc tương ứng; xem chú thích từng endpoint.</summary>
    public partial class EmrController
    {
        #region LIS / PACS / y lệnh (MedicalRecordController web gốc)

        [HttpPost]
        [Route("GetLisData")]
        public ContentResult GetLisData([FromBody] GetLisPacsDataRequest par)
        {
            return Run(par, (req, resp) =>
            {
                resp.data = _medicalRecordDmnService.GetLisSqdhData(Org(req),
                    req.zymzh, req.type, req.ztmc, req.kssj, req.jssj);
            });
        }

        [HttpPost]
        [Route("GetPacsData")]
        public ContentResult GetPacsData([FromBody] GetLisPacsDataRequest par)
        {
            return Run(par, (req, resp) =>
            {
                resp.data = _medicalRecordDmnService.GetPacsSqdhData(Org(req),
                    req.zymzh, req.type, req.ztmc, req.kssj, req.jssj);
            });
        }

        [HttpPost]
        [Route("GetAdvice")]
        public ContentResult GetAdvice([FromBody] GetAdviceRequest par)
        {
            return Run(par, (req, resp) =>
            {
                Require(req.zyh, "Số nhập viện không được để trống.");
                var pagination = Page(req.page, req.rows);
                var adviceReq = new AdviceListRequestVO
                {
                    orgId = Org(req),
                    zyh = req.zyh,
                    // Contract chỉ có zyh/page/rows: mặc định toàn bộ đợt
                    // điều trị; BFF có thể thu hẹp bằng kssj/jssj.
                    kssj = req.kssj ?? new DateTime(1900, 1, 1),
                    jssj = req.jssj ?? new DateTime(2100, 1, 1),
                };
                var rows = _medicalRecordDmnService.AdviceGridView(pagination, adviceReq);
                resp.data = Paged(rows, pagination);
            });
        }

        #endregion

        #region Điều dưỡng (NursingRecordController web gốc)

        [HttpPost]
        [Route("GetNursingPatTree")]
        public ContentResult GetNursingPatTree([FromBody] GetNursingPatTreeRequest par)
        {
            return Run(par, (req, resp) =>
            {
                resp.data = _nursingRecordDmnService.GetPatTree(Org(req), req.zyzt, req.keyword);
            });
        }

        /// <summary>Rẽ hllx như GetGridJson web gốc: "1"=wz, "2"=ss,
        /// còn lại=yb. Service gốc trả toàn bộ dòng khớp (không phân
        /// trang thật) — bọc {rows,total,page,records} theo số dòng trả về.</summary>
        [HttpPost]
        [Route("GetNursingGrid")]
        public ContentResult GetNursingGrid([FromBody] GetNursingGridRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var orgId = Org(req);
                var pagination = Page(req.page, req.rows);
                object rows;
                int count;
                if (req.hllx == "1")
                {
                    var list = _nursingRecordWZDmnService.GetPaginationListWZ(pagination,
                        orgId, req.kssj, req.jsrq, req.zyh, req.wardCode, req.isShowDelete);
                    rows = list; count = list.Count;
                }
                else if (req.hllx == "2")
                {
                    var list = _nursingRecordSSDmnService.GetPaginationListSS(pagination,
                        orgId, req.kssj, req.jsrq, req.zyh, req.wardCode, req.isShowDelete);
                    rows = list; count = list.Count;
                }
                else
                {
                    var list = _nursingRecordDmnService.GetPaginationList(pagination,
                        orgId, req.kssj, req.jsrq, req.zyh, req.wardCode, req.isShowDelete);
                    rows = list; count = list.Count;
                }
                if (!pagination.records.HasValue || pagination.records.Value == 0)
                    pagination.records = count;
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("GetNursingForm")]
        public ContentResult GetNursingForm([FromBody] GetNursingFormRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var orgId = Org(req);
                Require(req.keyValue, "Mã phiếu điều dưỡng không được để trống.");
                // Lọc org (web gốc FindEntity theo khóa chính, không lọc).
                object data;
                if (req.hllx == "1")
                    data = _nursingRecordWZDmnService.FindEntity(p => p.Id == req.keyValue && p.OrganizeId == orgId);
                else if (req.hllx == "2")
                    data = _nursingRecordSSDmnService.FindEntity(p => p.Id == req.keyValue && p.OrganizeId == orgId);
                else
                    data = _nursingRecordDmnService.FindEntity(p => p.Id == req.keyValue && p.OrganizeId == orgId);
                if (data == null)
                    throw new FailedException("Không tìm thấy phiếu điều dưỡng.");
                resp.data = data;
            });
        }

        [HttpPost]
        [Route("GetSrlScl")]
        public ContentResult GetSrlScl([FromBody] GetSrlSclRequest par)
        {
            return Run(par, (req, resp) =>
            {
                resp.data = new
                {
                    srl = _nursingRecordDmnService.GetSrlScl(Org(req), req.zyh, req.rq, req.sj, req.bllx),
                    scl = _nursingRecordDmnService.GetScl(Org(req), req.zyh, req.rq, req.sj, req.bllx),
                };
            });
        }

        [HttpPost]
        [Route("SubmitNursing")]
        public ContentResult SubmitNursing([FromBody] SubmitNursingRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var orgId = Org(req);
                if (req.entity == null)
                    throw new FailedException("Dữ liệu phiếu điều dưỡng không được để trống.");
                // Ép OrganizeId/zt/CreatorCode từ identity như web gốc ép
                // OrganizeId/zt; service gốc tự kiểm org khi sửa và tự set
                // Id/CreateTime khi tạo mới. LƯU Ý giới hạn: service gốc
                // ghi đè CreatorCode/LastModifierCode bằng
                // OperatorProvider (rỗng ngoài session web) — xem báo cáo.
                if (req.hllx == "1")
                {
                    var entity = req.entity.ToObject<bl_hljl_wzEntity>();
                    entity.OrganizeId = orgId;
                    entity.zt = "1";
                    entity.CreatorCode = UserCode(req);
                    _nursingRecordWZDmnService.SubmitForm(entity, req.keyValue);
                }
                else if (req.hllx == "2")
                {
                    var entity = req.entity.ToObject<bl_hljl_ssEntity>();
                    entity.OrganizeId = orgId;
                    entity.zt = "1";
                    entity.CreatorCode = UserCode(req);
                    _nursingRecordSSDmnService.SubmitForm(entity, req.keyValue);
                }
                else
                {
                    var entity = req.entity.ToObject<bl_hljl_ybEntity>();
                    entity.OrganizeId = orgId;
                    entity.zt = "1";
                    entity.CreatorCode = UserCode(req);
                    _nursingRecordDmnService.SubmitForm(entity, req.keyValue);
                }
                resp.msg = "Lưu thành công.";
            });
        }

        [HttpPost]
        [Route("DeleteNursing")]
        public ContentResult DeleteNursing([FromBody] DeleteNursingRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var orgId = Org(req);
                Require(req.keyValue, "Mã phiếu điều dưỡng không được để trống.");
                // Service yb có DeleteForm(key,org) tự kiểm org; wz/ss
                // không có — xóa mềm trực tiếp kèm predicate org.
                if (req.hllx == "1")
                {
                    var ety = _nursingRecordWZDmnService.FindEntity(p => p.Id == req.keyValue && p.OrganizeId == orgId);
                    if (ety == null) throw new FailedException("Không tìm thấy phiếu điều dưỡng.");
                    ety.zt = "0";
                    ety.LastModifyTime = DateTime.Now;
                    ety.LastModifierCode = UserCode(req);
                    _nursingRecordWZDmnService.Update(ety);
                }
                else if (req.hllx == "2")
                {
                    var ety = _nursingRecordSSDmnService.FindEntity(p => p.Id == req.keyValue && p.OrganizeId == orgId);
                    if (ety == null) throw new FailedException("Không tìm thấy phiếu điều dưỡng.");
                    ety.zt = "0";
                    ety.LastModifyTime = DateTime.Now;
                    ety.LastModifierCode = UserCode(req);
                    _nursingRecordSSDmnService.Update(ety);
                }
                else
                {
                    _nursingRecordDmnService.DeleteForm(req.keyValue, orgId);
                }
                resp.msg = "Hủy hiệu lực thành công.";
            });
        }

        /// <summary>kind=srl|scl; segments mỗi đoạn 4 phần
        /// [tên|số lượng|đơn vị|cách dùng] như SubmitSrl/SubmitScl web
        /// gốc (web nhận chuỗi "a|b|c|d,e|f|g|h", API nhận mảng).</summary>
        [HttpPost]
        [Route("SaveSrlScl")]
        public ContentResult SaveSrlScl([FromBody] SaveSrlSclRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var orgId = Org(req);
                if (string.IsNullOrWhiteSpace(req.zyh) || string.IsNullOrWhiteSpace(req.rq)
                    || string.IsNullOrWhiteSpace(req.sj) || string.IsNullOrWhiteSpace(req.bllx))
                    throw new FailedException("Số nhập viện, ngày, giờ và loại bệnh án không được để trống.");
                if (req.segments == null || req.segments.Count == 0)
                    throw new FailedException("Dữ liệu bản ghi điều dưỡng không đúng định dạng.");
                var partsList = new List<string[]>();
                foreach (var segment in req.segments)
                {
                    if (segment == null || segment.Length < 4
                        || segment.Take(4).Any(p => string.IsNullOrWhiteSpace(p)))
                        throw new FailedException("Dữ liệu bản ghi điều dưỡng không đúng định dạng.");
                    partsList.Add(segment.Take(4).ToArray());
                }
                if (string.Equals(req.kind, "scl", StringComparison.OrdinalIgnoreCase))
                    _nursingRecordDmnService.SaveSclBatch(partsList, orgId, req.zyh, req.rq, req.sj, req.bllx, UserCode(req));
                else if (string.Equals(req.kind, "srl", StringComparison.OrdinalIgnoreCase))
                    _nursingRecordDmnService.SaveSrlBatch(partsList, orgId, req.zyh, req.rq, req.sj, req.bllx, UserCode(req));
                else
                    throw new FailedException("Loại lượng đưa vào/ra không hợp lệ.");
                resp.msg = "Thao tác thành công.";
            });
        }

        #endregion

        #region Trang đầu bệnh án (MRHomePageController web gốc)

        [HttpPost]
        [Route("GetHomePageList")]
        public ContentResult GetHomePageList([FromBody] GetHomePageListRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _mrHomePageDmnService.PatMainList(pagination, Org(req),
                    req.cyksrq, req.cyjsrq, req.bazt, null, req.keyword, req.cyts);
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("GetMainRecord")]
        public ContentResult GetMainRecord([FromBody] GetMainRecordRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var orgId = Org(req);
                if (!string.IsNullOrWhiteSpace(req.keyValue))
                    resp.data = _mrHomePageDmnService.GetMainRecord(orgId, req.keyValue);
                else
                {
                    Require(req.zyh, "Số nhập viện không được để trống.");
                    resp.data = _mrHomePageDmnService.GetMainRecordbybrjbxx(orgId, req.zyh);
                }
            });
        }

        [HttpPost]
        [Route("GetHomeDiag")]
        public ContentResult GetHomeDiag([FromBody] GetHomeDiagOpRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var orgId = Org(req);
                var list = _mrHomePageDmnService.GetDiagLsit(orgId, req.bah, req.zyh);
                if (list.Count == 0 && !string.IsNullOrWhiteSpace(req.bah))
                {
                    var exists = _mrbasyzdRepo.FindEntity(p => p.OrganizeId == orgId && p.BAH == req.bah && p.zt == "1");
                    if (exists == null)
                        list = _mrHomePageDmnService.GetPatHisZDInfo(req.bah, req.zyh, orgId, 2);
                }
                resp.data = new { rows = list, page = 1, records = list.Count, total = 1 };
            });
        }

        [HttpPost]
        [Route("GetHomeOp")]
        public ContentResult GetHomeOp([FromBody] GetHomeDiagOpRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var orgId = Org(req);
                var list = _mrHomePageDmnService.GetOPLsit(orgId, req.bah, req.zyh);
                if (list.Count == 0 && !string.IsNullOrWhiteSpace(req.bah))
                {
                    var exists = _mrbasyRepo.FindEntity(p => p.OrganizeId == orgId && p.BAH == req.bah && p.zt == "1");
                    if (exists == null)
                        list = _mrHomePageDmnService.GetPatHisOperInfo(req.bah, req.zyh, orgId);
                }
                resp.data = new { rows = list, page = 1, records = list.Count, total = 1 };
            });
        }

        [HttpPost]
        [Route("GetSettlement")]
        public ContentResult GetSettlement([FromBody] GetSettlementRequest par)
        {
            return Run(par, (req, resp) =>
            {
                Require(req.zyh, "Số nhập viện không được để trống.");
                resp.data = _mrHomePageDmnService.SettlementQuery(req.zyh, Org(req));
            });
        }

        /// <summary>dot-160: phí điều trị chi tiết theo khoản mục, bọc
        /// MRHomePageController.GetFormJsonFee web gốc
        /// (GetMainRecordZyFeeDetail: usp_sync_patfeefromSett, ZFY null thì
        /// domain tự rơi xuống view V_HIS_InpPatFeeForBA). Proc lỗi
        /// collation cross-DB trên demo (ghi chú dot-145 ở trang bìa) thì
        /// fallback nhánh view gốc GetMainRecordZyFeeDetailOld và khai
        /// source='view-fallback' — số liệu vẫn thật từ Sett, không bịa.
        /// Trả {zyh, source, fee:{...khoản mục MainFeeInfo}}.</summary>
        [HttpPost]
        [Route("GetPatientFeeDetail")]
        public ContentResult GetPatientFeeDetail([FromBody] GetPatFeeRequest par)
        {
            return Run(par, (req, resp) =>
            {
                Require(req.zyh, "Số nhập viện không được để trống.");
                var orgId = Org(req);
                string source = "sett-proc";
                Newtouch.EMR.Domain.ValueObjects.MRHomePage.BasyVO vo;
                try
                {
                    vo = _mrHomePageDmnService.GetMainRecordZyFeeDetail(
                        new Newtouch.EMR.Domain.ValueObjects.MRHomePage.BasyVO(), orgId, req.zyh);
                }
                catch (Exception)
                {
                    source = "view-fallback";
                    vo = _mrHomePageDmnService.GetMainRecordZyFeeDetailOld(
                        new Newtouch.EMR.Domain.ValueObjects.MRHomePage.BasyVO(), orgId, req.zyh);
                }
                resp.data = new
                {
                    zyh = req.zyh,
                    source = source,
                    fee = new
                    {
                        vo.ZFY, vo.ZFJE, vo.QTFY, vo.YLFUF, vo.ZLCZF, vo.HLF,
                        vo.BLZDF, vo.SYSZDF, vo.YXXZDF, vo.LCZDXMF, vo.FSSZLXMF,
                        vo.WLZLF, vo.SSZLF, vo.MAF, vo.SSF, vo.KFF, vo.ZYZLF,
                        vo.XYF, vo.KJYWF, vo.ZCYF, vo.ZCYF1, vo.XF, vo.BDBLZPF,
                        vo.QDBLZPF, vo.NXYZLZPF, vo.XBYZLZPF, vo.HCYYCLF,
                        vo.YYCLF, vo.YCXYYCLF, vo.QTF,
                    },
                };
            });
        }

        /// <summary>dot-160: phí BHYT/quyết toán — đối tượng + các lần
        /// quyết toán Sett zy_js (jzfy BHYT trả, zffy tự trả, xjzf tiền
        /// mặt) qua domain GetPatInsuranceFee. Chỉ đọc; chưa quyết toán
        /// thì settlements rỗng thật.</summary>
        [HttpPost]
        [Route("GetPatientInsuranceFee")]
        public ContentResult GetPatientInsuranceFee([FromBody] GetPatFeeRequest par)
        {
            return Run(par, (req, resp) =>
            {
                Require(req.zyh, "Số nhập viện không được để trống.");
                resp.data = _mrHomePageDmnService.GetPatInsuranceFee(Org(req), req.zyh);
            });
        }

        /// <summary>Dữ liệu trang bìa + chẩn đoán + phẫu thuật để Next tự
        /// render (SSRS ngoài không có) — thay ReportController.BasyReport.</summary>
        [HttpPost]
        [Route("GetBasyReportData")]
        public ContentResult GetBasyReportData([FromBody] GetBasyReportDataRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var orgId = Org(req);
                Require(req.zyh, "Số nhập viện không được để trống.");
                var main = _mrHomePageDmnService.GetMainRecordbybrjbxx(orgId, req.zyh);
                var bah = main != null ? main.BAH : null;
                resp.data = new
                {
                    main = main,
                    diag = _mrHomePageDmnService.GetDiagLsit(orgId, bah, req.zyh),
                    op = _mrHomePageDmnService.GetOPLsit(orgId, bah, req.zyh),
                    fee = _mrHomePageDmnService.GetMainRecordZyFee(orgId, req.zyh),
                };
            });
        }

        [HttpPost]
        [Route("SubmitHomeBasic")]
        public ContentResult SubmitHomeBasic([FromBody] SubmitHomeBasicRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                if (req.vo == null)
                    throw new FailedException("Thông tin trang đầu bệnh án không được để trống.");
                if (!string.IsNullOrWhiteSpace(req.keyValue))
                {
                    if (!string.IsNullOrWhiteSpace(req.vo.Id) && req.vo.Id != req.keyValue)
                        throw new FailedException("Thông tin bệnh án bất thường, Vui lòng làm mới và thử lại");
                    req.vo.Id = req.keyValue;
                }
                _mrHomePageDmnService.PatBasicSubmit(req.vo, req.reldto, req.blmbId,
                    Org(req), Rygh(req), req.userName);
                resp.msg = "Lưu trang đầu bệnh án thành công";
            });
        }

        /// <summary>Cổng quyết toán như SubmitZdList/SubmitMR web gốc:
        /// đã quyết toán + tham số OutpatDiagModifyOpen=OFF thì chặn;
        /// tham số đồng bộ (code) =ON thì SynchronizationZD sau khi lưu.</summary>
        [HttpPost]
        [Route("SubmitHomeDiag")]
        public ContentResult SubmitHomeDiag([FromBody] SubmitHomeDiagRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var orgId = Org(req);
                if (req.list == null || req.list.Count == 0)
                    throw new FailedException("Danh sách chẩn đoán không được để trống");
                var zyh = !string.IsNullOrWhiteSpace(req.zyh)
                    ? req.zyh : req.list.FirstOrDefault()?.ZYH;
                Require(zyh, "Số nhập viện không được để trống.");
                var settled = _mrHomePageDmnService.SettlementQuery(zyh, orgId);
                var syncParam = _mrHomePageDmnService.DiagnosticSave(req.code, orgId);
                var modifyParam = _mrHomePageDmnService.DiagnosticSave("OutpatDiagModifyOpen", orgId);
                if (settled.Count > 0 && modifyParam.Count > 0
                    && (modifyParam[0].Value == "OFF" || modifyParam[0].Value == "off"))
                {
                    throw new FailedException("Bệnh nhân đã quyết toán không được thêm/sửa thông tin chẩn đoán");
                }
                _mrHomePageDmnService.ZdListSubmit(req.list, orgId, Rygh(req));
                if (syncParam.Count > 0
                    && (syncParam[0].Value == "ON" || syncParam[0].Value == "on"))
                {
                    _mrHomePageDmnService.SynchronizationZD(zyh, orgId);
                }
                resp.msg = "Lưu thông tin chẩn đoán thành công";
            });
        }

        [HttpPost]
        [Route("SubmitHomeOp")]
        public ContentResult SubmitHomeOp([FromBody] SubmitHomeOpRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                if (req.list == null || req.list.Count == 0)
                    throw new FailedException("Danh sách phẫu thuật không được để trống");
                _mrHomePageDmnService.OpListSubmit(req.list, Org(req), Rygh(req));
                resp.msg = "Lưu phẫu thuật thành công";
            });
        }

        #endregion

        #region Ghi chép điều dưỡng theo mẫu (TemplateDesignController)

        [HttpPost]
        [Route("GetHljlData")]
        public ContentResult GetHljlData([FromBody] GetHljlDataRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var orgId = Org(req);
                var pagination = Page(req.page, req.rows);
                IList<HljldataVO> rows;
                if (!string.IsNullOrWhiteSpace(req.mbbh))
                    rows = _hljlDataRepo.mbbhselect(req.zyh, req.mbbh, orgId, req.kssj, req.jssj);
                else
                    rows = _hljlDataRepo.HljlLoadData(pagination, req.zyh, req.blId, orgId, req.kssj, req.jssj);
                if (!pagination.records.HasValue || pagination.records.Value == 0)
                    pagination.records = rows.Count;
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("SubmitHljl")]
        public ContentResult SubmitHljl([FromBody] SubmitHljlRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var orgId = Org(req);
                Require(req.zyh, "Số nhập viện không được để trống.");
                if (req.data == null || req.data.Count == 0)
                    throw new FailedException("Dữ liệu ghi chép điều dưỡng không được để trống.");
                if (!string.IsNullOrWhiteSpace(req.blId))
                    RequireRelation(orgId, req.blId, req.zyh);
                foreach (var item in req.data)
                {
                    // Ép blId theo request (không tin blId từng dòng) và
                    // kiểm dòng sửa thuộc tổ chức trước BtnSubmit (repo gốc
                    // update theo Id, không lọc org).
                    item.blId = req.blId;
                    if (!string.IsNullOrWhiteSpace(item.Id))
                    {
                        var existing = _hljlDataRepo.FindEntity(p => p.Id == item.Id && p.OrganizeId == orgId);
                        if (existing == null)
                            throw new FailedException("Không tìm thấy ghi chép điều dưỡng.");
                    }
                }
                _hljlDataRepo.BtnSubmit(Operator(req), req.data, req.blId, req.zyh);
                resp.data = new { blId = req.blId };
                resp.msg = "Lưu ghi chép điều dưỡng thành công";
            });
        }

        [HttpPost]
        [Route("DeleteHljl")]
        public ContentResult DeleteHljl([FromBody] DeleteHljlRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var orgId = Org(req);
                Require(req.id, "Mã ghi chép điều dưỡng không được để trống.");
                // Lọc org (web gốc DelRecords FindEntity theo Id thuần).
                var ety = _hljlDataRepo.FindEntity(p => p.Id == req.id && p.OrganizeId == orgId);
                if (ety == null)
                    throw new FailedException("Không tìm thấy ghi chép điều dưỡng.");
                ety.zt = "0";
                ety.LastModifyTime = DateTime.Now;
                ety.LastModifierCode = UserCode(req);
                _hljlDataRepo.Update(ety);
                resp.msg = "Xóa thành công";
            });
        }

        #endregion

        #region Nhân viên + print-data in y lệnh/điều dưỡng (dot-162)

        /// <summary>dot-162: danh sách nhân viên hiệu lực của tổ chức —
        /// bọc GetValidStaffListByOrganizeId của ISysStaffRepo EMR
        /// (MedRecordTemplateController.GetSysStaff web gốc), OrganizeId
        /// từ envelope.</summary>
        [HttpPost]
        [Route("GetStaffList")]
        public ContentResult GetStaffList([FromBody] GetStaffListRequest par)
        {
            return Run(par, (req, resp) =>
            {
                resp.data = _sysStaffRepo.GetValidStaffListByOrganizeId(Org(req));
            });
        }

        /// <summary>dot-162: dữ liệu in y lệnh dài hạn — bọc
        /// ICommonDmnService.GetPrintCqyzData (YzPreView/GetZyCqYzData
        /// web gốc); org từ envelope thay vì orgId client truyền như
        /// gốc. DCWriter không đụng (chỉ trả print-data).</summary>
        [HttpPost]
        [Route("GetPrintCqyz")]
        public ContentResult GetPrintCqyz([FromBody] GetPrintDataRequest par)
        {
            return Run(par, (req, resp) =>
            {
                Require(req.zyh, "Số nhập viện không được để trống.");
                resp.data = _commonDmnService.GetPrintCqyzData(req.zyh.Trim(), Org(req), req.isSign);
            });
        }

        /// <summary>dot-162: dữ liệu in y lệnh lâm thời — bọc
        /// GetPrintLsyzData (YzPreView/GetZyLsYzData web gốc).</summary>
        [HttpPost]
        [Route("GetPrintLsyz")]
        public ContentResult GetPrintLsyz([FromBody] GetPrintDataRequest par)
        {
            return Run(par, (req, resp) =>
            {
                Require(req.zyh, "Số nhập viện không được để trống.");
                resp.data = _commonDmnService.GetPrintLsyzData(req.zyh.Trim(), Org(req), req.isSign);
            });
        }

        /// <summary>dot-162: thông tin bệnh nhân nội trú cho phiếu in —
        /// bọc GetInpatInfo (YzPreView/GetInpatInfo web gốc); org từ
        /// envelope (gốc fallback OrganizeId session khi orgId null).</summary>
        [HttpPost]
        [Route("GetInpatInfo")]
        public ContentResult GetInpatInfo([FromBody] GetPrintDataRequest par)
        {
            return Run(par, (req, resp) =>
            {
                Require(req.zyh, "Số nhập viện không được để trống.");
                resp.data = _commonDmnService.GetInpatInfo(req.zyh.Trim(), Org(req));
            });
        }

        /// <summary>dot-162: dữ liệu in phiếu điều dưỡng — bọc
        /// GetPrintHljlData (YzPreView/GetHljldData web gốc, org session
        /// như gốc).</summary>
        [HttpPost]
        [Route("GetPrintHljl")]
        public ContentResult GetPrintHljl([FromBody] GetPrintDataRequest par)
        {
            return Run(par, (req, resp) =>
            {
                Require(req.zyh, "Số nhập viện không được để trống.");
                resp.data = _commonDmnService.GetPrintHljlData(req.zyh.Trim(), Org(req), req.hljb);
            });
        }

        #endregion
    }
}
