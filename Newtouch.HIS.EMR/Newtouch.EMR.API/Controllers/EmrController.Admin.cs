using Microsoft.AspNetCore.Mvc;
using Newtouch.EMR.API.Requests;
using Newtouch.EMR.Domain.DTO;
using Newtouch.EMR.Domain.Entity;
using Newtouch.EMR.Domain.ValueObjects;
using Newtouch.Infrastructure;
using NewtouchHIS.Lib.Base.Exceptions;
using NewtouchHIS.Lib.Base.Extension;
using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.Linq;

namespace Newtouch.EMR.API.Controllers
{
    /// <summary>dot-145 (tiếp): cấu trúc bệnh án/phần tử (Bljgh), quy tắc
    /// viết (MedicalRules), từ mục (Blctgl), phần tử (Blys), ngoại trú
    /// (Outpatient), quyền mẫu (MedRecordTemplate). Mọi sửa/xóa theo key
    /// đều kiểm dòng thuộc tổ chức trước khi gọi repo gốc (repo gốc nhiều
    /// chỗ FindEntity theo khóa chính, không lọc org).</summary>
    public partial class EmrController
    {
        #region Cấu trúc bệnh án / phần tử (BljghController web gốc)

        [HttpPost]
        [Route("GetElementTree")]
        public ContentResult GetElementTree([FromBody] EmptyEmrRequest par)
        {
            return Run(par, (req, resp) =>
            {
                resp.data = _elementDomainRepo.GetElementTree(Org(req));
            });
        }

        [HttpPost]
        [Route("GetElementDetail")]
        public ContentResult GetElementDetail([FromBody] GetElementDetailRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _elementDomainRepo.GetElementDetail(pagination, Org(req), req.elementId);
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("GetBlTable")]
        public ContentResult GetBlTable([FromBody] KeywordEmrRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var orgId = Org(req);
                var keyword = req.keyword ?? "";
                resp.data = _bllxRepo.IQueryable(p => p.zt == "1" && p.OrganizeId == orgId
                    && p.IsRoot == "0" && p.bllxmc.Contains(keyword)).ToList();
            });
        }

        [HttpPost]
        [Route("GetBlysList")]
        public ContentResult GetBlysList([FromBody] KeywordEmrRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var list = _elementDomainRepo.GetBlys(req.keyword ?? "", Org(req));
                foreach (var item in list)
                    item.yslxmc = ((EnumBlys)item.yslx).GetDescription();
                resp.data = list;
            });
        }

        [HttpPost]
        [Route("GetBlysmx")]
        public ContentResult GetBlysmx([FromBody] KeywordEmrRequest par)
        {
            return Run(par, (req, resp) =>
            {
                resp.data = _elementDomainRepo.GetBlysmx(req.keyword ?? "", Org(req));
            });
        }

        [HttpPost]
        [Route("GetTableColumnList")]
        public ContentResult GetTableColumnList([FromBody] GetTableColumnListRequest par)
        {
            return Run(par, (req, resp) =>
            {
                // dot-1573 đúng BljghController.GetTableColumnList gốc
                // (repo GetTabColumnList: sys.columns/sys.types theo
                // object_id(@tabName), name like @keyword), nhưng chỉ
                // cho bảng đã cấu hình trong tổ chức của người gọi
                // (Table_EngLish_Name của nút cây, Zt=1) — gốc nhận
                // TableName tùy ý nên liệt kê được schema mọi bảng;
                // bảng ngoài cấu hình trả rỗng như object_id không
                // tồn tại ở gốc, không lộ thêm thông tin.
                var orgId = Org(req);
                var tableName = (req.tableName ?? "").Trim();
                var existing = tableName.Length == 0 ? null
                    : _elementDomainRepo.FindEntity(p => p.OrganizeId == orgId
                        && p.Zt == 1 && p.Table_EngLish_Name == tableName);
                resp.data = existing == null
                    ? new List<object>()
                    : (object)_elementDomainRepo.GetTabColumnList(tableName, req.keyword ?? "");
            });
        }

        [HttpPost]
        [Route("SubmitElement")]
        public ContentResult SubmitElement([FromBody] SubmitElementRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var orgId = Org(req);
                if (req.entity == null)
                    throw new FailedException("Dữ liệu bảng cấu trúc bệnh án không được để trống.");
                req.entity.OrganizeId = orgId;
                if (!string.IsNullOrWhiteSpace(req.keyValue))
                {
                    int id;
                    if (!int.TryParse(req.keyValue, out id))
                        throw new FailedException("Mã bảng cấu trúc bệnh án không hợp lệ.");
                    var existing = _elementDomainRepo.FindEntity(p => p.Id == id && p.OrganizeId == orgId);
                    if (existing == null)
                        throw new FailedException("Không tìm thấy bảng cấu trúc bệnh án.");
                    req.entity.LastModifierCode = UserCode(req);
                }
                else
                {
                    req.entity.CreatorCode = UserCode(req);
                }
                _elementDomainRepo.SubmitForm(req.entity, req.keyValue);
                resp.msg = "Lưu thành công";
            });
        }

        [HttpPost]
        [Route("DeleteElement")]
        public ContentResult DeleteElement([FromBody] DeleteByKeyRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                // Repo gốc đã lọc org + zt và ném lỗi khi không thấy.
                _elementDomainRepo.DeleteForm(req.keyValue, Org(req), Rygh(req));
                resp.msg = "Xóa thành công";
            });
        }

        [HttpPost]
        [Route("SubmitElementDetail")]
        public ContentResult SubmitElementDetail([FromBody] SubmitElementDetailRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var orgId = Org(req);
                if (req.entity == null)
                    throw new FailedException("Thao tác thất bại, thông tin quan trọng không được để trống.");
                req.entity.OrganizeId = orgId;
                req.entity.Element_Type_Name = ((EnumBlys)req.entity.Element_Type).GetDescription();
                if (!string.IsNullOrWhiteSpace(req.keyValue))
                {
                    int id;
                    if (!int.TryParse(req.keyValue, out id))
                        throw new FailedException("Mã trường bệnh án không hợp lệ.");
                    var existing = _elementDomainDetailRepo.FindEntity(p => p.Id == id && p.OrganizeId == orgId);
                    if (existing == null)
                        throw new FailedException("Không tìm thấy trường bệnh án.");
                    req.entity.LastModifierCode = UserCode(req);
                }
                else
                {
                    req.entity.CreatorCode = UserCode(req);
                    req.entity.CreateTime = DateTime.Now;
                }
                _elementDomainDetailRepo.SubmitForm(req.entity, req.keyValue);
                resp.msg = "Thao tác thành công.";
            });
        }

        [HttpPost]
        [Route("DeleteElementDetail")]
        public ContentResult DeleteElementDetail([FromBody] DeleteByKeyRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var orgId = Org(req);
                int id;
                if (string.IsNullOrWhiteSpace(req.keyValue) || !int.TryParse(req.keyValue, out id))
                    throw new FailedException("Mã trường bệnh án không hợp lệ.");
                var existing = _elementDomainDetailRepo.FindEntity(p => p.Id == id && p.OrganizeId == orgId);
                if (existing == null)
                    throw new FailedException("Không tìm thấy trường bệnh án.");
                _elementDomainDetailRepo.DeleteForm(req.keyValue);
                resp.msg = "Thao tác thành công.";
            });
        }

        #endregion

        #region Quy tắc viết bệnh án (MedicalRulesController web gốc)

        [HttpPost]
        [Route("GetRulesBllxTree")]
        public ContentResult GetRulesBllxTree([FromBody] EmptyEmrRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var orgId = Org(req);
                resp.data = _bllxRepo.IQueryable(p => p.zt == "1" && p.OrganizeId == orgId)
                    .OrderBy(p => p.bllx).ToList();
            });
        }

        [HttpPost]
        [Route("GetRulesList")]
        public ContentResult GetRulesList([FromBody] GetRulesListRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var orgId = Org(req);
                resp.data = _mrWritingRulesRepo.IQueryable()
                    .Where(p => p.Bllx == req.bllx && p.OrganizeId == orgId && p.zt == "1")
                    .OrderBy(p => p.Px).ToList();
            });
        }

        [HttpPost]
        [Route("GetRuleItem")]
        public ContentResult GetRuleItem([FromBody] GetRuleItemRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var orgId = Org(req);
                resp.data = _mrWritingRulesRepo.IQueryable(p => p.Id == req.id
                    && p.OrganizeId == orgId && p.zt == "1").ToList();
            });
        }

        [HttpPost]
        [Route("SubmitRule")]
        public ContentResult SubmitRule([FromBody] SubmitRuleRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var vo = new RulesEntityVo
                {
                    Bllx = req.bllx,
                    RulesType = req.rulesType,
                    RulesDay = req.rulesDay,
                    Remark = req.remark,
                    Px = req.px,
                    Id = req.id,
                    czlx = req.czlx,
                };
                // Overload dot-145: org/user tường minh, không session web.
                _medicalRulesDmnService.SubmitForm(vo, Org(req), UserCode(req));
                resp.msg = "Lưu quy tắc thành công";
            });
        }

        [HttpPost]
        [Route("DeleteRule")]
        public ContentResult DeleteRule([FromBody] DeleteRuleRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var rows = _mrWritingRulesRepo.DeleteForm(req.id, Org(req));
                if (rows == 0)
                    throw new FailedException("Không tìm thấy quy tắc cần xóa.");
                resp.msg = "Xóa quy tắc thành công";
            });
        }

        #endregion

        #region Từ mục (BlctglController web gốc)

        /// <summary>Cây từ mục: parentId trống/"0" = danh mục gốc kèm con
        /// (như GetTreeList web); parentId cụ thể = con của danh mục đó.
        /// Repo gốc lọc theo CreatorCode = user hiện tại (từ mục cá nhân
        /// theo qx) — giữ nguyên.</summary>
        [HttpPost]
        [Route("GetBlctglTree")]
        public ContentResult GetBlctglTree([FromBody] GetBlctglTreeRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var orgId = Org(req);
                var qx = req.qx ?? 0;
                if (!string.IsNullOrWhiteSpace(req.parentId) && req.parentId != "0")
                {
                    resp.data = _blctglRepo.GetTreeList(orgId, qx, UserCode(req), req.parentId);
                    return;
                }
                var roots = _blctglRepo.GetTreeList(orgId, qx, UserCode(req), "0");
                var tree = new List<object>();
                foreach (var root in roots)
                {
                    tree.Add(new
                    {
                        id = root.ID,
                        value = "parent",
                        text = root.mc,
                        parentId = (string)null,
                        hasChildren = true,
                        entity = root,
                        children = _blctglRepo.GetTreeList(orgId, qx, UserCode(req), root.ID),
                    });
                }
                resp.data = tree;
            });
        }

        [HttpPost]
        [Route("GetBlctglDiag")]
        public ContentResult GetBlctglDiag([FromBody] GetBlctglDiagRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var pagination = Page(req.page, req.rows);
                var rows = _commonDmnService.GetList(pagination, Org(req), req.keyword, req.zdlx);
                resp.data = Paged(rows, pagination);
            });
        }

        /// <summary>Như SubmitForm web gốc: type="mulu" tạo danh mục
        /// (parentId=0, qx=mlqx, mc=mlmc), còn lại tạo từ mục dưới
        /// parentId; sửa khi entity.ID có giá trị (kiểm org trước).</summary>
        [HttpPost]
        [Route("SubmitBlctgl")]
        public ContentResult SubmitBlctgl([FromBody] SubmitBlctglRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var orgId = Org(req);
                var entity = req.entity;
                if (entity == null)
                    throw new FailedException("Dữ liệu từ mục không được để trống.");
                var trimstr = new[] { ' ', '-', '\'', '"', '\\', '\n', '\r' };
                var keyValue = !string.IsNullOrWhiteSpace(req.keyValue) ? req.keyValue : entity.ID;
                if (!string.IsNullOrWhiteSpace(keyValue))
                {
                    var existing = _blctglRepo.FindEntity(p => p.ID == keyValue && p.OrganizeId == orgId);
                    if (existing == null)
                        throw new FailedException("Không tìm thấy từ mục.");
                    entity.ID = keyValue;
                    entity.LastModifierCode = UserCode(req);
                }
                else
                {
                    entity.ID = null;
                    if (req.type == "mulu")
                    {
                        entity.parentId = "0";
                        int mlqx;
                        if (!int.TryParse(req.mlqx, out mlqx))
                            throw new FailedException("Quyền danh mục không hợp lệ.");
                        entity.qx = mlqx;
                        entity.mc = (req.mlmc ?? "").Trim(trimstr);
                    }
                    else
                    {
                        entity.parentId = req.parentId ?? "";
                    }
                    entity.CreatorCode = UserCode(req);
                    entity.ksbm = req.deptCode;
                    entity.OrganizeId = orgId;
                }
                if (!string.IsNullOrWhiteSpace(entity.mc))
                    entity.mc = entity.mc.Trim(trimstr);
                if (!string.IsNullOrWhiteSpace(entity.ctnr))
                    entity.ctnr = entity.ctnr.Trim(trimstr);
                if (string.IsNullOrWhiteSpace(entity.mc))
                    throw new FailedException("Tên từ mục không được để trống.");
                _blctglRepo.SubmitForm(entity, entity.ID);
                resp.data = new { id = entity.ID };
                resp.msg = "Thao tác thành công.";
            });
        }

        [HttpPost]
        [Route("DeleteBlctgl")]
        public ContentResult DeleteBlctgl([FromBody] DeleteByKeyRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                // Repo gốc đã lọc org và ném lỗi khi không thấy.
                _blctglRepo.DeleteForm(req.keyValue, Org(req));
                resp.msg = "Thao tác thành công.";
            });
        }

        #endregion

        #region Phần tử bệnh án (BlysController web gốc)

        /// <summary>Repo gốc GetYsTree bỏ qua orgId (lộ chéo tổ chức) —
        /// ở đây lọc (OrganizeId = org hoặc "*") như các truy vấn phần tử
        /// khác của domain. yssjid trống = gốc "-1" kèm con như web.</summary>
        [HttpPost]
        [Route("GetBlysTree")]
        public ContentResult GetBlysTree([FromBody] GetBlysTreeRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var orgId = Org(req);
                Func<string, List<BlysEntity>> children = parentId => _blysRepo
                    .IQueryable(p => p.zt == "1" && p.yssjid == parentId
                        && (p.OrganizeId == orgId || p.OrganizeId == "*"))
                    .OrderBy(p => p.ysmc).ToList();
                if (!string.IsNullOrWhiteSpace(req.yssjid))
                {
                    resp.data = children(req.yssjid);
                    return;
                }
                var tree = new List<object>();
                foreach (var root in children("-1"))
                {
                    tree.Add(new
                    {
                        id = root.Id,
                        value = "",
                        text = root.ysmc,
                        parentId = (string)null,
                        hasChildren = true,
                        entity = root,
                        children = children(root.Id),
                    });
                }
                resp.data = tree;
            });
        }

        [HttpPost]
        [Route("GetBlysGrid")]
        public ContentResult GetBlysGrid([FromBody] GetBlysGridRequest par)
        {
            return Run(par, (req, resp) =>
            {
                var orgId = Org(req);
                var keyword = req.keyword ?? "";
                var list = _blysRepo.IQueryable(p => p.zt == "1"
                        && (p.OrganizeId == orgId || p.OrganizeId == "*")
                        && (keyword == "" || p.ysmc.Contains(keyword)))
                    .OrderBy(p => p.ysmc).ToList();
                var pagination = Page(req.page, req.rows);
                pagination.records = list.Count;
                var rows = list.Skip(((pagination.page ?? 1) - 1) * (pagination.rows ?? 15))
                    .Take(pagination.rows ?? 15).ToList();
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("SubmitBlys")]
        public ContentResult SubmitBlys([FromBody] SubmitBlysRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var orgId = Org(req);
                var entity = req.entity;
                if (entity == null || string.IsNullOrWhiteSpace(entity.ysmc)
                    || string.IsNullOrWhiteSpace(entity.DataSource))
                    throw new FailedException("Thao tác thất bại, thông tin quan trọng không được để trống.");
                if (string.IsNullOrWhiteSpace(entity.BindingPath))
                    entity.BindingPath = entity.yscode;
                if (!string.IsNullOrWhiteSpace(req.keyValue))
                {
                    // Chỉ sửa dòng của chính tổ chức (không sửa dòng "*").
                    var existing = _blysRepo.FindEntity(p => p.Id == req.keyValue && p.OrganizeId == orgId);
                    if (existing == null)
                        throw new FailedException("Không tìm thấy phần tử.");
                    entity.Id = req.keyValue;
                    entity.LastModifierCode = UserCode(req);
                }
                else
                {
                    entity.CreatorCode = UserCode(req);
                    entity.CreateTime = DateTime.Now;
                    entity.OrganizeId = orgId;
                    entity.Id = Guid.NewGuid().ToString();
                    entity.zt = "1";
                }
                _blysRepo.SubmitForm(entity, req.keyValue);
                resp.data = new { id = entity.Id };
                resp.msg = "Thao tác thành công.";
            });
        }

        [HttpPost]
        [Route("DeleteBlys")]
        public ContentResult DeleteBlys([FromBody] DeleteByKeyRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var orgId = Org(req);
                var existing = _blysRepo.FindEntity(p => p.Id == req.keyValue && p.OrganizeId == orgId);
                if (existing == null)
                    throw new FailedException("Không tìm thấy phần tử.");
                _blysRepo.DeleteForm(req.keyValue);
                resp.msg = "Thao tác thành công.";
            });
        }

        #endregion

        #region Ngoại trú (OutpatientController web gốc)

        [HttpPost]
        [Route("GetOutpatientList")]
        public ContentResult GetOutpatientList([FromBody] GetOutpatientListRequest par)
        {
            return Run(par, (req, resp) =>
            {
                // Rỗng = mặc định 1 (khám ngoại trú thông thường) như trang
                // web gốc mở mặc định; giá trị khác không phải số mới là lỗi.
                int mjzbz = 1;
                if (!string.IsNullOrWhiteSpace(req.mjzbz) && !int.TryParse(req.mjzbz, out mjzbz))
                    throw new FailedException("Loại khám ngoại trú không hợp lệ.");
                var pagination = Page(req.page, req.rows);
                var rows = _outpatientDmnService.GetTreatingOrTreatedList(pagination,
                    Org(req), mjzbz, Rygh(req), null, req.keyword);
                resp.data = Paged(rows, pagination);
            });
        }

        [HttpPost]
        [Route("GetOutpatientPat")]
        public ContentResult GetOutpatientPat([FromBody] GetOutpatientPatRequest par)
        {
            return Run(par, (req, resp) =>
            {
                Require(req.mzh, "Số khám không được để trống.");
                resp.data = _outpatientDmnService.GetPatMzbymzh(Org(req), req.mzh, Rygh(req));
            });
        }

        #endregion

        #region Quyền mẫu bệnh án (MedRecordTemplateController web gốc)

        [HttpPost]
        [Route("GetTemplateDuty")]
        public ContentResult GetTemplateDuty([FromBody] GetTemplateDutyRequest par)
        {
            return Run(par, (req, resp) =>
            {
                Require(req.blmbId, "Mã mẫu bệnh án không được để trống.");
                resp.data = _commonDmnService.GetblmbDuty(req.blmbId, Operator(req));
            });
        }

        /// <summary>list là JSON string đúng định dạng TempCtrlAssigned
        /// web gốc: [{gxId,dutyCode,dutyName,ctrlLevel,zt}]. Kiểm mẫu
        /// thuộc tổ chức và từng gxId (nếu có) thuộc tổ chức + đúng mẫu
        /// trước khi giao cho domain (repo gốc update theo Id thuần).</summary>
        [HttpPost]
        [Route("AssignTemplateDuty")]
        public ContentResult AssignTemplateDuty([FromBody] AssignTemplateDutyRequest par)
        {
            return RunWrite(par, (req, resp) =>
            {
                var orgId = Org(req);
                Require(req.mbId, "Mã mẫu bệnh án không được để trống.");
                Require(req.list, "Danh sách phân quyền mẫu không được để trống.");
                var mb = _blmblbRepo.FindEntity(p => p.Id == req.mbId && p.OrganizeId == orgId && p.zt == "1");
                if (mb == null)
                    throw new FailedException("Không tìm thấy mẫu bệnh án.");
                List<TemplateCtrlRequestDto> items;
                try
                {
                    items = JsonConvert.DeserializeObject<List<TemplateCtrlRequestDto>>(req.list);
                }
                catch
                {
                    throw new FailedException("Danh sách phân quyền mẫu không đúng định dạng.");
                }
                if (items == null)
                    throw new FailedException("Danh sách phân quyền mẫu không đúng định dạng.");
                foreach (var item in items)
                {
                    if (!string.IsNullOrWhiteSpace(item.gxId))
                    {
                        // GetTemplateDuty sinh gxId mới (newid) cho vị trí
                        // chưa phân quyền -> chưa có dòng là hợp lệ (insert).
                        // Chỉ chặn khi dòng đã tồn tại nhưng thuộc tổ chức
                        // khác hoặc mẫu khác (IDOR update).
                        var existing = _blmbqxkzRepo.FindEntity(p => p.Id == item.gxId);
                        if (existing != null && (existing.OrganizeId != orgId || existing.mbId != req.mbId))
                            throw new FailedException("Không tìm thấy phân quyền mẫu cần cập nhật.");
                    }
                }
                _blmblbDmnService.TempCtrlAssigned(req.list, req.mbId, Operator(req));
                resp.msg = "Phân quyền mẫu thành công";
            });
        }

        #endregion
    }
}
