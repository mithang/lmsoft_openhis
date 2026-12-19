using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Base.HOSP.Request;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.HIS.Domain.Entity.Settlement;
using Newtouch.HIS.Domain.IRepository.Settlement;

namespace Newtouch.HIS.Base.HOSP.API.Controllers
{
    /// <summary>dot-147: danh mục dùng chung Base HOSP/Base Web (bản Areas =
    /// bản Base Web) + dân tộc/quốc tịch/chẩn đoán/cách dùng/bào chế.
    /// SysDiagnosis/SysTCMSyndrome: orgScope="*" -> danh mục dùng chung
    /// (GetCommonPagintionList, ghi OrganizeId="*" như Areas/Base Web);
    /// mặc định -> danh mục của tổ chức session (bản non-Areas HOSP, kiểm
    /// IsMedicalOrganize, không phải cơ sở y tế thì grid rỗng như gốc).</summary>
    public partial class BaseController
    {
        #region SysMedicineUnit (Đơn vị thuốc)

        [HttpPost("SysMedicineUnit_GetGridJson")]
        public ContentResult SysMedicineUnit_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineUnitRepo>().GetList(Keyword(r)));
        }

        [HttpPost("SysMedicineUnit_GetListSelectJson")]
        public ContentResult SysMedicineUnit_GetListSelectJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineUnitRepo>().GetValidList(Keyword(r)));
        }

        [HttpPost("SysMedicineUnit_GetFormJson")]
        public ContentResult SysMedicineUnit_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineUnitRepo>().FindEntity(KeyInt(r)));
        }

        [HttpPost("SysMedicineUnit_SubmitForm")]
        public ContentResult SysMedicineUnit_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysMedicineUnitRepo>();
                var keyValue = KeyInt(r);
                var old = keyValue.HasValue ? repo.FindEntity(keyValue.Value) : null;
                var entity = Ent<SysMedicineUnitEntity>(r, old);
                ApplyFlag(entity, r, "zt", keyValue.HasValue);
                if (string.IsNullOrWhiteSpace(entity.ypdwCode))
                    throw Fail("Vui lòng nhập mã");
                ForceIdentity(entity, r, null, keyValue.HasValue);
                repo.submitForm(entity, keyValue);
                return Ok("Thao tác thành công");
            });
        }

        #endregion

        #region SysMedicineClassification (Phân loại thuốc)

        [HttpPost("SysMedicineClassification_GetListSelectJson")]
        public ContentResult SysMedicineClassification_GetListSelectJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineClassificationRepo>().GetValidList(Keyword(r)));
        }

        [HttpPost("SysMedicineClassification_GetGridJson")]
        public ContentResult SysMedicineClassification_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                var rows = Svc<ISysMedicineClassificationRepo>().GetPagintionList(pagination, Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("SysMedicineClassification_GetFormJson")]
        public ContentResult SysMedicineClassification_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineClassificationRepo>().FindEntity(KeyInt(r)));
        }

        [HttpPost("SysMedicineClassification_SubmitForm")]
        public ContentResult SysMedicineClassification_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysMedicineClassificationRepo>();
                var keyValue = KeyInt(r);
                var old = keyValue.HasValue ? repo.FindEntity(keyValue.Value) : null;
                var entity = Ent<SysMedicineClassificationEntity>(r, old);
                ApplyFlag(entity, r, "zt", keyValue.HasValue);
                if (string.IsNullOrWhiteSpace(entity.ypflCode))
                    throw Fail("Vui lòng nhập mã");
                if (string.IsNullOrWhiteSpace(entity.ypflmc))
                    throw Fail("Vui lòng nhập tên");
                ForceIdentity(entity, r, null, keyValue.HasValue);
                repo.submitForm(entity, keyValue);
                return Ok("Thao tác thành công");
            });
        }

        #endregion

        #region SysMedicineStorageIOMode (Phương thức nhập/xuất thuốc)

        [HttpPost("SysMedicineStorageIOMode_GetGridJson")]
        public ContentResult SysMedicineStorageIOMode_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineStorageIOModeRepo>().GetList(Keyword(r)));
        }

        [HttpPost("SysMedicineStorageIOMode_GetFormJson")]
        public ContentResult SysMedicineStorageIOMode_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineStorageIOModeRepo>().FindEntity(KeyInt(r)));
        }

        [HttpPost("SysMedicineStorageIOMode_SubmitForm")]
        public ContentResult SysMedicineStorageIOMode_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysMedicineStorageIOModeRepo>();
                var keyValue = KeyInt(r);
                var old = keyValue.HasValue ? repo.FindEntity(keyValue.Value) : null;
                var entity = Ent<SysMedicineStorageIOModeEntity>(r, old);
                ApplyFlag(entity, r, "zt", keyValue.HasValue);
                if (string.IsNullOrWhiteSpace(entity.crkfsCode))
                    throw Fail("Vui lòng nhập mã");
                ForceIdentity(entity, r, null, keyValue.HasValue);
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công");
            });
        }

        [HttpPost("SysMedicineStorageIOMode_DeleteForm")]
        public ContentResult SysMedicineStorageIOMode_DeleteForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysMedicineStorageIOModeRepo>();
                var keyValue = KeyInt(r);
                if (!keyValue.HasValue) throw Fail("Không tìm thấy phương thức phát thuốc đã chỉ định");
                var entity = repo.FindEntity(p => p.crkfsId == keyValue.Value);
                if (entity == null) throw Fail("Không tìm thấy phương thức phát thuốc đã chỉ định");
                if (repo.Delete(entity) <= 0) throw Fail("Xóa thất bại");
                return Ok("Xóa thành công");
            });
        }

        #endregion

        #region SysTCMSyndrome (Chứng hậu Đông y)

        [HttpPost("SysTCMSyndrome_GetGridJson")]
        public ContentResult SysTCMSyndrome_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                var repo = Svc<ISysTCMSyndromeRepo>();
                if (ScopeOrg(r) == "*")
                    return Paged(repo.GetCommonPagintionList(pagination, Keyword(r)), pagination);
                var org = Org(r);
                if (!Svc<ISysOrganizeDmnService>().IsMedicalOrganize(org))
                    return EmptyPaged(pagination);
                return Paged(repo.GetPagintionList(org, pagination, Keyword(r)), pagination);
            });
        }

        [HttpPost("SysTCMSyndrome_GetFormJson")]
        public ContentResult SysTCMSyndrome_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysTCMSyndromeRepo>().FindEntity(KeyInt(r)));
        }

        [HttpPost("SysTCMSyndrome_SubmitForm")]
        public ContentResult SysTCMSyndrome_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysTCMSyndromeRepo>();
                var keyValue = KeyInt(r);
                var old = keyValue.HasValue ? repo.FindEntity(keyValue.Value) : null;
                var entity = Ent<SysTCMSyndromeEntity>(r, old);
                ApplyFlag(entity, r, "zt", keyValue.HasValue);
                var org = ScopeOrg(r);
                if (org != "*" && !Svc<ISysOrganizeDmnService>().IsMedicalOrganize(org))
                    throw Fail("Vui lòng chọn cơ sở y tế(Bệnh viện hoặc phòng khám)");
                ForceIdentity(entity, r, org, keyValue.HasValue);
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công!");
            });
        }

        #endregion

        #region SysGlobalConfig (Cấu hình toàn cục)

        [HttpPost("SysGlobalConfig_GetGridJson")]
        public ContentResult SysGlobalConfig_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysGlobalConfigRepo>().GetList(Keyword(r)));
        }

        [HttpPost("SysGlobalConfig_GetFormJson")]
        public ContentResult SysGlobalConfig_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysGlobalConfigRepo>().GetForm(Key(r)));
        }

        [HttpPost("SysGlobalConfig_SubmitForm")]
        public ContentResult SysGlobalConfig_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysGlobalConfigRepo>();
                var keyValue = Key(r);
                var old = !string.IsNullOrWhiteSpace(keyValue) ? repo.GetForm(keyValue) : null;
                var entity = Ent<SysGlobalConfigEntity>(r, old);
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(keyValue));
                ForceIdentity(entity, r, null, !string.IsNullOrWhiteSpace(keyValue));
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region SysNation (Dân tộc) / SysNationality (Quốc tịch)

        [HttpPost("SysNation_GetGridJson")]
        public ContentResult SysNation_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysNationRepo>().GetList(Keyword(r)));
        }

        [HttpPost("SysNation_GetFormJson")]
        public ContentResult SysNation_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = KeyInt(r);
                return keyValue.HasValue ? Svc<ISysNationRepo>().GetForm(keyValue.Value) : null;
            });
        }

        [HttpPost("SysNation_SubmitForm")]
        public ContentResult SysNation_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysNationRepo>();
                var keyValue = KeyInt(r);
                var old = keyValue.HasValue ? repo.GetForm(keyValue.Value) : null;
                var entity = Ent<SysNationEntity>(r, old);
                ApplyFlag(entity, r, "zt", keyValue.HasValue);
                ForceIdentity(entity, r, null, keyValue.HasValue);
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("SysNationality_GetGridJson")]
        public ContentResult SysNationality_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysNationalityRepo>().GetList(Keyword(r)));
        }

        [HttpPost("SysNationality_GetFormJson")]
        public ContentResult SysNationality_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = KeyInt(r);
                return keyValue.HasValue ? Svc<ISysNationalityRepo>().GetForm(keyValue.Value) : null;
            });
        }

        [HttpPost("SysNationality_SubmitForm")]
        public ContentResult SysNationality_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysNationalityRepo>();
                var keyValue = KeyInt(r);
                var old = keyValue.HasValue ? repo.GetForm(keyValue.Value) : null;
                var entity = Ent<SysNationalityEntity>(r, old);
                ApplyFlag(entity, r, "zt", keyValue.HasValue);
                ForceIdentity(entity, r, null, keyValue.HasValue);
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region SysDiagnosis (Chẩn đoán + phẫu thuật)

        [HttpPost("SysDiagnosis_GetGridJson")]
        public ContentResult SysDiagnosis_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                var repo = Svc<ISysDiagnosisRepo>();
                if (ScopeOrg(r) == "*")
                    return Paged(repo.GetCommonPagintionList(pagination, Keyword(r)), pagination);
                var org = Org(r);
                if (!Svc<ISysOrganizeDmnService>().IsMedicalOrganize(org))
                    return EmptyPaged(pagination);
                return Paged(repo.GetPagintionList(org, pagination, Keyword(r)), pagination);
            });
        }

        [HttpPost("SysDiagnosis_SurgeryGetGridJson")]
        public ContentResult SysDiagnosis_SurgeryGetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "id desc");
                var rows = Svc<ISysSurgeryRepo>().SurgeryGetGridJson(pagination, Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("SysDiagnosis_SurgeryUpGetGridJson")]
        public ContentResult SysDiagnosis_SurgeryUpGetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = KeyInt(r);
                return keyValue.HasValue ? Svc<ISysSurgeryRepo>().FindEntity(keyValue.Value) : null;
            });
        }

        [HttpPost("SysDiagnosis_GetFormJson")]
        public ContentResult SysDiagnosis_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysDiagnosisRepo>().FindEntity(KeyInt(r)));
        }

        [HttpPost("SysDiagnosis_SubmitForm")]
        public ContentResult SysDiagnosis_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysDiagnosisRepo>();
                var keyValue = KeyInt(r);
                var old = keyValue.HasValue ? repo.FindEntity(keyValue.Value) : null;
                var entity = Ent<SysDiagnosisEntity>(r, old);
                ApplyFlag(entity, r, "zt", keyValue.HasValue);
                ApplyFlag(entity, r, "mxb", keyValue.HasValue, "0");
                var org = ScopeOrg(r);
                if (org != "*" && !Svc<ISysOrganizeDmnService>().IsMedicalOrganize(org))
                    throw Fail("Vui lòng chọn cơ sở y tế(Bệnh viện hoặc phòng khám)");
                ForceIdentity(entity, r, org, keyValue.HasValue);
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công!");
            });
        }

        [HttpPost("SysDiagnosis_SurSubmitForm")]
        public ContentResult SysDiagnosis_SurSubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysSurgeryRepo>();
                var keyValue = KeyInt(r);
                var old = keyValue.HasValue ? repo.FindEntity(keyValue.Value) : null;
                // dot-1697: SurgeryEntity.zt bool duy nhat trong Base
                // (grid/form Surgery goc checkbox Hieu luc); FE checkbox
                // gui "1"/"0", Ent (Newtonsoft ToObject) khong bind
                // chuoi "1" sang bool nhu dot-1617 yjbz -> chuan hoa
                // token thanh boolean JSON truoc Ent, ApplyFlag sau
                // van giu semantics vang mat (sua giu cu, tao mac dinh 1).
                NormalizeBoolFlag(r, "zt");
                var entity = Ent<SurgeryEntity>(r, old);
                ApplyFlag(entity, r, "zt", keyValue.HasValue);
                ForceIdentity(entity, r, null, keyValue.HasValue);
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công!");
            });
        }

        #endregion

        #region SysMedicineUsage (Cách dùng thuốc)

        [HttpPost("SysMedicineUsage_GetGridJson")]
        public ContentResult SysMedicineUsage_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                var rows = Svc<ISysMedicineUsageRepo>().GetPagintionList(pagination, Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("SysMedicineUsage_GetFormJson")]
        public ContentResult SysMedicineUsage_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineUsageRepo>().GetMedicineUsageEntity(KeyInt(r, "yfId", "keyValue")));
        }

        [HttpPost("SysMedicineUsage_SubmitForm")]
        public ContentResult SysMedicineUsage_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysMedicineUsageRepo>();
                var yfId = KeyInt(r, "yfId", "keyValue");
                var old = yfId.HasValue ? repo.GetMedicineUsageEntity(yfId.Value) : null;
                var entity = Ent<SysMedicineUsageEntity>(r, old);
                ApplyFlag(entity, r, "zt", yfId.HasValue);
                ForceIdentity(entity, r, null, yfId.HasValue);
                repo.SubmitForm(entity, yfId);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("SysMedicineUsage_DeleteForm")]
        public ContentResult SysMedicineUsage_DeleteForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var yfId = KeyInt(r, "yfId", "keyValue");
                if (!yfId.HasValue) throw Fail("Vui lòng chọn cách dùng thuốc cần xóa");
                Svc<ISysMedicineUsageRepo>().DeleteForm(yfId.Value);
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region SysMedicineFormulation (Dạng bào chế + liên hệ cách dùng)

        [HttpPost("SysMedicineFormulation_GetGridJson")]
        public ContentResult SysMedicineFormulation_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                var rows = Svc<ISysMedicineFormulationRepo>().GetPagintionList(pagination, Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("SysMedicineFormulation_GetListSelectJson")]
        public ContentResult SysMedicineFormulation_GetListSelectJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineFormulationRepo>().GetValidList(Keyword(r)));
        }

        [HttpPost("SysMedicineFormulation_GetFormJson")]
        public ContentResult SysMedicineFormulation_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineFormulationRepo>().FindEntity(KeyInt(r)));
        }

        [HttpPost("SysMedicineFormulation_SubmitForm")]
        public ContentResult SysMedicineFormulation_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysMedicineFormulationRepo>();
                var keyValue = KeyInt(r);
                var old = keyValue.HasValue ? repo.FindEntity(keyValue.Value) : null;
                var entity = Ent<SysMedicineFormulationEntity>(r, old);
                ApplyFlag(entity, r, "zt", keyValue.HasValue);
                if (string.IsNullOrWhiteSpace(entity.jxCode))
                    throw Fail("Vui lòng nhập mã dạng bào chế");
                if (string.IsNullOrWhiteSpace(entity.jxmc))
                    throw Fail("Vui lòng nhập tên dạng bào chế");
                ForceIdentity(entity, r, null, keyValue.HasValue);
                repo.submitForm(entity, keyValue);
                return Ok("Thao tác thành công");
            });
        }

        [HttpPost("SysMedicineFormulation_GetDosageTree")]
        public ContentResult SysMedicineFormulation_GetDosageTree([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var jxCode = P(r, "jxCode");
                var yfCodeArr = new List<string>();
                if (!string.IsNullOrWhiteSpace(jxCode))
                {
                    var jx = Svc<ISysMedicineDosageRepo>().IQueryable()
                        .FirstOrDefault(p => p.jxCode == jxCode && p.zt == "1");
                    if (jx != null)
                    {
                        yfCodeArr = (jx.yfCode ?? "")
                            .Split(new[] { ',' }, StringSplitOptions.RemoveEmptyEntries).ToList();
                    }
                }
                var curList = Svc<ISysMedicineUsageRepo>().IQueryable().Where(p => p.zt == "1").ToList();
                return curList.Select(item => Node(item.yfId.ToString(), item.yfmc, item.yfCode, null,
                    checkstate: yfCodeArr.Count(p => p == item.yfCode))).ToList();
            });
        }

        [HttpPost("SysMedicineFormulation_SubmitUsage")]
        public ContentResult SysMedicineFormulation_SubmitUsage([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var jxCode = P(r, "jxCode");
                Require(jxCode, "Vui lòng chọn dạng bào chế");
                var yfCode = string.Join(",", PList(r, "yfCode", "yfCodeList"));
                Svc<ISysMedicineDosageRepo>().submitUsage(jxCode, yfCode);
                return Ok("Thao tác thành công");
            });
        }

        #endregion
    }
}
