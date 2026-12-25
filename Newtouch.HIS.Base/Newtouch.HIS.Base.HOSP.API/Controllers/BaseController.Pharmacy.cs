using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Application.Interface;
using Newtouch.HIS.Base.HOSP.Request;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.HIS.Domain.IDomainServices.PharmacyDrugStorage;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.HIS.Domain.ValueObjects;

namespace Newtouch.HIS.Base.HOSP.API.Controllers
{
    /// <summary>dot-147: dược — SysMedicine (trừ YibaoUploadApi BHYT ngoài),
    /// MedicineSupplier, PharmacyDepartment (+mở thuốc), PharmacyWindow,
    /// AntibioticType, SysMedicineElectronicPrescription (chỉ đọc như gốc).
    /// OrganizeId ép tổ chức session (orgScope="*" cho danh mục thuốc dùng
    /// chung như gốc cho phép "*"), kiểm IsMedicalOrganize như gốc.</summary>
    public partial class BaseController
    {
        private void RequireMedicalOrg(string org, bool allowStar = false)
        {
            if (allowStar && org == "*") return;
            if (!Svc<ISysOrganizeDmnService>().IsMedicalOrganize(org))
                throw Fail("Vui lòng chọn cơ sở y tế(Bệnh viện hoặc phòng khám)");
        }

        #region SysMedicine (Danh mục thuốc)

        [HttpPost("SysMedicine_GetGridJson")]
        public ContentResult SysMedicine_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                var rows = Svc<ISysMedicineDmnService>().GetPaginationList(ScopeOrg(r), pagination,
                    P(r, "zt"), P(r, "ypflCode"), Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("SysMedicine_GetFloatingYPXXJson")]
        public ContentResult SysMedicine_GetFloatingYPXXJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineRepo>().GetYbMedicineList(Org(r), Keyword(r)));
        }

        [HttpPost("SysMedicine_GetYbName")]
        public ContentResult SysMedicine_GetYbName([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineRepo>().GetYbName(Org(r), P(r, "lx"), Keyword(r)));
        }

        [HttpPost("SysMedicine_GetFloatingYPXNHXXJson")]
        public ContentResult SysMedicine_GetFloatingYPXNHXXJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineRepo>().GetYbXNHMedicineList(Keyword(r)));
        }

        [HttpPost("SysMedicine_GetFormJson")]
        public ContentResult SysMedicine_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = KeyInt(r);
                return keyValue.HasValue ? Svc<ISysMedicineDmnService>().GetFormJson(keyValue.Value) : null;
            });
        }

        [HttpPost("SysMedicine_SubmitForm")]
        public ContentResult SysMedicine_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = KeyInt(r);
                var org = ScopeOrg(r);
                // dot-1480: sua ban ghi thu vien chung "*" phai merge old
                // tu xt_yp_base (CommonLibrary GetFormJson goc), khong
                // phai xt_yp cua co so: old sai/rong lam model null cac
                // field ngoai form va SubmitMedicine ghi de len ban Base.
                var old = !keyValue.HasValue ? null
                    : org == "*"
                        ? Svc<ICommonLibraryDmnService>().GetFormJson(keyValue.Value)
                        : Svc<ISysMedicineDmnService>().GetFormJson(keyValue.Value);
                var model = Ent<SysMedicineVO>(r, old);
                ApplyFlag(model, r, "zt", keyValue.HasValue);
                model.ycmc = model.ycmc ?? "";
                // dot-1635: form gốc JS luôn postData.djdw = bzdw trước
                // SubmitForm (SysMedicineAdd.cshtml) — FE Next sửa bzdw
                // mà djdw cột-only giữ cũ qua Ent overlay nên đồng bộ
                // tại API đúng gốc, không để djdw lệch bzdw.
                model.djdw = model.bzdw;
                RequireMedicalOrg(org, allowStar: true);
                ForceIdentity(model, r, org, keyValue.HasValue);
                Svc<ISysMedicineDmnService>().SubmitMedicine(model, keyValue);
                var p = PList(r, "p", "yfbmList");
                // dot-247: chuyển tiếp token dịch vụ đã xác thực sang PDS
                // (xem SitePdsApiHelper.Request) thay đường mint proxy cần
                // bảng đăng ký xt_accessregistor vắng ở demo DB.
                var t = Svc<ISysPharmacyDepartmentApp>().SubmitEmpowermentPharmacyDepartment(
                    keyValue, P(r, "ypCode"), org, UserCode(r), p, r.Token, r.TokenType);
                var msg = string.IsNullOrWhiteSpace(t)
                    ? "Thao tác thành công."
                    : ("Lưu thông tin thuốc thành công,nhưng ủy quyền nhà thuốc/kho thuốc thất bại," + t);
                return Ok(msg);
            });
        }

        [HttpPost("SysMedicine_YibaoUploadApi")]
        public ContentResult SysMedicine_YibaoUploadApi([FromBody] BaseRequest req)
        {
            return Run(req, r => Blocked(
                "Không mở YibaoUploadApi qua API: đồng bộ thuốc lên hệ thống BHYT bên ngoài, " +
                "không giả lập trong vòng chuyển đổi này."));
        }

        [HttpPost("SysMedicine_GetPcSelectJson")]
        public ContentResult SysMedicine_GetPcSelectJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var entityList = Svc<ISysMedicalOrderFrequencyRepo>().GetOrderFrequencyList(Org(r));
                return entityList.Select(item => new { id = item.yzpcCode, text = item.yzpcmc }).ToList();
            });
        }

        [HttpPost("SysMedicine_GetKssById")]
        public ContentResult SysMedicine_GetKssById([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineAntibioticInfoRepo>()
                .GetKssInfo(Key(r, "Id", "id", "keyValue"), Org(r)));
        }

        [HttpPost("SysMedicine_SubmitKssForm")]
        public ContentResult SysMedicine_SubmitKssForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var entity = Ent<SysMedicineAntibioticInfoEntity>(r);
                entity.OrganizeId = Org(r);
                entity.zt = "1";
                entity.LastModifierCode = UserCode(r);
                entity.LastModifyTime = DateTime.Now;
                var getId = Svc<ISysMedicineAntibioticInfoRepo>().SubmitForm(entity);
                if (string.IsNullOrWhiteSpace(getId)) throw Fail("Lưu kháng sinh thất bại");
                return Ok("", new { id = getId });
            });
        }

        [HttpPost("SysMedicine_GetAllYfbm")]
        public ContentResult SysMedicine_GetAllYfbm([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysPharmacyDepartmentRepo>().GetEffectiveList(Org(r), null));
        }

        [HttpPost("SysMedicine_GetEmpowermentPharmacyDepartment")]
        public ContentResult SysMedicine_GetEmpowermentPharmacyDepartment([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysPharmacyDepartmentApp>()
                .EmpowermentPharmacyDepartmentQuery(P(r, "ypId"), Org(r), r.Token, r.TokenType));
        }

        [HttpPost("SysMedicine_SubmitEmpowermentPharmacyDepartment")]
        public ContentResult SysMedicine_SubmitEmpowermentPharmacyDepartment([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var result = Svc<ISysPharmacyDepartmentApp>().SubmitEmpowermentPharmacyDepartment(
                    KeyInt(r), P(r, "ypCode"), Org(r), UserCode(r), PList(r, "p", "yfbmList"), r.Token, r.TokenType);
                if (!string.IsNullOrWhiteSpace(result)) throw Fail(result);
                return Ok("Thao tác thành công");
            });
        }

        [HttpPost("SysMedicine_GetItemDetailsByCode")]
        public ContentResult SysMedicine_GetItemDetailsByCode([FromBody] BaseRequest req)
        {
            return Run(req, r => new
            {
                result = Svc<ISysMedicineDmnService>().GetTradePricePlus(P(r, "name")),
            });
        }

        [HttpPost("SysMedicine_GetUsageFloat")]
        public ContentResult SysMedicine_GetUsageFloat([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineDmnService>().GetUsageFloat(Keyword(r)));
        }

        #endregion

        #region MedicineSupplier (Nhà cung cấp thuốc)

        [HttpPost("MedicineSupplier_GetGridJson")]
        public ContentResult MedicineSupplier_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                var rows = Svc<ISysMedicineSupplierRepo>()
                    .GetPagintionList(Org(r), pagination, Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("MedicineSupplier_GetFormJson")]
        public ContentResult MedicineSupplier_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineSupplierRepo>().FindEntity(KeyInt(r)));
        }

        [HttpPost("MedicineSupplier_SubmitForm")]
        public ContentResult MedicineSupplier_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysMedicineSupplierRepo>();
                var keyValue = KeyInt(r);
                var old = keyValue.HasValue ? repo.FindEntity(keyValue.Value) : null;
                var entity = Ent<SysMedicineSupplierEntity>(r, old);
                ApplyFlag(entity, r, "zt", keyValue.HasValue);
                RequireMedicalOrg(Org(r));
                ForceIdentity(entity, r, Org(r), keyValue.HasValue);
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công!");
            });
        }

        #endregion

        #region PharmacyDepartment (Khoa dược + mở thuốc)

        [HttpPost("PharmacyDepartment_GetGridJson")]
        public ContentResult PharmacyDepartment_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                var rows = Svc<ISysPharmacyDepartmentRepo>()
                    .GetPagintionList(pagination, Org(r), Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("PharmacyDepartment_GetFormJson")]
        public ContentResult PharmacyDepartment_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysPharmacyDepartmentRepo>().FindEntity(KeyInt(r)));
        }

        [HttpPost("PharmacyDepartment_SubmitForm")]
        public ContentResult PharmacyDepartment_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysPharmacyDepartmentRepo>();
                var keyValue = KeyInt(r);
                var old = keyValue.HasValue ? repo.FindEntity(keyValue.Value) : null;
                var entity = Ent<SysPharmacyDepartmentEntity>(r, old);
                var isEdit = keyValue.HasValue;
                ApplyFlag(entity, r, "zt", isEdit);
                ApplyFlag(entity, r, "fybz", isEdit, "0");
                ApplyFlag(entity, r, "ynwbz", isEdit, "0");
                RequireMedicalOrg(Org(r));
                ForceIdentity(entity, r, Org(r), isEdit);
                repo.submitForm(entity, keyValue);
                return Ok("Thao tác thành công");
            });
        }

        [HttpPost("PharmacyDepartment_GetOpenMedicineGridJson")]
        public ContentResult PharmacyDepartment_GetOpenMedicineGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<IPharmacyDmnService>().OpenMedicineIndex(Org(r), Keyword(r)));
        }

        [HttpPost("PharmacyDepartment_GetOpenMedicineFormJson")]
        public ContentResult PharmacyDepartment_GetOpenMedicineFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysPharmacyDepartmentOpenMedicineRepo>().FindEntity(Key(r)));
        }

        [HttpPost("PharmacyDepartment_OpenMedicineSubmitForm")]
        public ContentResult PharmacyDepartment_OpenMedicineSubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysPharmacyDepartmentOpenMedicineRepo>();
                var keyValue = Key(r);
                var old = !string.IsNullOrWhiteSpace(keyValue) ? repo.FindEntity(keyValue) : null;
                var entity = Ent<SysPharmacyDepartmentOpenMedicineEntity>(r, old);
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(keyValue));
                RequireMedicalOrg(Org(r));
                ForceIdentity(entity, r, Org(r), !string.IsNullOrWhiteSpace(keyValue));
                repo.submitForm(entity, keyValue);
                return Ok("Thao tác thành công");
            });
        }

        #endregion

        #region PharmacyWindow (Cửa sổ phát thuốc)

        [HttpPost("PharmacyWindow_GetWindowsInformation")]
        public ContentResult PharmacyWindow_GetWindowsInformation([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                var rows = Svc<IPharmacyDmnService>().GetPagintionList(pagination, Org(r), Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("PharmacyWindow_GetFormJson")]
        public ContentResult PharmacyWindow_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysPharmacyWindowRepo>().FindEntity(KeyInt(r)));
        }

        [HttpPost("PharmacyWindow_SubmitForm")]
        public ContentResult PharmacyWindow_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysPharmacyWindowRepo>();
                var keyValue = KeyInt(r);
                var old = keyValue.HasValue ? repo.FindEntity(keyValue.Value) : null;
                var entity = Ent<SysPharmacyWindowEntity>(r, old);
                ApplyFlag(entity, r, "zt", keyValue.HasValue);
                RequireMedicalOrg(Org(r));
                ForceIdentity(entity, r, Org(r), keyValue.HasValue);
                repo.submitForm(entity, keyValue);
                return Ok("Thao tác thành công");
            });
        }

        [HttpPost("PharmacyWindow_PharmacyDepartmentList")]
        public ContentResult PharmacyWindow_PharmacyDepartmentList([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var yjbmjb = PInt(r, "yjbmjb");
                return Svc<ISysPharmacyDepartmentRepo>()
                    .GetList(Org(r), yjbmjb.HasValue ? (byte?)yjbmjb.Value : null);
            });
        }

        #endregion

        #region AntibioticType (Loại kháng sinh)

        [HttpPost("AntibioticType_SelectGridList")]
        public ContentResult AntibioticType_SelectGridList([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineAntibioticTypeRepo>()
                .GetValidListByOrg(Org(r), P(r, "typelevel", "typeLevel"), P(r, "parentId")));
        }

        [HttpPost("AntibioticType_SubmitForm_AntibioticType")]
        public ContentResult AntibioticType_SubmitForm_AntibioticType([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var id = P(r, "Id", "id", "keyValue")
                    ?? (EntityToken(r, "Id")?.ToString());
                var old = !string.IsNullOrWhiteSpace(id)
                    ? Svc<ISysMedicineAntibioticTypeRepo>()
                        .FindEntity(p => p.Id == id && p.OrganizeId == Org(r)) : null;
                var entity = Ent<SysMedicineAntibioticTypeEntity>(r, old);
                // dot-1627: form gốc typelevel là label theo level của
                // lưới (1 nhóm lớn/2 nhóm con), parentId hidden theo
                // nhóm lớn đã chọn, qxjbmc = text option qxjb đã chọn.
                // Cấp 1 không có cha: parentId null để lưới cấp 1 gốc
                // (parentId IS NULL) thấy bản ghi mới; cấp 2 bắt buộc
                // có cha (sửa: overlay old giữ parentId cũ khi FE
                // không gửi). qxjbmc suy từ qxjb như gốc, tránh tên
                // cấp quyền cũ lệch khi chỉ đổi qxjb.
                if (entity.typelevel != "1" && entity.typelevel != "2")
                    throw Fail("Lấy cấp phân loại thất bại, vui lòng quay lại giao diện tra cứu và thao tác lại!");
                if (entity.typelevel == "1")
                    entity.parentId = null;
                else if (string.IsNullOrWhiteSpace(entity.parentId))
                    throw Fail("Vui lòng chọn nhóm lớn trước");
                entity.qxjbmc = entity.qxjb == "1" ? "Thuốc dùng hạn chế"
                    : entity.qxjb == "2" ? "Thuốc sử dụng đặc biệt"
                    : entity.qxjb == "0" ? "Thuốc dùng không hạn chế"
                    : entity.qxjbmc;
                entity.OrganizeId = Org(r);
                entity.zt = "1";
                ForceIdentity(entity, r, Org(r), old != null);
                Svc<ISysMedicineAntibioticTypeRepo>().SubmitForm(entity);
                return Ok("Thao tác thành công");
            });
        }

        [HttpPost("AntibioticType_DeleteData")]
        public ContentResult AntibioticType_DeleteData([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var id = Key(r, "Id", "id", "keyValue");
                Require(id, "Vui lòng chọn loại kháng sinh cần xóa");
                var entity = Svc<ISysMedicineAntibioticTypeRepo>()
                    .FindEntity(p => p.Id == id && p.OrganizeId == Org(r));
                if (entity == null) throw Fail("Không tìm thấy loại kháng sinh");
                entity.zt = "0";
                Svc<ISysMedicineAntibioticTypeRepo>().SubmitForm(entity);
                return Ok("Xóa thành công");
            });
        }

        [HttpPost("AntibioticType_GetById")]
        public ContentResult AntibioticType_GetById([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var id = Key(r, "Id", "id", "keyValue");
                return Svc<ISysMedicineAntibioticTypeRepo>()
                    .FindEntity(p => p.Id == id && p.OrganizeId == Org(r));
            });
        }

        [HttpPost("AntibioticType_GetSelectJson")]
        public ContentResult AntibioticType_GetSelectJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var data = Svc<ISysMedicineAntibioticTypeRepo>()
                    .GetListByParentId(Org(r), P(r, "parentId"));
                var list = new List<object>();
                if (data != null)
                {
                    foreach (var item in data)
                        list.Add(new { id = item.Id + "|" + item.qxjb, text = item.typeName });
                }
                return list;
            });
        }

        #endregion

        #region SysMedicineElectronicPrescription (Đơn thuốc điện tử - chỉ đọc)

        [HttpPost("SysMedicineElectronicPrescription_GetGridJson")]
        public ContentResult SysMedicineElectronicPrescription_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                // dot-2592 review98 A296: sortname Index gốc
                // 'medListCodg'; "CreateTime desc" ngoài VO bị
                // PagedOrder bỏ -> ORDER BY (SELECT NULL) nhảy trang.
                var pagination = Page(r, "medListCodg");
                var rows = Svc<ISysMedicineElectronicPrescriptionDmnService>().GetPaginationList(
                    pagination, P(r, "genname"), P(r, "medListCodg"), P(r, "listType"), P(r, "zt"));
                return Paged(rows, pagination);
            });
        }

        #endregion
    }
}
